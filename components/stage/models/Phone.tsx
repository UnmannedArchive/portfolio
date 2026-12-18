"use client";

import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { roundedPlane } from "../geometry";
import { HALF, glassReflection, plate } from "./PhoneBody";
import { PhoneShell } from "./PhoneShell";

const W = 1.5;
const H = W * (2622 / 1206);
const R = 0.235;
/** The display lies under the front glass; it is drawn a hair above the glass so the two never fight. */
const SCREEN = HALF + 0.0015;

/** Full white on the display stays just under the bloom threshold, with room for the glass reflection on top. */
const DISPLAY = new THREE.Color(0.95, 0.95, 0.95);

/** A piece of the screen that can lift off the glass: x, y, w, h in screen fractions from the top left. */
export type Lift = { x: number; y: number; w: number; h: number; z: number; r?: number };

/** The four mode tiles on Feedom's home screen. */
export const FEEDOM_TILES: Lift[] = [
  { x: 0.105, y: 0.2745, w: 0.378, h: 0.2, z: 0.34 },
  { x: 0.517, y: 0.2745, w: 0.378, h: 0.2, z: 0.5 },
  { x: 0.105, y: 0.49, w: 0.378, h: 0.2, z: 0.5 },
  { x: 0.517, y: 0.49, w: 0.378, h: 0.2, z: 0.34 },
];

/** A lifted tile is a solid block of its own colours: the sides take the colours just inside its edge. */
function tileBlock(w: number, h: number, r: number, uv: [number, number, number, number]) {
  const g = plate(w, h, r, 0.03, 0.01, 6, 16);
  const p = g.attributes.position;
  const t = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = (p.getX(i) / w) * 0.84 + 0.5;
    const v = (p.getY(i) / h) * 0.84 + 0.5;
    t.setXY(i, uv[0] + u * (uv[2] - uv[0]), uv[1] + v * (uv[3] - uv[1]));
  }
  return g;
}

export function Phone({
  screens,
  index = 0,
  lifts,
  lifted = 0,
  body = "#6b6c71",
}: {
  screens: string[];
  index?: number;
  lifts?: Lift[];
  lifted?: number;
  /** Colour of the titanium; the glass back and the camera plateau are tinted from it. */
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
      screen: roundedPlane(W, H, R),
      // Dynamic Island: 126 x 37 pt on a 402 pt wide screen, 11 pt from the top.
      island: roundedPlane(W * (126 / 402), W * (37 / 402), W * (18.4 / 402)),
      lens: new THREE.CircleGeometry(0.021, 32),
      tiles: (lifts ?? []).map((l) => {
        const uv: [number, number, number, number] = [l.x, 1 - l.y - l.h, l.x + l.w, 1 - l.y];
        return {
          face: roundedPlane(W * l.w, H * l.h, l.r ?? 0.075, uv),
          slot: roundedPlane(W * l.w, H * l.h, l.r ?? 0.075),
          back: tileBlock(W * l.w, H * l.h, l.r ?? 0.075, uv),
          pos: [(l.x + l.w / 2 - 0.5) * W, (0.5 - l.y - l.h / 2) * H] as const,
          z: l.z,
        };
      }),
    }),
    [lifts],
  );
  const glass = useMemo(() => glassReflection(0.07), []);
  useEffect(() => () => glass.dispose(), [glass]);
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
      t.position.z = SCREEN + 0.012 + amount.current * g.tiles[i].z;
      t.visible = amount.current > 0.02;
      const slot = slots.current[i];
      if (slot) slot.opacity = landed ? 0 : Math.min(1, amount.current * 4);
    });
  });

  const islandY = H / 2 - W * ((11 + 18.5) / 402);
  return (
    <group>
      <PhoneShell body={body} />

      {/* the display: lit, so unaffected by the room's light */}
      {maps.map((m, i) => (
        <mesh key={screens[i]} geometry={g.screen} position={[0, 0, SCREEN + i * 0.0006]} renderOrder={i}>
          <meshBasicMaterial
            ref={(o) => void (fades.current[i] = o)}
            map={m}
            color={DISPLAY}
            transparent={i > 0}
            opacity={i === 0 ? 1 : 0}
            toneMapped={false}
          />
        </mesh>
      ))}
      <mesh geometry={g.island} position={[0, islandY, SCREEN + 0.0035]}>
        <meshBasicMaterial color="#000000" />
      </mesh>
      <mesh geometry={g.lens} position={[W * (40 / 402), islandY, SCREEN + 0.004]}>
        <meshBasicMaterial color="#0b0e16" />
      </mesh>
      {g.tiles.map((t, i) => (
        <mesh key={i} geometry={t.slot} position={[t.pos[0], t.pos[1], SCREEN + 0.0045]} renderOrder={20}>
          <meshBasicMaterial ref={(o) => void (slots.current[i] = o)} color="#d5d9ee" transparent opacity={0} toneMapped={false} />
        </mesh>
      ))}
      {/* the front glass over the display: reflection only, added on top, so the picture underneath is never greyed */}
      <mesh geometry={g.screen} material={glass} position={[0, 0, SCREEN + 0.006]} renderOrder={30} />

      {g.tiles.map((t, i) => (
        <group key={i} ref={(o) => void (tiles.current[i] = o)} position={[t.pos[0], t.pos[1], SCREEN + 0.012]} visible={false}>
          <mesh geometry={t.back} castShadow>
            <meshStandardMaterial map={maps[0]} emissiveMap={maps[0]} emissive="#ffffff" emissiveIntensity={0.35} roughness={0.32} />
          </mesh>
          <mesh geometry={t.face} position={[0, 0, 0.0158]}>
            <meshBasicMaterial map={maps[0]} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
