"use client";

import { Environment, Lightformer } from "@react-three/drei";

/** Soft product-photo lighting, built locally so no HDR file is downloaded. */
export function Studio({ shadowSize = 1024 }: { shadowSize?: number }) {
  return (
    <>
      <directionalLight
        position={[-4, 9, 6]}
        intensity={2.1}
        color="#fff6ec"
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-normalBias={0.03}
        shadow-radius={5}
      />
      <directionalLight position={[6, 2, -4]} intensity={1.1} color="#ffd2bf" />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#6b5650"]} />
        <Lightformer intensity={4.2} position={[0, 6, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[9, 5, 1]} />
        <Lightformer intensity={2.6} position={[-6, 1.5, 3]} rotation={[0, Math.PI / 2.6, 0]} scale={[3, 7, 1]} />
        <Lightformer intensity={1.8} color="#dff3ff" position={[6, 1, 3]} rotation={[0, -Math.PI / 2.4, 0]} scale={[1.6, 6, 1]} />
        <Lightformer intensity={0.75} color="#ff6a35" position={[0, -5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[12, 12, 1]} />
        <Lightformer intensity={0.9} color="#ffd9c7" position={[0, 1, 8]} scale={[10, 3, 1]} />
      </Environment>
    </>
  );
}
