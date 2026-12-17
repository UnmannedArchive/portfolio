"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import signs from "@/lib/stage/signs.json";

/**
 * The hand SignSpeak actually sees: 21 tracked points, no pixels. The motion is
 * the real tracked clip for each sign from the project's training data.
 */

export type SignName = keyof typeof signs;
export const SIGN_NAMES = Object.keys(signs) as SignName[];

const BONES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17], [0, 9], [0, 13],
];
const TIPS = new Set([4, 8, 12, 16, 20]);
const FPS = 11;
const HOLD = 0.9; // seconds to rest on the last frame before it loops

const up = new THREE.Vector3(0, 1, 0);

export function Hand({ sign = "yes", paused = false }: { sign?: SignName; paused?: boolean }) {
  const joints = useRef<(THREE.Mesh | null)[]>([]);
  const bones = useRef<(THREE.Mesh | null)[]>([]);
  const frames = useMemo(
    () => signs[sign].map((f) => Array.from({ length: 21 }, (_, i) => new THREE.Vector3(f[i * 3], f[i * 3 + 1], f[i * 3 + 2]))),
    [sign],
  );
  const now = useMemo(() => Array.from({ length: 21 }, () => new THREE.Vector3()), []);
  const ready = useRef(false);
  const clock = useRef(0);
  const last = useRef(sign);
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), d: new THREE.Vector3() }), []);

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05);
    if (last.current !== sign) {
      last.current = sign;
      clock.current = 0;
    }
    if (!paused) clock.current += step;
    const len = frames.length;
    const loop = (len - 1) / FPS + HOLD;
    const t = paused ? len * 0.45 : Math.min((clock.current % loop) * FPS, len - 1);
    const i = Math.floor(t);
    const k = t - i;
    const A = frames[i];
    const B = frames[Math.min(i + 1, len - 1)];
    // Ease toward the target so switching signs or looping glides instead of jumping.
    const follow = ready.current ? 1 - Math.exp(-step * 16) : 1;
    ready.current = true;
    for (let j = 0; j < 21; j++) {
      now[j].lerp(tmp.a.lerpVectors(A[j], B[j], k), follow);
      joints.current[j]?.position.copy(now[j]);
    }
    BONES.forEach(([a, b], n) => {
      const m = bones.current[n];
      if (!m) return;
      tmp.d.subVectors(now[b], now[a]);
      const length = Math.max(tmp.d.length(), 1e-4);
      m.position.addVectors(now[a], now[b]).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(up, tmp.d.divideScalar(length));
      m.scale.set(1, length, 1);
    });
  });

  return (
    <group position={[-0.1, -1.15, 0]} scale={1.45}>
      {BONES.map(([a, b], n) => (
        <mesh key={`${a}-${b}`} ref={(o) => void (bones.current[n] = o)} castShadow>
          <cylinderGeometry args={[n < 20 ? 0.055 : 0.045, n < 20 ? 0.06 : 0.05, 1, 20]} />
          <meshPhysicalMaterial color="#f4f5f2" roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.3} />
        </mesh>
      ))}
      {Array.from({ length: 21 }, (_, j) => (
        <mesh key={j} ref={(o) => void (joints.current[j] = o)} castShadow>
          <sphereGeometry args={[j === 0 ? 0.135 : TIPS.has(j) ? 0.105 : 0.088, 28, 20]} />
          <meshPhysicalMaterial color="#2a4bdc" roughness={0.25} clearcoat={1} clearcoatRoughness={0.15} />
        </mesh>
      ))}
    </group>
  );
}
