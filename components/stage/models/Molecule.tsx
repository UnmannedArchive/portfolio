"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { greyMap, microBump, noise2, normalFromHeight } from "../textures";
import { useReducedMotion } from "../useReducedMotion";
import { buildLayout, MOLECULE_FORMULAS, MOLECULE_NAMES, PLINTH_TOP, RADIUS, ROD, type El } from "./MoleculeData";
import { MoleculePlinth } from "./MoleculePlinth";

/**
 * Lattice's demo compound, glycol dibenzoate, as a lab-grade ball-and-stick model
 * with every hydrogen: glossy ceramic atoms on satin metal rods, floating over a
 * hexagonal navy plinth. `variant` swaps the glycol linker between the two
 * benzoates (shared atoms glide, new ones grow in, old ones shrink away).
 * `checking` (0..1) is the progress of a patent-search scan: a sheet of teal light
 * sweeps across and atoms light up as it passes. Lowest point: y = -1.5.
 */

export { MOLECULE_FORMULAS, MOLECULE_NAMES };

const L = buildLayout();
const N = L.keys.length;
const S = L.scale;
const TEAL = new THREE.Color("#3aa6b9");
const GLOW = new THREE.Color("#7fe3f2");
const ELS: El[] = ["C", "O", "H"];
const MORPH = 1.15; // seconds
/** Scan sweep range across x (fixed, so the sheet moves the same for every variant). */
const SWEEP: [number, number] = [-1.75, 1.75];

/** Parent of each atom in the first molecule that has it (always earlier in the list). */
const HOME = L.keys.map((_, i) => {
  for (let v = 0; v < L.pos.length; v++) if (L.pos[v][i]) return L.parent[v][i];
  return -1;
});

/** Rod instances: one per single/aromatic bond, two per double bond. */
const SLOTS: { bond: number; side: number }[] = [];
L.bonds.forEach((b, i) => {
  if (b.kind === "double") SLOTS.push({ bond: i, side: 1 }, { bond: i, side: -1 });
  else SLOTS.push({ bond: i, side: 0 });
});
const INNER = L.bonds.flatMap((b, i) => (b.kind === "aromatic" ? [i] : []));

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const hash = (i: number, k: number) => {
  const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453;
  return s - Math.floor(s);
};

const haloVertex = /* glsl */ `
  varying vec3 vColor;
  varying float vFres;
  void main() {
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * normal);
    vFres = 1.0 - abs(dot(n, normalize(-mv.xyz)));
    vColor = instanceColor;
    gl_Position = projectionMatrix * mv;
  }
`;
const haloFragment = /* glsl */ `
  uniform vec3 uColor;
  varying vec3 vColor;
  varying float vFres;
  void main() {
    float a = clamp(vColor.r * (0.22 + 1.1 * pow(vFres, 2.0)), 0.0, 1.0);
    gl_FragColor = vec4(uColor, a);
  }
`;
const sheetVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const sheetFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float edge = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
    float vert = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
    float lines = 0.8 + 0.2 * sin(vUv.y * 360.0);
    float core = 0.16 + 0.5 * pow(1.0 - abs(vUv.x - 0.5) * 2.0, 6.0);
    gl_FragColor = vec4(uColor, edge * vert * lines * core * uOpacity);
  }
