import * as THREE from "three";
import { mergeVertices, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Geometry for the SoundForm Drift earpiece, built in code. Units: 1 = 100 px of
 * the team's front render. Front of the pod is +Z, the skin side is -Z.
 */

// Centre line of the hook, traced from the front render. It ends inside the collar.
export const HOOK: [number, number, number][] = [
  [-0.88, 0.46, 0.2],
  [-1.14, 0.48, 0.14],
  [-1.42, 0.58, 0.07],
  [-1.64, 0.78, 0.02],
  [-1.66, 1.04, 0.0],
  [-1.46, 1.27, 0.0],
  [-1.05, 1.54, 0.0],
  [-0.45, 1.79, 0.0],
  [0.12, 1.82, 0.0],
  [0.62, 1.58, 0.0],
  [0.96, 1.1, 0.0],
  [1.05, 0.5, 0.0],
  [1.04, 0.12, 0.0],
];

/** Pod outline seen from the front, with the neck that runs up into the collar. */
export const OUTLINE: [number, number][] = [
  [1.04, 0.295],
  [1.15, 0.27],
  [1.235, 0.19],
  [1.275, 0.06],
  [1.28, -0.12],
  [1.3, -0.35],
  [1.46, -0.78],
  [1.68, -1.25],
  [1.72, -1.6],
  [1.52, -1.92],
  [1.2, -1.98],
  [0.9, -1.8],
  [0.68, -1.4],
  [0.45, -0.95],
  [0.37, -0.6],
  [0.47, -0.32],
  [0.66, -0.15],
  [0.8, -0.04],
  [0.805, 0.06],
  [0.845, 0.19],
  [0.93, 0.27],
];

export const NECK_X = 1.04;
export const ROUND = 0.22; // edge radius of the shell, seen from the front
export const WALL = 0.03;
export const FLAT = 0.915;
const COLLAR_BACK = 1.075; // collar depth on the skin side at its base, relative to its radius // hook, neck and collar are this much thinner front to back
/** Pod frame: the internals and the back details sit on the pod's long axis. */
export const POD = { x: 1.08, y: -1.05, rot: 0.36 };

/**
 * Height of each shell half above the part line. Linear in y, so the flat faces are true
 * planes (no facets across the big cap triangles): the front tapers a touch towards the
 * neck, the back is deepest at the bottom where the driver and battery sit.
 */
export const hFront = (y: number) => 0.2 + 0.0125 * (y + 1);
export const hBack = (y: number) => 0.275 - 0.02 * (y + 1);
export const height = (side: number, y: number) => (side > 0 ? hFront(y) : hBack(y));

/** Pod frame to model coordinates. */
export function podPoint(lx: number, ly: number): [number, number] {
  const c = Math.cos(POD.rot);
  const s = Math.sin(POD.rot);
  return [POD.x + lx * c - ly * s, POD.y + lx * s + ly * c];
}

export class Outline {
  readonly p: THREE.Vector2[];
  readonly n: THREE.Vector2[] = [];
  constructor(pts: [number, number][], count = 260) {
    const c = new THREE.CatmullRomCurve3(
      pts.map(([x, y]) => new THREE.Vector3(x, y, 0)),
      true,
      "centripetal",
    );
    const sp = c.getSpacedPoints(count);
    sp.pop();
    this.p = sp.map((v) => new THREE.Vector2(v.x, v.y));
    if (THREE.ShapeUtils.area(this.p) < 0) this.p.reverse();
    const N = this.p.length;
    for (let i = 0; i < N; i++) {
      const a = this.p[(i + N - 1) % N];
      const b = this.p[(i + 1) % N];
      this.n.push(new THREE.Vector2(b.y - a.y, -(b.x - a.x)).normalize());
    }
  }
  /** Distance to the outline, positive inside. */
  dist(x: number, y: number) {
    let best = Infinity;
    let inside = false;
    const N = this.p.length;
    for (let i = 0, j = N - 1; i < N; j = i++) {
      const a = this.p[j];
      const b = this.p[i];
      if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
      const ex = b.x - a.x;
      const ey = b.y - a.y;
      const t = Math.min(1, Math.max(0, ((x - a.x) * ex + (y - a.y) * ey) / (ex * ex + ey * ey)));
      const dx = a.x + ex * t - x;
      const dy = a.y + ey * t - y;
      best = Math.min(best, dx * dx + dy * dy);
    }
    return Math.sqrt(best) * (inside ? 1 : -1);
  }
  /** |z| of the outer shell surface at (x, y). */
  surface(side: number, x: number, y: number) {
    const d = this.dist(x, y);
    const H = height(side, y);
    if (d <= 0) return 0;
    if (d >= ROUND) return H;
    return H * Math.sin(Math.acos(1 - d / ROUND));
  }
  /** Is a point inside the hollow of the shell, with `margin` to spare? */
  inside(x: number, y: number, z: number, margin = 0) {
    const side = z >= 0 ? 1 : -1;
    const Hi = height(side, y) - WALL - margin;
    const az = Math.abs(z);
    if (az > Hi) return false;
    const need = WALL + margin + (ROUND - WALL) * (1 - Math.sqrt(Math.max(0, 1 - (az / Hi) ** 2)));
    return this.dist(x, y) >= need;
  }
}

let outlineCache: Outline | null = null;
export const outline = () => (outlineCache ??= new Outline(OUTLINE));

// Profile of the shell edge, from the part line (0) to the flat face (pi/2). Dense near the part line for the groove.
const PHI = [0, 0.02, 0.045, 0.075, 0.1, 0.14, 0.2, 0.28, 0.38, 0.5, 0.63, 0.77, 0.92, 1.07, 1.22, 1.36, 1.47, Math.PI / 2];
const GROOVE = 0.009;
const PHI_G = 0.1;

/**
 * One moulded half of the shell: outer skin (group 0), and the inside wall plus the
 * mating rim (group 1), so it reads as a real hollow part once it is pulled apart.
 * The outer skin rolls in just before the part line, which draws a crisp seam.
 */
export function shellHalf(side: 1 | -1) {
  const o = outline();
  const N = o.p.length;
  const K = PHI.length;
  const pos: number[] = [];
  const idx: number[] = [];
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const at = (i: number) => va.fromArray(pos, i * 3);

  const ring = (inner: boolean, k: number) => {
    const phi = PHI[k];
    const start = pos.length / 3;
    for (let i = 0; i < N; i++) {
      const d = inner
        ? WALL + (ROUND - WALL) * (1 - Math.cos(phi))
        : ROUND * (1 - Math.cos(phi)) + (phi < PHI_G ? GROOVE * (1 - phi / PHI_G) ** 2 : 0);
      const x = o.p[i].x - o.n[i].x * d;
      const y = o.p[i].y - o.n[i].y * d;
      const H = height(side, y) - (inner ? WALL : 0);
      pos.push(x, y, side * H * Math.sin(phi));
    }
    return start;
  };
  // Push a triangle facing `want` (roughly).
  const want = new THREE.Vector3();
  const tri = (a: number, b: number, c: number) => {
    at(a);
    vb.fromArray(pos, b * 3).sub(va);
    vc.fromArray(pos, c * 3).sub(va);
    vb.cross(vc);
    if (vb.dot(want) < 0) idx.push(a, c, b);
    else idx.push(a, b, c);
  };

  const surface = (inner: boolean) => {
    const rings: number[] = [];
    for (let k = 0; k < K; k++) rings.push(ring(inner, k));
    const flip = inner ? -1 : 1;
    for (let k = 0; k < K - 1; k++) {
      const c = Math.cos(PHI[k] + 0.5 * (PHI[k + 1] - PHI[k]));
      const s = Math.sin(PHI[k] + 0.5 * (PHI[k + 1] - PHI[k]));
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        const n = o.n[i];
        want.set(n.x * c * flip, n.y * c * flip, side * s * flip);
        const a = rings[k] + i;
        const b = rings[k] + j;
        const cc = rings[k + 1] + i;
        const d = rings[k + 1] + j;
        tri(a, b, d);
        tri(a, d, cc);
      }
    }
    // flat face
    const last = rings[K - 1];
    const contour: THREE.Vector2[] = [];
    for (let i = 0; i < N; i++) contour.push(new THREE.Vector2(pos[(last + i) * 3], pos[(last + i) * 3 + 1]));
    want.set(0, 0, side * flip);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour, [])) tri(last + a, last + b, last + c);
    return rings[0];
  };

  surface(false);
  const outerCount = idx.length;
  surface(true);
  // mating rim at the part line, own vertices so its edge stays crisp
  const r0 = ring(false, 0);
  const r1 = ring(true, 0);
  want.set(0, 0, -side);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    tri(r0 + i, r0 + j, r1 + j);
    tri(r0 + i, r1 + j, r1 + i);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const uv: number[] = [];
  for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] * 2.2, pos[i + 1] * 2.2);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.addGroup(0, outerCount, 0);
  g.addGroup(outerCount, idx.length - outerCount, 1);
  return g;
}

