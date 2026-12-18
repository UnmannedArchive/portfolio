import * as THREE from "three";
import { BONE_COUNT, CHAINS, CUT_Y, LANDMARK_BONE, REST, jointBone, segBone } from "./HandRig";

/**
 * Builds the sculpted hand once: a signed distance field (palm, mounds, fingers, pads, knuckles,
 * the thumb web and a cut-off wrist, all smoothly blended) turned into one continuous mesh with
 * surface nets, then skinned to the rig in HandRig. Runs in ~100 ms on first use and is cached.
 */

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
const len2 = (x: number, y: number) => Math.sqrt(x * x + y * y);
const len3 = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z);
const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 2D round cone along +y: circle r1 at y=0 to circle r2 at y=h. p = (radial, axial). */
function roundCone(r: number, y: number, r1: number, r2: number, h: number) {
  const b = (r1 - r2) / h;
  const a = Math.sqrt(1 - b * b);
  const k = -b * r + a * y;
  if (k < 0) return len2(r, y) - r1;
  if (k > a * h) return len2(r, y - h) - r2;
  return r * a + y * b - r1;
}

function ellipsoid(x: number, y: number, z: number, rx: number, ry: number, rz: number) {
  const k0 = len3(x / rx, y / ry, z / rz);
  const k1 = len3(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}

function capsule(px: number, py: number, pz: number, a: number[], b: number[], r: number) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const qx = px - a[0], qy = py - a[1], qz = pz - a[2];
  const t = Math.min(1, Math.max(0, (qx * bx + qy * by + qz * bz) / (bx * bx + by * by + bz * bz)));
  return len3(qx - bx * t, qy - by * t, qz - bz * t) - r;
}

/** Triangle inflated by r (iq's exact triangle distance), precomputed so the hot loop allocates nothing. */
function makeTriangle(a: number[], b: number[], c: number[], r: number) {
  const sub = (u: number[], w: number[]) => [u[0] - w[0], u[1] - w[1], u[2] - w[2]];
  const cross = (u: number[], w: number[]) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const dot = (u: number[], w: number[]) => u[0] * w[0] + u[1] * w[1] + u[2] * w[2];
  const ba = sub(b, a), cb = sub(c, b), ac = sub(a, c);
  const nor = cross(ba, ac);
  const n2 = dot(nor, nor);
  const e = [ba, cb, ac], o = [a, b, c], sides = e.map((x) => cross(x, nor)), ee = e.map((x) => dot(x, x));
  const cen = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  const rad = Math.max(...o.map((q) => len3(q[0] - cen[0], q[1] - cen[1], q[2] - cen[2]))) + r;
  return (px: number, py: number, pz: number) => {
    const far = len3(px - cen[0], py - cen[1], pz - cen[2]) - rad;
    if (far > 0.1) return far;
    let side = 0;
    for (let i = 0; i < 3; i++) {
      const s = sides[i];
      side += Math.sign(s[0] * (px - o[i][0]) + s[1] * (py - o[i][1]) + s[2] * (pz - o[i][2]));
    }
    let d2: number;
    if (side < 2) {
      d2 = Infinity;
      for (let i = 0; i < 3; i++) {
        const q0 = px - o[i][0], q1 = py - o[i][1], q2 = pz - o[i][2];
        const t = Math.min(1, Math.max(0, (e[i][0] * q0 + e[i][1] * q1 + e[i][2] * q2) / ee[i]));
        d2 = Math.min(d2, (q0 - e[i][0] * t) ** 2 + (q1 - e[i][1] * t) ** 2 + (q2 - e[i][2] * t) ** 2);
      }
    } else {
      const q = nor[0] * (px - a[0]) + nor[1] * (py - a[1]) + nor[2] * (pz - a[2]);
      d2 = (q * q) / n2;
    }
    return Math.sqrt(d2) - r;
  };
}

