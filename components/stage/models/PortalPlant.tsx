"use client";

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTex, heightToNormal, rng, vfbm, vnoise } from "./PortalCave";

/**
 * The classroom plant that opens Classport's portal: a wheel-thrown terracotta pot
 * on its saucer, potting mix with perlite, and broad, arching leaves on short stalks.
 * Lowest point (saucer foot) at y = 0; rim at y = 0.48.
 */

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* Atlas (uv, y up): terracotta = whole top half (tiles round the pot); leaf = bottom left; soil = bottom right. */
const TERRA = [0, 0.5, 1, 1] as const;
const LEAF = [0.005, 0.005, 0.495, 0.495] as const;
const SOIL = [0.505, 0.005, 0.995, 0.495] as const;
const inRegion = (r: readonly number[], u: number, v: number): [number, number] => [r[0] + u * (r[2] - r[0]), r[1] + v * (r[3] - r[1])];

function terraColor(u: number, v: number): [number, number, number] {
  const mott = vfbm(u, v, 6, 101, 4);
  const grog = vnoise(u, v, 300, 103, 140);
  const salt = vfbm(u, v, 10, 107, 4);
  let r = 0.64;
  let g = 0.35;
  let b = 0.22;
  const k = 0.82 + (mott - 0.5) * 0.5;
  r *= k;
  g *= k;
  b *= k;
  // darker where the clay stays damp: the foot and just above it
  const damp = 1 - smooth(0.0, 0.28, v);
  r *= 1 - damp * 0.28;
  g *= 1 - damp * 0.32;
  b *= 1 - damp * 0.3;
  // white mineral bloom wicking through the clay
  const bloom = smooth(0.6, 0.8, salt) * (0.25 + 0.5 * smooth(0.15, 0.35, v) * (1 - smooth(0.55, 0.7, v))) * 0.55;
  r += (0.86 - r) * bloom;
  g += (0.8 - g) * bloom;
  b += (0.72 - b) * bloom;
  const sp = grog > 0.82 ? 0.82 : grog < 0.1 ? 1.12 : 1;
  return [r * sp, g * sp, b * sp];
}
const terraHeight = (u: number, v: number) =>
  0.5 + 0.025 * Math.sin(v * Math.PI * 2 * 46 + vfbm(u, v, 8, 111, 2) * 3) + 0.12 * (vnoise(u, v, 300, 113, 140) - 0.5) + 0.25 * (vfbm(u, v, 24, 117, 3) - 0.5);

function leafColor(u: number, v: number): [number, number, number] {
  const x = Math.abs(u - 0.5) * 2; // 0 midrib .. 1 margin
  const mott = vfbm(u, v, 8, 201, 4);
  let r = 0.12 + (mott - 0.5) * 0.04;
  let g = 0.3 + (mott - 0.5) * 0.06 + 0.04 * (1 - x);
  let b = 0.12 + (mott - 0.5) * 0.03;
  const ribW = 0.035 * (1 - v * 0.8);
  const rib = 1 - smooth(ribW * 0.4, ribW, x);
  const vein = Math.pow(0.5 + 0.5 * Math.cos(x * Math.PI * 2 * 7), 14) * 0.5 * (1 - smooth(0.85, 1, x));
  const edge = smooth(0.9, 1, x) * 0.5 + smooth(0.88, 1, v) * 0.3;
  r += rib * 0.3 + vein * 0.035 + edge * 0.1;
  g += rib * 0.28 + vein * 0.05 + edge * 0.06;
  b += rib * 0.1 + vein * 0.01;
  return [r, g, b];
}
const leafHeight = (u: number, v: number) => {
  const x = Math.abs(u - 0.5) * 2;
  return 0.6 - 0.45 * (1 - smooth(0.0, 0.05, x)) + 0.06 * Math.pow(0.5 + 0.5 * Math.cos(x * Math.PI * 2 * 7), 6) + 0.05 * vfbm(u, v, 40, 211, 2);
};

