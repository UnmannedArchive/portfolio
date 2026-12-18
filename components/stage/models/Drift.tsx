"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import {
  BATTERY,
  BOARD,
  collar,
  conformSlab,
  DRIVER,
  FLAT,
  GRILLE,
  hBack,
  hFront,
  HAPTIC,
  holePath,
  HOOK,
  INLAY,
  LED,
  latheZ,
  NECK_X,
  PARTS,
  passives,
  PILL,
  POD,
  podPoint,
  roundedRect,
  SENSOR,
  shellHalf,
  slabUV,
  sweep,
} from "./DriftGeometry";
import { driftAtlas, driftMicro, regionUV } from "./DriftTextures";

/**
 * SoundForm Drift, rebuilt in code from the team's final renders: a soft silicone
 * hook with a wire core, a moulded collar, and a two-part glossy pod with the
 * bone conduction contact face, heart rate window and charging contacts on the
 * skin side. `open` (0 to 1) pulls it apart along its depth. The internals are
 * the parts on the team's bill of materials; their exact layout is illustrative.
 */

export type DriftFinish = "tide" | "mist" | "foam";

const FINISH: Record<DriftFinish, { hook: string; sheen: string; shell: string; inner: string; collar: string; pad: string; grille: string }> = {
  tide: { hook: "#1d3d86", sheen: "#7d9be0", shell: "#17326f", inner: "#0d1a3a", collar: "#46557a", pad: "#6a7c9f", grille: "#3a4458" },
  mist: { hook: "#7fb4f0", sheen: "#dcebff", shell: "#74a9ea", inner: "#4a74a8", collar: "#a9b8cc", pad: "#c4d8ef", grille: "#5e6e86" },
  foam: { hook: "#e0e2dd", sheen: "#c9ccc6", shell: "#e4e7e3", inner: "#b6bab4", collar: "#c8c2b3", pad: "#d6d8d2", grille: "#8d918d" },
};

const smooth = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const circle = (r: number, cx = 0, cy = 0) => new THREE.Shape().absarc(cx, cy, r, 0, Math.PI * 2, false);
const podAt = (lx: number, ly: number) => {
  const [x, y] = podPoint(lx, ly);
  return { x, y, rot: POD.rot };
};

// How far each part travels when fully open.
const TRAVEL: [string, number, number, number][] = [
  ["hook", -0.28, 0.5, 0],
  ["core", -0.02, 0.02, 0],
  ["front", 0, 0, 1.95],
  ["battery", 0, 0, 1.2],
  ["board", 0, 0, 0.6],
  ["haptic", 0, 0, 0],
  ["driver", 0, 0, -0.5],
  ["back", 0, 0, -1.25],
  ["sensor", 0, 0, -1.75],
  ["pad", 0, 0, -2.05],
];

const LED_COLOR = new THREE.Color("#ff4a26");
const PPG_GLOW = new THREE.Color("#ff2414").multiplyScalar(4.5);
const SENSOR_TOP = (_x: number, y: number) => hBack(y) + 0.03;