/** Flip the winding of a non-indexed geometry (after mirroring it). */
function flipWinding(g: THREE.BufferGeometry) {
  for (const name of Object.keys(g.attributes)) {
    const a = g.attributes[name] as THREE.BufferAttribute;
    const s = a.itemSize;
    for (let i = 0; i < a.count; i += 3)
      for (let k = 0; k < s; k++) {
        const t = a.array[(i + 1) * s + k];
        a.array[(i + 1) * s + k] = a.array[(i + 2) * s + k];
        a.array[(i + 2) * s + k] = t;
      }
  }
}

type Place = { x: number; y: number; rot: number };

/**
 * A raised part that sits on the curved shell: its base follows the shell surface
 * (sunk slightly into it), its top is flat at |z| = top(x, y), with a soft bevel.
 * `shape` is drawn in its own frame and placed with `at`. `thick` gives a constant
 * thickness instead (for a thin glass or board sitting inside another part).
 */
export function conformSlab(
  shape: THREE.Shape,
  at: Place,
  side: 1 | -1,
  top: (x: number, y: number) => number,
  { bevel = 0.01, sink = 0.012, thick, uv, seg = 5, crease = 0.6 }: { bevel?: number; sink?: number; thick?: number; uv?: (lx: number, ly: number) => [number, number]; seg?: number; crease?: number } = {},
) {
  const o = outline();
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: seg,
    curveSegments: 28,
  });
  g.deleteAttribute("normal");
  const p = g.attributes.position as THREE.BufferAttribute;
  const uvs = g.attributes.uv as THREE.BufferAttribute;
  const c = Math.cos(at.rot);
  const s = Math.sin(at.rot);
  for (let i = 0; i < p.count; i++) {
    const lx = p.getX(i);
    const ly = p.getY(i);
    const z0 = Math.max(0, p.getZ(i));
    if (uv) uvs.setXY(i, ...uv(lx, ly));
    const x = at.x + lx * c - ly * s;
    const y = at.y + lx * s + ly * c;
    const t = top(x, y);
    const base = thick !== undefined ? t - thick : o.surface(side, x, y) - sink;
    const z = z0 >= 1 ? t - (1 + bevel - z0) : THREE.MathUtils.lerp(base, t - bevel, z0);
    p.setXYZ(i, x, y, side * z);
  }
  if (!uv) g.deleteAttribute("uv");
  if (side < 0) flipWinding(g);
  return toCreasedNormals(mergeVertices(g, 1e-5), crease);
}

