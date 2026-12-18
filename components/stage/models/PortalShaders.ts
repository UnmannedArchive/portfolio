/**
 * Shaders for Classport's portal. Everything inside the cave is drawn in "cave space"
 * (the doorway is the ellipse uRad in the plane z = 0) and runs through `throughDoor`:
 * a fragment survives only if the line from the eye to it passes through the doorway,
 * so the cave can be metres deep yet, from the side or back, the portal is a thin disc.
 * The depth it writes is the doorway's own depth plus a tiny offset that keeps the cave's
 * parts in the right order, so nothing outside (the plant, other models, the floor) can
 * poke into the cave or be hidden by it.
 */

export const DOOR = /* glsl */ `
  uniform vec3 uCam;
  uniform mat4 uMVP;
  uniform vec2 uRad;
  float throughDoor(vec3 P, out float d) {
    if (uCam.z <= 0.0 || P.z > 0.0) discard;
    float t = uCam.z / (uCam.z - P.z);
    vec3 H = vec3(uCam.xy + t * (P.xy - uCam.xy), 0.0);
    vec2 e = H.xy / uRad;
    if (dot(e, e) > 1.0) discard;
    d = length(P - H);
    vec4 c = uMVP * vec4(H, 1.0);
    return clamp((c.z / c.w) * 0.5 + 0.5 + 1.2e-4 * d / (d + 2.0), 0.0, 1.0);
  }
`;

const POOL = /* glsl */ `
  uniform vec4 uPool;
  float poolF(vec2 p) {
    vec2 d = (p - uPool.xy) / uPool.zw;
    float a = atan(d.y, d.x);
    return length(d) * (1.0 + 0.1 * sin(a * 3.0 + 1.3) + 0.06 * sin(a * 5.0 + 0.4));
  }
`;

const NOISE = /* glsl */ `
  float hash3(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float vnoise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
`;

const END = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

/* Light inside the cave (cave space): the classroom light spilling in through the doorway,
   the cool haze of the glow-worm colony from above, and fog that swallows the far end. */
const CAVE_LIGHT = /* glsl */ `
  const vec3 DOOR_LIGHT_POS = vec3(0.0, 0.25, 1.1);
  const vec3 DOOR_LIGHT = vec3(1.0, 0.92, 0.82);
  const vec3 SKY = vec3(0.15, 0.23, 0.31);
  const vec3 FOG = vec3(0.003, 0.008, 0.012);
  vec3 caveFog(vec3 c, float d) { return mix(c, FOG, 1.0 - exp(-d * 0.15)); }
`;