/** Palm outline (hand-space xy), counter-clockwise; the palm is this polygon swept by a sphere. */
const PALM = [
  [-0.19, 0.06], [0.19, 0.06], [0.32, 0.42], [0.35, 0.78], [0.2, 0.92], [0, 0.965], [-0.27, 0.915], [-0.3, 0.55],
];

function polygon(px: number, py: number) {
  let d = (px - PALM[0][0]) ** 2 + (py - PALM[0][1]) ** 2;
  let s = 1;
  for (let i = 0, j = PALM.length - 1; i < PALM.length; j = i, i++) {
    const vi = PALM[i], vj = PALM[j];
    const ex = vj[0] - vi[0], ey = vj[1] - vi[1];
    const wx = px - vi[0], wy = py - vi[1];
    const t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
    const bx = wx - ex * t, by = wy - ey * t;
    d = Math.min(d, bx * bx + by * by);
    const c1 = py >= vi[1], c2 = py < vj[1], c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * Math.sqrt(d);
}

// Flattened chain data for the hot loop.
type ChainData = {
  b: number[]; x: number[]; y: number[]; z: number[];
  L1: number; L2: number; L3: number; Lt: number;
  r: number[]; thumb: boolean; k: number; reach: number;
};
const CD: ChainData[] = CHAINS.map((c) => {
  const Lt = c.len[0] + c.len[1] + c.len[2];
  return {
    b: c.base.toArray(), x: c.x.toArray(), y: c.y.toArray(), z: c.z.toArray(),
    L1: c.len[0], L2: c.len[1], L3: c.len[2], Lt, r: [...c.rad], thumb: c.thumb,
    k: c.thumb ? 0.085 : 0.06, reach: Math.max(...c.rad) * 1.2,
  };
});

const thumbWeb = (() => {
  const t = CHAINS[0];
  const at = (s: number) => t.base.clone().addScaledVector(t.y, s).toArray();
  return makeTriangle(at(t.len[0] * 0.25), at(t.len[0] + 0.05), REST[5].clone().add(new THREE.Vector3(0.01, -0.09, -0.015)).toArray(), 0.036);
})();
const TENDONS = [5, 9, 13, 17].map((id) => {
  const m = REST[id];
  return [[m.x * 0.3, 0.22, 0.092], [m.x * 0.97, m.y - 0.12, 0.09]];
});

function fingerSDF(c: ChainData, px: number, py: number, pz: number) {
  const qx = px - c.b[0], qy = py - c.b[1], qz = pz - c.b[2];
  const lx = qx * c.x[0] + qy * c.x[1] + qz * c.x[2];
  const ly = qx * c.y[0] + qy * c.y[1] + qz * c.y[2];
  const lz = qx * c.z[0] + qy * c.z[1] + qz * c.z[2];
  // Cheap bound first: far from the whole finger, a fat capsule distance is enough.
  const cy = Math.min(Math.max(ly, 0), c.Lt);
  const far = len3(lx, ly - cy, lz) - c.reach;
  // Only safe where the finger is too far away to take part in any blend.
  if (far > c.k + 0.01) return far;
  const [r0, r1, r2, r3] = c.r;
  const az = lz < 0 ? 0.97 : 0.84;
  const rho = len2(lx / 1.1, lz / az);
  const s1 = c.L1, s2 = c.L1 + c.L2, tip = c.Lt - r3;
  let d = roundCone(rho, ly, r0, r1, s1);
  d = smin(d, roundCone(rho, ly - s1, r1, r2, c.L2), 0.02);
  d = smin(d, roundCone(rho, ly - s2, r2, r3, tip - s2), 0.02);
  // Soft pads on the palm side, pulp at the tip, bony knuckles on the back.
  if (!c.thumb) d = smin(d, ellipsoid(lx, ly - s1 * 0.52, lz + r1 * 0.33, r1 * 0.9, c.L1 * 0.42, r1 * 0.62), 0.03);
  d = smin(d, ellipsoid(lx, ly - (s1 + c.L2 * 0.5), lz + r2 * 0.33, r2 * 0.88, c.L2 * 0.4, r2 * 0.6), 0.025);
  d = smin(d, ellipsoid(lx, ly - (s2 + c.L3 * 0.5), lz + r3 * 0.3, r3 * 0.95, c.L3 * 0.42, r3 * 0.7), 0.025);
  d = smin(d, len3(lx / 1.05, ly - s1, lz - r1 * 0.22) - r1 * 0.82, 0.03);
  if (!c.thumb) d = smin(d, len3(lx, ly + 0.005, lz - r0 * 0.25) - r0 * 0.84, 0.04);
  return d;
}

/** Signed distance to the whole hand, hand space. Negative inside. */
export function handSDF(px: number, py: number, pz: number) {
  // Palm: a rounded pillow, arched across, a little thicker toward the wrist.
  const zc = -0.22 * px * px + 0.008;
  const h = 0.104 + 0.022 * sstep(0.9, 0.15, py);
  // Far outside the palm's box, the box distance is a safe stand-in for the outline distance.
  const bx = Math.max(-0.3 - px, px - 0.35, 0), by = Math.max(0.06 - py, py - 0.965, 0);
  const d2 = bx + by > 0.3 ? len2(bx, by) : polygon(px, py);
  let d = len2(Math.max(d2, 0), pz - zc) - h;
  // Wrist and a short forearm, widening a touch toward the cut.
  const f = sstep(0.0, -0.42, py);
  const ex = 0.27 + 0.04 * f, ez = 0.175 + 0.022 * f;
  const ell = (len2(px / ex, (pz - 0.005) / ez) - 1) * ez;
  d = smin(d, smax(ell, py - 0.2, 0.14), 0.13);
  // Muscle mounds and the pad under the knuckles.
  d = smin(d, ellipsoid(px + 0.165, py - 0.33, pz + 0.075, 0.15, 0.22, 0.115), 0.1);
  d = smin(d, ellipsoid(px - 0.255, py - 0.37, pz + 0.05, 0.11, 0.27, 0.095), 0.1);
  d = smin(d, capsule(px, py, pz, [-0.26, 0.865, -0.07], [0.34, 0.765, -0.07], 0.068), 0.07);
  // Slight hollow in the middle of the palm.
  d = smax(d, -(len3(px - 0.04, py - 0.5, pz + 0.43) - 0.3), 0.08);
  // Extensor tendons and the bump of the wrist bone on the back.
  for (const [a, b] of TENDONS) d = smin(d, capsule(px, py, pz, a, b, 0.013), 0.035);
  d = smin(d, len3(px - 0.2, py + 0.07, pz - 0.07) - 0.06, 0.1);
  // Thumb web, then the digits.
  d = smin(d, thumbWeb(px, py, pz), 0.07);
  for (const c of CD) d = smin(d, fingerSDF(c, px, py, pz), c.k);
  // Clean cut across the forearm with a small soft edge.
  return smax(d, CUT_Y - py, 0.025);
}

export type HandGeometry = {
  geometry: THREE.BufferGeometry;
  /** Rest-space anchor of each landmark's dot, just above the skin on the back of the hand. */
  dots: THREE.Vector3[];
  triangles: number;
};

const H = 0.0155; // grid cell, hand units
const B0 = [-0.86, CUT_Y - 0.04, -0.4];
const B1 = [0.66, 2.04, 0.3];

/** Tetrahedral gradient: four samples instead of six. */
function gradient(x: number, y: number, z: number, out: number[]) {
  const e = H * 0.15;
  const a = handSDF(x + e, y - e, z - e), b = handSDF(x - e, y - e, z + e);
  const c = handSDF(x - e, y + e, z - e), d = handSDF(x + e, y + e, z + e);
  out[0] = a - b - c + d;
  out[1] = -a - b + c + d;
  out[2] = -a + b - c + d;
  const l = len3(out[0], out[1], out[2]) || 1;
  out[0] /= l; out[1] /= l; out[2] /= l;
}

function polygonize() {
  const nx = Math.ceil((B1[0] - B0[0]) / H) + 1;
  const ny = Math.ceil((B1[1] - B0[1]) / H) + 1;
  const nz = Math.ceil((B1[2] - B0[2]) / H) + 1;
  const F = new Float32Array(nx * ny * nz);
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  // Sample in 4x4x4 blocks; blocks far from the surface only need a sign.
  const S = 4;
  const margin = 1.25 * Math.sqrt(3) * (S / 2) * H + H; // field slope is at most ~1.2
  for (let bk = 0; bk < nz; bk += S)
    for (let bj = 0; bj < ny; bj += S)
      for (let bi = 0; bi < nx; bi += S) {
        const cx = B0[0] + (bi + S / 2) * H, cy = B0[1] + (bj + S / 2) * H, cz = B0[2] + (bk + S / 2) * H;
        const dc = handSDF(cx, cy, cz);
        const skip = Math.abs(dc) > margin;
        for (let k = bk; k < Math.min(bk + S, nz); k++)
          for (let j = bj; j < Math.min(bj + S, ny); j++)
            for (let i = bi; i < Math.min(bi + S, nx); i++)
              F[id(i, j, k)] = skip ? dc : handSDF(B0[0] + i * H, B0[1] + j * H, B0[2] + k * H);
      }

  // One vertex per cell that straddles the surface, at the mean of its edge crossings.
  const cellVert = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let inside = 0;
        for (let c = 0; c < 8; c++) {
          v[c] = F[id(i + corners[c][0], j + corners[c][1], k + corners[c][2])];
          if (v[c] < 0) inside++;
        }
        if (inside === 0 || inside === 8) continue;
        let sx = 0, sy = 0, sz = 0, n = 0;
        for (const [a, b] of edges) {
          if (v[a] < 0 === v[b] < 0) continue;
          const t = v[a] / (v[a] - v[b]);
          sx += corners[a][0] + (corners[b][0] - corners[a][0]) * t;
          sy += corners[a][1] + (corners[b][1] - corners[a][1]) * t;
          sz += corners[a][2] + (corners[b][2] - corners[a][2]) * t;
          n++;
        }
        cellVert[id(i, j, k)] = pos.length / 3;
        pos.push(B0[0] + (i + sx / n) * H, B0[1] + (j + sy / n) * H, B0[2] + (k + sz / n) * H);
      }

  // A quad for every grid edge the surface crosses, joining the four cells around it.
  const idx: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (!flip) [b, d] = [d, b];
    const P = (q: number) => [pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]];
    const [A, C] = [P(a), P(c)], [Bv, D] = [P(b), P(d)];
    const ac = (A[0] - C[0]) ** 2 + (A[1] - C[1]) ** 2 + (A[2] - C[2]) ** 2;
    const bd = (Bv[0] - D[0]) ** 2 + (Bv[1] - D[1]) ** 2 + (Bv[2] - D[2]) ** 2;
    if (ac < bd) idx.push(a, b, c, a, c, d);
    else idx.push(a, b, d, b, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const f0 = F[id(i, j, k)] < 0;
        if (i < nx - 1 && f0 !== F[id(i + 1, j, k)] < 0)
          quad(cellVert[id(i, j - 1, k - 1)], cellVert[id(i, j, k - 1)], cellVert[id(i, j, k)], cellVert[id(i, j - 1, k)], f0);
        if (j < ny - 1 && f0 !== F[id(i, j + 1, k)] < 0)
          quad(cellVert[id(i - 1, j, k - 1)], cellVert[id(i - 1, j, k)], cellVert[id(i, j, k)], cellVert[id(i, j, k - 1)], f0);
        if (k < nz - 1 && f0 !== F[id(i, j, k + 1)] < 0)
          quad(cellVert[id(i - 1, j - 1, k)], cellVert[id(i, j - 1, k)], cellVert[id(i, j, k)], cellVert[id(i - 1, j, k)], f0);
      }
  return { pos: new Float32Array(pos), idx };
}

