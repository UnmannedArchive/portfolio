import * as THREE from "three";
import { BONE_COUNT, CHAINS, CUT_Y, REST_BONES, jointBone, segBone } from "./HandRig";

/**
 * Turns 21 tracked landmarks into a pose for the sculpted hand. MediaPipe's depth axis is squashed,
 * so z is stretched back first; then the palm gives the wrist position and orientation, and each
 * finger is read as joint angles (knuckle bend and spread, middle and end bends), clamped to what a
 * real hand can do. Rebuilding the fingers from angles with fixed bone lengths keeps the sculpture's
 * proportions even when a clip foreshortens a finger.
 */

/** Typical bone lengths relative to wrist-to-middle-knuckle, for fitting the depth stretch. */
const BONE_LEN: [number, number, number][] = [
  [1, 2, 0.38], [2, 3, 0.3], [3, 4, 0.24], [0, 5, 0.98], [5, 6, 0.44], [6, 7, 0.26], [7, 8, 0.21],
  [9, 10, 0.48], [10, 11, 0.3], [11, 12, 0.23], [13, 14, 0.45], [14, 15, 0.29], [15, 16, 0.22],
  [0, 17, 0.88], [17, 18, 0.36], [18, 19, 0.21], [19, 20, 0.19], [5, 17, 0.62],
];

/**
 * MediaPipe's depth is squashed by a different amount in each clip. Pick the stretch (1 to 4.5)
 * that makes the clip's bones closest to real hand proportions.
 */
export function fitDepth(frames: ArrayLike<number>[]) {
  let best = 2.6, err = Infinity;
  for (let s = 1; s <= 4.5; s += 0.25) {
    let e = 0;
    for (const f of frames) {
      const L = (i: number, j: number) => Math.hypot(f[j * 3] - f[i * 3], f[j * 3 + 1] - f[i * 3 + 1], (f[j * 3 + 2] - f[i * 3 + 2]) * s);
      const palm = L(0, 9);
      for (const [i, j, l] of BONE_LEN) e += (L(i, j) / palm - l) ** 2;
    }
    if (e < err) [err, best] = [e, s];
  }
  return best;
}

export type Pose = {
  wrist: THREE.Vector3;
  palm: THREE.Quaternion;
  /** Base joint turn per chain, in that chain's rest frame. */
  base: THREE.Quaternion[];
  /** Middle and end joint bends per chain, radians toward the palm. */
  bend: Float32Array;
};

export const newPose = (): Pose => ({
  wrist: new THREE.Vector3(),
  palm: new THREE.Quaternion(),
  base: CHAINS.map(() => new THREE.Quaternion()),
  bend: new Float32Array(CHAINS.length * 2),
});

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const clamp = THREE.MathUtils.clamp;

const s = {
  a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), d: new THREE.Vector3(),
  m: new THREE.Matrix4(), qi: new THREE.Quaternion(), q: new THREE.Quaternion(), g: new THREE.Quaternion(),
  r: new THREE.Quaternion(), id: new THREE.Quaternion(),
};

/** Direction from landmark i to j, in palm space. pts are flat [x,y,z]*21 with depth already stretched. */
function dir(pts: ArrayLike<number>, i: number, j: number, palmInv: THREE.Quaternion, out: THREE.Vector3) {
  return out.set(pts[j * 3] - pts[i * 3], pts[j * 3 + 1] - pts[i * 3 + 1], pts[j * 3 + 2] - pts[i * 3 + 2]).normalize().applyQuaternion(palmInv);
}

/** Bend about the local hinge (x) that takes +y toward -z (the palm side). */
const hingeAngle = (v: THREE.Vector3) => Math.atan2(-v.z, v.y);

