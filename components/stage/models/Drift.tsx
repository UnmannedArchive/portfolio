"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { halfShell, roundedRect, slab, splineShape, sweepTube } from "../geometry";

/**
 * SoundForm Drift, rebuilt in code from the team's final (v3) renders: a hook
 * with a curled tip running into a spoon-shaped pod. `open` (0 to 1) pulls it
 * apart. The parts are the ones on the team's bill of materials; their exact
 * placement inside the pod is illustrative.
 */

export type DriftFinish = "tide" | "mist" | "foam";

const FINISH: Record<DriftFinish, { hook: string; shell: string }> = {
  tide: { hook: "#1d3d86", shell: "#17326f" },
  mist: { hook: "#7fb4f0", shell: "#74a9ea" },
  foam: { hook: "#eceeea", shell: "#e4e7e3" },
};

// Centre line of the hook, traced from the front render (1 unit = 100 px).
const HOOK: [number, number, number][] = [
  [-0.88, 0.46, 0.2],
  [-1.14, 0.48, 0.14],
  [-1.42, 0.58, 0.07],
  [-1.64, 0.78, 0.02],
  [-1.66, 1.04, 0.0],
  [-1.46, 1.27, 0.0],
  [-1.05, 1.54, 0.0],
  [-0.45, 1.79, 0.0],
  [0.12, 1.82, 0.0],
  [0.62, 1.58, 0.0],
  [0.96, 1.1, 0.0],
  [1.05, 0.5, 0.0],
  [1.04, 0.0, 0.0],
];

const POD: [number, number][] = [
  [1.22, -0.02],
  [1.3, -0.35],
  [1.46, -0.78],
  [1.68, -1.25],
  [1.72, -1.6],
  [1.52, -1.92],
  [1.2, -1.98],
  [0.9, -1.8],
  [0.68, -1.4],
  [0.45, -0.95],
  [0.37, -0.6],
  [0.52, -0.28],
  [0.8, -0.05],
  [1.0, 0.05],
];

const smooth = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