/** Rounded slab centred on z = 0, with planar UVs from `uv(x, y, top)`. */
export function slabUV(shape: THREE.Shape, depth: number, bevel: number, uv?: (x: number, y: number, face: 1 | 0 | -1) => [number, number], crease = 0.6) {
  const core = Math.max(depth - bevel * 2, 0.0005);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: core,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 4,
    curveSegments: 20,
  });
  g.translate(0, 0, -core / 2);
  g.deleteAttribute("normal");
  const p = g.attributes.position as THREE.BufferAttribute;
  const t = g.attributes.uv as THREE.BufferAttribute;
  const zt = depth / 2 - 1e-4;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    if (uv) t.setXY(i, ...uv(p.getX(i), p.getY(i), z >= zt ? 1 : z <= -zt ? -1 : 0));
  }
  if (!uv) g.deleteAttribute("uv");
  return toCreasedNormals(mergeVertices(g, 1e-5), crease);
}

export function roundedRect(w: number, h: number, r: number, cx = 0, cy = 0) {
  const x = cx - w / 2;
  const y = cy - h / 2;
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
  const s = new THREE.Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

export function holePath(w: number, h: number, r: number, cx = 0, cy = 0) {
  const p = new THREE.Path();
  p.setFromPoints(roundedRect(w, h, r, cx, cy).getPoints(16).reverse());
  return p;
}

/**
 * Tube along a curve with UVs, a seam-free normal, and shaped end caps.
 * cap = [depth as a fraction of the radius, exponent]: exponent < 1 makes a blunt, flat-ended cap.
 */
export function sweep(
  curve: THREE.Curve<THREE.Vector3>,
  radius: (t: number) => number,
  { segments = 200, sides = 40, flatten = 1, cap0 = [1, 1], cap1 = [1, 1], capRings = 10, uvScale = 4 }: { segments?: number; sides?: number; flatten?: number; cap0?: [number, number]; cap1?: [number, number]; capRings?: number; uvScale?: number } = {},
) {
  const L = curve.getLength();
  const rings: { t: number; rs: number; push: number; pole: number }[] = [];
  for (let i = 0; i < capRings; i++) {
    const a = (i / capRings) * (Math.PI / 2);
    rings.push({ t: 0, rs: Math.pow(Math.sin(a), cap0[1]), push: -cap0[0] * Math.cos(a), pole: i === 0 ? -1 : 0 });
  }
  for (let i = 0; i <= segments; i++) rings.push({ t: i / segments, rs: 1, push: 0, pole: 0 });
  for (let i = capRings - 1; i >= 0; i--) {
    const a = (i / capRings) * (Math.PI / 2);
    rings.push({ t: 1, rs: Math.pow(Math.sin(a), cap1[1]), push: cap1[0] * Math.cos(a), pole: i === 0 ? 1 : 0 });
  }
  const S = sides + 1;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const nor = new THREE.Vector3();
  const bin = new THREE.Vector3();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const tangents: THREE.Vector3[] = [];
  const r0 = radius(0.5);
  for (const rg of rings) {
    curve.getPointAt(rg.t, p);
    curve.getTangentAt(rg.t, tan);
    tangents.push(tan.clone());
    const R = radius(rg.t);
    p.addScaledVector(tan, rg.push * R);
    nor.crossVectors(zAxis, tan).normalize();
    bin.crossVectors(tan, nor).normalize();
    const r = R * rg.rs;
    for (let s = 0; s < S; s++) {
      const a = (s / sides) * Math.PI * 2;
      const c = Math.cos(a) * r;
      const d = Math.sin(a) * r * flatten;
      pos.push(p.x + nor.x * c + bin.x * d, p.y + nor.y * c + bin.y * d, p.z + nor.z * c + bin.z * d);
      uv.push((rg.t * L + rg.push * R) * uvScale, (s / sides) * Math.PI * 2 * r0 * uvScale);
    }
  }
  for (let j = 0; j < rings.length - 1; j++)
    for (let s = 0; s < sides; s++) {
      const a = j * S + s;
      const b = a + 1;
      const c = a + S;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal as THREE.BufferAttribute;
  // Make sure normals face out: compare with the direction from the centre line in the middle.
  const mid = Math.floor(rings.length / 2) * S;
  curve.getPointAt(rings[Math.floor(rings.length / 2)].t, p);
  const out = new THREE.Vector3(pos[mid * 3] - p.x, pos[mid * 3 + 1] - p.y, pos[mid * 3 + 2] - p.z);
  if (out.dot(new THREE.Vector3(n.getX(mid), n.getY(mid), n.getZ(mid))) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  const nn = g.attributes.normal as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  rings.forEach((rg, j) => {
    if (rg.pole) {
      v.copy(tangents[j]).multiplyScalar(rg.pole);
      for (let s = 0; s < S; s++) nn.setXYZ(j * S + s, v.x, v.y, v.z);
      return;
    }
    const a = j * S;
    const b = j * S + sides;
    v.set(nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)).normalize();
    nn.setXYZ(a, v.x, v.y, v.z);
    nn.setXYZ(b, v.x, v.y, v.z);
  });
  return g;
}

/** Lathe around the Z axis from a closed (r, z) profile, drawn counter-clockwise. */
export function latheZ(profile: [number, number][], segments = 64) {
  const g = new THREE.LatheGeometry(
    profile.map(([r, z]) => new THREE.Vector2(r, z)),
    segments,
  );
  g.rotateX(Math.PI / 2);
  return g;
}

/** Collar profile (r, y) around the hook's end, counter-clockwise. */
export const COLLAR: [number, number][] = [
  [0.241, 0.03],
  [0.25, 0.03],
  [0.2555, 0.0322],
  [0.2588, 0.037],
  [0.26, 0.044],
  [0.26, 0.066],
  [0.2575, 0.0705],
  [0.2565, 0.075],
  [0.2575, 0.0795],
  [0.26, 0.084],
  [0.26, 0.2],
  [0.2593, 0.2075],
  [0.2565, 0.2145],
  [0.2522, 0.2195],
  [0.2465, 0.2228],
  [0.232, 0.2275],
  [0.218, 0.2335],
  [0.205, 0.2405],
  [0.195, 0.248],
  [0.189, 0.256],
  [0.186, 0.262],
  [0.183, 0.258],
  [0.183, 0.12],
  [0.241, 0.1],
  [0.241, 0.03],
];

export function collar() {
  const g = new THREE.LatheGeometry(
    COLLAR.map(([r, y]) => new THREE.Vector2(r, y)),
    96,
  );
  // Round to the hook at the top; at the bottom the back flares to clear the deeper back shell.
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const z = p.getZ(i);
    const t = Math.min(1, Math.max(0, (0.24 - y) / 0.13));
    p.setZ(i, z * (z < 0 ? THREE.MathUtils.lerp(FLAT, COLLAR_BACK, t * t * (3 - 2 * t)) : FLAT));
  }
  g.computeVertexNormals();
  g.translate(NECK_X, 0, 0);
  return g;
}

/** Seeded random numbers, so the board layout is the same every load. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---- Internals, in the pod frame (x across, y along the pod towards the neck). ----

export const BOARD = { w: 0.56, h: 1.12, r: 0.15, x: 0, y: -0.06, z: 0.0025, t: 0.025 };
export const BATTERY = { w: 0.44, h: 0.7, x: 0, y: -0.09, z: 0.087, t: 0.1 };
export const DRIVER = { x: -0.06, y: 0.07, r: 0.205 };
export const HAPTIC = { x: 0.03, y: -0.55, r: 0.13 };
export const GRILLE = { x: -0.06, y: 0.07, r: 0.17 };
export const PILL = { x: 0.0, y: -0.57, w: 0.32, h: 0.13 };
export const LED = { x: 0.0, y: -0.47 };
export const INLAY = { x: 0.0, y: -0.1, w: 0.44, h: 0.86 };
export const SENSOR = { x: NECK_X, y: -0.17, w: 0.27, h: 0.32 };

/** Board parts in board coordinates (centre of board = 0, 0). Sizes in model units. */
export type Part = { id: string; kind: "can" | "chip" | "xtal" | "conn" | "ant"; x: number; y: number; w: number; h: number; t: number };
export const PARTS: Part[] = [
  { id: "SH1", kind: "can", x: 0.0, y: 0.17, w: 0.34, h: 0.25, t: 0.014 },
  { id: "ANT1", kind: "ant", x: 0.12, y: 0.46, w: 0.11, h: 0.04, t: 0.014 },
  { id: "U2", kind: "chip", x: -0.1, y: -0.12, w: 0.12, h: 0.12, t: 0.01 },
  { id: "U3", kind: "chip", x: 0.12, y: -0.15, w: 0.08, h: 0.08, t: 0.008 },
  { id: "Y1", kind: "xtal", x: 0.15, y: -0.01, w: 0.075, h: 0.05, t: 0.009 },
  { id: "J1", kind: "conn", x: 0.0, y: -0.36, w: 0.24, h: 0.06, t: 0.013 },
];

export type Passive = { x: number; y: number; w: number; h: number; rot: 0 | 1; kind: 0 | 1 | 2 };
/** Small resistors and capacitors scattered around the big parts. */
export function passives(): Passive[] {
  const r = rng(7);
  const out: Passive[] = [];
  const W = BOARD.w / 2 - 0.05;
  const H = BOARD.h / 2 - 0.06;
  const clear = (x: number, y: number, hw: number, hh: number) => {
    if (y > 0.36) return false; // antenna keep-out
    for (const p of PARTS) if (Math.abs(x - p.x) < p.w / 2 + hw + 0.02 && Math.abs(y - p.y) < p.h / 2 + hh + 0.02) return false;
    for (const q of out) if (Math.abs(x - q.x) < (q.rot ? q.h : q.w) / 2 + hw + 0.012 && Math.abs(y - q.y) < (q.rot ? q.w : q.h) / 2 + hh + 0.012) return false;
    if (Math.abs(y + 0.5) < 0.05 && Math.abs(x) < 0.16) return false; // battery pads
    // stay inside the rounded corners
    const cx = Math.max(0, Math.abs(x) + hw - (W - 0.1));
    const cy = Math.max(0, Math.abs(y) + hh - (H - 0.1));
    return cx * cx + cy * cy < 0.1 * 0.1;
  };
  for (let n = 0; n < 900 && out.length < 44; n++) {
    const big = r() < 0.55;
    const w = big ? 0.046 : 0.03;
    const h = big ? 0.024 : 0.016;
    const rot: 0 | 1 = r() < 0.5 ? 0 : 1;
    const x = (r() * 2 - 1) * W;
    const y = (r() * 2 - 1) * H;
    const hw = (rot ? h : w) / 2;
    const hh = (rot ? w : h) / 2;
    if (clear(x, y, hw, hh)) out.push({ x, y, w, h, rot, kind: r() < 0.62 ? 0 : r() < 0.75 ? 1 : 2 });
  }
  return out;
}
