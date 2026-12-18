"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import signs from "@/lib/stage/signs.json";
import { buildHand } from "./HandMesh";
import { makeHandMaterial } from "./HandMaterial";
import { BONE_COUNT, CONNECTIONS, LANDMARK_BONE } from "./HandRig";
import { BONE_INVERSES, type Pose, copyPose, fitDepth, lowest, mixPose, newPose, pose, solve } from "./HandPose";

/**
 * A sculpted porcelain hand signing with the real tracked motion from SignSpeak's training clips,
 * with what the model actually sees drawn over it: the 21 MediaPipe landmarks as glowing dots and
 * the lines between them, riding on the back of the hand (dimmer where the hand hides them).
 */

export type SignName = keyof typeof signs;
export const SIGN_NAMES = Object.keys(signs) as SignName[];

const FPS = 11;
const HOLD = 0.9; // seconds to rest on the last frame before it loops
const SCALE = 1.2;
/** Lowest point of every clip (the bottom of the forearm cut), in parent units. */
const BOTTOM = -1.34;
const DOT = 0.024;
const LINE = 0.0055;

const GLOW = new THREE.Color("#3dff9e").multiplyScalar(2.4);
const GHOST = new THREE.Color("#2fe08a");
const WIRE = new THREE.Color("#22c77a").multiplyScalar(0.9);

/** Every clip solved to poses once, each lifted so its lowest moment sits at y = 0. */
let clips: Record<string, Pose[]> | null = null;
function getClips() {
  if (clips) return clips;
  clips = {};
  const pts = new Float32Array(63);
  for (const name of SIGN_NAMES) {
    const depth = fitDepth(signs[name]);
    const poses = signs[name].map((f) => {
      for (let i = 0; i < 63; i++) pts[i] = i % 3 === 2 ? f[i] * depth : f[i];
      return solve(pts, newPose());
    });
    const low = Math.min(...poses.map(lowest));
    poses.forEach((p) => (p.wrist.y -= low));
    clips[name] = poses;
  }
  return clips;
}

const Y = new THREE.Vector3(0, 1, 0);

export function Hand({ sign = "yes", paused = false }: { sign?: SignName; paused?: boolean }) {
  const rig = useMemo(() => {
    const { geometry, dots } = buildHand();
    const material = makeHandMaterial();
    const mesh = new THREE.SkinnedMesh(geometry, material);
    const bones = Array.from({ length: BONE_COUNT }, () => {
      const b = new THREE.Bone();
      b.matrixAutoUpdate = false;
      return b;
    });
    mesh.add(...bones);
    const skeleton = new THREE.Skeleton(bones, BONE_INVERSES.map((m) => m.clone()));
    mesh.bind(skeleton, new THREE.Matrix4());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false; // the pose moves the hand well outside its rest bounds
    return { mesh, bones, skeleton, material, dots };
  }, []);
  useEffect(() => () => {
    rig.material.dispose();
    rig.skeleton.dispose();
  }, [rig]);

  const dots = useRef<THREE.InstancedMesh>(null);
  const dotsHidden = useRef<THREE.InstancedMesh>(null);
  const lines = useRef<THREE.InstancedMesh>(null);
  const linesHidden = useRef<THREE.InstancedMesh>(null);

  const w = useMemo(
    () => ({
      cur: newPose(),
      tgt: newPose(),
      bones: Array.from({ length: BONE_COUNT }, () => new THREE.Matrix4()),
      skin: Array.from({ length: BONE_COUNT }, () => new THREE.Matrix4()),
      at: Array.from({ length: 21 }, () => new THREE.Vector3()),
      m: new THREE.Matrix4(),
      d: new THREE.Vector3(),
      mid: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      s: new THREE.Vector3(),
      clock: 0,
      ready: false,
      last: sign,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05);
    if (w.last !== sign) {
      w.last = sign;
      w.clock = 0;
    }
    if (!paused) w.clock += step;
    const frames = getClips()[sign];
    const len = frames.length;
    const loop = (len - 1) / FPS + HOLD;
    const t = paused ? len * 0.45 : Math.min((w.clock % loop) * FPS, len - 1);
    const i = Math.floor(t);
    mixPose(frames[i], frames[Math.min(i + 1, len - 1)], t - i, w.tgt);
    // Ease toward the target so switching signs or looping glides instead of jumping.
    if (w.ready) mixPose(w.cur, w.tgt, 1 - Math.exp(-step * 14), w.cur);
    else copyPose(w.tgt, w.cur);
    w.ready = true;

    pose(w.cur, w.bones, w.skin);
    for (let b = 0; b < BONE_COUNT; b++) {
      rig.bones[b].matrix.copy(w.bones[b]);
      rig.bones[b].matrixWorldNeedsUpdate = true;
    }

    const D = dots.current, DH = dotsHidden.current, L = lines.current, LH = linesHidden.current;
    if (!D || !DH || !L || !LH) return;
    for (let j = 0; j < 21; j++) {
      w.at[j].copy(rig.dots[j]).applyMatrix4(w.skin[LANDMARK_BONE[j]]);
      w.m.makeTranslation(w.at[j]);
      D.setMatrixAt(j, w.m);
      DH.setMatrixAt(j, w.m);
    }
    for (let n = 0; n < CONNECTIONS.length; n++) {
      const [a, b] = CONNECTIONS[n];
      w.d.subVectors(w.at[b], w.at[a]);
      const l = w.d.length();
      w.mid.addVectors(w.at[a], w.at[b]).multiplyScalar(0.5);
      w.q.setFromUnitVectors(Y, w.d.divideScalar(Math.max(l, 1e-5)));
      w.m.compose(w.mid, w.q, w.s.set(1, Math.max(l - DOT * 1.6, 1e-4), 1));
      L.setMatrixAt(n, w.m);
      LH.setMatrixAt(n, w.m);
    }
    D.instanceMatrix.needsUpdate = DH.instanceMatrix.needsUpdate = true;
    L.instanceMatrix.needsUpdate = LH.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={[-0.05, BOTTOM, 0]} scale={SCALE}>
      <primitive object={rig.mesh} />
      <instancedMesh ref={dots} args={[undefined, undefined, 21]} frustumCulled={false}>
        <sphereGeometry args={[DOT, 16, 12]} />
        <meshBasicMaterial color={GLOW} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={lines} args={[undefined, undefined, CONNECTIONS.length]} frustumCulled={false}>
        <cylinderGeometry args={[LINE, LINE, 1, 8, 1, true]} />
        <meshBasicMaterial color={WIRE} toneMapped={false} />
      </instancedMesh>
      {/* The same overlay where the hand hides it, faint, so all 21 points read from any side. Off when
          paused (side positions on the home table) so it never shows through a neighbouring model. */}
      <instancedMesh ref={dotsHidden} args={[undefined, undefined, 21]} frustumCulled={false} visible={!paused}>
        <sphereGeometry args={[DOT, 12, 8]} />
        <meshBasicMaterial color={GHOST} toneMapped={false} transparent opacity={0.26} depthWrite={false} depthFunc={THREE.GreaterDepth} />
      </instancedMesh>
      <instancedMesh ref={linesHidden} args={[undefined, undefined, CONNECTIONS.length]} frustumCulled={false} visible={!paused}>
        <cylinderGeometry args={[LINE, LINE, 1, 6, 1, true]} />
        <meshBasicMaterial color={WIRE} toneMapped={false} transparent opacity={0.16} depthWrite={false} depthFunc={THREE.GreaterDepth} />
      </instancedMesh>
    </group>
  );
}
