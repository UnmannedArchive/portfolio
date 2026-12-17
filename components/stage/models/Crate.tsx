"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { sweepTube } from "../geometry";

/** ReHarvest in one object: a produce crate whose waste (0) turns into compost with something growing in it (1). */

const W = 2.5;
const D = 1.7;
const H = 1.02;

type Fruit = { p: [number, number, number]; r: number; c: string; squash?: number; stem?: string };
const FRUIT: Fruit[] = [
  { p: [-0.78, 0.1, 0.4], r: 0.36, c: "#f28a1e" },
  { p: [-0.05, 0.12, 0.45], r: 0.34, c: "#d6301f", squash: 0.84, stem: "#3f7a36" },
  { p: [0.68, 0.1, 0.42], r: 0.37, c: "#f5a52a" },
  { p: [-0.5, 0.14, -0.28], r: 0.38, c: "#8fb83a", squash: 1.05, stem: "#5a4326" },
  { p: [0.28, 0.16, -0.3], r: 0.37, c: "#c9281b", squash: 0.86, stem: "#3f7a36" },
  { p: [0.92, 0.12, -0.32], r: 0.33, c: "#7fae35", squash: 1.06, stem: "#5a4326" },
  { p: [-0.88, 0.1, -0.46], r: 0.28, c: "#c9281b", squash: 0.84, stem: "#3f7a36" },
  { p: [-0.3, 0.56, 0.08], r: 0.36, c: "#4b2468", squash: 1.04, stem: "#3f7a36" },
  { p: [0.44, 0.55, 0.1], r: 0.32, c: "#f3d13b", squash: 1.1 },
];

