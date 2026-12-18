import * as THREE from "three";
import { CHAINS, CUT_Y } from "./HandRig";

/**
 * Matte sculpted-porcelain skin. Detail is computed per pixel from each fragment's rest-pose position,
 * so it sticks to the hand as it moves: glossy nails set in a soft groove, flexion creases on the palm
 * side of every joint, faint knuckle wrinkles, the three main palm lines, wrist creases, and a fine clay
 * grain. The wrist cut reads as unglazed bisque. Fine lines fade out when they get smaller than a pixel.
 */

const f = (n: number) => n.toFixed(5);
const v3 = (v: THREE.Vector3) => `vec3(${f(v.x)}, ${f(v.y)}, ${f(v.z)})`;

/** Palm lines as polylines in the palm plane (hand-space xy), sampled from gentle curves. */
const LINES: [number, number][][] = [
  // Thenar crease: from between thumb and index, curving round the thumb pad toward the wrist.
  [[-0.31, 0.7], [-0.2, 0.62], [-0.11, 0.5], [-0.07, 0.36], [-0.07, 0.22], [-0.1, 0.11]],
  // Proximal transverse crease.
  [[-0.31, 0.71], [-0.15, 0.66], [0.02, 0.61], [0.17, 0.56], [0.29, 0.51]],
  // Distal transverse crease, ending between index and middle.
  [[0.39, 0.66], [0.26, 0.7], [0.12, 0.74], [0.0, 0.78], [-0.12, 0.84]],
];

function chainGLSL(ci: number) {
  const c = CHAINS[ci];
  const [L1, L2, L3] = c.len;
  const s1 = L1, s2 = L1 + L2, Lt = s2 + L3;
  const r3 = c.rad[3];
  const nailW = r3 * 1.1 * 0.6;
  const nailL = L3 * 0.29;
  const nailY = s2 + L3 * 0.63;
  const base = c.thumb ? `groove(y - ${f(s1)}, 0.004, fp) * 0.8` : `groove(y - ${f(0.115)}, 0.0045, fp) * 0.9`;
  return `
  {
    vec3 q = p - ${v3(c.base)};
    float x = dot(q, ${v3(c.x)}), y = dot(q, ${v3(c.y)}), z = dot(q, ${v3(c.z)});
    float rho = max(length(vec2(x / 1.1, z)), 1e-4);
    float rr = mix(${f(c.rad[0])}, ${f(r3)}, clamp(y / ${f(Lt)}, 0.0, 1.0));
    float on = (1.0 - smoothstep(rr * 1.3, rr * 1.75, rho)) * smoothstep(-0.07, 0.0, y) * (1.0 - smoothstep(${f(Lt)}, ${f(Lt + 0.02)}, y));
    float cz = z / rho;
    float pal = smoothstep(-0.2, -0.6, cz) * on;
    float dor = smoothstep(0.25, 0.7, cz) * on;
    float cr = ${base};
    cr += groove(y - ${f(s1 + 0.011)}, 0.0034, fp) + groove(y - ${f(s1 - 0.011)}, 0.0034, fp) * 0.8;
    cr += groove(y - ${f(s2)}, 0.003, fp) * 0.9;
    hdCrease += cr * pal;
    float bow = 0.3 * x * x / rr;
    float top = 1.0 - smoothstep(0.45 * rr, 0.85 * rr, abs(x));
    float wr = groove(y - ${f(s1 - 0.024)} - bow, 0.0026, fp) + groove(y - ${f(s1)} - bow, 0.0026, fp) + groove(y - ${f(s1 + 0.022)} - bow, 0.0026, fp) * 0.7;
    wr += (groove(y - ${f(s2 - 0.008)} - bow, 0.0022, fp) + groove(y - ${f(s2 + 0.01)} - bow, 0.0022, fp)) * 0.6;
    hdCrease += wr * dor * top * 0.4;
    float nd = sdRoundRect(vec2(x, y - ${f(nailY)}), vec2(${f(nailW)}, ${f(nailL)}), ${f(nailW * 0.85)});
    float side = smoothstep(0.1, 0.42, cz) * step(0.0, y - ${f(s2)});
    float aa = max(fp, 0.0012);
    float nail = (1.0 - smoothstep(-aa, aa, nd)) * side;
    hdNail = max(hdNail, nail);
    float fold = groove(nd - 0.004, 0.0028, fp) * side * (1.0 - smoothstep(${f(nailY + nailL * 0.3)}, ${f(nailY + nailL * 0.9)}, y));
    hdH += nail * 0.0028 - fold * 0.0024;
    hdLunula = max(hdLunula, nail * (1.0 - smoothstep(0.0, ${f(nailL * 0.5)}, y - ${f(nailY - nailL)})));
  }`;
}