function soil(u: number, v: number) {
  const crumb = vnoise(u, v, 120, 301);
  const fine = vnoise(u, v, 260, 303);
  const perl = vnoise(u, v, 46, 305);
  const bark = vfbm(u, v, 14, 307, 3);
  let c: [number, number, number] = [0.2, 0.13, 0.085];
  const k = 0.6 + crumb * 0.55 + (fine - 0.5) * 0.3;
  c = [c[0] * k, c[1] * k, c[2] * k];
  let h = crumb * 0.6 + fine * 0.25;
  if (bark > 0.66) {
    c = [0.33, 0.19, 0.11];
    h += 0.25;
  }
  if (perl > 0.84) {
    const w = smooth(0.84, 0.88, perl);
    c = [c[0] + (0.86 - c[0]) * w, c[1] + (0.85 - c[1]) * w, c[2] + (0.8 - c[2]) * w];
    h += 0.5 * w;
  }
  return { c, h };
}

let tex: { map: THREE.Texture; normal: THREE.Texture } | null = null;
function textures() {
  if (tex) return tex;
  const S = 1024;
  const H = new Float32Array(S * S);
  const map = canvasTex(
    S,
    (d) => {
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const i = y * S + x;
          let c: [number, number, number];
          if (y < S / 2) {
            const u = x / S;
            const v = 1 - y / (S / 2);
            c = terraColor(u, v);
            H[i] = terraHeight(u, v);
          } else if (x < S / 2) {
            const u = x / (S / 2);
            const v = 1 - (y - S / 2) / (S / 2);
            c = leafColor(u, v);
            H[i] = leafHeight(u, v);
          } else {
            const s = soil((x - S / 2) / (S / 2), (y - S / 2) / (S / 2));
            c = s.c;
            H[i] = s.h;
          }
          d[i * 4] = clamp(c[0]) * 255;
          d[i * 4 + 1] = clamp(c[1]) * 255;
          d[i * 4 + 2] = clamp(c[2]) * 255;
          d[i * 4 + 3] = 255;
        }
    },
    true,
  );
  const normal = canvasTex(S, (d) => heightToNormal(H, S, 3, d), false);
  tex = { map, normal };
  return tex;
}

function chaikin(pts: [number, number][], it = 3) {
  let p = pts;
  for (let k = 0; k < it; k++) {
    const n: [number, number][] = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b] = [p[i], p[i + 1]];
      n.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    n.push(p[p.length - 1]);
    p = n;
  }
  return p;
}

/** Lathe whose v follows arc length, mapped into the terracotta strip. */
function lathe(profile: [number, number][], seg = 64) {
  const pts = chaikin(profile, 2).map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, seg);
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const uv = g.attributes.uv;
  const n = pts.length;
  for (let s = 0; s <= seg; s++)
    for (let j = 0; j < n; j++) {
      const [a, b] = inRegion(TERRA, s / seg, len[j] / len[n - 1]);
      uv.setXY(s * n + j, a, b);
    }
  return g;
}

const SOIL_Y = 0.412;

function soilDisc() {
  const R = 12;
  const A = 56;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  pos.push(0, SOIL_Y + 0.012, 0);
  uv.push(...inRegion(SOIL, 0.5, 0.5));
  for (let j = 1; j <= R; j++) {
    const rr = (j / R) * 0.293;
    for (let i = 0; i < A; i++) {
      const a = (i / A) * Math.PI * 2;
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr;
      const y = SOIL_Y + 0.012 * (1 - (rr / 0.293) ** 2) + 0.007 * vfbm(x * 2 + 0.5, z * 2 + 0.5, 6, 401, 3) - 0.0035;
      pos.push(x, y, z);
      uv.push(...inRegion(SOIL, 0.5 + x / 0.62, 0.5 + z / 0.62));
    }
  }
  for (let i = 0; i < A; i++) idx.push(0, 1 + ((i + 1) % A), 1 + i);
  for (let j = 1; j < R; j++)
    for (let i = 0; i < A; i++) {
      const a = 1 + (j - 1) * A + i;
      const b = 1 + (j - 1) * A + ((i + 1) % A);
      const c = a + A;
      const d = b + A;
      idx.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) {
    g.index!.array.reverse();
    g.computeVertexNormals();
  }
  return g;
}