export function Crate({ grown = 0 }: { grown?: number }) {
  const g = useMemo(() => {
    // Loose soil: a disc displaced into a soft, bumpy mound.
    const soil = new THREE.PlaneGeometry(W - 0.16, D - 0.16, 56, 40);
    soil.rotateX(-Math.PI / 2);
    const p = soil.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const edge = (1 - (x / (W / 2)) ** 2) * (1 - (z / (D / 2)) ** 2);
      const bump = Math.sin(x * 13 + z * 5) * Math.cos(z * 17 - x * 3) * 0.022 + Math.sin(x * 31) * Math.sin(z * 37) * 0.016;
      p.setY(i, Math.sqrt(Math.max(edge, 0)) * 0.3 + bump);
    }
    soil.computeVertexNormals();
    const leaf = new THREE.PlaneGeometry(0.34, 0.62, 8, 14);
    const l = leaf.attributes.position;
    for (let i = 0; i < l.count; i++) {
      const v = THREE.MathUtils.clamp(l.getY(i) / 0.62 + 0.5, 0, 1);
      const x = l.getX(i) * Math.sin(Math.PI * Math.pow(v, 0.7)) * 1.2;
      l.setXYZ(i, x, v * 0.62, Math.abs(x) * 0.35 - v * v * 0.2);
    }
    leaf.computeVertexNormals();
    const stem = sweepTube(
      new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, 0.35, 0), new THREE.Vector3(-0.02, 0.7, 0), new THREE.Vector3(0.02, 1.0, 0)]),
      (t) => 0.045 - t * 0.02,
      { segments: 24, sides: 12 },
    );
    return { soil, leaf, stem };
  }, []);

  const fruit = useRef<(THREE.Group | null)[]>([]);
  const soil = useRef<THREE.Mesh>(null);
  const fill = useRef<THREE.Mesh>(null);
  const sprout = useRef<THREE.Group>(null);
  const amount = useRef(grown);
  useFrame((state, dt) => {
    amount.current = THREE.MathUtils.damp(amount.current, grown, 3.2, Math.min(dt, 0.05));
    const a = amount.current;
    fruit.current.forEach((f, i) => {
      if (!f) return;
      // Each piece sinks and shrinks into the soil in turn.
      const k = THREE.MathUtils.smoothstep(a, i * 0.05, i * 0.05 + 0.45);
      f.scale.setScalar(Math.max(1 - k, 0.001));
      f.position.y = FRUIT[i].p[1] - k * 0.3;
      f.visible = k < 0.995;
    });
    const level = THREE.MathUtils.lerp(-0.42, 0.22, THREE.MathUtils.smoothstep(a, 0.05, 0.7));
    if (soil.current) soil.current.position.y = level;
    if (fill.current) {
      const depth = level + H / 2;
      fill.current.scale.y = depth;
      fill.current.position.y = -H / 2 + depth / 2;
    }
    const s = THREE.MathUtils.smoothstep(a, 0.55, 1);
    if (sprout.current) {
      sprout.current.scale.setScalar(Math.max(s, 0.001));
      sprout.current.visible = s > 0.004;
      sprout.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.1) * 0.03;
    }
  });

  const wood = ["#f0e2c8", "#e6d5b6", "#f4e9d4"];
  const slat = (key: string, pos: [number, number, number], size: [number, number, number], n: number) => (
    <RoundedBox key={key} args={size} radius={0.022} smoothness={3} position={pos} castShadow receiveShadow>
      <meshStandardMaterial color={wood[n % 3]} roughness={0.72} />
    </RoundedBox>
  );
  const rows = [0, 1, 2];

  return (
    <group position={[0, -0.15, 0]} scale={1.02}>
      {rows.flatMap((r) => {
        const y = -H / 2 + 0.15 + r * 0.35;
        return [
          slat(`f${r}`, [0, y, D / 2], [W, 0.28, 0.07], r),
          slat(`b${r}`, [0, y, -D / 2], [W, 0.28, 0.07], r + 1),
          slat(`l${r}`, [-W / 2 + 0.02, y, 0], [0.07, 0.28, D - 0.08], r + 2),
          slat(`r${r}`, [W / 2 - 0.02, y, 0], [0.07, 0.28, D - 0.08], r),
        ];
      })}
      {([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([x, z]) =>
        slat(`p${x}${z}`, [x * (W / 2 - 0.12), 0.0, z * (D / 2 - 0.1)], [0.13, H + 0.12, 0.13], 1),
      )}
      {slat("floor", [0, -H / 2, 0], [W - 0.1, 0.06, D - 0.1], 2)}

      {FRUIT.map((f, i) => (
        <group key={i} ref={(o) => void (fruit.current[i] = o)} position={f.p} rotation={[i * 0.7, i * 1.3, i * 0.35]}>
          <mesh scale={[1, f.squash ?? 1, 1]} castShadow receiveShadow>
            <sphereGeometry args={[f.r, 36, 26]} />
            <meshPhysicalMaterial color={f.c} roughness={f.squash ? 0.28 : 0.55} clearcoat={f.squash ? 0.6 : 0.15} clearcoatRoughness={0.35} />
          </mesh>
          {f.stem && (
            <mesh position={[0, f.r * (f.squash ?? 1), 0]}>
              <cylinderGeometry args={[0.018, 0.026, 0.12, 10]} />
              <meshStandardMaterial color={f.stem} roughness={0.9} />
            </mesh>
          )}
        </group>
      ))}

      <mesh ref={soil} geometry={g.soil} position={[0, -0.4, 0]} receiveShadow>
        <meshStandardMaterial color="#3a2417" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={fill}>
        <boxGeometry args={[W - 0.16, 1, D - 0.16]} />
        <meshStandardMaterial color="#2f1c12" roughness={1} />
      </mesh>
      <group ref={sprout} position={[0, 0.48, 0]}>
        <mesh geometry={g.stem} castShadow>
          <meshStandardMaterial color="#5fa347" roughness={0.6} />
        </mesh>
        {(
          [
            [0.42, 0.2, 0.75],
            [0.55, 3.2, 0.8],
            [0.8, 1.6, 0.72],
            [0.92, 4.7, 0.7],
            [1.0, 0.4, 0.62],
            [1.0, 2.8, 0.6],
          ] as const
        ).map(([y, r, s]) => (
          <group key={`${y}${r}`} position={[0, y, 0]} rotation={[0, r, 0]}>
            <mesh geometry={g.leaf} rotation={[0.85, 0, 0]} scale={s} castShadow>
              <meshStandardMaterial color={y > 0.9 ? "#8fd05a" : "#6fb84a"} roughness={0.45} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