/** Even out the vertex spacing, then snap every vertex back onto the surface. Writes normals from the last snap. */
function relaxAndProject(pos: Float32Array, idx: number[], normal: Float32Array) {
  const n = pos.length / 3;
  const nb: Set<number>[] = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < idx.length; t += 3)
    for (let e = 0; e < 3; e++) {
      const a = idx[t + e], b = idx[t + ((e + 1) % 3)];
      nb[a].add(b);
      nb[b].add(a);
    }
  const g = [0, 0, 0];
  const tmp = new Float32Array(pos.length);
  for (let it = 0; it < 2; it++) {
    for (let i = 0; i < n; i++) {
      let x = 0, y = 0, z = 0;
      for (const j of nb[i]) {
        x += pos[j * 3]; y += pos[j * 3 + 1]; z += pos[j * 3 + 2];
      }
      const c = nb[i].size || 1;
      tmp[i * 3] = pos[i * 3] * 0.5 + (x / c) * 0.5;
      tmp[i * 3 + 1] = pos[i * 3 + 1] * 0.5 + (y / c) * 0.5;
      tmp[i * 3 + 2] = pos[i * 3 + 2] * 0.5 + (z / c) * 0.5;
    }
    pos.set(tmp);
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      const d = handSDF(x, y, z);
      gradient(x, y, z, g);
      pos[i * 3] = x - d * g[0];
      pos[i * 3 + 1] = y - d * g[1];
      pos[i * 3 + 2] = z - d * g[2];
      if (it === 1) normal.set(g, i * 3);
    }
  }
}