export const rockVert = /* glsl */ `
  attribute float aTint;
  varying vec3 vP;
  varying vec3 vN;
  varying float vTint;
  void main() {
    vP = position;
    vN = normal;
    vTint = aTint;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const rockFrag = /* glsl */ `
  uniform sampler2D uNrm;
  uniform sampler2D uDat;
  uniform float uLight;
  varying vec3 vP;
  varying vec3 vN;
  varying float vTint;
  ${DOOR}
  ${CAVE_LIGHT}
  vec3 triNormal(vec3 P, vec3 N, vec3 w, float s, float k) {
    vec3 tx = texture2D(uNrm, P.zy * s).xyz * 2.0 - 1.0;
    vec3 ty = texture2D(uNrm, P.xz * s).xyz * 2.0 - 1.0;
    vec3 tz = texture2D(uNrm, P.xy * s).xyz * 2.0 - 1.0;
    tx.xy *= k; ty.xy *= k; tz.xy *= k;
    tx = vec3(tx.xy + N.zy, abs(tx.z) * N.x);
    ty = vec3(ty.xy + N.xz, abs(ty.z) * N.y);
    tz = vec3(tz.xy + N.xy, abs(tz.z) * N.z);
    return normalize(tx.zyx * w.x + ty.xzy * w.y + tz.xyz * w.z);
  }
  vec3 triData(vec3 P, vec3 w, float s) {
    return texture2D(uDat, P.zy * s).rgb * w.x + texture2D(uDat, P.xz * s).rgb * w.y + texture2D(uDat, P.xy * s).rgb * w.z;
  }
  void main() {
    float d;
    gl_FragDepth = throughDoor(vP, d);
    vec3 N0 = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
    vec3 w = pow(abs(N0), vec3(4.0));
    w /= w.x + w.y + w.z;
    vec3 dat = triData(vP, w, 0.55) * 0.55 + triData(vP, w, 1.9) * 0.45;
    float tint = vTint;
    vec3 N = normalize(triNormal(vP, N0, w, 0.55, 0.75) + triNormal(vP, N0, w, 1.9, 0.4 - tint * 0.2) - N0);

    // dark blue-grey limestone; calcite formations paler and warmer
    vec3 base = mix(vec3(0.07, 0.08, 0.09), vec3(0.2, 0.2, 0.195), dat.r);
    base = mix(base, vec3(0.27, 0.275, 0.27) * (0.75 + 0.5 * dat.r), clamp(tint, 0.0, 1.0) * 0.85);
    base *= mix(0.45, 1.0, dat.b);
    float wet = clamp(dat.g * 1.2 + 0.12 + tint * 0.45 - max(N0.y, 0.0) * 0.15, 0.0, 1.0);
    base *= mix(1.0, 0.72, wet);
    float rough = mix(0.58, 0.12, wet);

    vec3 V = normalize(uCam - vP);
    float ndv = max(dot(N, V), 1e-3);
    vec3 Lv = DOOR_LIGHT_POS - vP;
    float ld = length(Lv);
    vec3 L = Lv / ld;
    vec3 Lc = DOOR_LIGHT * uLight * 4.0 / (1.0 + 0.22 * ld * ld);
    float ndl = max(dot(N, L), 0.0);
    vec3 H = normalize(L + V);
    float ndh = max(dot(N, H), 0.0);
    float a = rough * rough;
    float a2 = a * a;
    float dd = ndh * ndh * (a2 - 1.0) + 1.0;
    float D = a2 / (3.14159 * dd * dd);
    float F = 0.04 + 0.96 * pow(1.0 - max(dot(H, V), 0.0), 5.0);
    float G = 0.5 / (ndl * (ndv * (1.0 - a) + a) + ndv * (ndl * (1.0 - a) + a) + 1e-4);
    vec3 col = Lc * ndl * (base + D * F * G);

    // glow-worm haze: from above onto the floor, and close round them on the ceiling
    col += base * SKY * (0.55 + 0.9 * max(N.y, 0.0) + 1.4 * max(-N.y, 0.0));
    float Fv = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
    col += SKY * 0.9 * Fv * wet;
    gl_FragColor = vec4(caveFog(col, d), 1.0);
    ${END}
  }
`;

/* Billboards: glow worms (WORM), the droplets on their snares (DROP), and the worms' reflections in the pool (REFLECT). */
export const pointsVert = /* glsl */ `
  attribute vec3 iPos;
  attribute vec4 iData;
  uniform vec3 uCam;
  uniform float uTime;
  uniform float uPx;
  uniform float uWaterY;
  varying vec2 vUv;
  varying vec3 vP;
  varying float vB;
  vec3 sway(vec3 p, float anc, float ph) {
    float h = max(anc - p.y, 0.0);
    float k = 0.012 * pow(h, 1.4);
    return p + vec3(sin(uTime * 0.6 + ph) * k, 0.0, cos(uTime * 0.45 + ph * 1.3) * k * 0.7);
  }
  void main() {
    vec3 C = iPos;
    float size = iData.x;
    float bright = iData.y;
  #ifdef DROP
    C = sway(C, iData.w, iData.z);
  #else
    bright *= 0.6 + 0.4 * sin(uTime * iData.w + iData.z);
    bright *= 0.82 + 0.18 * sin(uTime * 0.21 + C.x * 0.8 + C.z * 0.6);
  #endif
  #ifdef REFLECT
    C.y = 2.0 * uWaterY - C.y;
    C.x += 0.012 * sin(uTime * 1.2 + iData.z * 4.0 + C.z * 5.0);
  #endif
    vec3 f = normalize(uCam - C);
    vec3 side = cross(vec3(0.0, 1.0, 0.0), f);
    vec3 rt = length(side) > 1e-3 ? normalize(side) : vec3(1.0, 0.0, 0.0);
  #if defined(DROP) || defined(REFLECT)
    vec3 up = vec3(0.0, 1.0, 0.0);
  #else
    vec3 up = cross(f, rt);
  #endif
    vec4 mv = modelViewMatrix * vec4(C, 1.0);
    float scale = length(modelViewMatrix[0].xyz);
    float px = size * scale * uPx / max(-mv.z, 1e-3);
    float grow = max(1.0, MINPX / px);
    size *= grow;
    vB = bright / (grow * grow);
    vec2 q = position.xy;
    vec3 P = C + rt * q.x * size + up * q.y * size * ASPECT;
    vUv = q;
    vP = P;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.0);
  }
