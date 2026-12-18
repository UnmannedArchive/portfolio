import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { roundedRect } from "../geometry";
import { colorMap, noise2, normalFromHeight } from "../textures";

/**
 * Geometry for a 6.3 inch Pro iPhone (71.5 x 149.6 x 8.25 mm), built to scale.
 * One millimetre is MM scene units, chosen so the screen keeps the size it always had (1.5 units wide).
 */
export const MM = 1.62 / 71.5;
export const BW = 71.5 * MM;
export const BH = 149.6 * MM;
export const HALF = (8.25 * MM) / 2;
/** Corner radius in plan, concentric with the screen's. */
export const BR = 0.295;

// The frame's cross section: a flat band around the sides that rolls over into the glass front and back.
const EDGE_IN = 0.026; // how far the rounded edge reaches in, seen from the front (about 1.2 mm)
const EDGE_DOWN = 0.032; // where the roll starts, measured down the side from the front face
const PROUD = 0.005; // the glass stands this far above the frame's lip
const LIP = EDGE_IN + 0.007; // inner edge of the lip, hidden under the glass
/** The glass panels start just inside the frame's rounded edge, leaving a hairline of lip. */
export const GLASS_IN = EDGE_IN + 0.0012;
export const GLASS_T = 0.02;
/** Half height of the flat band around the sides, where the buttons and the port sit. */
export const FLAT = HALF - EDGE_DOWN;

/** y of a point this many millimetres down from the top of the phone. */
export const fromTop = (mm: number) => BH / 2 - mm * MM;

type Seg = { len: number; arc: boolean; at: (f: number) => [number, number, number, number] };

/** The body's outline as one path, measured by length, running anticlockwise from the middle of the bottom edge. */
function outline() {
  const x = BW / 2 - BR;
  const y = BH / 2 - BR;
  const line = (ax: number, ay: number, bx: number, by: number): Seg => {
    const len = Math.hypot(bx - ax, by - ay);
    return { len, arc: false, at: (f) => [ax + (bx - ax) * f, ay + (by - ay) * f, (bx - ax) / len, (by - ay) / len] };
  };
  const arc = (cx: number, cy: number, a0: number): Seg => ({
    len: (BR * Math.PI) / 2,
    arc: true,
    at: (f) => {
      const a = a0 + (f * Math.PI) / 2;
      return [cx + BR * Math.cos(a), cy + BR * Math.sin(a), -Math.sin(a), Math.cos(a)];
    },
  });
  const segs = [
    line(0, -BH / 2, x, -BH / 2),
    arc(x, -y, -Math.PI / 2),
    line(BW / 2, -y, BW / 2, y),
    arc(x, y, 0),
    line(x, BH / 2, -x, BH / 2),
    arc(-x, y, Math.PI / 2),
    line(-BW / 2, y, -BW / 2, -y),
    arc(-x, -y, Math.PI),
    line(-x, -BH / 2, 0, -BH / 2),
  ];
  const starts: number[] = [];
  let total = 0;
  for (const s of segs) {
    starts.push(total);
    total += s.len;
  }
  const at = (s: number) => {
    let i = segs.length - 1;
    while (i > 0 && s < starts[i]) i--;
    return segs[i].at(THREE.MathUtils.clamp((s - starts[i]) / segs[i].len, 0, 1));
  };
  return { segs, starts, total, at };
}
type Outline = ReturnType<typeof outline>;

/** Points along part of the outline: dense on the corners, sparse on the straight runs. */
function samples(o: Outline, s0: number, s1: number) {
  const out = [s0];
  o.segs.forEach((seg, i) => {
    const a = Math.max(s0, o.starts[i]);
    const b = Math.min(s1, o.starts[i] + seg.len);
    if (b - a < 1e-6) return;
    const n = Math.max(1, Math.ceil((b - a) / (seg.arc ? 0.016 : 0.12)));
    for (let k = 1; k <= n; k++) out.push(a + ((b - a) * k) / n);
  });
  return out;
}

/** [d, z, normal d, normal z]: d is the distance out from the outline. */
type Pt = [number, number, number, number];