type LeafSpec = { yaw: number; tilt: number; bend: number; lp: number; len: number; wid: number; r0: number; seed: number };

/** One leaf: its stalk and blade follow a spine that leans out and arches over. Upper face = +normal. */
function leaf(s: LeafSpec) {
  const tot = s.lp + s.len;
  const N = 40;
  const spine: THREE.Vector3[] = [];
  const phis: number[] = [];
  const p = new THREE.Vector3(0, 0, 0);
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const phi = s.tilt + s.bend * Math.pow(t, 1.5);
    spine.push(p.clone());
    phis.push(phi);
    p.add(new THREE.Vector3(0, Math.cos(phi), -Math.sin(phi)).multiplyScalar(tot / N));
  }
  const at = (sv: number) => {
    const f = clamp(sv / tot) * N;
    const i = Math.min(Math.floor(f), N - 1);
    const k = f - i;
    return { p: spine[i].clone().lerp(spine[i + 1], k), phi: phis[i] + (phis[i + 1] - phis[i]) * k };
  };
  const NU = 12;
  const NV = 26;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= NV; j++) {
    const v = j / NV;
    const { p: c, phi } = at(s.lp + v * s.len);
    const nrm = new THREE.Vector3(0, Math.sin(phi), Math.cos(phi));
    const w = (s.wid / 2) * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.72)), 0.85);
    for (let i = 0; i <= NU; i++) {
      const u = (i / NU) * 2 - 1;
      const x = u * w;
      const z = Math.abs(x) * 0.32 + 0.006 * Math.sin(v * 19 + s.seed) * u * u - 0.03 * x * x * 10 * v;
      pos.push(c.x + x, c.y + nrm.y * z, c.z + nrm.z * z);
      uv.push(...inRegion(LEAF, (u + 1) / 2, v));
    }
  }
  for (let j = 0; j < NV; j++)
    for (let i = 0; i < NU; i++) {
      const a = j * (NU + 1) + i;
      const b = a + 1;
      const c = a + NU + 1;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  const blade = new THREE.BufferGeometry();
  blade.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  blade.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  blade.setIndex(idx);
  blade.computeVertexNormals();
  // make the computed normal agree with the upper face
  const mid = Math.floor(NV / 2) * (NU + 1) + Math.floor(NU / 2);
  const { phi } = at(s.lp + 0.5 * s.len);
  if (blade.attributes.normal.getY(mid) * Math.sin(phi) + blade.attributes.normal.getZ(mid) * Math.cos(phi) < 0) {
    const ix = blade.index!.array;
    for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
    blade.computeVertexNormals();
  }
  const stalkPts = [];
  for (let i = 0; i <= 8; i++) stalkPts.push(at((s.lp + 0.03) * (i / 8)).p);
  const stalk = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stalkPts), 14, 0.0065, 7, false);
  stalk.deleteAttribute("uv");
  const m = new THREE.Matrix4().makeRotationY(s.yaw).premultiply(new THREE.Matrix4().makeTranslation(0, SOIL_Y - 0.01, 0));
  m.multiply(new THREE.Matrix4().makeTranslation(0, 0, -s.r0));
  blade.applyMatrix4(m);
  stalk.applyMatrix4(m);
  return { blade, stalk };
}

export type PlantParts = ReturnType<typeof buildPlant>;
let plant: ReturnType<typeof buildPlantRaw> | null = null;
export const buildPlant = () => (plant ??= buildPlantRaw());

