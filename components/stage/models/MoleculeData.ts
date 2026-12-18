/**
 * Real 3D geometry for the Lattice demo compounds: ethylene glycol dibenzoate and
 * the three similar structures its patent search suggested.
 *
 * Every atom is placed from internal coordinates (bond length, bond angle, torsion)
 * using standard values, so the rings are flat hexagons, the CH2 groups are
 * tetrahedral and the esters are planar Z esters. The O-C-C-O links sit gauche,
 * which is their low-energy shape. All four molecules are then turned to overlap
 * the first one as closely as possible, so switching between them only moves what
 * actually changes.
 *
 * Plain math only (no three.js), so it can be checked from Node.
 */

export type El = "C" | "H" | "O";
export type BondKind = "single" | "double" | "aromatic";
type V = [number, number, number];

type Atom = { key: string; el: El; p: V; parent: string | null };
type Bond = { a: string; b: string; kind: BondKind };

const D = Math.PI / 180;
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V, s: number): V => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V) => mul(a, 1 / Math.hypot(a[0], a[1], a[2]));

/** Place D bonded to C, with |CD| = len, angle B-C-D and torsion A-B-C-D (degrees). */
function nerf(a: V, b: V, c: V, len: number, ang: number, dih: number): V {
  const bc = unit(sub(c, b));
  const n = unit(cross(sub(b, a), bc));
  const m = cross(n, bc);
  const x = -len * Math.cos(ang * D);
  const y = len * Math.sin(ang * D) * Math.cos(dih * D);
  const z = len * Math.sin(ang * D) * Math.sin(dih * D);
  return add(c, add(mul(bc, x), add(mul(m, y), mul(n, z))));
}

class Mol {
  atoms: Atom[] = [];
  bonds: Bond[] = [];
  private at = new Map<string, Atom>();
  P(key: string) {
    const a = this.at.get(key);
    if (!a) throw new Error(`no atom ${key}`);
    return a.p;
  }
  add(key: string, el: El, p: V, parent: string | null, kind: BondKind = "single") {
    const a = { key, el, p, parent };
    this.atoms.push(a);
    this.at.set(key, a);
    if (parent) this.bonds.push({ a: parent, b: key, kind });
  }
  /** New atom bonded to refs[0]; angle at refs[0] from refs[1]; torsion from refs[2]. */
  place(key: string, el: El, refs: [string, string, string], len: number, ang: number, dih: number, kind: BondKind = "single") {
    const [c, b, a] = refs;
    this.add(key, el, nerf(this.P(a), this.P(b), this.P(c), len, ang, dih), c, kind);
  }
  bond(a: string, b: string, kind: BondKind) {
    this.bonds.push({ a, b, kind });
  }
}

const CH = 1.09; // sp3 C-H
const TET = 109.47;

/** Two hydrogens on an sp3 carbon, either side of the substituent at torsion `dih`. */
function twoH(m: Mol, c: string, b: string, a: string, dih: number) {
  m.place(`${c}:H1`, "H", [c, b, a], CH, TET, dih + 120);
  m.place(`${c}:H2`, "H", [c, b, a], CH, TET, dih - 120);
}

/** A staggered methyl group. */
function methyl(m: Mol, c: string, b: string, a: string) {
  [60, 180, 300].forEach((d, i) => m.place(`${c}:H${i + 1}`, "H", [c, b, a], CH, TET, d));
}

/** Benzoyl ester on oxygen `o` (bonded to `prev`): planar Z ester, ring coplanar with the carbonyl. */
function benzoate(m: Mol, P: string, o: string, prev: string, pprev: string) {
  const c = `${P}c`;
  const r = (i: number) => `${P}${i}`;
  m.place(c, "C", [o, prev, pprev], 1.34, 116.5, 180);
  m.place(`${P}o`, "O", [c, o, prev], 1.21, 123, 0, "double");
  m.place(r(1), "C", [c, o, prev], 1.49, 112, 180);
  m.place(r(2), "C", [r(1), c, o], 1.39, 120, 180, "aromatic");
  m.place(r(6), "C", [r(1), c, o], 1.39, 120, 0, "aromatic");
  m.place(r(3), "C", [r(2), r(1), c], 1.39, 120, 180, "aromatic");
  m.place(r(4), "C", [r(3), r(2), r(1)], 1.39, 120, 0, "aromatic");
  m.place(r(5), "C", [r(4), r(3), r(2)], 1.39, 120, 0, "aromatic");
  m.bond(r(5), r(6), "aromatic");
  m.place(`${r(2)}:H`, "H", [r(2), r(1), r(6)], 1.08, 120, 180);
  m.place(`${r(3)}:H`, "H", [r(3), r(2), r(1)], 1.08, 120, 180);
  m.place(`${r(4)}:H`, "H", [r(4), r(3), r(2)], 1.08, 120, 180);
  m.place(`${r(5)}:H`, "H", [r(5), r(4), r(3)], 1.08, 120, 180);
  m.place(`${r(6)}:H`, "H", [r(6), r(1), r(2)], 1.08, 120, 180);
}