function section(): Pt[] {
  const top = HALF - PROUD;
  const rz = top - FLAT;
  const N = 14;
  const pts: Pt[] = [[-LIP, top, 0, 1]];
  const roll = (th: number, sign: number): Pt => {
    const nd = Math.cos(th) / EDGE_IN;
    const nz = Math.sin(th) / rz;
    const l = Math.hypot(nd, nz);
    return [-EDGE_IN + EDGE_IN * Math.cos(th), sign * (FLAT + rz * Math.sin(th)), nd / l, (sign * nz) / l];
  };
  for (let i = 0; i <= N; i++) pts.push(roll((Math.PI / 2) * (1 - i / N), 1));
  for (let k = 1; k <= 3; k++) pts.push([0, FLAT * (1 - k / 2), 1, 0]);
  for (let i = 0; i <= N; i++) pts.push(roll((Math.PI / 2) * (i / N), -1));
  pts.push([-LIP, -top, 0, -1], [-LIP, -top, -1, 0], [-LIP, top, -1, 0]);
  return pts;
}

/** Sweep the cross section along part of the outline. UVs run along the frame so the brushing (and the
 * anisotropic highlight) follows it around the corners. */
function loft(o: Outline, s0: number, s1: number, sec: Pt[], uScale: number) {
  const ss = samples(o, s0, s1);
  const vlen = [0];
  for (let j = 1; j < sec.length; j++) vlen.push(vlen[j - 1] + Math.hypot(sec[j][0] - sec[j - 1][0], sec[j][1] - sec[j - 1][1]));
  const pos: number[] = [];
  const nor: number[] = [];
  const tan: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (const s of ss) {
    const [px, py, tx, ty] = o.at(s);
    const nx = ty;
    const ny = -tx;
    sec.forEach(([d, z, nd, nz], j) => {
      pos.push(px + nx * d, py + ny * d, z);
      nor.push(nx * nd, ny * nd, nz);
      tan.push(tx, ty, 0, 1);
      uv.push(s * uScale, vlen[j] * 2);
    });
  }
  const m = sec.length;
  for (let i = 0; i < ss.length - 1; i++)
    for (let j = 0; j < m - 1; j++) {
      const a = i * m + j;
      const b = a + m;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("tangent", new THREE.Float32BufferAttribute(tan, 4));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** The titanium band, split where the plastic antenna lines cross it. `cuts` are points on the outline. */
export function frameGeometry(cuts: [number, number][], width = 0.024) {
  const o = outline();
  const sec = section();
  const uScale = Math.round(o.total * 2) / o.total; // whole brush tiles around the loop, so there is no seam
  const locate = (x: number, y: number) => {
    let best = 0;
    let bd = Infinity;
    for (let k = 0; k < 4000; k++) {
      const s = (k / 4000) * o.total;
      const [px, py] = o.at(s);
      const d = (px - x) ** 2 + (py - y) ** 2;
      if (d < bd) [bd, best] = [d, s];
    }
    return best;
  };
  const at = cuts.map(([x, y]) => locate(x, y)).sort((a, b) => a - b);
  const metal: THREE.BufferGeometry[] = [];
  const bands: THREE.BufferGeometry[] = [];
  let from = 0;
  for (const c of at) {
    metal.push(loft(o, from, c - width / 2, sec, uScale));
    bands.push(loft(o, c - width / 2, c + width / 2, sec, uScale));
    from = c + width / 2;
  }
  metal.push(loft(o, from, o.total, sec, uScale));
  return { metal: mergeGeometries(metal)!, bands: mergeGeometries(bands)! };
}

/** Rounded slab centred on z = 0 with soft edges. Flat faces get exactly flat normals so they don't streak. */
export function plate(w: number, h: number, r: number, depth: number, bevel: number, bevelSegments = 8, curveSegments = 24) {
  const core = Math.max(depth - bevel * 2, 0.0001);
  const g = new THREE.ExtrudeGeometry(roundedRect(w, h, Math.min(r, Math.min(w, h) / 2 - 1e-4)), {
    depth: core,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments,
    curveSegments,
  });
  g.translate(0, 0, -core / 2);
  g.deleteAttribute("normal");
  const out = toCreasedNormals(g, 0.7);
  const p = out.attributes.position;
  const n = out.attributes.normal;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    c.fromBufferAttribute(p, i + 2).sub(a);
    b.cross(c).normalize();
    if (Math.abs(b.z) > 0.9999) for (let k = 0; k < 3; k++) n.setXYZ(i + k, 0, 0, Math.sign(b.z));
  }
  return out;
}

/** Turned part from a profile of [radius, height] points, axis along +y. */
export function lathe(points: [number, number][], segments = 72) {
  const g = new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  );
  g.deleteAttribute("normal");
  return toCreasedNormals(g, 0.6);
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const FACES = {
  right: [V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)],
  left: [V(0, 1, 0), V(0, 0, -1), V(-1, 0, 0)],
  bottom: [V(1, 0, 0), V(0, 0, 1), V(0, -1, 0)],
} as const;
export type Face = keyof typeof FACES;

