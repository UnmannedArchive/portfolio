"use client";

import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { roundedPlane, roundedRect, slab } from "../geometry";

const W = 1.5;
const H = W * (2622 / 1206);
const R = 0.235;

/** A piece of the screen that can lift off the glass: x, y, w, h in screen fractions from the top left. */
export type Lift = { x: number; y: number; w: number; h: number; z: number; r?: number };

/** The four mode tiles on Feedom's home screen. */
export const FEEDOM_TILES: Lift[] = [
  { x: 0.105, y: 0.2745, w: 0.378, h: 0.2, z: 0.34 },
  { x: 0.517, y: 0.2745, w: 0.378, h: 0.2, z: 0.5 },
  { x: 0.105, y: 0.49, w: 0.378, h: 0.2, z: 0.5 },
  { x: 0.517, y: 0.49, w: 0.378, h: 0.2, z: 0.34 },
];

export function Phone({
  screens,
  index = 0,
  lifts,
  lifted = 0,
  body = "#1b1d22",
}: {
  screens: string[];
  index?: number;
  lifts?: Lift[];
  lifted?: number;
  body?: string;
}) {
  const tex = useTexture(screens);
  const maps = useMemo(
    () =>
      tex.map((t) => {
        const c = t.clone();
        c.colorSpace = THREE.SRGBColorSpace;
        c.anisotropy = 8;
        c.needsUpdate = true;
        return c;
      }),
    [tex],
  );
  const g = useMemo(
    () => ({
      frame: slab(roundedRect(W + 0.12, H + 0.12, R + 0.06), 0.17, 0.05),
      bezel: roundedPlane(W + 0.055, H + 0.055, R + 0.028),
      screen: roundedPlane(W, H, R),
      plateau: slab(roundedRect(0.82, 0.82, 0.22), 0.07, 0.025),
      tiles: (lifts ?? []).map((l) => ({
        face: roundedPlane(W * l.w, H * l.h, l.r ?? 0.075, [l.x, 1 - l.y - l.h, l.x + l.w, 1 - l.y]),
        slot: roundedPlane(W * l.w, H * l.h, l.r ?? 0.075),
        back: slab(roundedRect(W * l.w, H * l.h, l.r ?? 0.075), 0.03, 0.01),
        pos: [(l.x + l.w / 2 - 0.5) * W, (0.5 - l.y - l.h / 2) * H] as const,
        z: l.z,
      })),
    }),
    [lifts],
  );
  const fades = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const tiles = useRef<(THREE.Group | null)[]>([]);
  const slots = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const amount = useRef(lifted);

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    // One thing at a time: the tiles land before the next screen fades in, and only lift once it has gone.
    const landed = amount.current < 0.02;
    let covered = false;
    maps.forEach((_, i) => {
      const m = fades.current[i];
      if (!m || i === 0) return;
      m.opacity = THREE.MathUtils.damp(m.opacity, i === index && landed ? 1 : 0, 11, d);
      if (m.opacity > 0.05) covered = true;
    });
    const up = index === 0 && !covered;
    amount.current = THREE.MathUtils.damp(amount.current, up ? lifted : 0, up ? 6 : 15, d);
    tiles.current.forEach((t, i) => {
      if (!t) return;
      t.position.z = 0.1 + amount.current * g.tiles[i].z;
      t.visible = amount.current > 0.02;
      const slot = slots.current[i];
      if (slot) slot.opacity = landed ? 0 : Math.min(1, amount.current * 4);
    });
  });

  return (
    <group>
      {g.tiles.map((t, i) => (
        <mesh key={i} geometry={t.slot} position={[t.pos[0], t.pos[1], 0.0925]} renderOrder={20}>
          <meshBasicMaterial ref={(o) => void (slots.current[i] = o)} color="#d5d9ee" transparent opacity={0} toneMapped={false} />
        </mesh>
      ))}
      <mesh geometry={g.frame} castShadow>
        <meshPhysicalMaterial color={body} metalness={0.85} roughness={0.32} clearcoat={0.4} />
      </mesh>
      <mesh geometry={g.bezel} position={[0, 0, 0.0865]}>
        <meshPhysicalMaterial color="#050506" roughness={0.12} clearcoat={1} />
      </mesh>
      {maps.map((m, i) => (
        <mesh key={screens[i]} geometry={g.screen} position={[0, 0, 0.088 + i * 0.0006]} renderOrder={i}>
          <meshBasicMaterial
            ref={(o) => void (fades.current[i] = o)}
            map={m}
            transparent={i > 0}
            opacity={i === 0 ? 1 : 0}
            toneMapped={false}
          />
        </mesh>
      ))}
      {g.tiles.map((t, i) => (
        <group key={i} ref={(o) => void (tiles.current[i] = o)} position={[t.pos[0], t.pos[1], 0.1]} visible={false}>
          <mesh geometry={t.back} castShadow>
            <meshStandardMaterial color="#f3f3f8" roughness={0.5} />
          </mesh>
          <mesh geometry={t.face} position={[0, 0, 0.0158]}>
            <meshBasicMaterial map={maps[0]} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* buttons */}
      {(
        [
          [1, 0.5, 0.42],
          [-1, 0.62, 0.22],
          [-1, 0.3, 0.22],
        ] as const
      ).map(([side, y, h]) => (
        <mesh key={`${side}${y}`} position={[side * (W / 2 + 0.062), y, 0]}>
          <boxGeometry args={[0.02, h, 0.05]} />
          <meshStandardMaterial color={body} metalness={0.9} roughness={0.3} />
        </mesh>
      ))}

      {/* back: camera plateau */}
      <group position={[0.36, H / 2 - 0.45, -0.1]}>
        <mesh geometry={g.plateau}>
          <meshPhysicalMaterial color={body} metalness={0.5} roughness={0.25} clearcoat={1} />
        </mesh>
        {(
          [
            [0.18, 0.18],
            [0.18, -0.18],
            [-0.17, 0],
          ] as const
        ).map(([x, y]) => (
          <group key={`${x}${y}`} position={[x, y, -0.05]} rotation={[-Math.PI / 2, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[0.145, 0.145, 0.05, 40]} />
              <meshStandardMaterial color="#3a3d45" metalness={1} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.027, 0]}>
              <cylinderGeometry args={[0.11, 0.11, 0.01, 40]} />
              <meshPhysicalMaterial color="#05060a" roughness={0.05} clearcoat={1} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
