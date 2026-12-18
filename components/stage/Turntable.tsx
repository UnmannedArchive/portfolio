"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { annulus } from "./geometry";
import { Guard } from "./Guard";
import { Effects } from "./Effects";
import { Studio } from "./Studio";
import { useReducedMotion } from "./useReducedMotion";
import { Drift } from "./models/Drift";
import { Hand } from "./models/Hand";
import { Molecule } from "./models/Molecule";
import { FEEDOM_TILES, Phone } from "./models/Phone";
import { Portal } from "./models/Portal";

/**
 * The home page turntable. It opens as the flat black ring from the poster,
 * tips back, and turns out to be a turntable with the work standing on it.
 */

export type TurntableControl = {
  angle: number;
  velocity: number;
  target: number;
  dragging: boolean;
  /** Where the caption starts, as a fraction of the stage height. The table stays above it. */
  captionTop: number;
};

const N = 5;
const STEP = (Math.PI * 2) / N;
const R = 3.04;
const TILT = 0.2;

const FEEDOM_SCREENS = ["/work/feedom-home.jpg"];

type Item = { id: string; scale: number; bottom: number; yaw: number; hit: [number, number, number]; hitY?: number };
const ITEMS: Item[] = [
  { id: "drift", scale: 0.66, bottom: -2.0, yaw: 0.35, hit: [3.8, 4.1, 1.4] },
  { id: "classport", scale: 0.74, bottom: -1.5, yaw: -0.28, hit: [2.6, 3.3, 1.6] },
  { id: "signspeak", scale: 0.8, bottom: -1.4, yaw: 0.25, hit: [2.4, 3.1, 1.4] },
  { id: "feedom", scale: 0.74, bottom: -1.7, yaw: -0.42, hit: [1.9, 3.6, 1.2] },
  { id: "lattice", scale: 0.8, bottom: -1.5, yaw: 0.3, hit: [3.2, 3.2, 2.0] },
];