`;

export const pointsFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uWaterY;
  varying vec2 vUv;
  varying vec3 vP;
  varying float vB;
  ${DOOR}
  ${POOL}
  void main() {
    float d;
    vec2 q = vUv;
  #ifdef REFLECT
    if (uCam.y <= uWaterY) discard;
    float t = (uCam.y - uWaterY) / (uCam.y - vP.y);
    vec3 Hw = uCam + t * (vP - uCam);
    float p = poolF(Hw.xz);
    if (p > 0.98) discard;
    gl_FragDepth = throughDoor(Hw, d) - 4e-7;
    float r2 = dot(q, q);
    if (r2 > 1.0) discard;
    vec3 col = uColor * vB * (exp(-r2 * 12.0) + exp(-r2 * 3.0) * 0.08) * 0.3 * (1.0 - smoothstep(0.7, 0.98, p));
    col *= exp(-d * 0.06);
  #elif defined(DROP)
    gl_FragDepth = throughDoor(vP, d);
    // teardrop: round below, drawn to a point above
    float c = -0.3;
    float w = q.y < c ? sqrt(max(0.0, 0.4 - (q.y - c) * (q.y - c))) : 0.632 * pow(max(0.0, 1.0 - (q.y - c) / (1.0 - c)), 1.6);
    float m = smoothstep(w, w - 0.18, abs(q.x));
    if (m <= 0.0) discard;
    vec2 hl = q - vec2(-0.2, -0.45);
    float spec = exp(-dot(hl, hl) * 28.0);
    vec3 col = uColor * vB * m * (0.5 + 1.8 * spec);
    col *= exp(-d * 0.1);
  #else
    gl_FragDepth = throughDoor(vP, d);
    float r2 = dot(q, q);
    if (r2 > 1.0) discard;
    vec3 col = uColor * vB * (exp(-r2 * 16.0) * 1.4 + exp(-r2 * 5.0) * (1.0 - r2) * 0.12);
    col *= exp(-d * 0.06);
  #endif
    gl_FragColor = vec4(col, 1.0);
    ${END}
  }
`;

export const threadVert = /* glsl */ `
  attribute vec2 aAnc;
  uniform float uTime;
  varying vec3 vP;
  varying float vH;
  void main() {
    vec3 p = position;
    float h = max(aAnc.x - p.y, 0.0);
    float k = 0.012 * pow(h, 1.4);
    p += vec3(sin(uTime * 0.6 + aAnc.y) * k, 0.0, cos(uTime * 0.45 + aAnc.y * 1.3) * k * 0.7);
    vP = p;
    vH = h;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

export const threadFrag = /* glsl */ `
  uniform vec3 uColor;
  varying vec3 vP;
  varying float vH;
  ${DOOR}
  void main() {
    float d;
    gl_FragDepth = throughDoor(vP, d);
    vec3 col = uColor * (0.02 + 0.1 * exp(-vH * 2.5)) * exp(-d * 0.12);
    gl_FragColor = vec4(col, 1.0);
    ${END}
  }
