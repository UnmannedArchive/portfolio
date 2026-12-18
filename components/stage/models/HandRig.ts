import * as THREE from "three";

/**
 * The rest skeleton of the sculpted hand, in "hand space": wrist at the origin, +Y toward the
 * middle knuckle (that distance is 1, the same unit the landmark clips use), +X from the index
 * side toward the pinky side, +Z out of the back of the hand. A right hand, like the clips.
 *
 * Five chains follow MediaPipe's landmark order: thumb 1-4, index 5-8, middle 9-12, ring 13-16,
 * pinky 17-20. Each chain has three segments (bones) and three joints; every joint also gets a
 * helper bone that turns half as far as the joint, which keeps knuckles round when they bend.
 */

export type Chain = {
  /** Landmark ids, base joint first, fingertip last. */
  ids: [number, number, number, number];
  base: THREE.Vector3;
  /** Rest frame: x = hinge axis, y = along the finger, z = back of the finger (nail side). */
  frame: THREE.Quaternion;
  x: THREE.Vector3;
  y: THREE.Vector3;
  z: THREE.Vector3;
  len: [number, number, number];
  /** Radius at the base joint, middle joint, last joint and tip. */
  rad: [number, number, number, number];
  /** Skin blend half-widths around the three joints. */
  blend: [number, number, number];
  thumb: boolean;
};

function chain(
  ids: Chain["ids"],
  base: [number, number, number],
  dir: [number, number, number],
  back: [number, number, number],
  len: Chain["len"],
  rad: Chain["rad"],
  blend: Chain["blend"],
  thumb = false,
): Chain {
  const y = new THREE.Vector3(...dir).normalize();
  const z0 = new THREE.Vector3(...back);
  const z = z0.sub(y.clone().multiplyScalar(z0.dot(y))).normalize();
  const x = new THREE.Vector3().crossVectors(y, z).normalize();
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  return { ids, base: new THREE.Vector3(...base), frame: new THREE.Quaternion().setFromRotationMatrix(m), x, y, z, len, rad, blend, thumb };
}

export const CHAINS: Chain[] = [
  // Thumb: starts at the CMC joint inside the thenar pad, angled out and turned so its nail faces sideways.
  chain([1, 2, 3, 4], [-0.22, 0.265, -0.09], [-0.36, 0.9, -0.24], [-0.8, 0.0, 0.6], [0.35, 0.285, 0.235], [0.118, 0.105, 0.092, 0.082], [0.15, 0.08, 0.065], true),
  chain([5, 6, 7, 8], [-0.29, 0.945, -0.03], [-0.085, 1, 0], [0, 0, 1], [0.425, 0.25, 0.215], [0.097, 0.088, 0.078, 0.07], [0.12, 0.065, 0.052]),
  chain([9, 10, 11, 12], [0, 1, 0], [0, 1, 0], [0, 0, 1], [0.465, 0.29, 0.225], [0.1, 0.091, 0.08, 0.072], [0.12, 0.065, 0.052]),
  chain([13, 14, 15, 16], [0.205, 0.952, -0.015], [0.075, 1, 0], [0, 0, 1], [0.435, 0.28, 0.215], [0.095, 0.086, 0.076, 0.068], [0.12, 0.065, 0.052]),
  chain([17, 18, 19, 20], [0.375, 0.84, -0.03], [0.17, 1, 0], [0, 0, 1], [0.335, 0.21, 0.19], [0.083, 0.075, 0.067, 0.061], [0.11, 0.06, 0.05]),
];

/** Where the forearm is cut off, below the wrist (hand space y). */
export const CUT_Y = -0.44;

/** Bones: 0 = palm (and wrist), then per chain c: 1+6c+k = segment k, 4+6c+k = helper at joint k. */
export const BONE_COUNT = 1 + CHAINS.length * 6;
export const segBone = (c: number, k: number) => 1 + c * 6 + k;
export const jointBone = (c: number, k: number) => 4 + c * 6 + k;

/** Rest positions of the 21 landmarks in hand space. */
export const REST: THREE.Vector3[] = (() => {
  const p = Array.from({ length: 21 }, () => new THREE.Vector3());
  for (const c of CHAINS) {
    let s = 0;
    c.ids.forEach((id, k) => {
      p[id].copy(c.base).addScaledVector(c.y, s);
      if (k < 3) s += c.len[k];
    });
  }
  return p;
})();

/** Rest transform of every bone (hand space). Helpers sit at their joint, turned halfway. */
export const REST_BONES: THREE.Matrix4[] = (() => {
  const out: THREE.Matrix4[] = Array.from({ length: BONE_COUNT }, () => new THREE.Matrix4());
  const one = new THREE.Vector3(1, 1, 1);
  const ident = new THREE.Quaternion();
  CHAINS.forEach((c, ci) => {
    for (let k = 0; k < 3; k++) {
      const at = REST[c.ids[k]];
      out[segBone(ci, k)].compose(at, c.frame, one);
      const half = k === 0 ? ident.clone().slerp(c.frame, 0.5) : c.frame;
      out[jointBone(ci, k)].compose(at, half, one);
    }
  });
  return out;
})();

/** The landmark pairs MediaPipe draws, in its own order. */
export const CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

/** Which bone carries each landmark's dot: the wrist rides the palm, joints their helper, tips the last segment. */
export const LANDMARK_BONE: number[] = (() => {
  const b = new Array(21).fill(0);
  CHAINS.forEach((c, ci) => c.ids.forEach((id, k) => (b[id] = k < 3 ? jointBone(ci, k) : segBone(ci, 2))));
  return b;
})();