export function Drift({ open = 0, finish = "tide", labels = false }: { open?: number; finish?: DriftFinish; labels?: boolean }) {
  const g = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      HOOK.map((p) => new THREE.Vector3(...p)),
      false,
      "catmullrom",
      0.5,
    );
    const hook = sweepTube(curve, (t) => 0.19 - 0.022 * Math.exp(-((t - 0.2) ** 2) / 0.01) + 0.012 * smooth(0.6, 1, t), {
      flatten: 0.92,
    });
    const core = sweepTube(curve, () => 0.04, { sides: 12 });
    const pod = splineShape(POD);
    const front = halfShell(pod, 0.2, 0.24);
    const back = halfShell(pod, 0.27, 0.26);
    back.scale(1, 1, -1);
    back.index?.array.reverse();
    if (!back.index) {
      // Mirroring flips the winding of a non-indexed mesh, so swap two corners of each face.
      for (const name of ["position", "normal"] as const) {
        const a = back.attributes[name] as THREE.BufferAttribute;
        for (let i = 0; i < a.count; i += 3) {
          const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
          a.setXYZ(i, a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1));
          a.setXYZ(i + 1, x, y, z);
        }
      }
    }
    // Inner tray: the same outline, a little smaller, so an opened shell looks hollow.
    // The shell narrows into a neck that meets the silicone hook.
    const neck = sweepTube(
      new THREE.CatmullRomCurve3([new THREE.Vector3(1.04, 0.14, 0), new THREE.Vector3(1.03, -0.1, 0), new THREE.Vector3(1.01, -0.22, -0.01), new THREE.Vector3(0.99, -0.3, -0.04)]),
      (t) => 0.212 + 0.03 * smooth(0.05, 0.75, t),
      { segments: 40, sides: 36, flatten: 0.86 },
    );
    const c = new THREE.Vector2(1.06, -1.0);
    const tray = splineShape(POD.map(([x, y]) => [c.x + (x - c.x) * 0.84, c.y + (y - c.y) * 0.9]));
    return {
      hook,
      core,
      front,
      back,
      neck,
      tray: new THREE.ShapeGeometry(tray, 4),
      plate: slab(roundedRect(0.62, 1.28, 0.3), 0.05, 0.022),
      battery: slab(roundedRect(0.5, 0.78, 0.1), 0.13, 0.04),
      board: slab(roundedRect(0.56, 1.14, 0.12), 0.035, 0.008),
      pad: slab(roundedRect(0.42, 0.5, 0.18), 0.08, 0.035),
      sensor: slab(roundedRect(0.32, 0.38, 0.08), 0.13, 0.03),
    };
  }, []);

  const parts = useRef<Record<string, THREE.Object3D | null>>({});
  const amount = useRef(open);
  const led = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state, dt) => {
    amount.current = THREE.MathUtils.damp(amount.current, open, 5, Math.min(dt, 0.05));
    const o = amount.current;
    const set = (k: string, x: number, y: number, z: number) => parts.current[k]?.position.set(x * o, y * o, z * o);
    set("hook", -0.28, 0.5, 0);
    set("core", -0.02, 0.02, 0);
    set("front", 0, 0, 1.95);
    set("battery", 0, 0, 1.2);
    set("board", 0, 0, 0.6);
    set("haptic", 0, 0, 0.0);
    set("driver", 0, 0, -0.5);
    set("back", 0, 0, -1.25);
    set("sensor", 0, 0, -1.75);
    set("pad", 0, 0, -2.05);
    if (led.current) led.current.color.setScalar(0.65 + 0.35 * Math.sin(state.clock.elapsedTime * 2.2)).multiply(LED);
  });

  const reg = (k: string) => (o: THREE.Object3D | null) => {
    parts.current[k] = o;
  };
  const col = FINISH[finish];
  const podTilt = 0.36; // the pod leans the way the hook leaves it

  return (
    // Leaned so it balances on the tip of the pod, with that tip at x = 0.
    <group position={[-0.44, 0.3, 0]} rotation={[0, 0, -0.4]}>
      <group ref={reg("hook")}>
        <mesh geometry={g.hook} castShadow>
          <meshPhysicalMaterial color={col.hook} roughness={0.5} sheen={0.5} sheenRoughness={0.5} sheenColor="#9cc0ff" />
        </mesh>
        {/* collar where silicone meets the shell */}
        <mesh position={[1.04, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.197, 0.018, 12, 48]} />
          <meshStandardMaterial color="#0c1a3d" roughness={0.3} metalness={0.6} />
        </mesh>
      </group>
      <mesh ref={reg("core")} geometry={g.core}>
        <meshStandardMaterial color="#c9ced6" metalness={1} roughness={0.25} />
      </mesh>

      <group ref={reg("front")}>
        <mesh geometry={g.front} castShadow>
          <meshPhysicalMaterial color={col.shell} roughness={0.22} clearcoat={1} clearcoatRoughness={0.12} />
        </mesh>
        <mesh geometry={g.tray} position={[0, 0, -0.002]}>
          <meshStandardMaterial color="#0a1126" roughness={0.8} side={THREE.BackSide} />
        </mesh>
        <mesh geometry={g.plate} position={[1.13, -1.12, 0.195]} rotation={[0, 0, podTilt]} castShadow>
          <meshPhysicalMaterial color={col.hook} roughness={0.12} clearcoat={1} clearcoatRoughness={0.05} />
        </mesh>
        <mesh position={[1.31, -1.56, 0.226]}>
          <circleGeometry args={[0.035, 24]} />
          <meshBasicMaterial ref={led} color="#ff5a3c" toneMapped={false} />
        </mesh>
      </group>

      <group ref={reg("battery")}>
        <mesh geometry={g.battery} position={[1.14, -1.2, 0.04]} rotation={[0, 0, podTilt]} castShadow>
          <meshStandardMaterial color="#d7dadf" metalness={0.75} roughness={0.32} />
        </mesh>
        <mesh position={[1.04, -0.9, 0.108]} rotation={[0, 0, podTilt]}>
          <planeGeometry args={[0.46, 0.1]} />
          <meshStandardMaterial color="#e8a33a" roughness={0.6} />
        </mesh>
      </group>

      <group ref={reg("board")}>
        <group position={[1.08, -1.05, 0]} rotation={[0, 0, podTilt]}>
          <mesh geometry={g.board} castShadow>
            <meshStandardMaterial color="#1f6b4a" roughness={0.45} />
          </mesh>
          {(
            [
              [0, 0.22, 0.24, 0.24],
              [-0.12, -0.12, 0.14, 0.1],
              [0.13, -0.1, 0.1, 0.16],
              [0.02, -0.36, 0.2, 0.1],
            ] as const
          ).map(([x, y, w, h]) => (
            <mesh key={`${x}${y}`} position={[x, y, 0.035]}>
              <boxGeometry args={[w, h, 0.05]} />
              <meshStandardMaterial color="#15171c" roughness={0.35} />
            </mesh>
          ))}
          {[-0.2, -0.1, 0, 0.1, 0.2].map((x) => (
            <mesh key={x} position={[x, 0.46, 0.022]}>
              <boxGeometry args={[0.04, 0.09, 0.012]} />
              <meshStandardMaterial color="#e3b04b" metalness={1} roughness={0.3} />
            </mesh>
          ))}
        </group>
      </group>

      <mesh ref={reg("haptic")}>
        <group position={[1.3, -1.6, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.15, 0.15, 0.08, 40]} />
            <meshStandardMaterial color="#b9bec8" metalness={1} roughness={0.28} />
          </mesh>
        </group>
      </mesh>

      <group ref={reg("driver")}>
        <group position={[1.0, -0.95, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.11, 48]} />
            <meshStandardMaterial color="#8d95a5" metalness={1} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.2, 0.22, 0.03, 48]} />
            <meshStandardMaterial color="#d0834a" metalness={1} roughness={0.3} />
          </mesh>
        </group>
      </group>

      <group ref={reg("back")}>
        {[g.back, g.neck].map((geo, i) => (
          <mesh key={i} geometry={geo} castShadow>
            <meshPhysicalMaterial color={col.shell} roughness={0.25} clearcoat={1} clearcoatRoughness={0.15} />
          </mesh>
        ))}
        <mesh geometry={g.tray} position={[0, 0, 0.002]}>
          <meshStandardMaterial color="#0a1126" roughness={0.8} />
        </mesh>
        <Grille x={1.0} y={-1.0} z={-0.272} />
        {/* charging pins */}
        {[-0.1, 0.1].map((d) => (
          <mesh key={d} position={[1.28 + d, -1.58 + d * 0.35, -0.25]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.06, 24]} />
            <meshStandardMaterial color="#f0c98a" metalness={1} roughness={0.2} />
          </mesh>
        ))}
      </group>

      <group ref={reg("sensor")}>
        <mesh geometry={g.sensor} position={[0.9, -0.5, -0.265]} rotation={[0, 0, 0.2]}>
          <meshPhysicalMaterial color="#2a0a10" roughness={0.1} clearcoat={1} />
        </mesh>
        <mesh position={[0.9, -0.5, -0.333]} rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[0.05, 24]} />
          <meshBasicMaterial color="#ff3b2b" toneMapped={false} />
        </mesh>
      </group>

      <mesh ref={reg("pad")}>
        <mesh position={[1.0, -1.0, -0.262]} rotation={[0, 0, podTilt]}>
          <torusGeometry args={[0.25, 0.035, 16, 56]} />
          <meshStandardMaterial color="#e9ecef" roughness={0.65} />
        </mesh>
      </mesh>

      {labels &&
        PART_LABELS.map((l) => (
          <Html key={l.text} position={l.at} zIndexRange={[4, 0]} style={{ pointerEvents: "none" }}>
            <span className="drift-label" data-up={l.lift > 0} style={{ "--lift": `${Math.abs(l.lift)}px` } as React.CSSProperties}>
              {l.text}
            </span>
          </Html>
        ))}
    </group>
  );
}