export function solve(pts: ArrayLike<number>, out: Pose) {
  const { a, b, c, d, m, qi, q, g, r } = s;
  // Palm frame: y wrist to middle knuckle, x index knuckle to pinky knuckle, z out of the back.
  const p = (i: number, v: THREE.Vector3) => v.set(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]);
  p(9, a).sub(p(0, d)).normalize();
  p(17, b).sub(p(5, c)).normalize();
  c.crossVectors(b, a).normalize();
  b.crossVectors(a, c).normalize();
  m.makeBasis(b, a, c);
  out.palm.setFromRotationMatrix(m);
  p(0, out.wrist);
  qi.copy(out.palm).invert();

  CHAINS.forEach((ch, ci) => {
    const [i0, i1, i2, i3] = ch.ids;
    // Base joint. The thumb never swings behind the plane of the palm (depth noise suggests it can).
    dir(pts, i0, i1, qi, a);
    if (ch.thumb && a.z > 0.05) a.setZ(0.05).normalize();
    a.applyQuaternion(r.copy(ch.frame).invert());
    const bq = out.base[ci];
    if (ch.thumb) {
      bq.setFromUnitVectors(Y, a);
      const ang = 2 * Math.acos(clamp(bq.w, -1, 1));
      if (ang > 1.1) bq.slerpQuaternions(s.id, bq, 1.1 / ang);
    } else {
      const flex = clamp(Math.atan2(-a.z, a.y), -0.3, 1.62);
      const spread = clamp(Math.asin(clamp(a.x, -1, 1)), -0.3, 0.3);
      bq.setFromAxisAngle(Z, -spread).multiply(q.setFromAxisAngle(X, -flex));
    }
    // Middle and end joints, measured in the frame of the bone before them.
    g.copy(ch.frame).multiply(bq);
    dir(pts, i1, i2, qi, a).applyQuaternion(r.copy(g).invert());
    const b1 = clamp(hingeAngle(a), ch.thumb ? -0.35 : -0.1, ch.thumb ? 1.2 : 1.9);
    g.multiply(q.setFromAxisAngle(X, -b1));
    dir(pts, i2, i3, qi, a).applyQuaternion(r.copy(g).invert());
    let b2 = clamp(hingeAngle(a), -0.3, ch.thumb ? 1.4 : 1.5);
    // The end joint of a finger follows the middle one (about 2/3); half trust the noisy reading.
    if (!ch.thumb) b2 = b2 * 0.5 + b1 * 0.35;
    out.bend[ci * 2] = b1;
    out.bend[ci * 2 + 1] = b2;
  });
  return out;
}

/** out = mix(a, b, t). */
export function mixPose(a: Pose, b: Pose, t: number, out: Pose) {
  out.wrist.lerpVectors(a.wrist, b.wrist, t);
  out.palm.slerpQuaternions(a.palm, b.palm, t);
  for (let i = 0; i < CHAINS.length; i++) out.base[i].slerpQuaternions(a.base[i], b.base[i], t);
  for (let i = 0; i < out.bend.length; i++) out.bend[i] = a.bend[i] + (b.bend[i] - a.bend[i]) * t;
  return out;
}

export function copyPose(src: Pose, out: Pose) {
  return mixPose(src, src, 0, out);
}

/** Lowest point of the forearm cut for a pose (the rest of the hand is always above it in these clips). */
export function lowest(pose: Pose) {
  const { a, b } = s;
  a.set(0, CUT_Y, 0).applyQuaternion(pose.palm).add(pose.wrist);
  const ex = b.set(0.31, 0, 0).applyQuaternion(pose.palm).y;
  const ez = b.set(0, 0, 0.2).applyQuaternion(pose.palm).y;
  return a.y - Math.sqrt(ex * ex + ez * ez);
}

const REST_INV = REST_BONES.map((m) => m.clone().invert());
export const BONE_INVERSES = REST_INV;

const one = new THREE.Vector3(1, 1, 1);
const fk = {
  rot: CHAINS.map(() => [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()]),
  at: CHAINS.map(() => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]),
  h: new THREE.Quaternion(), q: new THREE.Quaternion(), v: new THREE.Vector3(),
};

/**
 * Forward kinematics: writes each bone's current transform (hand space) into `bones`
 * and its skinning transform (current x rest inverse) into `skin`.
 */
export function pose(p: Pose, bones: THREE.Matrix4[], skin: THREE.Matrix4[]) {
  const { rot, at, h, q, v } = fk;
  bones[0].compose(p.wrist, p.palm, one);
  for (let ci = 0; ci < CHAINS.length; ci++) {
    const ch = CHAINS[ci], R = rot[ci], J = at[ci];
    J[0].copy(ch.base).applyQuaternion(p.palm).add(p.wrist);
    R[0].copy(p.palm).multiply(ch.frame).multiply(p.base[ci]);
    R[1].copy(R[0]).multiply(q.setFromAxisAngle(X, -p.bend[ci * 2]));
    R[2].copy(R[1]).multiply(q.setFromAxisAngle(X, -p.bend[ci * 2 + 1]));
    J[1].copy(J[0]).add(v.set(0, ch.len[0], 0).applyQuaternion(R[0]));
    J[2].copy(J[1]).add(v.set(0, ch.len[1], 0).applyQuaternion(R[1]));
    for (let k = 0; k < 3; k++) {
      bones[segBone(ci, k)].compose(J[k], R[k], one);
      h.slerpQuaternions(k === 0 ? p.palm : R[k - 1], R[k], 0.5);
      bones[jointBone(ci, k)].compose(J[k], h, one);
    }
  }
  for (let i = 0; i < BONE_COUNT; i++) skin[i].multiplyMatrices(bones[i], REST_INV[i]);
}
