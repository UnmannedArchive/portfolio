"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Float,
  Lightformer,
  RoundedBox,
  useTexture,
} from "@react-three/drei";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";

const PANELS = [
  { src: "/coursework/theranos.jpg", pos: [1.15, 1.05, -1.6], rot: [0.05, -0.42, 0.05], w: 3.1, speed: 1.1 },
  { src: "/reharvest/hero.jpg", pos: [-0.35, 0.05, -0.7], rot: [0.02, -0.36, 0.03], w: 3.0, speed: 1.4 },
  { src: "/coursework/forest-cave.jpg", pos: [-1.35, -1.05, 0.2], rot: [-0.02, -0.3, 0.02], w: 2.9, speed: 1.7 },
] as const;

function Panel({
  src,
  w,
  position,
  rotation,
  speed,
}: {
  src: string;
  w: number;
  position: readonly number[];
  rotation: readonly number[];
  speed: number;
}) {
  const tex = useTexture(src);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const h = (w * 9) / 16;
  const bar = 0.16;
  return (
    <Float speed={speed} rotationIntensity={0.15} floatIntensity={0.35}>
      <group
        position={position as [number, number, number]}
        rotation={rotation as [number, number, number]}
      >
        {/* device body with real thickness */}
        <RoundedBox args={[w + 0.08, h + bar + 0.08, 0.09]} radius={0.06} smoothness={4} castShadow>
          <meshPhysicalMaterial color="#d9dee4" metalness={1} roughness={0.18} clearcoat={1} clearcoatRoughness={0.08} />
        </RoundedBox>
        {/* window bar */}
        <mesh position={[0, h / 2, 0.047]}>
          <planeGeometry args={[w, bar]} />
          <meshBasicMaterial color="#e3e7ec" />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[-w / 2 + 0.12 + i * 0.09, h / 2, 0.049]}>
            <circleGeometry args={[0.025, 16]} />
            <meshBasicMaterial color="#aeb6c0" />
          </mesh>
        ))}
        {/* screen */}
        <mesh position={[0, -bar / 2, 0.048]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      </group>
    </Float>
  );
}

/** The Drift bone-conduction earpiece (PRIN 520), modelled from its renders:
 *  a curled hook over the ear that runs down into a flat pod. */
function Earpiece() {
  const ref = useRef<THREE.Group>(null);
  const { hook, pod } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        [-0.55, 0.38, 0.05], // curled tip
        [-0.72, 0.62, 0.0],
        [-0.5, 0.98, -0.05],
        [-0.05, 1.12, -0.08],
        [0.32, 0.95, -0.05],
        [0.42, 0.55, 0.0],
        [0.36, 0.1, 0.04],
        [0.3, -0.25, 0.06],
      ].map((p) => new THREE.Vector3(...(p as [number, number, number]))),
      false,
      "catmullrom",
      0.5,
    );
    const hookGeo = new THREE.TubeGeometry(curve, 160, 0.085, 28, false);
    const podGeo = new THREE.CapsuleGeometry(0.2, 0.55, 12, 32);
    podGeo.scale(1, 1, 0.42);
    return { hook: hookGeo, pod: podGeo };
  }, []);

  const pointer = useThree((s) => s.pointer);
  useFrame((state, dt) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const targetY = -0.5 + Math.sin(t * 0.35) * 0.5 + pointer.x * 0.6;
    const targetX = 0.1 - pointer.y * 0.25;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, targetY, 3, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, targetX, 3, dt);
  });

  return (
    <Float speed={1.6} rotationIntensity={0.25} floatIntensity={0.6}>
      <group ref={ref} position={[1.35, -0.45, 1.7]} rotation={[0.1, -0.5, -0.22]} scale={0.95}>
        <mesh geometry={hook} castShadow>
          <meshPhysicalMaterial color="#e6eaef" metalness={1} roughness={0.08} clearcoat={1} clearcoatRoughness={0.04} />
        </mesh>
        {/* rounded cap on the curled tip */}
        <mesh position={[-0.55, 0.38, 0.05]} castShadow>
          <sphereGeometry args={[0.1, 24, 24]} />
          <meshPhysicalMaterial color="#e6eaef" metalness={1} roughness={0.08} clearcoat={1} />
        </mesh>
        <mesh geometry={pod} position={[0.24, -0.62, 0.08]} rotation={[0, 0, 0.18]} castShadow>
          <meshPhysicalMaterial color="#cfd6de" metalness={1} roughness={0.14} clearcoat={1} clearcoatRoughness={0.06} />
        </mesh>
      </group>
    </Float>
  );
}

function Rig({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const pointer = useThree((s) => s.pointer);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, pointer.x * 0.18, 2.5, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -pointer.y * 0.1, 2.5, dt);
  });
  return <group ref={ref}>{children}</group>;
}

export default function HeroScene() {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 0, 9], fov: 34 }}
      gl={{ antialias: true, alpha: true }}
      style={{ background: "transparent" }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 6, 5]} intensity={1.4} castShadow shadow-mapSize={[1024, 1024]} />
      <Suspense fallback={null}>
        <Rig>
          {PANELS.map((p) => (
            <Panel key={p.src} src={p.src} w={p.w} position={p.pos} rotation={p.rot} speed={p.speed} />
          ))}
          <Earpiece />
        </Rig>
        <ContactShadows position={[0, -2.35, 0]} opacity={0.35} scale={12} blur={2.6} far={4} color="#1c2733" />
        {/* Studio lighting built locally, so no HDR file is downloaded */}
        <Environment resolution={256}>
          <color attach="background" args={["#9aa5b1"]} />
          <Lightformer intensity={3} position={[0, 4, 3]} scale={[8, 2, 1]} />
          <Lightformer intensity={2} position={[-5, 1, 2]} scale={[3, 6, 1]} />
          <Lightformer intensity={1.4} color="#cfe0ff" position={[5, -1, 2]} scale={[3, 4, 1]} />
          <Lightformer intensity={0.6} position={[0, -4, 1]} scale={[10, 1, 1]} />
          <Lightformer intensity={0} color="#2a323c" position={[0, 0, -6]} scale={[12, 12, 1]} />
        </Environment>
      </Suspense>
    </Canvas>
  );
}
