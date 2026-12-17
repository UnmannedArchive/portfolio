"use client";

import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { sweepTube } from "../geometry";

/**
 * Classport's portal: you look through an oval doorway into the cave. The cave
 * is a real recess with the app's own capture at the back and glow-worm threads
 * hanging at different depths, so it shifts as you move. `open` 0 shuts it.
 */

const RX = 1.02;
const RY = 1.42;
const DEPTH = 0.72;

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

function ellipseShape(k = 1) {
  const s = new THREE.Shape();
  s.absellipse(0, 0, RX * k, RY * k, 0, Math.PI * 2, false, 0);
  return s;
}

export function Portal({ open = 1 }: { open?: number }) {
  const base = useTexture("/work/classport-up.jpg");
  const map = useMemo(() => {
    const t = base.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [base]);

  const g = useMemo(() => {
    const back = new THREE.ShapeGeometry(ellipseShape(1), 72);
    const p = back.attributes.position;
    const uv = back.attributes.uv;
    const aspect = 1600 / 900;
    for (let i = 0; i < p.count; i++) {
      const v = p.getY(i) / (RY * 2) + 0.5;
      const u = 0.5 + p.getX(i) / (RY * 2 * aspect);
      uv.setXY(i, u, v);
    }
    const rim = new THREE.EllipseCurve(0, 0, RX, RY, 0, Math.PI * 2).getPoints(120);
    const wall = new THREE.BufferGeometry();
    const pos: number[] = [];
    const idx: number[] = [];
    rim.forEach((v) => pos.push(v.x, v.y, 0, v.x, v.y, -DEPTH));
    for (let i = 0; i < rim.length - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    wall.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    wall.setIndex(idx);
    wall.computeVertexNormals();

    const rimCurve = new THREE.CatmullRomCurve3(
      rim.slice(0, -1).map((v) => new THREE.Vector3(v.x, v.y, 0)),
      true,
    );
    const r = seeded(11);
    const threads: { x: number; z: number; top: number; len: number; phase: number }[] = [];
    for (let i = 0; i < 26; i++) {
      const x = (r() * 2 - 1) * RX * 0.8;
      const top = RY * Math.sqrt(1 - (x / RX) ** 2) * 0.93;
      threads.push({ x, z: -0.1 - r() * (DEPTH - 0.2), top, len: 0.35 + r() * 1.0, phase: r() * 6.28 });
    }
    const beads: { x: number; y: number; z: number; s: number }[] = [];
    threads.forEach((t) => {
      for (let d = 0; d < t.len; d += 0.075) beads.push({ x: t.x, y: t.top - d, z: t.z, s: 0.6 + r() * 0.6 });
    });
    const leaf = new THREE.PlaneGeometry(0.2, 0.62, 8, 14);
    const lp = leaf.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const v = THREE.MathUtils.clamp(lp.getY(i) / 0.62 + 0.5, 0, 1);
      const w = Math.sin(Math.PI * Math.pow(v, 0.75)) * 1.15;
      const x = lp.getX(i) * w;
      lp.setXYZ(i, x, v * 0.62, Math.abs(x) * 0.5 - v * v * 0.28);
    }
    leaf.computeVertexNormals();
    return {
      back,
      wall,
      hull: new THREE.ShapeGeometry(ellipseShape(1.02), 72),
      rim: new THREE.TubeGeometry(rimCurve, 160, 0.05, 16, true),
      halo: new THREE.TubeGeometry(rimCurve, 160, 0.085, 16, true),
      threads,
      beads,
      leaf,
      pot: new THREE.LatheGeometry(
        [
          [0, 0], [0.2, 0], [0.22, 0.02], [0.3, 0.36], [0.35, 0.36], [0.36, 0.38], [0.36, 0.47], [0.34, 0.48], [0.29, 0.48], [0.27, 0.4], [0, 0.4],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
        48,
      ),
      stem: sweepTube(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.02, 0.12, 0), new THREE.Vector3(0, 0.25, 0)]), () => 0.02, {
        segments: 12,
        sides: 8,
      }),
    };
  }, []);

  const beads = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.011, 8, 6),
      new THREE.MeshBasicMaterial({ color: "#a9ecff", toneMapped: false }),
      g.beads.length,
    );
    const t = new THREE.Matrix4();
    g.beads.forEach((b, i) => m.setMatrixAt(i, t.makeScale(b.s, b.s, b.s).setPosition(b.x, b.y, b.z)));
    m.frustumCulled = false;
    return m;
  }, [g]);

  const door = useRef<THREE.Group>(null);
  const worms = useRef<(THREE.Mesh | null)[]>([]);
  const amount = useRef(open);
  useFrame((state, dt) => {
    amount.current = THREE.MathUtils.damp(amount.current, open, 4.5, Math.min(dt, 0.05));
    const o = Math.max(amount.current, 0.001);
    door.current?.scale.set(o, o, o);
    if (door.current) door.current.visible = o > 0.01;
    const t = state.clock.elapsedTime;
    worms.current.forEach((w, i) => w?.scale.setScalar(0.8 + 0.35 * Math.sin(t * 1.4 + g.threads[i].phase)));
  });

  return (
    <group>
      <group ref={door} position={[0, 0.12, 0]}>
        <mesh geometry={g.back} position={[0, 0, -DEPTH]}>
          <meshBasicMaterial map={map} toneMapped={false} color="#dfe9f2" />
        </mesh>
        <mesh geometry={g.wall}>
          <meshStandardMaterial color="#141b22" roughness={0.95} side={THREE.DoubleSide} envMapIntensity={0.25} />
        </mesh>
        <mesh geometry={g.hull} position={[0, 0, -DEPTH - 0.01]} rotation={[0, Math.PI, 0]} castShadow>
          <meshStandardMaterial color="#12161b" roughness={0.7} />
        </mesh>
        <primitive object={beads} />
        {g.threads.map((t, i) => (
          <mesh key={i} ref={(o) => void (worms.current[i] = o)} position={[t.x, t.top - t.len, t.z]}>
            <sphereGeometry args={[0.026, 12, 10]} />
            <meshBasicMaterial color="#7fe6ff" toneMapped={false} />
          </mesh>
        ))}
        <mesh geometry={g.rim} castShadow>
          <meshBasicMaterial color="#a6f0ff" toneMapped={false} />
        </mesh>
        <mesh geometry={g.halo}>
          <meshBasicMaterial color="#5fd6f2" transparent opacity={0.28} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      {/* the classroom plant the portal grows from */}
      <group position={[0.72, -1.5, 0.55]} scale={0.95}>
        <mesh geometry={g.pot} castShadow>
          <meshStandardMaterial color="#8a3f22" roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.41, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.275, 32]} />
          <meshStandardMaterial color="#2b1a12" roughness={1} />
        </mesh>
        <group position={[0, 0.4, 0]}>
          <mesh geometry={g.stem}>
            <meshStandardMaterial color="#3d7a4b" />
          </mesh>
          {Array.from({ length: 8 }, (_, i) => (
            <group key={i} rotation={[0, (i / 8) * Math.PI * 2 + (i % 2) * 0.3, 0]}>
              <mesh geometry={g.leaf} rotation={[0.5 + (i % 3) * 0.2, 0, 0]} scale={0.85 + (i % 3) * 0.16} castShadow>
                <meshStandardMaterial color={i % 2 ? "#2f7d4f" : "#3d9460"} roughness={0.5} side={THREE.DoubleSide} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
