import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * The cave behind Classport's portal, built once in code: a closed limestone
 * chamber (walls, a ceiling that slopes down toward the back, a floor with a
 * pool), stalactites and stalagmites, and the glow-worm colony with its silk
 * snares. Everything is in "cave space": the portal's centre is the origin and
 * the doorway is the ellipse RX x RY in the plane z = 0; the cave lies at z < 0.
 */

export const RX = 1.02;
export const RY = 1.42;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/* ---------- 3D gradient noise (Perlin) ---------- */
const perm = new Uint8Array(512);
{
  const r = rng(7);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
}
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (t: number, a: number, b: number) => a + t * (b - a);
function grad(h: number, x: number, y: number, z: number) {
  const u = h < 8 ? x : y;
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return (h & 1 ? -u : u) + (h & 2 ? -v : v);
}
/** Perlin noise, roughly -1..1. */
export function noise3(x: number, y: number, z: number) {
  const fx = Math.floor(x);
  const fy = Math.floor(y);
  const fz = Math.floor(z);
  const X = fx & 255;
  const Y = fy & 255;
  const Z = fz & 255;
  x -= fx;
  y -= fy;
  z -= fz;
  const u = fade(x);
  const v = fade(y);
  const w = fade(z);
  const A = perm[X] + Y;
  const AA = perm[A] + Z;
  const AB = perm[A + 1] + Z;
  const B = perm[X + 1] + Y;
  const BA = perm[B] + Z;
  const BB = perm[B + 1] + Z;
  return lerp(
    w,
    lerp(v, lerp(u, grad(perm[AA] & 15, x, y, z), grad(perm[BA] & 15, x - 1, y, z)), lerp(u, grad(perm[AB] & 15, x, y - 1, z), grad(perm[BB] & 15, x - 1, y - 1, z))),
    lerp(
      v,
      lerp(u, grad(perm[AA + 1] & 15, x, y, z - 1), grad(perm[BA + 1] & 15, x - 1, y, z - 1)),
      lerp(u, grad(perm[AB + 1] & 15, x, y - 1, z - 1), grad(perm[BB + 1] & 15, x - 1, y - 1, z - 1)),
    ),
  );
}
export function fbm3(x: number, y: number, z: number, oct = 4) {
  let s = 0;
  let a = 0.5;
  let f = 1;
  let n = 0;
  for (let o = 0; o < oct; o++) {
    s += a * noise3(x * f + o * 17.3, y * f, z * f);
    n += a;
    a *= 0.5;
    f *= 2.03;
  }
  return s / n;
}

/* ---------- the chamber ---------- */
const Z_FRONT = 0.5;
const Z_BACK = -6.5;
const CAP = -5.1;

/** Floor level: level with the classroom floor at the doorway and round the pool, rising toward the back. */
export const floorBase = (z: number) => -1.66 + 0.42 * smooth(-3.4, -6.3, z);
const ceilAt = (z: number) => 2.15 - 1.85 * Math.pow(clamp(-z / 6.3), 0.85);
const halfW = (z: number) => 3.1 - 0.8 * clamp(-z / 6.3);

export const POOL = { x: 0.3, z: -2.25, rx: 1.45, rz: 1.0 };
export function poolF(x: number, z: number) {
  const dx = (x - POOL.x) / POOL.rx;
  const dz = (z - POOL.z) / POOL.rz;
  const a = Math.atan2(dz, dx);
  return Math.sqrt(dx * dx + dz * dz) * (1 + 0.1 * Math.sin(a * 3 + 1.3) + 0.06 * Math.sin(a * 5 + 0.4));
}
export const WATER_Y = floorBase(POOL.z) - 0.035;

export function floorH(x: number, z: number) {
  const p = poolF(x, z);
  const basin = 0.16 * (1 - smooth(0.5, 1.1, p));
  const wall = 0.55 * Math.pow(smooth(0.55, 1.0, Math.abs(x) / halfW(z)), 1.5);
  const lumps = 0.07 * fbm3(x * 1.2, 3.1, z * 1.2, 3) * smooth(0.7, 1.2, p) + 0.018 * noise3(x * 6, 1.7, z * 6);
  return floorBase(z) + lumps - basin + wall;
}

const pw = (v: number, n: number) => Math.sign(v) * Math.pow(Math.abs(v), 2 / n);
const tmp = { x: 0, y: 0, z: 0 };