function Model({ id, front }: { id: string; front: boolean }) {
  switch (id) {
    case "drift":
      return <Drift />;
    case "classport":
      return <Portal />;
    case "signspeak":
      return <Hand sign="yes" paused={!front} />;
    case "feedom":
      return <Phone screens={FEEDOM_SCREENS} lifts={FEEDOM_TILES} lifted={front ? 0.75 : 0} />;
    default:
      return <Molecule still={!front} />;
  }
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const span = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** Shortest signed angle to the front of the table. */
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

const CAMERA_Z = 14;
const NAV = 72;
const TALLEST = 3; // the earpiece at full size, in table units

/** Place the table so its front edge clears the caption and the tallest piece clears the nav. */
function fitTable(vw: number, vh: number, px: number, captionTop: number) {
  const floor = (1 - 2 * captionTop) * (vh / 2);
  const ceiling = (1 - (2 * NAV) / px) * (vh / 2);
  let size = vw / vh > 1 ? Math.min(0.96, vw / 8.6) : Math.min(0.9, vw / 4.6);
  for (let i = 0; i < 40; i++) {
    const rim = size * R * 1.0765;
    const depth = 1 - (rim * Math.cos(TILT)) / CAMERA_Z; // nearer things look bigger
    const y = floor * depth + rim * Math.sin(TILT) + size * 0.08 + 0.1;
    const top = y - size * R * Math.sin(TILT) + size * TALLEST;
    if (top <= ceiling * depth || size < 0.4) return { size, y };
    size *= 0.97;
  }
  return { size, y: 0 };
}

let introPlayed = false;

function Scene({
  controlRef,
  active,
  onActive,
  onPick,
  onReady,
  reduced,
}: {
  controlRef: RefObject<TurntableControl>;
  active: number;
  onActive: (i: number) => void;
  onPick: (i: number) => void;
  onReady: (played: boolean) => void;
  reduced: boolean;
}) {
  const table = useRef<THREE.Group>(null);
  const wheel = useRef<THREE.Group>(null);
  const arc = useRef<THREE.Mesh>(null);
  const floor = useRef<THREE.ShadowMaterial>(null);
  const slots = useRef<(THREE.Group | null)[]>([]);
  const spins = useRef<(THREE.Group | null)[]>([]);
  const clock = useRef(introPlayed || reduced ? 99 : 0);
  const frames = useRef(0);
  const shown = useRef(active);
  const pointer = useRef({ x: 0, y: 0 });
  const viewport = useThree((s) => s.viewport);
  const pixels = useThree((s) => s.size);

  const geo = useMemo(() => ({ ring: annulus(R, R * 0.153, 0.16, 0.035), arc: annulus(R * 0.46, R * 0.153, 0.16, 0.035, 4.25) }), []);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const c = controlRef.current;
    if (!table.current || !wheel.current) return;
    if (frames.current++ === 2) onReady(introPlayed || reduced);
    // Let the first frames (shader compile, texture upload) pass before the opening starts.
    if (frames.current > 4) clock.current += dt;
    const t = clock.current;
    if (t > 2.4) introPlayed = true;

    // Opening: hold the poster, then tip the ring back into a table.
    const k = ease(span(t, 0.75, 2.0));
    const { width: vw, height: vh } = viewport;
    const wide = vw / vh > 1;
    const poster = Math.min(0.47 * vh, 0.43 * vw) / R;
    const { size, y } = fitTable(vw, vh, pixels.height, c.captionTop);
    table.current.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, TILT, k);
    table.current.position.y = THREE.MathUtils.lerp(wide ? -0.3 * vh : 0.04 * vh, y, k);
    table.current.scale.setScalar(THREE.MathUtils.lerp(poster, size, k));
    if (floor.current) floor.current.opacity = 0.34 * span(t, 1.5, 2.2);

    // Turning: follow the pointer exactly while held, then a spring carries it to the nearest stop.
    if (!c.dragging) {
      if (reduced) {
        c.angle = THREE.MathUtils.damp(c.angle, c.target, 14, dt);
        c.velocity = 0;
      } else {
        c.velocity += ((c.target - c.angle) * 62 - c.velocity * 13.5) * dt;
        c.angle += c.velocity * dt;
      }
    }
    wheel.current.rotation.y = c.angle;
    if (arc.current) arc.current.rotation.z = (reduced ? 0.6 : -state.clock.elapsedTime * 0.4) + c.angle * 1.6;

    let best = 0;
    let bestD = 9;
    for (let i = 0; i < N; i++) {
      const off = wrap(i * STEP + c.angle);
      const d = Math.abs(off);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
      const slot = slots.current[i];
      const spin = spins.current[i];
      if (!slot || !spin) continue;
      const focus = Math.pow(Math.max(0, Math.cos(off)), 2);
      const rise = introPlayed || reduced ? 1 : 1 - Math.pow(1 - span(t, 1.45 + d * 0.18, 2.15 + d * 0.18), 4);
      const s = ITEMS[i].scale * (0.62 + 0.42 * focus) * Math.max(rise, 0.0001);
      slot.scale.setScalar(s);
      slot.position.y = 0.1 - ITEMS[i].bottom * s + focus * 0.06;
      slot.visible = rise > 0.002;
      // Cancel the table's turn, then keep part of it so side pieces still look placed on a turntable.
      const idle = reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.55 + i) * 0.2 * focus;
      const yaw = ITEMS[i].yaw + off * 0.6 + idle + pointer.current.x * 0.38 * focus;
      slot.rotation.y = -c.angle;
      spin.rotation.y = THREE.MathUtils.damp(spin.rotation.y, yaw, 7, dt);
      spin.rotation.x = THREE.MathUtils.damp(spin.rotation.x, pointer.current.y * 0.1 * focus, 6, dt);
    }
    if (best !== shown.current) {
      shown.current = best;
      onActive(best);
    }
  });

  const click = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta < 8) onPick(i);
  };

  return (
    <group ref={table} rotation={[Math.PI / 2, 0, 0]}>
      <group rotation={[-Math.PI / 2, 0, 0]}>
        <mesh geometry={geo.ring} castShadow receiveShadow>
          <meshPhysicalMaterial color="#0d0d0e" roughness={0.42} clearcoat={0.5} clearcoatRoughness={0.35} envMapIntensity={0.55} />
        </mesh>
        <mesh ref={arc} geometry={geo.arc} castShadow receiveShadow>
          <meshPhysicalMaterial color="#0d0d0e" roughness={0.42} clearcoat={0.5} clearcoatRoughness={0.35} envMapIntensity={0.55} />
        </mesh>
        <mesh position={[0, 0, -0.35]} receiveShadow>
          <planeGeometry args={[26, 26]} />
          <shadowMaterial ref={floor} color="#4a0f00" opacity={0} />
        </mesh>
      </group>
      <group ref={wheel}>
        {ITEMS.map((item, i) => (
          <group key={item.id} position={[Math.sin(i * STEP) * R, 0, Math.cos(i * STEP) * R]}>
            <group ref={(o) => void (slots.current[i] = o)} visible={false}>
              <group ref={(o) => void (spins.current[i] = o)}>
                <Model id={item.id} front={active === i} />
                <mesh
                  onClick={click(i)}
                  onPointerOver={() => void (document.body.style.cursor = "pointer")}
                  onPointerOut={() => void (document.body.style.cursor = "")}
                >
                  <boxGeometry args={item.hit} />
                  <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
                </mesh>
              </group>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}

export default function Turntable({
  controlRef,
  active,
  onActive,
  onPick,
  onReady,
}: {
  controlRef: RefObject<TurntableControl>;
  active: number;
  onActive: (i: number) => void;
  onPick: (i: number) => void;
  /** Called once the first frames are drawn; `played` means there is no opening to wait for. */
  onReady: (played: boolean) => void;
}) {
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => {
      io.disconnect();
      document.body.style.cursor = "";
    };
  }, []);

  return (
    <div ref={box} style={{ position: "absolute", inset: 0 }}>
      <Guard>
        <Canvas
          shadows="percentage"
          dpr={[1, 1.75]}
          frameloop={visible ? "always" : "never"}
          camera={{ position: [0, 0, CAMERA_Z], fov: 26 }}
          gl={{ antialias: false, alpha: true, toneMapping: THREE.NeutralToneMapping }}
          aria-hidden="true"
          style={{ touchAction: "pan-y" }}
        >
          <Suspense fallback={null}>
            <Studio />
            <Scene controlRef={controlRef} active={active} onActive={onActive} onPick={onPick} onReady={onReady} reduced={reduced} />
            <Effects />
          </Suspense>
        </Canvas>
      </Guard>
    </div>
  );
}

export const TURN_STEP = STEP;
export const TURN_COUNT = N;