/** The first linker carbon "La" on ester oxygen "OsA", and the next linker atom. */
function start(m: Mol, next: string, len: number) {
  m.add("La", "C", [0, 0, 0], null);
  m.add("OsA", "O", [-1.45, 0, 0], "La");
  m.add(next, "C", [len * -Math.cos(TET * D), len * Math.sin(TET * D), 0], "La");
}

const GAUCHE = 72;

function ethylene() {
  const m = new Mol();
  start(m, "Lz", 1.52);
  twoH(m, "La", "OsA", "Lz", 0);
  m.place("OsB", "O", ["Lz", "La", "OsA"], 1.45, 108, GAUCHE);
  twoH(m, "Lz", "La", "OsA", GAUCHE);
  benzoate(m, "A", "OsA", "La", "Lz");
  benzoate(m, "B", "OsB", "Lz", "La");
  return m;
}

function propylene() {
  const m = new Mol();
  start(m, "Lz", 1.52);
  m.place("La:H2", "H", ["La", "OsA", "Lz"], CH, TET, -120);
  m.place("Me", "C", ["La", "OsA", "Lz"], 1.52, TET, 120);
  methyl(m, "Me", "La", "OsA");
  m.place("OsB", "O", ["Lz", "La", "OsA"], 1.45, 108, GAUCHE);
  twoH(m, "Lz", "La", "OsA", GAUCHE);
  benzoate(m, "A", "OsA", "La", "Lz");
  benzoate(m, "B", "OsB", "Lz", "La");
  return m;
}

function diethylene() {
  const m = new Mol();
  start(m, "Lb", 1.52);
  twoH(m, "La", "OsA", "Lb", 0);
  m.place("Oe", "O", ["Lb", "La", "OsA"], 1.42, 109, GAUCHE);
  twoH(m, "Lb", "La", "OsA", GAUCHE);
  m.place("Lc", "C", ["Oe", "Lb", "La"], 1.42, 112, 180);
  m.place("Lz", "C", ["Lc", "Oe", "Lb"], 1.52, 109, 180);
  twoH(m, "Lc", "Oe", "Lb", 180);
  m.place("OsB", "O", ["Lz", "Lc", "Oe"], 1.45, 108, -GAUCHE);
  twoH(m, "Lz", "Lc", "Oe", -GAUCHE);
  benzoate(m, "A", "OsA", "La", "Lb");
  benzoate(m, "B", "OsB", "Lz", "Lc");
  return m;
}

function neopentyl() {
  const m = new Mol();
  start(m, "Lq", 1.53);
  twoH(m, "La", "OsA", "Lq", 0);
  m.place("Lz", "C", ["Lq", "La", "OsA"], 1.53, TET, 180);
  m.place("Mq1", "C", ["Lq", "La", "OsA"], 1.53, TET, 60);
  m.place("Mq2", "C", ["Lq", "La", "OsA"], 1.53, TET, -60);
  methyl(m, "Mq1", "Lq", "La");
  methyl(m, "Mq2", "Lq", "La");
  m.place("OsB", "O", ["Lz", "Lq", "La"], 1.45, 108, 60);
  twoH(m, "Lz", "Lq", "La", 60);
  benzoate(m, "A", "OsA", "La", "Lq");
  benzoate(m, "B", "OsB", "Lz", "Lq");
  return m;
}

// ---------------------------------------------------------------- alignment

/** Eigen-decomposition of a small symmetric matrix (Jacobi). Columns of `vec` are eigenvectors. */
function eigen(A: number[][]) {
  const n = A.length;
  const a = A.map((r) => r.slice());
  const vec: number[][] = a.map((_, i) => a.map((__, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] ** 2;
    if (off < 1e-18) break;
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-15) continue;
        const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = vec[k][p];
          const vkq = vec[k][q];
          vec[k][p] = c * vkp - s * vkq;
          vec[k][q] = s * vkp + c * vkq;
        }
      }
  }
  return { val: a.map((r, i) => r[i]), vec };
}

const weight = (el: El) => (el === "H" ? 0.3 : 1);

function centroid(ps: V[], w: number[]): V {
  let c: V = [0, 0, 0];
  let W = 0;
  ps.forEach((p, i) => {
    c = add(c, mul(p, w[i]));
    W += w[i];
  });
  return mul(c, 1 / W);
}

const apply = (R: number[][], p: V): V => [
  R[0][0] * p[0] + R[0][1] * p[1] + R[0][2] * p[2],
  R[1][0] * p[0] + R[1][1] * p[1] + R[1][2] * p[2],
  R[2][0] * p[0] + R[2][1] * p[1] + R[2][2] * p[2],
];