/** Point on the chamber surface for angle th round the cross-section (pi/2 = ceiling) at depth z. */
export function shell(th: number, z: number, raw = false) {
  const t = clamp((z - CAP) / (Z_BACK - CAP));
  const k = Math.sqrt(1 - t * t);
  const fl = floorBase(z);
  const cy = fl + 0.55;
  const hw = halfW(z) * k;
  const hT = (ceilAt(z) - cy) * k;
  const hB = 1.0 * k;
  const c = Math.cos(th);
  const s = Math.sin(th);
  const up = s > 0;
  let x = hw * pw(c, up ? 2.5 : 4);
  let y = cy + (up ? hT : hB) * pw(s, up ? 2.5 : 4);
  // displace outward along the cross-section normal (and back along -z on the end cap)
  let dx = x / Math.max(hw, 1e-3);
  let dy = (y - cy) / Math.max(up ? hT : hB, 1e-3);
  let dz = -t * 1.4;
  const dl = Math.hypot(dx, dy, dz) || 1;
  dx /= dl;
  dy /= dl;
  dz /= dl;
  // flowstone: big lumps stretched vertically, then finer knobbles
  const disp =
    0.34 * fbm3(x * 0.55, y * 0.28, z * 0.55, 4) + 0.1 * fbm3(x * 2.1, y * 1.1, z * 2.1, 3) + 0.03 * noise3(x * 7, y * 5, z * 7);
  x += dx * disp;
  y += dy * disp;
  let zz = z + dz * disp;
  if (!raw) {
    const f = floorH(x, zz);
    if (y < f) y = f;
  }
  if (zz > Z_FRONT) zz = Z_FRONT;
  tmp.x = x;
  tmp.y = y;
  tmp.z = zz;
  return tmp;
}

function chamber() {
  const NT = 184;
  const NZ = 112;
  const pos = new Float32Array(NT * (NZ + 1) * 3);
  for (let j = 0; j <= NZ; j++) {
    const u = j / NZ;
    const z = Z_FRONT + (Z_BACK - Z_FRONT) * (u < 0.75 ? u : 0.75 + (1 - Math.pow(1 - (u - 0.75) / 0.25, 1.6)) * 0.25);
    for (let i = 0; i < NT; i++) {
      const p = shell((i / NT) * Math.PI * 2 - Math.PI / 2, z);
      const o = (j * NT + i) * 3;
      pos[o] = p.x;
      pos[o + 1] = p.y;
      pos[o + 2] = p.z;
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NT; i++) {
      const a = j * NT + i;
      const b = j * NT + ((i + 1) % NT);
      const c = a + NT;
      const d = b + NT;
      idx.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // faces must point into the chamber: the floor's normal should point up
  const floorV = Math.round(NZ * 0.3) * NT + Math.round(NT * 0.0);
  if (g.attributes.normal.getY(floorV) < 0) {
    const ix = g.index!.array as Uint32Array | Uint16Array;
    for (let i = 0; i < ix.length; i += 3) {
      const t = ix[i + 1];
      ix[i + 1] = ix[i + 2];
      ix[i + 2] = t;
    }
    g.index!.needsUpdate = true;
    g.computeVertexNormals();
  }
  g.setAttribute("aTint", new THREE.BufferAttribute(new Float32Array(NT * (NZ + 1)), 1));
  return g;
}

/** A hanging (dir = -1) or standing (dir = 1) dripstone cone, irregular and slightly bent. */
function dripstone(base: THREE.Vector3, len: number, rb: number, dir: number, seed: number, tint: number) {
  const R = 16;
  const S = 11;
  const pos: number[] = [];
  const bx = (noise3(seed, 0.3, 0) * 0.5) * len * 0.25;
  const bz = (noise3(0.7, seed, 0) * 0.5) * len * 0.25;
  for (let j = 0; j <= R; j++) {
    const t = j / R;
    let r = rb * Math.pow(1 - t, 1.25) + 0.0035;
    r *= 1 + 0.22 * noise3(seed * 1.7, t * 5.5, 0.5); // growth bands
    const cx = base.x + bx * t * t;
    const cz = base.z + bz * t * t;
    const cy = base.y + dir * (t * len - 0.14);
    for (let i = 0; i < S; i++) {
      const a = (i / S) * Math.PI * 2;
      const rr = r * (1 + 0.16 * noise3(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6, t * 3));
      pos.push(cx + Math.cos(a) * rr, cy, cz + Math.sin(a) * rr);
    }
  }
  const tip = pos.length / 3;
  pos.push(base.x + bx, base.y + dir * (len - 0.14 + 0.012), base.z + bz);
  const top = pos.length / 3;
  pos.push(base.x, base.y - dir * 0.16, base.z);
  const idx: number[] = [];
  for (let j = 0; j < R; j++)
    for (let i = 0; i < S; i++) {
      const a = j * S + i;
      const b = j * S + ((i + 1) % S);
      const c = a + S;
      const d = b + S;
      if (dir < 0) idx.push(a, b, c, b, d, c);
      else idx.push(a, c, b, b, c, d);
    }
  for (let i = 0; i < S; i++) {
    const a = R * S + i;
    const b = R * S + ((i + 1) % S);
    if (dir < 0) idx.push(a, b, tip);
    else idx.push(a, tip, b);
    if (dir < 0) idx.push(i, top, (i + 1) % S);
    else idx.push(i, (i + 1) % S, top);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.setAttribute("aTint", new THREE.BufferAttribute(new Float32Array(pos.length / 3).fill(tint), 1));
  return g;
}

function boulder(c: THREE.Vector3, s: THREE.Vector3, seed: number) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 2);
  g.deleteAttribute("normal");
  g.deleteAttribute("uv");
  g = mergeVertices(g);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const n = 1 + 0.32 * fbm3(x * 1.3 + seed, y * 1.3, z * 1.3, 3) + 0.06 * noise3(x * 5, y * 5 + seed, z * 5);
    const flat = y < -0.2 ? 0.6 : 1;
    p.setXYZ(i, c.x + x * n * s.x, c.y + y * n * s.y * flat, c.z + z * n * s.z);
  }
  g.computeVertexNormals();
  g.setAttribute("aTint", new THREE.BufferAttribute(new Float32Array(p.count).fill(0.3), 1));
  return g;
}