// A point on each part once it is fully apart, and how far its label stands off (px, + is up).
const PART_LABELS: { text: string; at: [number, number, number]; lift: number }[] = [
  { text: "Skin pad", at: [1.0, -1.28, -2.3], lift: -70 },
  { text: "Heart rate sensor", at: [0.9, -0.3, -2.0], lift: 10 },
  { text: "Bone conduction driver", at: [1.0, -0.67, -0.6], lift: 102 },
  { text: "Haptic motor", at: [1.3, -1.75, -0.06], lift: -56 },
  { text: "Bluetooth board", at: [1.3, -1.62, 0.6], lift: -104 },
  { text: "Battery", at: [1.0, -0.82, 1.24], lift: 44 },
  { text: "Front shell", at: [1.4, -1.95, 2.0], lift: -44 },
  { text: "Silicone hook, wire core", at: [-0.5, 2.45, 0], lift: 26 },
];

const LED = new THREE.Color("#ff5a3c");

function Grille({ x, y, z }: { x: number; y: number; z: number }) {
  const ref = useMemo(() => {
    const g = new THREE.CircleGeometry(0.014, 10);
    const m = new THREE.MeshBasicMaterial({ color: "#05080f" });
    const pts: [number, number][] = [[0, 0]];
    for (let r = 1; r <= 4; r++) for (let i = 0; i < r * 6; i++) pts.push([Math.cos((i / (r * 6)) * Math.PI * 2) * r * 0.045, Math.sin((i / (r * 6)) * Math.PI * 2) * r * 0.045]);
    const mesh = new THREE.InstancedMesh(g, m, pts.length);
    const t = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
    pts.forEach(([a, b], i) => mesh.setMatrixAt(i, t.compose(new THREE.Vector3(a, b, 0), q, new THREE.Vector3(1, 1, 1))));
    return mesh;
  }, []);
  return <primitive object={ref} position={[x, y, z]} />;
}