export function Drift({ open = 0, finish = "tide", labels = false }: { open?: number; finish?: DriftFinish; labels?: boolean }) {
  const g = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      HOOK.map((p) => new THREE.Vector3(...p)),
      false,
      "catmullrom",
      0.5,
    );
    // Slight waist where it crosses the top of the ear, a blunt knob at the tip.
    const hook = sweep(
      curve,
      (t) => 0.19 - 0.022 * Math.exp(-((t - 0.2) ** 2) / 0.01) + 0.012 * smooth(0.6, 1, t) + 0.016 * Math.exp(-((t / 0.03) ** 2)),
      { segments: 220, sides: 44, flatten: FLAT, cap0: [0.5, 0.42], cap1: [0.3, 1], uvScale: 7 },
    );
    const coreCurve = new THREE.CatmullRomCurve3([...HOOK.map((p) => new THREE.Vector3(...p)), new THREE.Vector3(NECK_X, -0.12, 0)]);
    const core = sweep(coreCurve, () => 0.024, { segments: 180, sides: 12 });

    const back = (lx: number, ly: number) => podAt(GRILLE.x + lx, GRILLE.y + ly);
    const padShape = roundedRect(0.54, 0.68, 0.25, 0, -0.04);
    padShape.holes.push(new THREE.Path().absarc(0, 0, 0.19, 0, Math.PI * 2, true));
    const bezel = roundedRect(SENSOR.w, SENSOR.h, 0.09);
    bezel.holes.push(holePath(0.2, 0.25, 0.055));
    const sensorAt = { x: SENSOR.x, y: SENSOR.y, rot: 0 };
    const micro = (s: number) => (x: number, y: number): [number, number] => [x * s, y * s];

    return {
      hook,
      core,
      collar: collar(),
      front: shellHalf(1),
      back: shellHalf(-1),
      inlay: conformSlab(roundedRect(INLAY.w, INLAY.h, 0.2), podAt(INLAY.x, INLAY.y), 1, (_x, y) => hFront(y) + 0.004, {
        bevel: 0.0035,
        sink: 0.006,
        uv: micro(2.2),
        crease: 0.9,
      }),
      grille: conformSlab(circle(GRILLE.r), back(0, 0), -1, (_x, y) => hBack(y) + 0.022, {
        bevel: 0.008,
        uv: (x, y) => regionUV("grille", 0.5 + x / (GRILLE.r * 2 * 1.06), 0.5 + y / (GRILLE.r * 2 * 1.06)),
      }),
      pad: conformSlab(padShape, back(0, 0), -1, (_x, y) => hBack(y) + 0.035, { bevel: 0.022, seg: 7, uv: micro(2.2), crease: 1.2 }),
      pill: conformSlab(roundedRect(PILL.w, PILL.h, PILL.h / 2), podAt(PILL.x, PILL.y), -1, (_x, y) => hBack(y) + 0.008, { bevel: 0.006 }),
      bezel: conformSlab(bezel, sensorAt, -1, SENSOR_TOP, { bevel: 0.012 }),
      floor: conformSlab(roundedRect(0.21, 0.26, 0.06), sensorAt, -1, (_x, y) => hBack(y) + 0.006, {
        bevel: 0.002,
        uv: (x, y) => regionUV("ppg", 0.5 + x / 0.21, 0.5 + y / 0.26),
      }),
      glass: conformSlab(roundedRect(0.204, 0.254, 0.056), sensorAt, -1, (_x, y) => hBack(y) + 0.025, { bevel: 0.003, thick: 0.007 }),
      rib: latheZ([
        [0.226, -0.243],
        [0.244, -0.243],
        [0.244, -0.196],
        [0.241, -0.19],
        [0.229, -0.19],
        [0.226, -0.196],
        [0.226, -0.243],
      ]),
      board: slabUV(roundedRect(BOARD.w, BOARD.h, BOARD.r), BOARD.t, 0.004, (x, y) => regionUV("pcb", x / BOARD.w + 0.5, y / BOARD.h + 0.5)),
      battery: slabUV(roundedRect(BATTERY.w, BATTERY.h, 0.05), BATTERY.t, 0.028, (x, y, face) =>
        face === 1 ? regionUV("label", x / BATTERY.w + 0.5, y / BATTERY.h + 0.5) : regionUV("foil", x / BATTERY.w + 0.5, y / BATTERY.h + 0.5),
      ),
      terrace: slabUV(roundedRect(BATTERY.w - 0.03, 0.075, 0.012), 0.012, 0.004, (x, y) => regionUV("foil", x + 0.5, y + 0.5)),
      pcm: slabUV(roundedRect(0.32, 0.042, 0.008), 0.01, 0.002, (x, y) => regionUV("pcb", 0.3 + x * 0.4, 0.12 + y)),
      kapton: slabUV(roundedRect(0.35, 0.056, 0.012), 0.005, 0.002),
      flex: slabUV(roundedRect(0.05, 0.17, 0.012), 0.006, 0.002, (x, y) => regionUV("flex", x / 0.05 + 0.5, y / 0.17 + 0.5)),
      parts: Object.fromEntries(
        PARTS.map(({ id, kind, w, h, t }) => [
          id,
          kind === "chip"
            ? slabUV(roundedRect(w, h, 0.006), t, 0.002, (x, y) => regionUV("chip", x / w + 0.5, y / h + 0.5))
            : kind === "can" || kind === "xtal"
              ? slabUV(roundedRect(w, h, 0.016), t, 0.0035)
              : kind === "conn"
                ? slabUV(roundedRect(w, h, 0.008), t, 0.003)
                : slabUV(roundedRect(w * 0.78, h, 0.004), t, 0.003),
        ]),
      ),
      // Bone conduction transducer, skin side down.
      plate: latheZ([
        [0, -0.237],
        [0.152, -0.237],
        [0.159, -0.2345],
        [0.162, -0.229],
        [0.162, -0.223],
        [0, -0.223],
      ]),
      surround: latheZ([
        [0.156, -0.227],
        [0.198, -0.227],
        [0.205, -0.222],
        [0.206, -0.216],
        [0.2, -0.212],
        [0.176, -0.21],
        [0.156, -0.214],
        [0.156, -0.227],
      ]),
      housing: latheZ([
        [0.19, -0.214],
        [0.203, -0.214],
        [0.2085, -0.209],
        [0.2085, -0.072],
        [0.205, -0.064],
        [0.198, -0.0605],
        [0.17, -0.0605],
        [0.17, -0.07],
        [0.19, -0.08],
        [0.19, -0.214],
      ]),
      cover: latheZ([
        [0, -0.062],
        [0.188, -0.062],
        [0.193, -0.059],
        [0.193, -0.054],
        [0.188, -0.051],
        [0.08, -0.051],
        [0.074, -0.049],
        [0.072, -0.044],
        [0.064, -0.041],
        [0, -0.041],
      ]),
      // Coin LRA: rolled steel can on a foam pad.
      lra: latheZ([
        [0, -0.083],
        [0.12, -0.083],
        [0.127, -0.0805],
        [0.13, -0.0745],
        [0.13, -0.046],
        [0.128, -0.04],
        [0.122, -0.0365],
        [0.092, -0.0365],
        [0.087, -0.0335],
        [0.07, -0.0335],
        [0.065, -0.0365],
        [0, -0.0365],
      ]),
      foam: latheZ([
        [0, -0.0895],
        [0.112, -0.0895],
        [0.116, -0.087],
        [0.116, -0.083],
        [0, -0.083],
      ]),
      pinCap: (() => {
        const s = new THREE.SphereGeometry(0.034, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2);
        s.rotateX(-Math.PI / 2);
        s.scale(1, 1, 0.42);
        return s;
      })(),
      ledCap: (() => {
        const s = new THREE.SphereGeometry(0.026, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2);
        s.rotateX(Math.PI / 2);
        s.scale(1, 1, 0.45);
        return s;
      })(),
    };
  }, []);

  const tex = useMemo(() => {
    const a = driftAtlas();
    return {
      ...a,
      micro: driftMicro(),
      atlasMat: new THREE.MeshStandardMaterial({ map: a.map, normalMap: a.normalMap, normalScale: new THREE.Vector2(0.7, 0.7), roughnessMap: a.orm, metalnessMap: a.orm, roughness: 1, metalness: 1 }),
    };
  }, []);

  // Board-level parts that repeat: passives, connector pins.
  const board = useMemo(() => {
    const list = passives();
    const top = BOARD.t / 2;
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.55 }), list.length);
    const ends = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: "#d4d7da", metalness: 1, roughness: 0.3 }), list.length * 2);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const zAxis = new THREE.Vector3(0, 0, 1);
    const tints = [new THREE.Color("#b49a6c"), new THREE.Color("#1c1c1e"), new THREE.Color("#6e6a62")];
    list.forEach((p, i) => {
      q.setFromAxisAngle(zAxis, p.rot ? Math.PI / 2 : 0);
      const t = 0.011;
      m.compose(new THREE.Vector3(p.x, p.y, top + t / 2), q, new THREE.Vector3(p.w * 0.66, p.h * 0.96, t));
      body.setMatrixAt(i, m);
      body.setColorAt(i, tints[p.kind]);
      for (const s of [-1, 1]) {
        const off = new THREE.Vector3(s * p.w * 0.41, 0, 0).applyQuaternion(q);
        m.compose(new THREE.Vector3(p.x + off.x, p.y + off.y, top + t / 2), q, new THREE.Vector3(p.w * 0.18, p.h, t * 1.04));
        ends.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), m);
      }
    });
    const conn = PARTS.find((p) => p.kind === "conn")!;
    const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: "#e2bb62", metalness: 1, roughness: 0.25 }), 20);
    for (let i = 0; i < 10; i++)
      for (const s of [-1, 1]) {
        m.compose(new THREE.Vector3(conn.x - conn.w / 2 + 0.02 + (i * (conn.w - 0.04)) / 9, conn.y + (s * (conn.h + 0.01)) / 2, top + 0.003), q.identity(), new THREE.Vector3(0.008, 0.016, 0.006));
        pins.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), m);
      }
    for (const im of [body, ends, pins]) {
      im.castShadow = true;
      im.computeBoundingSphere();
    }
    return { body, ends, pins };
  }, []);

  const parts = useRef<Record<string, THREE.Object3D | null>>({});
  const amount = useRef(open);
  const led = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state, dt) => {
    amount.current = THREE.MathUtils.damp(amount.current, open, 5, Math.min(dt, 0.05));
    const o = amount.current;
    for (const [k, x, y, z] of TRAVEL) parts.current[k]?.position.set(x * o, y * o, z * o);
    if (led.current) led.current.color.copy(LED_COLOR).multiplyScalar(2.1 + 0.9 * Math.sin(state.clock.elapsedTime * 2.2));
  });

  const reg = (k: string) => (o: THREE.Object3D | null) => {
    parts.current[k] = o;
  };
  const col = FINISH[finish];
  const [ledX, ledY] = podPoint(LED.x, LED.y);
  const ledZ = hFront(ledY) + 0.004;
  const pillY = podPoint(PILL.x, PILL.y)[1];
  const sensorZ = -(hBack(SENSOR.y) + 0.007);
  const podFrame = { position: [POD.x, POD.y, 0] as [number, number, number], rotation: [0, 0, POD.rot] as [number, number, number] };
  const boardTop = BOARD.t / 2;

  return (
    // Leaned so it balances on the tip of the pod.
    <group position={[-0.44, 0.3, 0]} rotation={[0, 0, -0.4]}>
      <group ref={reg("hook")}>
        <mesh geometry={g.hook} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={col.hook}
            roughness={0.5}
            sheen={1}
            sheenRoughness={0.38}
            sheenColor={col.sheen}
            clearcoat={0.12}
            clearcoatRoughness={0.55}
            normalMap={tex.micro}
            normalScale={[0.32, 0.32]}
          />
        </mesh>
        <mesh geometry={g.collar} castShadow receiveShadow>
          <meshPhysicalMaterial color={col.collar} metalness={0.85} roughness={0.3} anisotropy={0.6} clearcoat={0.4} clearcoatRoughness={0.2} />
        </mesh>
      </group>

      <group ref={reg("core")}>
        <mesh geometry={g.core} castShadow>
          <meshPhysicalMaterial color="#c4c8cd" metalness={1} roughness={0.22} anisotropy={0.8} />
        </mesh>
        <mesh position={[NECK_X, -0.09, 0]} castShadow>
          <cylinderGeometry args={[0.042, 0.042, 0.1, 24]} />
          <meshStandardMaterial color="#c79a52" metalness={1} roughness={0.32} />
        </mesh>
      </group>

      <group ref={reg("front")}>
        <mesh geometry={g.front} castShadow receiveShadow>
          <meshPhysicalMaterial attach="material-0" color={col.shell} roughness={0.24} clearcoat={0.8} clearcoatRoughness={0.08} envMapIntensity={0.8} specularIntensity={0.6} normalMap={tex.micro} normalScale={[0.04, 0.04]} />
          <meshStandardMaterial attach="material-1" color={col.inner} roughness={0.8} />
        </mesh>
        <mesh geometry={g.inlay} receiveShadow>
          <meshPhysicalMaterial color={col.hook} roughness={0.42} sheen={0.8} sheenRoughness={0.4} sheenColor={col.sheen} normalMap={tex.micro} normalScale={[0.22, 0.22]} />
        </mesh>
        {/* status LED: a dark light-pipe ring and a small glowing lens */}
        <mesh position={[ledX, ledY, ledZ + 0.0008]}>
          <circleGeometry args={[0.04, 32]} />
          <meshPhysicalMaterial color="#0b0d12" roughness={0.15} clearcoat={1} />
        </mesh>
        <mesh geometry={g.ledCap} position={[ledX, ledY, ledZ + 0.001]}>
          <meshBasicMaterial ref={led} color={LED_COLOR} toneMapped={false} />
        </mesh>
      </group>

      <group ref={reg("battery")}>
        <group {...podFrame}>
          <mesh geometry={g.battery} material={tex.atlasMat} position={[BATTERY.x, BATTERY.y, BATTERY.z]} castShadow receiveShadow />
          <group position={[BATTERY.x, BATTERY.y + BATTERY.h / 2 + 0.03, 0]}>
            <mesh geometry={g.terrace} material={tex.atlasMat} position={[0, 0, BATTERY.z - BATTERY.t / 2 + 0.009]} castShadow />
            <mesh geometry={g.pcm} material={tex.atlasMat} position={[0, 0.006, BATTERY.z - BATTERY.t / 2 + 0.02]} castShadow />
            {[-0.1, 0.1].map((x) => (
              <mesh key={x} position={[x, -0.022, BATTERY.z - BATTERY.t / 2 + 0.017]}>
                <boxGeometry args={[0.05, 0.05, 0.003]} />
                <meshStandardMaterial color={x < 0 ? "#d9dcdf" : "#b9bcc0"} metalness={1} roughness={0.3} />
              </mesh>
            ))}
            {[-0.06, 0.02, 0.08].map((x) => (
              <mesh key={x} position={[x, 0.006, BATTERY.z - BATTERY.t / 2 + 0.028]}>
                <boxGeometry args={[0.028, 0.016, 0.007]} />
                <meshStandardMaterial color="#1a1b1d" roughness={0.6} />
              </mesh>
            ))}
            <mesh geometry={g.kapton} position={[0, 0.004, BATTERY.z - BATTERY.t / 2 + 0.034]}>
              <meshPhysicalMaterial color="#e0901e" roughness={0.18} clearcoat={1} transparent opacity={0.55} depthWrite={false} />
            </mesh>
          </group>
        </group>
      </group>

      <group ref={reg("board")}>
        <group {...podFrame}>
          <group position={[BOARD.x, BOARD.y, BOARD.z]}>
            <mesh geometry={g.board} material={tex.atlasMat} castShadow receiveShadow />
            {PARTS.map((p) => {
              const z = boardTop + p.t / 2;
              if (p.kind === "chip") return <mesh key={p.id} geometry={g.parts[p.id]} material={tex.atlasMat} position={[p.x, p.y, z]} castShadow />;
              if (p.kind === "can")
                return (
                  <mesh key={p.id} geometry={g.parts[p.id]} position={[p.x, p.y, z]} castShadow>
                    <meshStandardMaterial color="#b9bdc1" metalness={1} roughness={0.4} envMapIntensity={0.75} />
                  </mesh>
                );
              if (p.kind === "xtal")
                return (
                  <mesh key={p.id} geometry={g.parts[p.id]} position={[p.x, p.y, z]} castShadow>
                    <meshStandardMaterial color="#c2c5c8" metalness={1} roughness={0.32} envMapIntensity={0.75} />
                  </mesh>
                );
              if (p.kind === "conn")
                return (
                  <mesh key={p.id} geometry={g.parts[p.id]} position={[p.x, p.y, z]} castShadow>
                    <meshStandardMaterial color="#1c1d20" roughness={0.5} />
                  </mesh>
                );
              return (
                <group key={p.id} position={[p.x, p.y, z]}>
                  <mesh geometry={g.parts[p.id]} castShadow>
                    <meshStandardMaterial color="#efeadd" roughness={0.45} />
                  </mesh>
                  {[-1, 1].map((s) => (
                    <mesh key={s} position={[(s * p.w * 0.445), 0, 0]}>
                      <boxGeometry args={[p.w * 0.11, p.h * 1.02, p.t * 1.02]} />
                      <meshStandardMaterial color="#d2d5d8" metalness={1} roughness={0.3} />
                    </mesh>
                  ))}
                </group>
              );
            })}
            <primitive object={board.body} />
            <primitive object={board.ends} />
            <primitive object={board.pins} />
          </group>
        </group>
      </group>

      <group ref={reg("haptic")}>
        <group {...podFrame}>
          <group position={[HAPTIC.x, HAPTIC.y, 0]}>
            <mesh geometry={g.lra} castShadow>
              <meshPhysicalMaterial color="#b4b8bd" metalness={1} roughness={0.36} anisotropy={0.5} envMapIntensity={0.7} />
            </mesh>
            <mesh geometry={g.foam}>
              <meshStandardMaterial color="#141416" roughness={0.95} />
            </mesh>
            <mesh geometry={g.flex} material={tex.atlasMat} position={[0, 0.2, -0.04]} castShadow />
          </group>
        </group>
      </group>

      <group ref={reg("driver")}>
        <group {...podFrame}>
          <group position={[DRIVER.x, DRIVER.y, 0]}>
            <mesh geometry={g.plate} castShadow>
              <meshPhysicalMaterial color="#a9aeb4" metalness={1} roughness={0.42} anisotropy={0.5} envMapIntensity={0.7} />
            </mesh>
            <mesh geometry={g.surround}>
              <meshStandardMaterial color="#17181b" roughness={0.7} />
            </mesh>
            <mesh geometry={g.housing} castShadow>
              <meshStandardMaterial color="#2b2e34" roughness={0.55} />
            </mesh>
            <mesh geometry={g.cover} castShadow>
              <meshPhysicalMaterial color="#aeb3b9" metalness={1} roughness={0.36} anisotropy={0.6} envMapIntensity={0.7} />
            </mesh>
            {[-0.5, 0.5].map((a) => (
              <mesh key={a} position={[Math.sin(a) * 0.212, Math.cos(a) * 0.212, -0.085]} rotation={[0, 0, -a]}>
                <boxGeometry args={[0.04, 0.012, 0.03]} />
                <meshStandardMaterial color="#d9b25c" metalness={1} roughness={0.28} />
              </mesh>
            ))}
          </group>
        </group>
      </group>

      <group ref={reg("back")}>
        <mesh geometry={g.back} castShadow receiveShadow>
          <meshPhysicalMaterial attach="material-0" color={col.shell} roughness={0.26} clearcoat={0.8} clearcoatRoughness={0.09} envMapIntensity={0.8} specularIntensity={0.6} normalMap={tex.micro} normalScale={[0.04, 0.04]} />
          <meshStandardMaterial attach="material-1" color={col.inner} roughness={0.8} />
        </mesh>
        <mesh geometry={g.rib} {...podFrame} position={[...podPoint(DRIVER.x, DRIVER.y), 0]}>
          <meshStandardMaterial color={col.inner} roughness={0.8} />
        </mesh>
        <mesh geometry={g.grille} receiveShadow>
          <meshStandardMaterial
            color={col.grille}
            map={tex.map}
            normalMap={tex.normalMap}
            normalScale={[0.8, 0.8]}
            roughnessMap={tex.orm}
            metalnessMap={tex.orm}
            roughness={1}
            metalness={1}
          />
        </mesh>
        <mesh geometry={g.pill}>
          <meshPhysicalMaterial color="#121418" roughness={0.25} clearcoat={1} clearcoatRoughness={0.1} />
        </mesh>
        <group {...podFrame}>
          {[-0.075, 0.075].map((x) => (
            <mesh key={x} geometry={g.pinCap} position={[PILL.x + x, PILL.y, -(hBack(pillY) + 0.006)]}>
              <meshStandardMaterial color="#e6bf68" metalness={1} roughness={0.2} />
            </mesh>
          ))}
        </group>
      </group>

      <group ref={reg("sensor")}>
        <mesh geometry={g.bezel} castShadow>
          <meshPhysicalMaterial color={col.collar} metalness={0.8} roughness={0.28} clearcoat={0.6} clearcoatRoughness={0.15} />
        </mesh>
        <mesh geometry={g.floor} material={tex.atlasMat} />
        <mesh position={[SENSOR.x, SENSOR.y + 0.06, sensorZ - 0.004]}>
          <boxGeometry args={[0.026, 0.026, 0.008]} />
          <meshBasicMaterial color={PPG_GLOW} toneMapped={false} />
        </mesh>
        <mesh position={[SENSOR.x, SENSOR.y - 0.05, sensorZ - 0.004]}>
          <boxGeometry args={[0.075, 0.075, 0.008]} />
          <meshPhysicalMaterial color="#14161c" roughness={0.1} clearcoat={1} />
        </mesh>
        <mesh geometry={g.glass}>
          <meshPhysicalMaterial color="#0a0d14" roughness={0.04} clearcoat={1} clearcoatRoughness={0.03} transparent opacity={0.74} depthWrite={false} />
        </mesh>
      </group>

      <group ref={reg("pad")}>
        <mesh geometry={g.pad} castShadow receiveShadow>
          <meshPhysicalMaterial color={col.pad} roughness={0.6} sheen={1} sheenRoughness={0.45} sheenColor="#ffffff" normalMap={tex.micro} normalScale={[0.3, 0.3]} />
        </mesh>
      </group>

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
  { text: "Skin pad", at: [1.13, -1.36, -2.35], lift: -70 },
  { text: "Heart rate sensor", at: [1.04, -0.33, -2.0], lift: -34 },
  { text: "Bone conduction driver", at: [0.93, -0.81, -0.64], lift: 102 },
  { text: "Haptic motor", at: [1.35, -1.68, -0.06], lift: -56 },
  { text: "Bluetooth board", at: [1.3, -1.63, 0.6], lift: -104 },
  { text: "Battery", at: [0.98, -0.79, 1.33], lift: 44 },
  { text: "Front shell", at: [1.4, -1.95, 2.05], lift: -44 },
  { text: "Silicone hook, wire core", at: [-0.5, 2.45, 0], lift: 26 },
];