function buildPlantRaw() {
  const pot = lathe([
    [0, 0.024],
    [0.15, 0.024],
    [0.178, 0.03],
    [0.187, 0.05],
    [0.282, 0.352],
    [0.29, 0.362],
    [0.322, 0.368],
    [0.331, 0.382],
    [0.334, 0.455],
    [0.33, 0.474],
    [0.316, 0.481],
    [0.302, 0.475],
    [0.296, 0.455],
    [0.282, 0.39],
    [0, 0.39],
  ]);
  const saucer = lathe([
    [0, 0],
    [0.24, 0],
    [0.272, 0.004],
    [0.292, 0.014],
    [0.336, 0.056],
    [0.346, 0.066],
    [0.34, 0.073],
    [0.33, 0.07],
    [0.292, 0.032],
    [0.27, 0.0215],
    [0, 0.0205],
  ]);
  const r = rng(77);
  const leaves: LeafSpec[] = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const inner = i < 3;
    leaves.push({
      yaw: i * 2.39996 + (r() - 0.5) * 0.3,
      tilt: inner ? 0.08 + r() * 0.2 : 0.35 + r() * 0.4,
      bend: inner ? 0.35 + r() * 0.35 : 0.6 + r() * 0.6,
      lp: inner ? 0.16 + r() * 0.08 : 0.08 + r() * 0.08,
      len: 0.34 + r() * 0.12,
      wid: 0.15 + r() * 0.05,
      r0: 0.01 + r() * 0.035,
      seed: r() * 10,
    });
  }
  const built = leaves.map(leaf);
  const blades = mergeGeometries(built.map((b) => b.blade))!;
  const stalks = mergeGeometries(built.map((b) => b.stalk))!;
  built.forEach((b) => (b.blade.dispose(), b.stalk.dispose()));
  return { pot, saucer, soil: soilDisc(), blades, stalks };
}

let mats: Record<"clay" | "soil" | "leaf" | "under" | "stalk", THREE.Material> | null = null;
function materials() {
  if (mats) return mats;
  const { map, normal } = textures();
  mats = {
    clay: new THREE.MeshPhysicalMaterial({
      map,
      normalMap: normal,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.9,
      sheen: 0.35,
      sheenRoughness: 0.8,
      sheenColor: new THREE.Color("#f3c7a8"),
      side: THREE.DoubleSide,
    }),
    soil: new THREE.MeshStandardMaterial({ map, normalMap: normal, normalScale: new THREE.Vector2(1.4, 1.4), roughness: 1 }),
    leaf: new THREE.MeshPhysicalMaterial({
      map,
      normalMap: normal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.42,
      clearcoat: 0.45,
      clearcoatRoughness: 0.32,
      side: THREE.FrontSide,
    }),
    under: new THREE.MeshPhysicalMaterial({
      map,
      color: "#c6d9b0",
      normalMap: normal,
      normalScale: new THREE.Vector2(-0.4, -0.4),
      roughness: 0.7,
      sheen: 0.4,
      sheenColor: new THREE.Color("#cfe6b8"),
      side: THREE.BackSide,
    }),
    stalk: new THREE.MeshStandardMaterial({ color: "#4a6a34", roughness: 0.55 }),
  };
  return mats;
}

export function PortalPlant(props: { position?: [number, number, number]; scale?: number }) {
  const g = buildPlant();
  const m = materials();
  return (
    <group {...props} dispose={null}>
      <mesh geometry={g.saucer} material={m.clay} castShadow receiveShadow />
      <mesh geometry={g.pot} material={m.clay} castShadow receiveShadow />
      <mesh geometry={g.soil} material={m.soil} receiveShadow />
      <mesh geometry={g.blades} material={m.leaf} castShadow receiveShadow />
      <mesh geometry={g.blades} material={m.under} castShadow receiveShadow />
      <mesh geometry={g.stalks} material={m.stalk} castShadow receiveShadow />
    </group>
  );
}