export type CaveData = ReturnType<typeof buildCave>;

export function buildCave() {
  const r = rng(2024);
  const parts: THREE.BufferGeometry[] = [];
  const tipDrops: number[] = [];

  // Stalactites: a few heavy clusters plus loners, only where the ceiling is well above the floor.
  const clusters = [
    { th: 0.25, z: -3.4, n: 11, big: 0.95 },
    { th: -0.55, z: -2.3, n: 8, big: 0.7 },
    { th: 0.75, z: -1.7, n: 7, big: 0.6 },
    { th: -0.2, z: -4.7, n: 9, big: 0.55 },
  ];
  const spots: { th: number; z: number; len: number }[] = [];
  clusters.forEach((c) => {
    for (let i = 0; i < c.n; i++) {
      const lead = i === 0;
      spots.push({
        th: Math.PI / 2 + c.th + (lead ? 0 : (r() - 0.5) * 0.36),
        z: c.z + (lead ? 0 : (r() - 0.5) * 0.7),
        len: lead ? c.big : c.big * (0.2 + r() * 0.55),
      });
    }
  });
  for (let i = 0; i < 22; i++) spots.push({ th: Math.PI / 2 + (r() - 0.5) * 2.0, z: -0.9 - r() * 4.9, len: 0.08 + r() * r() * 0.5 });
  spots.forEach((s, i) => {
    const p = shell(s.th, s.z, true);
    const top = new THREE.Vector3(p.x, p.y, p.z);
    const room = top.y - floorH(top.x, top.z) - 0.45;
    const len = Math.min(s.len, room);
    if (len < 0.06 || top.z > -0.5) return;
    const rb = 0.03 + len * 0.13 + r() * 0.025;
    parts.push(dripstone(top, len, rb, -1, i * 3.1 + 5, 1));
    if (r() < 0.7) tipDrops.push(top.x, top.y - len + 0.14 - 0.03, top.z);
  });

  // Stalagmites round the pool, and boulders half-sunk in the floor.
  for (let i = 0, n = 0; i < 80 && n < 9; i++) {
    const x = (r() - 0.5) * 4.6;
    const z = -1.0 - r() * 4.4;
    if (poolF(x, z) < 1.25 || Math.abs(x) > halfW(z) - 0.6) continue;
    const len = 0.12 + r() * 0.38;
    const y = floorH(x, z) - 0.02;
    parts.push(dripstone(new THREE.Vector3(x, y, z), len + 0.14, 0.06 + len * 0.18, 1, 50 + i * 2.3, 1));
    n++;
  }
  for (let i = 0, n = 0; i < 120 && n < 14; i++) {
    const x = (r() - 0.5) * 5.2;
    const z = -0.7 - r() * 4.9;
    const big = n < 6;
    if (poolF(x, z) < (big ? 1.3 : 1.02) || Math.abs(x) > halfW(z) - 0.35) continue;
    const sz = big ? 0.16 + r() * 0.2 : 0.04 + r() * 0.06;
    const c = new THREE.Vector3(x, floorH(x, z) + sz * 0.3, z);
    parts.push(boulder(c, new THREE.Vector3(sz * (0.9 + r() * 0.5), sz * (0.75 + r() * 0.45), sz * (0.9 + r() * 0.4)), i * 1.37));
    n++;
  }
  const formations = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());

  // Glow worms: clustered over the ceiling and upper walls.
  const worms: number[] = [];
  const wormData: number[] = [];
  const threads: number[] = [];
  const threadAnc: number[] = [];
  const drops: number[] = [];
  const dropData: number[] = [];
  let tries = 0;
  while (worms.length / 3 < 760 && tries++ < 20000) {
    const th = Math.PI / 2 + (r() * 2 - 1) * 1.3;
    const z = -0.35 - r() * 5.7;
    const p = shell(th, z, true);
    const fl = floorH(p.x, p.z);
    if (p.y - fl < 0.55 || p.z > -0.3) continue;
    const clump = fbm3(p.x * 0.9, 7.7, p.z * 0.9, 3);
    if (r() > 0.18 + 0.82 * smooth(-0.2, 0.3, clump)) continue;
    const wx = p.x;
    const wy = p.y - 0.02;
    const wz = p.z;
    const phase = r() * Math.PI * 2;
    worms.push(wx, wy, wz);
    // size, brightness, twinkle phase, twinkle rate
    wormData.push(0.026 + r() * 0.022, 2.2 + r() * r() * 5.5, phase, 0.25 + r() * 0.9);
    const n = 1 + Math.floor(Math.pow(r(), 1.4) * 4.5);
    for (let k = 0; k < n; k++) {
      const tx = wx + (r() - 0.5) * 0.04;
      const tz = wz + (r() - 0.5) * 0.04;
      const ty = wy - 0.006;
      const len = Math.min(0.04 + Math.pow(r(), 2.2) * 0.85, ty - fl - 0.3);
      if (len < 0.04) continue;
      const tphase = r() * Math.PI * 2;
      const segs = Math.max(1, Math.ceil(len / 0.12));
      for (let q = 0; q < segs; q++) {
        threads.push(tx, ty - (len * q) / segs, tz, tx, ty - (len * (q + 1)) / segs, tz);
        threadAnc.push(ty, tphase, ty, tphase);
      }
      const gap = 0.024 + r() * 0.016;
      for (let d = 0.03 + r() * gap; d < len; d += gap * (0.85 + r() * 0.3)) {
        drops.push(tx, ty - d, tz);
        // size, brightness (lit by its worm), sway phase, anchor y
        dropData.push(0.0058 * (0.7 + r() * 0.7), 0.5 * Math.exp(-d * 1.6) + 0.14, tphase, ty);
      }
    }
  }
  for (let i = 0; i < tipDrops.length; i += 3) {
    drops.push(tipDrops[i], tipDrops[i + 1], tipDrops[i + 2]);
    dropData.push(0.011, 0.32, 0, tipDrops[i + 1]);
  }

  const shellGeo = chamber();
  const water = new THREE.PlaneGeometry(POOL.rx * 2.6, POOL.rz * 2.6, 1, 1);
  water.rotateX(-Math.PI / 2);
  water.translate(POOL.x, WATER_Y, POOL.z);

  const lines = new THREE.BufferGeometry();
  lines.setAttribute("position", new THREE.Float32BufferAttribute(threads, 3));
  lines.setAttribute("aAnc", new THREE.Float32BufferAttribute(threadAnc, 2));

  return {
    shell: shellGeo,
    formations,
    water,
    lines,
    worms: new Float32Array(worms),
    wormData: new Float32Array(wormData),
    drops: new Float32Array(drops),
    dropData: new Float32Array(dropData),
  };
}

