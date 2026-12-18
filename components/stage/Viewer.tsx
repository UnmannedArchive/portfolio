"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { annulus } from "./geometry";
import { Guard } from "./Guard";
import { Effects } from "./Effects";
import { Studio } from "./Studio";
import { useReducedMotion } from "./useReducedMotion";

/** One product on its own stand. Drag to turn it; let go and it keeps a little of your spin. */

type Grip = { yaw: number; pitch: number; vy: number; vp: number; held: boolean; touched: boolean };

function Rig({
  children,
  gripRef,
  yaw,
  bottom,
  scale,
  onFloor,
  reduced,
}: {
  children: ReactNode;
  gripRef: React.RefObject<Grip>;
  yaw: number;
  bottom: number;
  scale: number;
  onFloor: boolean;
  reduced: boolean;
}) {
  const spin = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const arc = useRef<THREE.Mesh>(null);
  const base = useRef(yaw);
  const viewport = useThree((s) => s.viewport);
  const geo = useMemo(() => ({ ring: annulus(1.75, 0.27, 0.14, 0.03), arc: annulus(0.8, 0.27, 0.14, 0.03, 4.25) }), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const g = gripRef.current;
    if (!spin.current || !root.current) return;
    if (!g.held) {
      g.yaw += g.vy * dt;
      g.vy = reduced ? 0 : THREE.MathUtils.damp(g.vy, 0, 2.6, dt);
      g.pitch = THREE.MathUtils.damp(g.pitch, 0, 2.2, dt);
    }
    base.current = THREE.MathUtils.damp(base.current, yaw, 4, dt);
    const idle = g.touched || reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.5) * 0.28;
    spin.current.rotation.y = base.current + g.yaw + idle;
    spin.current.rotation.x = g.pitch;
    if (arc.current) arc.current.rotation.z = -g.yaw + (reduced ? 0.6 : -state.clock.elapsedTime * 0.35);
    const fit = Math.min(1, viewport.width / 4.7);
    root.current.scale.setScalar(fit);
  });

  return (
    <group ref={root}>
      <group rotation={[0.26, 0, 0]}>
        <group position={[0, -1.72, 0]}>
          <group rotation={[-Math.PI / 2, 0, 0]}>
            <mesh geometry={geo.ring} castShadow receiveShadow>
              <meshPhysicalMaterial color="#0d0d0e" roughness={0.42} clearcoat={0.5} clearcoatRoughness={0.35} envMapIntensity={0.55} />
            </mesh>
            <mesh ref={arc} geometry={geo.arc} castShadow receiveShadow>
              <meshPhysicalMaterial color="#0d0d0e" roughness={0.42} clearcoat={0.5} clearcoatRoughness={0.35} envMapIntensity={0.55} />
            </mesh>
            <mesh position={[0, 0, -0.25]} receiveShadow>
              <planeGeometry args={[22, 22]} />
              <shadowMaterial color="#4a0f00" opacity={0.32} />
            </mesh>
          </group>
          <group position={[0, (onFloor ? -0.2 : 0.09) - bottom * scale, 0]}>
            <group ref={spin} scale={scale}>
              {children}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

export default function Viewer({
  children,
  label,
  yaw = 0,
  bottom,
  scale = 1,
  onFloor = false,
}: {
  children: ReactNode;
  label: string;
  yaw?: number;
  bottom: number;
  scale?: number;
  /** Narrow objects stand inside the arc instead of resting on it. */
  onFloor?: boolean;
}) {
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [held, setHeld] = useState(false);
  const grip = useRef<Grip>({ yaw: 0, pitch: 0, vy: 0, vp: 0, held: false, touched: false });
  const last = useRef({ x: 0, y: 0, t: 0 });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const nudge = (dir: number) => {
    const g = grip.current;
    g.touched = true;
    if (reduced) g.yaw += dir * 0.4;
    else g.vy = dir * 1.6;
  };

  const release = () => {
    grip.current.held = false;
    if (performance.now() - last.current.t > 90) grip.current.vy = 0;
    setHeld(false);
  };

  return (
    <div
      ref={box}
      role="group"
      aria-label={`${label}. Drag, or use the left and right arrow keys, to turn it.`}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          nudge(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        last.current = { x: e.clientX, y: e.clientY, t: performance.now() };
        Object.assign(grip.current, { held: true, touched: true, vy: 0 });
        setHeld(true);
      }}
      onPointerMove={(e) => {
        const g = grip.current;
        if (!g.held) return;
        const now = performance.now();
        const dx = e.clientX - last.current.x;
        const dy = e.clientY - last.current.y;
        g.yaw += dx * 0.0085;
        g.pitch = THREE.MathUtils.clamp(g.pitch + dy * 0.005, -0.6, 0.7);
        const dt = Math.max((now - last.current.t) / 1000, 0.004);
        g.vy = THREE.MathUtils.clamp(g.vy * 0.6 + ((dx * 0.0085) / dt) * 0.4, -9, 9);
        last.current = { x: e.clientX, y: e.clientY, t: now };
      }}
      onPointerUp={release}
      onPointerCancel={release}
      style={{ position: "absolute", inset: 0, cursor: held ? "grabbing" : "grab", touchAction: "pan-y", userSelect: "none" }}
    >
      <Guard>
        <Canvas
          shadows="percentage"
          dpr={[1, 2]}
          frameloop={visible ? "always" : "never"}
          camera={{ position: [0, 0, 14], fov: 26 }}
          gl={{ antialias: false, alpha: true, toneMapping: THREE.NeutralToneMapping }}
          style={{ pointerEvents: "none" }}
        >
          <Suspense fallback={null}>
            <Studio shadowSize={2048} />
            <Rig gripRef={grip} yaw={yaw} bottom={bottom} scale={scale} onFloor={onFloor} reduced={reduced}>
              {children}
            </Rig>
            <Effects />
          </Suspense>
        </Canvas>
      </Guard>
    </div>
  );
}