`;

export const waterVert = /* glsl */ `
  varying vec3 vP;
  void main() {
    vP = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const waterFrag = /* glsl */ `
  uniform float uTime;
  uniform float uLight;
  varying vec3 vP;
  ${DOOR}
  ${POOL}
  ${CAVE_LIGHT}
  void main() {
    float d;
    gl_FragDepth = throughDoor(vP, d);
    float p = poolF(vP.xz);
    float edge = 1.0 - smoothstep(0.8, 1.02, p);
    if (edge <= 0.001) discard;
    vec2 q = vP.xz;
    // slow ripples from drips: gradient of a few travelling waves
    vec2 g = vec2(0.0);
    g += vec2(7.0, 2.0) * cos(dot(q, vec2(7.0, 2.0)) + uTime * 0.7);
    g += vec2(-3.0, 9.0) * cos(dot(q, vec2(-3.0, 9.0)) - uTime * 0.9) * 0.7;
    vec2 r = q - vec2(0.6, -2.5);
    float rl = length(r);
    g += (r / max(rl, 1e-3)) * 22.0 * cos(rl * 22.0 - uTime * 2.2) * exp(-rl * 2.5) * 0.5;
    vec3 N = normalize(vec3(-g.x * 0.0022, 1.0, -g.y * 0.0022));
    vec3 V = normalize(uCam - vP);
    float ndv = max(dot(N, V), 0.0);
    float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
    vec3 R = reflect(-V, N);
    vec3 env = SKY * (0.35 + 0.5 * max(R.y, 0.0)) * 1.4;
    vec3 col = mix(vec3(0.002, 0.004, 0.006), env, fres);
    vec3 L = normalize(DOOR_LIGHT_POS - vP);
    vec3 H = normalize(L + V);
    col += DOOR_LIGHT * uLight * pow(max(dot(N, H), 0.0), 400.0) * 0.5;
    gl_FragColor = vec4(caveFog(col, d), edge * mix(0.82, 0.97, fres));
    ${END}
  }
`;

/* ---------- the doorway itself (portal space, scaled with `open`) ---------- */
export const rimVert = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vPos = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalMatrix * normal;
    vV = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

export const rimFrag = /* glsl */ `
  uniform float uTime;
  uniform float uBoost;
  uniform vec2 uR;
  uniform vec3 uColor;
  varying vec3 vPos;
  varying vec3 vN;
  varying vec3 vV;
  ${NOISE}
  void main() {
    float a = atan(vPos.y / uR.y, vPos.x / uR.x);
    vec3 c3 = vec3(cos(a) * 4.0, sin(a) * 4.0, uTime * 0.5);
    float flow = 0.55 * vnoise3(c3 + vec3(0.0, 0.0, -uTime * 0.2)) + 0.45 * sin(a * 9.0 - uTime * 1.4) * 0.5 + 0.22;
    float facing = abs(dot(normalize(vN), normalize(vV)));
    vec3 col = mix(uColor * 2.3, vec3(0.55, 0.9, 1.0) * 2.8, pow(facing, 3.0));
    gl_FragColor = vec4(col * (0.8 + 0.5 * flow) * uBoost, 1.0);
    ${END}
  }
`;

export const haloVert = /* glsl */ `
  attribute vec2 aWA;
  varying vec2 vWA;
  void main() {
    vWA = aWA;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const haloFrag = /* glsl */ `
  uniform float uTime;
  uniform float uBoost;
  uniform vec3 uColor;
  varying vec2 vWA;
  ${NOISE}
  void main() {
    float w = vWA.x;
    float a = vWA.y;
    vec3 c3 = vec3(cos(a) * 5.0, sin(a) * 5.0, 0.0);
    // wisps drift outward and round, like heat off the edge
    float n = vnoise3(c3 + vec3(0.0, 0.0, w * 7.0 - uTime * 0.45)) * 0.65 + vnoise3(c3 * 2.3 + vec3(uTime * 0.2, 0.0, w * 14.0 - uTime * 0.8)) * 0.35;
    float outer = w > 0.0 ? exp(-w * 26.0) * (0.12 + 0.5 * n * n) + exp(-w * 90.0) * 0.45 : 0.0;
    float inner = w <= 0.0 ? exp(w * 34.0) * (0.3 + 0.6 * n) * 0.45 : 0.0;
    float e = smoothstep(0.31, 0.2, w) * smoothstep(-0.2, -0.14, w);
    float k = (outer + inner) * e * uBoost;
    // premultiplied: tints what is behind toward cyan instead of washing it white
    gl_FragColor = vec4(uColor * k * 1.2, clamp(k * 0.85, 0.0, 0.9));
    ${END}
  }
`;

/** The back of the portal: a dark film with slow currents of light winding toward the middle. */
export const filmFrag = /* glsl */ `
  uniform float uTime;
  uniform float uBoost;
  uniform vec2 uR;
  uniform vec3 uColor;
  varying vec3 vPos;
  varying vec3 vN;
  varying vec3 vV;
  ${NOISE}
  void main() {
    vec2 e = vPos.xy / uR;
    float s = length(e);
    float a = atan(e.y, e.x) + s * 2.6 - uTime * 0.12;
    float n = vnoise3(vec3(cos(a) * 2.2, sin(a) * 2.2, s * 3.0 + uTime * 0.08));
    n = n * 0.7 + 0.3 * vnoise3(vec3(cos(a) * 6.0, sin(a) * 6.0, s * 8.0 - uTime * 0.15));
    float facing = abs(dot(normalize(vN), normalize(vV)));
    vec3 col = vec3(0.004, 0.009, 0.013);
    col += uColor * (0.012 + 0.11 * pow(n, 3.0)) * smoothstep(0.1, 1.0, s);
    col += uColor * 0.35 * pow(s, 14.0);
    col += vec3(0.05, 0.07, 0.09) * pow(1.0 - facing, 4.0);
    gl_FragColor = vec4(col * mix(1.0, uBoost, 0.5), 1.0);
    ${END}
  }
`;