let cave: CaveData | null = null;
export const getCave = () => (cave ??= buildCave());

/* ---------- textures (tileable, generated on canvases) ---------- */
function lattice(n: number, seed: number) {
  const r = rng(seed * 9973 + n);
  const a = new Float32Array(n);
  for (let i = 0; i < a.length; i++) a[i] = r();
  return a;
}
const lat = new Map<string, Float32Array>();
/** Tileable value noise on [0,1)^2 with `n` cells across (and `m` cells down, default n). */
export function vnoise(u: number, v: number, n: number, seed: number, m = n) {
  const key = `${n}x${m}:${seed}`;
  let L = lat.get(key);
  if (!L) lat.set(key, (L = lattice(n * m, seed)));
  const x = (((u % 1) + 1) % 1) * n;
  const y = (((v % 1) + 1) % 1) * m;
  const xi = Math.floor(x) % n;
  const yi = Math.floor(y) % m;
  const xf = x - Math.floor(x);
  const yf = y - Math.floor(y);
  const x1 = (xi + 1) % n;
  const y1 = (yi + 1) % m;
  const a = L[yi * n + xi];
  const b = L[yi * n + x1];
  const c = L[y1 * n + xi];
  const d = L[y1 * n + x1];
  const sx = xf * xf * (3 - 2 * xf);
  const sy = yf * yf * (3 - 2 * yf);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
export function vfbm(u: number, v: number, n: number, seed: number, oct = 4) {
  let s = 0;
  let a = 0.5;
  let t = 0;
  for (let o = 0; o < oct; o++) {
    s += a * vnoise(u, v, n << o, seed + o);
    t += a;
    a *= 0.5;
  }
  return s / t;
}

/** Height field -> RGBA normal map bytes (tangent space, +Y up in the image). */
export function heightToNormal(h: Float32Array, size: number, strength: number, out: Uint8ClampedArray, wrap = true) {
  const at = (x: number, y: number) => {
    if (wrap) return h[((y + size) % size) * size + ((x + size) % size)];
    return h[clamp(y, 0, size - 1) * size + clamp(x, 0, size - 1)];
  };
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y - 1) - at(x, y + 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      out[i] = (-dx / l) * 127.5 + 127.5;
      out[i + 1] = (-dy / l) * 127.5 + 127.5;
      out[i + 2] = (1 / l) * 127.5 + 127.5;
      out[i + 3] = 255;
    }
}

