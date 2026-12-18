import * as THREE from "three";

/**
 * Procedural textures drawn once on a canvas and cached, so models get real surface detail
 * (grain, speckle, micro-bumps) without downloading image files.
 */

const cache = new Map<string, THREE.Texture>();

function hash(x: number, y: number, seed: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Tileable value noise, 0..1, summed over octaves. `freq` is cells across the tile. */
export function noise2(x: number, y: number, freq: number, seed = 1, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let f = freq;
  for (let o = 0; o < octaves; o++) {
    const xi = Math.floor(x * f);
    const yi = Math.floor(y * f);
    const xf = x * f - xi;
    const yf = y * f - yi;
    const w = (i: number, j: number) => hash(((xi + i) % f + f) % f, ((yi + j) % f + f) % f, seed + o);
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    sum += amp * (w(0, 0) * (1 - u) * (1 - v) + w(1, 0) * u * (1 - v) + w(0, 1) * (1 - u) * v + w(1, 1) * u * v);
    amp *= 0.5;
    f *= 2;
  }
  return sum / (1 - Math.pow(0.5, octaves));
}

function canvasTexture(key: string, size: number, draw: (img: ImageData) => void, color: boolean, repeat = 1) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  draw(img);
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.setScalar(repeat);
  t.anisotropy = 8;
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  cache.set(key, t);
  return t;
}

/** Height field (0..1) → tangent-space normal map. */
export function normalFromHeight(key: string, size: number, height: (u: number, v: number) => number, strength = 2, repeat = 1) {
  return canvasTexture(
    `n:${key}:${size}:${strength}`,
    size,
    (img) => {
      const h = new Float32Array(size * size);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x / size, y / size);
      const at = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)];
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
          const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
          const n = new THREE.Vector3(-dx, dy, 1).normalize();
          const i = (y * size + x) * 4;
          img.data[i] = (n.x * 0.5 + 0.5) * 255;
          img.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
          img.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
          img.data[i + 3] = 255;
        }
    },
    false,
    repeat,
  );
}

/** Greyscale map (roughness, AO, bump...) from a 0..1 function. */
export function greyMap(key: string, size: number, value: (u: number, v: number) => number, repeat = 1) {
  return canvasTexture(
    `g:${key}:${size}`,
    size,
    (img) => {
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const g = THREE.MathUtils.clamp(value(x / size, y / size), 0, 1) * 255;
          const i = (y * size + x) * 4;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
          img.data[i + 3] = 255;
        }
    },
    false,
    repeat,
  );
}

/** Colour map from a function returning [r, g, b] in 0..1 (sRGB). */
export function colorMap(key: string, size: number, value: (u: number, v: number) => [number, number, number], repeat = 1) {
  return canvasTexture(
    `c:${key}:${size}`,
    size,
    (img) => {
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const [r, g, b] = value(x / size, y / size);
          const i = (y * size + x) * 4;
          img.data[i] = THREE.MathUtils.clamp(r, 0, 1) * 255;
          img.data[i + 1] = THREE.MathUtils.clamp(g, 0, 1) * 255;
          img.data[i + 2] = THREE.MathUtils.clamp(b, 0, 1) * 255;
          img.data[i + 3] = 255;
        }
    },
    true,
    repeat,
  );
}

/** Fine micro-bump for moulded plastic / silicone: subtle, high frequency. */
export const microBump = (repeat = 4) => normalFromHeight("micro", 256, (u, v) => noise2(u, v, 64, 3, 3), 1.2, repeat);