/** Best rotation taking points `a` onto `b` (both already centred), Horn's quaternion method. */
function bestRotation(a: V[], b: V[], w: number[]) {
  const S = [0, 1, 2].map((i) => [0, 1, 2].map((j) => a.reduce((s, p, k) => s + w[k] * p[i] * b[k][j], 0)));
  const [[xx, xy, xz], [yx, yy, yz], [zx, zy, zz]] = S;
  const N = [
    [xx + yy + zz, yz - zy, zx - xz, xy - yx],
    [yz - zy, xx - yy - zz, xy + yx, zx + xz],
    [zx - xz, xy + yx, -xx + yy - zz, yz + zy],
    [xy - yx, zx + xz, yz + zy, -xx - yy + zz],
  ];
  const { val, vec } = eigen(N);
  const k = val.indexOf(Math.max(...val));
  const [w0, x, y, z] = [vec[0][k], vec[1][k], vec[2][k], vec[3][k]];
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - z * w0), 2 * (x * z + y * w0)],
    [2 * (x * y + z * w0), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w0)],
    [2 * (x * z - y * w0), 2 * (y * z + x * w0), 1 - 2 * (x * x + y * y)],
  ];
}

const rotX = (a: number) => [
  [1, 0, 0],
  [0, Math.cos(a), -Math.sin(a)],
  [0, Math.sin(a), Math.cos(a)],
];
const rotY = (a: number) => [
  [Math.cos(a), 0, Math.sin(a)],
  [0, 1, 0],
  [-Math.sin(a), 0, Math.cos(a)],
];
const rotZ = (a: number) => [
  [Math.cos(a), -Math.sin(a), 0],
  [Math.sin(a), Math.cos(a), 0],
  [0, 0, 1],
];
const matMul = (A: number[][], B: number[][]) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));

// ---------------------------------------------------------------- export

export const MOLECULE_NAMES = [
  "Ethylene glycol dibenzoate",
  "Propylene glycol dibenzoate",
  "Diethylene glycol dibenzoate",
  "Neopentyl glycol dibenzoate",
];
export const MOLECULE_FORMULAS = ["C16H14O4", "C17H16O4", "C18H18O5", "C19H20O4"];

/** Ball radii and rod sizes in angstroms (ball-and-stick proportions). */
export const RADIUS: Record<El, number> = { C: 0.46, O: 0.44, H: 0.3 };
export const ROD = { single: 0.11, double: 0.08, doubleGap: 0.14, inner: 0.065, innerGap: 0.36, innerLen: 0.5 };

/** Model space: the plinth's top face and the gap the molecule floats above it. */
export const PLINTH_TOP = -1.18;
const FLOAT_BOTTOM = -0.98;
const MAX_WIDTH = 3.1;
const MAX_TOP = 1.45;
/** Designed tilt (degrees about x, y, z) so the piece reads in 3D from the front. */
const TILT: [number, number, number] = [20, -15, 25];

export type Layout = {
  /** Union of every atom in all four molecules; parents always come before children. */
  keys: string[];
  el: El[];
  /** Per variant: position (scene units) per union atom, or null if the atom isn't in it. */
  pos: (V | null)[][];
  /** Per variant: union index of each atom's parent (bonded atom it hangs from), -1 for none. */
  parent: number[][];
  bonds: { a: number; b: number; kind: BondKind; ring: number; plane: number }[];
  /** Per variant: which union bonds exist. */
  hasBond: boolean[][];
  /** Union indices of the six atoms of each ring. */
  rings: number[][];
  /** Scene units per angstrom. */
  scale: number;
  /** Per variant: [minX, maxX, minY, maxY, minZ, maxZ] of the atom surfaces, scene units. */
  bounds: number[][];
};