`;

export function Molecule({ variant = 0, checking = 0, still = false }: { variant?: number; checking?: number; still?: boolean }) {
  const reduced = useReducedMotion();
  const want = Math.max(0, Math.min(L.pos.length - 1, Math.round(variant) || 0));

  const scene = useMemo(() => {
    // Ceramic: a fine speckle in the base roughness under a smooth clearcoat with orange peel.
    const speck = greyMap("lattice-ceramic", 512, (u, v) => 0.7 + 0.45 * noise2(u, v, 64, 9, 3), 2);
    const peel = microBump(3);
    const brushed = normalFromHeight("lattice-brushed", 256, (u, v) => noise2(u, v * 0.0625, 128, 5, 2), 1.4);
    const ceramic = (color: string, roughness: number) =>
      new THREE.MeshPhysicalMaterial({
        color,
        roughness,
        roughnessMap: speck,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        clearcoatNormalMap: peel,
        clearcoatNormalScale: new THREE.Vector2(0.05, 0.05),
      });
    const mats: Record<El, THREE.MeshPhysicalMaterial> = {
      C: ceramic("#1d2229", 0.36),
      O: ceramic("#b5141f", 0.34),
      H: ceramic("#f1efe9", 0.42),
    };
    mats.C.sheen = 0.3;
    mats.C.sheenColor.set("#6a7a8c");
    const metal = new THREE.MeshPhysicalMaterial({
      color: "#cfd3d8",
      metalness: 1,
      roughness: 0.3,
      anisotropy: 0.7,
      normalMap: brushed,
      normalScale: new THREE.Vector2(0.25, 0.25),
    });
    const sphere = { C: new THREE.SphereGeometry(1, 36, 24), O: new THREE.SphereGeometry(1, 36, 24), H: new THREE.SphereGeometry(1, 24, 16) };
    const atoms = ELS.map((e) => {
      const idx = L.el.flatMap((x, i) => (x === e ? [i] : []));
      const m = new THREE.InstancedMesh(sphere[e], mats[e], idx.length);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      return { e, idx, m };
    });

    const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true);
    const rods = new THREE.InstancedMesh(rodGeo, metal, SLOTS.length);
    rods.castShadow = rods.receiveShadow = true;
    rods.frustumCulled = false;
    const innerGeo = new THREE.CapsuleGeometry(ROD.inner * S, ROD.innerLen * 1.39 * S - ROD.inner * S * 2, 6, 12);
    const inner = new THREE.InstancedMesh(innerGeo, metal, INNER.length);
    inner.castShadow = inner.receiveShadow = true;
    inner.frustumCulled = false;

    const haloMat = new THREE.ShaderMaterial({
      vertexShader: haloVertex,
      fragmentShader: haloFragment,
      uniforms: { uColor: { value: GLOW.clone().multiplyScalar(2.2) } },
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const haloGeo = new THREE.SphereGeometry(1, 20, 14);
    const halo = new THREE.InstancedMesh(haloGeo, haloMat, N);
    halo.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    halo.frustumCulled = false;
    halo.visible = false;
    halo.renderOrder = 2;

    const top = Math.max(...L.bounds.map((b) => b[3]));
    const depth = Math.max(...L.bounds.map((b) => b[5] - b[4]));
    const sheetH = top + 0.12 - (PLINTH_TOP + 0.08);
    const sheetGeo = new THREE.PlaneGeometry(depth + 0.5, sheetH);
    const sheetMat = new THREE.ShaderMaterial({
      vertexShader: sheetVertex,
      fragmentShader: sheetFragment,
      uniforms: { uColor: { value: TEAL.clone().multiplyScalar(1.25) }, uOpacity: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const sheet = new THREE.Mesh(sheetGeo, sheetMat);
    sheet.rotation.y = Math.PI / 2;
    sheet.position.y = PLINTH_TOP + 0.08 + sheetH / 2;
    sheet.visible = false;
    sheet.renderOrder = 3;

    const seam = new THREE.MeshBasicMaterial({ color: TEAL.clone().multiplyScalar(0.55), toneMapped: false });

    const dispose = () => {
      [sphere.C, sphere.O, sphere.H, rodGeo, innerGeo, haloGeo, sheetGeo].forEach((g) => g.dispose());
      [mats.C, mats.O, mats.H, metal, haloMat, sheetMat, seam].forEach((m) => m.dispose());
      [...atoms.map((a) => a.m), rods, inner, halo].forEach((m) => m.dispose());
    };
    return { atoms, rods, inner, halo, sheet, sheetMat, seam, dispose };
  }, []);
  useEffect(() => scene.dispose, [scene]);

  // Animation state: base positions/scales (no vibration), the morph start, and the target.
  const st = useMemo(() => {
    const cur = new Float32Array(N * 3);
    const curS = new Float32Array(N);
    const p0 = L.pos[want];
    L.keys.forEach((_, i) => {
      let a = i;
      while (a >= 0 && !p0[a]) a = HOME[a];
      const p = p0[a]!;
      cur.set(p, i * 3);
      curS[i] = p0[i] ? 1 : 0;
    });
    const bCur = new Float32Array(L.bonds.length);
    L.bonds.forEach((_, b) => (bCur[b] = L.hasBond[want][b] ? 1 : 0));
    return {
      target: want,
      t: 1,
      dur: MORPH,
      cur,
      curS,
      from: cur.slice(),
      fromS: curS.slice(),
      anchor: new Int16Array(N).fill(-1),
      bCur,
      bFrom: bCur.slice(),
      disp: new Float32Array(N * 3),
      glow: new Float32Array(N),
      dirty: true,
      lastCheck: -1,
    };
    // Initial layout only; later changes morph in useFrame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tmp = useMemo(
    () => ({
      m: new THREE.Matrix4(),
      q: new THREE.Quaternion(),
      s: new THREE.Vector3(),
      a: new THREE.Vector3(),
      b: new THREE.Vector3(),
      c: new THREE.Vector3(),
      d: new THREE.Vector3(),
      n: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0),
      col: new THREE.Color(),
    }),
    [],
  );
  const floater = useRef<THREE.Group>(null);

  useFrame((state, dt) => {
    const step = Math.min(dt, 0.05);
    const motion = !still && !reduced;

    if (want !== st.target) {
      st.from.set(st.cur);
      st.fromS.set(st.curS);
      st.bFrom.set(st.bCur);
      st.target = want;
      st.t = 0;
      st.dur = reduced ? 0.25 : MORPH;
      const to = L.pos[want];
      for (let i = 0; i < N; i++) {
        if (to[i]) st.anchor[i] = st.fromS[i] > 0.001 ? -1 : L.parent[want][i];
        else {
          let a = HOME[i];
          while (a >= 0 && !to[a]) a = HOME[a];
          st.anchor[i] = a;
        }
      }
    }

    let changed = st.dirty;
    if (st.t < 1) {
      st.t = Math.min(1, st.t + step / st.dur);
      const e = smoother(st.t);
      const grow = smooth(0.45, 1, st.t);
      const shrink = 1 - smooth(0, 0.55, st.t);
      const to = L.pos[want];
      const { cur, curS, from, fromS, anchor } = st;
      for (let i = 0; i < N; i++) {
        const p = to[i];
        const a = anchor[i];
        const o = i * 3;
        if (p && a < 0) {
          for (let k = 0; k < 3; k++) cur[o + k] = from[o + k] + (p[k] - from[o + k]) * e;
        } else if (p) {
          // grows in riding on the atom it hangs from
          const pa = to[a]!;
          for (let k = 0; k < 3; k++) cur[o + k] = p[k] + cur[a * 3 + k] - pa[k];
        } else if (a >= 0) {
          // shrinks away riding on its nearest surviving ancestor
          for (let k = 0; k < 3; k++) cur[o + k] = from[o + k] + cur[a * 3 + k] - from[a * 3 + k];
        }
        curS[i] = p ? fromS[i] + (1 - fromS[i]) * grow : fromS[i] * shrink;
      }
      for (let b = 0; b < L.bonds.length; b++) st.bCur[b] = L.hasBond[want][b] ? st.bFrom[b] + (1 - st.bFrom[b]) * grow : st.bFrom[b] * shrink;
      changed = true;
    }

    const time = state.clock.elapsedTime;
    if (floater.current) {
      // ease to rest (or back into the drift) so toggling `still` never jumps
      const f = floater.current;
      f.position.y = THREE.MathUtils.damp(f.position.y, motion ? Math.sin(time * 0.8) * 0.022 : 0, 4, step);
      f.rotation.y = THREE.MathUtils.damp(f.rotation.y, motion ? Math.sin(time * 0.23) * 0.05 : 0, 4, step);
    }

    const c = Math.min(1, Math.max(0, checking));
    const scanning = c > 0.001 && c < 0.999;
    if (c !== st.lastCheck) changed = true;
    if (!changed && !motion && !scanning) return;
    st.dirty = false;
    st.lastCheck = c;

    // Display positions: base + a gentle thermal shiver.
    const { cur, curS, disp, glow } = st;
    for (let i = 0; i < N; i++) {
      const amp = motion ? (L.el[i] === "H" ? 0.006 : 0.0035) : 0;
      for (let k = 0; k < 3; k++) {
        disp[i * 3 + k] = cur[i * 3 + k] + (amp ? amp * Math.sin(time * (1.3 + hash(i, k) * 1.6) + hash(i, k + 3) * 6.28) : 0);
      }
    }

    // Scan sheet and lit atoms.
    const fade = smooth(0, 0.06, c) * (1 - smooth(0.94, 1, c));
    const xs = SWEEP[0] + (SWEEP[1] - SWEEP[0]) * c;
    scene.sheet.visible = scene.halo.visible = scanning;
    scene.sheet.position.x = xs;
    scene.sheetMat.uniforms.uOpacity.value = fade;
    scene.seam.color.copy(TEAL).multiplyScalar(0.55 + 2.2 * fade);
    for (let i = 0; i < N; i++) {
      const dx = disp[i * 3] - xs;
      glow[i] = scanning ? fade * (dx > 0 ? Math.exp(-((dx / 0.1) ** 2)) : 0.15 + 0.85 * Math.exp(dx / 0.3)) : 0;
    }

    const { m, q, s, a, b, d, n, up, col } = tmp;
    for (const { e, idx, m: mesh } of scene.atoms) {
      const r = RADIUS[e] * S;
      idx.forEach((i, j) => {
        const k = r * curS[i];
        m.makeScale(k, k, k).setPosition(disp[i * 3], disp[i * 3 + 1], disp[i * 3 + 2]);
        mesh.setMatrixAt(j, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (scanning) {
      for (let i = 0; i < N; i++) {
        const k = glow[i] > 0.01 ? RADIUS[L.el[i]] * S * 1.22 * curS[i] : 0;
        m.makeScale(k, k, k).setPosition(disp[i * 3], disp[i * 3 + 1], disp[i * 3 + 2]);
        scene.halo.setMatrixAt(i, m);
        scene.halo.setColorAt(i, col.setRGB(glow[i], 0, 0));
      }
      scene.halo.instanceMatrix.needsUpdate = true;
      scene.halo.instanceColor!.needsUpdate = true;
    }

    const at = (i: number, v: THREE.Vector3) => v.set(disp[i * 3], disp[i * 3 + 1], disp[i * 3 + 2]);
    SLOTS.forEach(({ bond, side }, j) => {
      const bd = L.bonds[bond];
      const k = st.bCur[bond] * Math.min(curS[bd.a], curS[bd.b]) ** 2;
      at(bd.a, a);
      at(bd.b, b);
      d.subVectors(b, a);
      const len = d.length();
      d.divideScalar(len || 1);
      let r = ROD.single * S * k;
      if (side !== 0) {
        // C=O: two rods side by side in the plane of the ester
        at(bd.plane, n).sub(a).cross(d).cross(d).normalize();
        a.addScaledVector(n, side * ROD.doubleGap * S);
        r = ROD.double * S * k;
      }
      q.setFromUnitVectors(up, d);
      s.set(r, len, r);
      m.compose(a.addScaledVector(d, len / 2), q, s);
      scene.rods.setMatrixAt(j, m);
    });
    scene.rods.instanceMatrix.needsUpdate = true;

    INNER.forEach((bond, j) => {
      const bd = L.bonds[bond];
      const ring = L.rings[bd.ring];
      n.set(0, 0, 0);
      ring.forEach((i) => n.add(at(i, a)));
      n.divideScalar(6);
      at(bd.a, a);
      at(bd.b, b);
      d.subVectors(b, a).normalize();
      a.add(b).multiplyScalar(0.5);
      n.sub(a).normalize();
      const k = st.bCur[bond] * Math.min(curS[bd.a], curS[bd.b]);
      q.setFromUnitVectors(up, d);
      s.setScalar(k);
      m.compose(a.addScaledVector(n, ROD.innerGap * S), q, s);
      scene.inner.setMatrixAt(j, m);
    });
    scene.inner.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <MoleculePlinth seam={scene.seam} />
      <group ref={floater}>
        {scene.atoms.map(({ e, m }) => (
          <primitive key={e} object={m} />
        ))}
        <primitive object={scene.rods} />
        <primitive object={scene.inner} />
        <primitive object={scene.halo} />
        <primitive object={scene.sheet} />
      </group>
    </group>
  );
}