function lineGLSL(pts: [number, number][]) {
  const segs: string[] = [];
  for (let i = 0; i < pts.length - 1; i++)
    segs.push(`d = min(d, segDist(p.xy, vec2(${f(pts[i][0])}, ${f(pts[i][1])}), vec2(${f(pts[i + 1][0])}, ${f(pts[i + 1][1])})));`);
  const a = pts[0], b = pts[pts.length - 1];
  return `
  {
    float d = 1e3;
    ${segs.join("\n    ")}
    float ends = min(length(p.xy - vec2(${f(a[0])}, ${f(a[1])})), length(p.xy - vec2(${f(b[0])}, ${f(b[1])})));
    hdCrease += groove(d, 0.0048, fp) * smoothstep(0.0, 0.09, ends) * palm;
  }`;
}

const PARS = /* glsl */ `
varying vec3 vRest;
float hdH, hdNail, hdCrease, hdCut, hdLunula;
float hdHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float hdNoise(vec3 x) {
  vec3 i = floor(x), u = fract(x);
  u = u * u * (3.0 - 2.0 * u);
  return mix(mix(mix(hdHash(i), hdHash(i + vec3(1, 0, 0)), u.x), mix(hdHash(i + vec3(0, 1, 0)), hdHash(i + vec3(1, 1, 0)), u.x), u.y),
             mix(mix(hdHash(i + vec3(0, 0, 1)), hdHash(i + vec3(1, 0, 1)), u.x), mix(hdHash(i + vec3(0, 1, 1)), hdHash(i + vec3(1, 1, 1)), u.x), u.y), u.z);
}
// A soft groove of width w at distance d, widened and weakened when it would be thinner than a pixel.
float groove(float d, float w, float fp) { float we = max(w, fp * 1.3); return (w / we) * exp(-d * d / (we * we)); }
float sdRoundRect(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float segDist(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }

void handDetail(vec3 p) {
  float fp = length(fwidth(p)) * 0.7;
  hdH = 0.0; hdNail = 0.0; hdCrease = 0.0; hdLunula = 0.0;
  ${CHAINS.map((_, i) => chainGLSL(i)).join("")}
  // Palm lines and wrist creases, palm side only.
  float palm = smoothstep(-0.04, -0.1, p.z) * smoothstep(0.02, 0.08, p.y);
  ${LINES.map(lineGLSL).join("")}
  float wrist = smoothstep(-0.05, -0.12, p.z) * (1.0 - smoothstep(0.12, 0.2, abs(p.x)));
  hdCrease += (groove(p.y - 0.035, 0.004, fp) + groove(p.y + 0.035, 0.0035, fp) * 0.7) * wrist;
  hdCrease = min(hdCrease, 1.4);
  hdH -= hdCrease * 0.0026;
  // Clay grain: fine speckle plus a slow hand-made undulation.
  float g1 = (hdNoise(p * 150.0) - 0.5) * (1.0 - smoothstep(0.0015, 0.0045, fp));
  float g2 = (hdNoise(p * 48.0) - 0.5) * (1.0 - smoothstep(0.005, 0.014, fp));
  hdH += (g1 * 0.0003 + g2 * 0.0005) * (1.0 - hdNail * 0.8) + (hdNoise(p * 7.0) - 0.5) * 0.0009;
  hdCut = smoothstep(${f(CUT_Y + 0.007)}, ${f(CUT_Y + 0.001)}, p.y);
}

// Bump from a height in rest units (Mikkelsen's surface-gradient method, kept unnormalised so scale is real).
vec3 hdPerturb(vec3 surf, vec3 n, float h, float faceDir) {
  vec3 sx = dFdx(surf), sy = dFdy(surf);
  float k = (length(sx) + length(sy)) / max(length(dFdx(vRest)) + length(dFdy(vRest)), 1e-7);
  vec2 dh = vec2(dFdx(h), dFdy(h)) * k;
  vec3 r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1) * faceDir;
  vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2);
  return normalize(abs(det) * n - grad);
}
`;

export function makeHandMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    color: "#ece5dc",
    roughness: 0.56,
    metalness: 0,
    sheen: 0.45,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color("#fff1e6"),
    clearcoat: 0.08,
    clearcoatRoughness: 0.42,
    specularIntensity: 0.55,
  });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\n${PARS}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        handDetail(vRest);
        diffuseColor.rgb *= 1.0 - 0.16 * clamp(hdCrease, 0.0, 1.0);
        diffuseColor.rgb *= 1.0 + (hdNoise(vRest * 11.0) - 0.5) * 0.05;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.84, 0.8), hdNail * 0.75);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97, 0.94, 0.91), hdLunula * 0.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.73, 0.67), hdCut);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor + 0.06 * clamp(hdCrease, 0.0, 1.0), 0.3, hdNail);
        roughnessFactor = mix(roughnessFactor, 0.9, hdCut);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        normal = hdPerturb(-vViewPosition, normal, hdH * (1.0 - hdCut * 0.7), faceDirection);`,
      )
      .replace(
        "#include <lights_physical_fragment>",
        `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
        material.clearcoat = mix(material.clearcoat, 0.85, hdNail) * (1.0 - hdCut);
        material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.12, hdNail);
        #endif
        #ifdef USE_SHEEN
        material.sheenColor *= 1.0 - hdCut;
        #endif`,
      );
  };
  m.customProgramCacheKey = () => "signspeak-hand-v1";
  return m;
}