export function buildLayout(tilt: [number, number, number] = TILT): Layout {
  const mols = [ethylene(), propylene(), diethylene(), neopentyl()];

  // Reference orientation: ethylene's longest axis along x, flattest across z (facing the viewer).
  const ref = mols[0];
  const rw = ref.atoms.map((a) => weight(a.el));
  const rc = centroid(
    ref.atoms.map((a) => a.p),
    rw,
  );
  const cov = [0, 1, 2].map((i) => [0, 1, 2].map((j) => ref.atoms.reduce((s, a, k) => s + rw[k] * (a.p[i] - rc[i]) * (a.p[j] - rc[j]), 0)));
  const { val, vec } = eigen(cov);
  const order = [0, 1, 2].sort((p, q) => val[q] - val[p]);
  const axes = order.map((k) => [vec[0][k], vec[1][k], vec[2][k]] as V);
  // Ring A on the left, and a proper rotation (no mirror image).
  const ringA = centroid(["A1", "A2", "A3", "A4", "A5", "A6"].map((k) => ref.P(k)), [1, 1, 1, 1, 1, 1]);
  if (dot(sub(ringA, rc), axes[0]) > 0) axes[0] = mul(axes[0], -1);
  const carbonyl = sub(ref.P("Ao"), rc);
  if (dot(carbonyl, axes[1]) < 0) axes[1] = mul(axes[1], -1);
  axes[2] = cross(axes[0], axes[1]);
  // A designed tilt so the piece reads in 3D from the front, not as a flat drawing.
  const look = matMul(rotY(tilt[1] * D), matMul(rotX(tilt[0] * D), rotZ(tilt[2] * D)));
  const R0 = matMul(look, axes);
  const refPos = new Map(ref.atoms.map((a) => [a.key, apply(R0, sub(a.p, rc))] as const));

  // Every molecule turned to best overlap the reference on the atoms they share.
  const placed = mols.map((m, vi) => {
    if (vi === 0) return new Map(refPos);
    const shared = m.atoms.filter((a) => refPos.has(a.key));
    const w = shared.map((a) => weight(a.el));
    const ca = centroid(
      shared.map((a) => a.p),
      w,
    );
    const cb = centroid(
      shared.map((a) => refPos.get(a.key)!),
      w,
    );
    const R = bestRotation(
      shared.map((a) => sub(a.p, ca)),
      shared.map((a) => sub(refPos.get(a.key)!, cb)),
      w,
    );
    return new Map(m.atoms.map((a) => [a.key, add(apply(R, sub(a.p, ca)), cb)] as const));
  });

  // Union of atoms in introduction order (parents first).
  const keys: string[] = [];
  const el: El[] = [];
  const index = new Map<string, number>();
  mols.forEach((m) =>
    m.atoms.forEach((a) => {
      if (index.has(a.key)) return;
      index.set(a.key, keys.length);
      keys.push(a.key);
      el.push(a.el);
    }),
  );

  // Raw extents (angstroms) per variant, centred, to pick one scale that fits them all.
  const rawBounds = placed.map((pm) => {
    const b = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
    pm.forEach((p, key) => {
      const r = RADIUS[el[index.get(key)!]];
      for (let i = 0; i < 3; i++) {
        b[i * 2] = Math.min(b[i * 2], p[i] - r);
        b[i * 2 + 1] = Math.max(b[i * 2 + 1], p[i] + r);
      }
    });
    return b;
  });
  const scale = Math.min(...rawBounds.map((b) => Math.min(MAX_WIDTH / (b[1] - b[0]), (MAX_TOP - FLOAT_BOTTOM) / (b[3] - b[2]))));

  const pos: (V | null)[][] = [];
  const bounds: number[][] = [];
  placed.forEach((pm, vi) => {
    const b = rawBounds[vi];
    const shift: V = [-(b[0] + b[1]) / 2, -b[2], -(b[4] + b[5]) / 2];
    pos.push(keys.map((k) => (pm.has(k) ? (add(mul(add(pm.get(k)!, shift), scale), [0, FLOAT_BOTTOM, 0]) as V) : null)));
    bounds.push([
      (b[0] + shift[0]) * scale,
      (b[1] + shift[0]) * scale,
      FLOAT_BOTTOM,
      (b[3] + shift[1]) * scale + FLOAT_BOTTOM,
      (b[4] + shift[2]) * scale,
      (b[5] + shift[2]) * scale,
    ]);
  });

  const parent = mols.map((m) => keys.map((k) => m.atoms.find((a) => a.key === k)?.parent ?? null).map((p) => (p ? index.get(p)! : -1)));

  const rings = ["A", "B"].map((P) => [1, 2, 3, 4, 5, 6].map((i) => index.get(`${P}${i}`)!));
  const bondKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const bondIndex = new Map<string, number>();
  const bonds: Layout["bonds"] = [];
  mols.forEach((m) =>
    m.bonds.forEach((bd) => {
      const k = bondKey(bd.a, bd.b);
      if (bondIndex.has(k)) return;
      bondIndex.set(k, bonds.length);
      const a = index.get(bd.a)!;
      const b = index.get(bd.b)!;
      const ring = rings.findIndex((r) => r.includes(a) && r.includes(b));
      // For C=O, the ester plane is set by the ring carbon on the same carbonyl carbon.
      const plane = bd.kind === "double" ? index.get(`${bd.a[0]}1`)! : -1;
      bonds.push({ a, b, kind: bd.kind, ring, plane });
    }),
  );
  const hasBond = mols.map((m) => {
    const set = new Set(m.bonds.map((bd) => bondKey(bd.a, bd.b)));
    return bonds.map((bd) => set.has(bondKey(keys[bd.a], keys[bd.b])));
  });

  return { keys, el, pos, parent, bonds, hasBond, rings, scale, bounds };
}