export function canvasTex(size: number, fill: (data: Uint8ClampedArray) => void, srgb: boolean) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  fill(img.data);
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

let rockTex: { normal: THREE.Texture; data: THREE.Texture } | null = null;
/** Limestone: a normal map (bedding planes, pitting, knobbly flowstone) and a data map (R tone, G wet streaks, B cavity). */
export function getRockTextures() {
  if (rockTex) return rockTex;
  const S = 512;
  const h = new Float32Array(S * S);
  const lo = new Float32Array(S * S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const warp = vfbm(u, v, 4, 3, 3);
      const strata = Math.pow(0.5 + 0.5 * Math.sin((v * 9 + warp * 1.6) * Math.PI * 2), 3);
      const big = vfbm(u, v, 4, 11, 5);
      const ridge = 1 - Math.abs(vfbm(u, v, 8, 15, 4) * 2 - 1);
      const fine = vfbm(u, v, 32, 21, 3);
      const grain = vnoise(u, v, 160, 25);
      const pit = Math.max(0, vnoise(u, v, 64, 31) - 0.76) * 2.2;
      h[y * S + x] = big * 0.42 + strata * 0.035 - Math.pow(ridge, 6) * 0.1 + fine * 0.22 + grain * 0.05 - pit * 0.25;
      lo[y * S + x] = big;
    }
  const normal = canvasTex(S, (d) => heightToNormal(h, S, 9, d), false);
  const data = canvasTex(
    S,
    (d) => {
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const u = x / S;
          const v = y / S;
          const i = (y * S + x) * 4;
          const tone = clamp(0.5 + (vfbm(u, v, 8, 41, 4) - 0.5) * 1.6 + (h[y * S + x] - 0.5) * 0.5);
          // wet runnels: narrow, stretched along v (down the walls)
          const run = vfbm(u, v, 4, 51, 2) * 0.4 + vnoise(u, v, 40, 61, 3) * 0.6;
          const wet = smooth(0.48, 0.66, run);
          const cav = clamp(0.5 + (h[y * S + x] - lo[y * S + x]) * 3.2);
          d[i] = tone * 255;
          d[i + 1] = wet * 255;
          d[i + 2] = cav * 255;
          d[i + 3] = 255;
        }
    },
    false,
  );
  rockTex = { normal, data };
  return rockTex;
}