/** Joint-centred blend: segment, half-turned helper at each joint, next segment. */
function chainWeights(ci: number, ly: number, out: [number, number][], scale: number) {
  const c = CHAINS[ci];
  const s = [0, c.len[0], c.len[0] + c.len[1]];
  const parent = (k: number) => (k === 0 ? 0 : segBone(ci, k - 1));
  for (let k = 0; k < 3; k++) {
    const u = (ly - s[k]) / c.blend[k];
    if (Math.abs(u) < 1) {
      const a = Math.abs(u);
      const hw = 1 - a * a * (3 - 2 * a);
      out.push([jointBone(ci, k), hw * scale]);
      out.push([u < 0 ? parent(k) : segBone(ci, k), (1 - hw) * scale]);
      return;
    }
    if (ly < s[k]) {
      out.push([parent(k), scale]);
      return;
    }
  }
  out.push([segBone(ci, 2), scale]);
}

function skinWeights(pos: Float32Array, idx: number[]) {
  const n = pos.length / 3;
  const NC = CHAINS.length;
  const K = NC + 1; // ownership: one per digit, then the palm
  const own = new Float32Array(n * K);
  const LY = new Float32Array(n * NC);
  const lat = new Float32Array(NC);
  const raw = new Float32Array(NC);
  const m = new Float32Array(NC);
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    p.fromArray(pos, i * 3);
    let best = Infinity;
    CHAINS.forEach((c, ci) => {
      q.subVectors(p, c.base);
      const y = q.dot(c.y);
      const Lt = c.len[0] + c.len[1] + c.len[2];
      const cy = Math.min(Math.max(y, 0), Lt);
      LY[i * NC + ci] = y;
      // Distance from the finger's axis segment (so palm points far below a finger don't count).
      raw[ci] = len3(q.dot(c.x), y - cy, q.dot(c.z));
      lat[ci] = raw[ci] / (c.rad[1] / 0.09);
      best = Math.min(best, lat[ci]);
    });
    let total = 0;
    for (let ci = 0; ci < NC; ci++) total += m[ci] = Math.exp(-(lat[ci] - best) / 0.04);
    // A finger only claims skin within about two of its radii; anything farther belongs to the palm.
    // The thumb reaches wider on the palm side, where the thenar pad and web travel with it.
    let claimed = 0;
    const palmSide = 1.7 - 0.7 * sstep(-0.06, 0.05, p.z);
    CHAINS.forEach((c, ci) => {
      const r = c.rad[1] * (c.thumb ? palmSide : 1);
      const claim = (m[ci] / total) * (1 - sstep(1.4 * r, 2.1 * r, raw[ci]));
      own[i * K + ci] = claim;
      claimed += claim;
    });
    own[i * K + NC] = 1 - claimed;
  }

  // Diffuse ownership over the surface so hand-offs (thumb to index across the web, finger to
  // finger, finger to palm) spread over a band of vertices instead of shearing one row of triangles.
  const deg = new Uint32Array(n + 1);
  for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) deg[idx[t + e] + 1] += 2;
  for (let i = 0; i < n; i++) deg[i + 1] += deg[i];
  const nb = new Uint32Array(deg[n]);
  const fill = deg.slice(0, n);
  for (let t = 0; t < idx.length; t += 3)
    for (let e = 0; e < 3; e++) {
      const a = idx[t + e], b = idx[t + ((e + 1) % 3)];
      nb[fill[a]++] = b;
      nb[fill[b]++] = a;
    }
  const T = new Float32Array(own.length);
  for (let it = 0; it < 12; it++) {
    for (let i = 0; i < n; i++) {
      const k = 0.5 / (deg[i + 1] - deg[i]);
      for (let c = 0; c < K; c++) T[i * K + c] = own[i * K + c] * 0.5;
      for (let j = deg[i]; j < deg[i + 1]; j++) {
        const o = nb[j] * K;
        for (let c = 0; c < K; c++) T[i * K + c] += own[o + c] * k;
      }
    }
    own.set(T);
  }

  // Within each digit, weights follow the joints along its length; keep the four strongest.
  const skinIndex = new Uint16Array(n * 4);
  const skinWeight = new Float32Array(n * 4);
  const acc = new Float32Array(BONE_COUNT);
  const list: [number, number][] = [];
  const top: number[] = [];
  for (let i = 0; i < n; i++) {
    list.length = 0;
    for (let ci = 0; ci < NC; ci++) if (own[i * K + ci] > 1e-4) chainWeights(ci, LY[i * NC + ci], list, own[i * K + ci]);
    list.push([0, own[i * K + NC]]);
    acc.fill(0);
    for (const [bn, w] of list) acc[bn] += w;
    top.length = 0;
    for (let bn = 0; bn < BONE_COUNT; bn++) if (acc[bn] > 1e-4) top.push(bn);
    top.sort((x, y) => acc[y] - acc[x]);
    const keep = top.slice(0, 4);
    const sum = keep.reduce((t, bn) => t + acc[bn], 0) || 1;
    keep.forEach((bn, j) => {
      skinIndex[i * 4 + j] = bn;
      skinWeight[i * 4 + j] = acc[bn] / sum;
    });
  }
  return { skinIndex, skinWeight };
}

/** March from a landmark out of the back of the hand to find where the skin is. */
function dotAnchors() {
  return REST.map((r, id) => {
    const chain = CHAINS.find((c) => c.ids.includes(id));
    const out = chain ? chain.z.clone() : new THREE.Vector3(0, 0, 1);
    const p = r.clone();
    if (chain && id === chain.ids[3]) p.addScaledVector(chain.y, -chain.rad[3] * 0.55);
    let t = 0;
    for (let i = 0; i < 200 && handSDF(p.x + out.x * t, p.y + out.y * t, p.z + out.z * t) < 0; i++) t += 0.002;
    return p.addScaledVector(out, t + 0.012);
  });
}

let cached: HandGeometry | null = null;

export function buildHand(): HandGeometry {
  if (cached) return cached;
  const { pos, idx } = polygonize();
  const n = pos.length / 3;
  const normal = new Float32Array(pos.length);
  relaxAndProject(pos, idx, normal);
  const { skinIndex, skinWeight } = skinWeights(pos, idx);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIndex, 4));
  geometry.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4));
  geometry.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  geometry.computeBoundingSphere();
  cached = { geometry, dots: dotAnchors(), triangles: idx.length / 3 };
  return cached;
}

export { LANDMARK_BONE };