/** Move a part built facing +z onto the outside of the frame. `along` is y on the sides and x on the bottom;
 * `out` is how far its centre sits outside the flat band. */
export function onFrame(g: THREE.BufferGeometry, face: Face, along: number, out: number) {
  const [x, y, z] = FACES[face];
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  if (face === "right") m.setPosition(BW / 2 + out, along, 0);
  else if (face === "left") m.setPosition(-BW / 2 - out, along, 0);
  else m.setPosition(along, -BH / 2 - out, 0);
  return g.applyMatrix4(m);
}

/** A pill that stands `proud` out of the frame, with only a soft edge showing. */
export function inlay(face: Face, along: number, len: number, thick: number, proud: number, bevel = 0.0012) {
  return onFrame(plate(len, thick, thick / 2, 0.01, bevel, 4, 12), face, along, proud - 0.005);
}

/** Lengthwise brushing on the titanium. */
export const brushed = () =>
  normalFromHeight("phone-brush", 512, (u, v) => 0.8 * noise2(0.5, v, 128, 7, 2) + 0.2 * noise2(u, v, 32, 9, 3), 3);

/** The fine etched texture of the matte back glass. */
export const frost = () => normalFromHeight("phone-frost", 256, (u, v) => noise2(u, v, 128, 5, 2), 1.5, 6);

/** The flash's diffuser: a warm Fresnel lens with fine rings. */
export const flashMap = () =>
  colorMap("phone-flash", 128, (u, v) => {
    const r = Math.hypot(u - 0.5, v - 0.5) * 2;
    const k = 0.74 + 0.1 * (0.5 + 0.5 * Math.cos(r * 38)) - 0.14 * r * r;
    return [k, k * 0.95, k * 0.84];
  });

/** Glass reflection added on top of a lit surface. The added light rolls off softly towards `cap`, so even
 * a grazing view of a bright light can't wash the picture out or push it past the bloom threshold. */
export function glassReflection(cap: number, roughness = 0.07, envMap: THREE.Texture | null = null) {
  const m = new THREE.MeshPhysicalMaterial({
    color: "#000000",
    roughness,
    ior: 1.5,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    envMap,
  });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <dithering_fragment>",
      `gl_FragColor.rgb = ${cap.toFixed(4)} * ( 1.0 - exp( - gl_FragColor.rgb / ${cap.toFixed(4)} ) );\n#include <dithering_fragment>`,
    );
  };
  m.customProgramCacheKey = () => `phone-glass-${cap}`;
  return m;
}

/** A small neutral studio for the parts on the back. The shared studio's lights all sit in front, so from behind
 * the phone only sees the warm room; glass there reflects this instead: a broad softbox above and behind the
 * camera, two soft side strips and a faintly warm floor. */
export const backStudio = () => {
  const t = colorMap("phone-back-studio", 256, (u, v) => {
    const lat = (0.5 - v) * Math.PI;
    const phi = (u - 0.5) * Math.PI * 2;
    const d = new THREE.Vector3(Math.cos(phi) * Math.cos(lat), Math.sin(lat), Math.sin(phi) * Math.cos(lat));
    const box = (x: number, y: number, z: number, w: number) => Math.exp(-(d.angleTo(new THREE.Vector3(x, y, z)) ** 2) / (w * w));
    const strip = (x: number, z: number) => {
      const a = Math.atan2(d.z, d.x) - Math.atan2(z, x);
      const h = Math.atan2(Math.sin(a), Math.cos(a));
      return Math.exp(-(h * h) / 0.05) * Math.exp(-(lat * lat) / 0.5);
    };
    const k = 0.9 * box(0.1, 0.24, -1, 0.34) + 0.25 * box(0, 0.6, -1, 0.6) + 0.45 * strip(-1, -0.7) + 0.45 * strip(1, -0.7);
    const base = d.y > 0 ? 0.16 + 0.08 * d.y : 0.13;
    const warm = d.y > 0 ? 0 : 0.035;
    return [base + warm + k, base + warm * 0.4 + k, base + k * 0.98];
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
};
