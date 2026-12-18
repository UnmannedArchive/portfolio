"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useReducedMotion } from "../useReducedMotion";
import { getCave, getRockTextures, POOL, RX, RY, WATER_Y } from "./PortalCave";
import { PortalPlant } from "./PortalPlant";
import {
  filmFrag,
  haloFrag,
  haloVert,
  pointsFrag,
  pointsVert,
  rimFrag,
  rimVert,
  rockFrag,
  rockVert,
  threadFrag,
  threadVert,
  waterFrag,
  waterVert,
} from "./PortalShaders";

/**
 * Classport's portal: an oval of light hanging in a classroom, and through it the
 * Waitomo glow-worm cave. The cave is real geometry several metres deep (wet
 * limestone, stalactites, a still pool, hundreds of glow worms on beaded silk), but
 * it is only drawn where you see it through the doorway, so from the side the portal
 * is a thin bright edge and from behind it is a dark film. `open` 0 shrinks it away;
 * the potted plant stays. Lowest point y = -1.5 (saucer foot); top of the glow ~1.8.
 */

const GLOW = new THREE.Color(0.3, 0.82, 1.0);
const CENTER_Y = 0.12;
/** Premultiplied "over": the corona tints whatever is behind it (page, plant, cave) toward cyan. */
const GLOW_OVER = {
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.OneFactor,
  blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
} as const;

/** Ring of quads straddling the doorway's edge: aWA = (signed distance from the edge, angle). */
function haloGeometry(inner: number, outer: number) {
  const A = 256;
  const W = 14;
  const pos: number[] = [];
  const wa: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= A; i++) {
    const a = (i / A) * Math.PI * 2;
    const nx = Math.cos(a) * RY;
    const ny = Math.sin(a) * RX;
    const nl = Math.hypot(nx, ny);
    for (let j = 0; j <= W; j++) {
      const t = j / W;
      const w = inner + (outer - inner) * (t < 0.5 ? Math.pow(t * 2, 1.6) * 0.5 : 0.5 + Math.pow((t - 0.5) * 2, 1.6) * 0.5) * 1;
      pos.push(Math.cos(a) * RX + (nx / nl) * w, Math.sin(a) * RY + (ny / nl) * w, 0);
      wa.push(w, a);
    }
  }
  for (let i = 0; i < A; i++)
    for (let j = 0; j < W; j++) {
      const a = i * (W + 1) + j;
      const b = a + W + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aWA", new THREE.Float32BufferAttribute(wa, 2));
  g.setIndex(idx);
  return g;
}

function ellipseShape() {
  const s = new THREE.Shape();
  s.absellipse(0, 0, RX, RY, 0, Math.PI * 2, false, 0);
  return s;
}

function billboards(pos: Float32Array, data: Float32Array, mat: THREE.Material) {
  const g = new THREE.InstancedBufferGeometry();
  const q = new THREE.PlaneGeometry(2, 2);
  g.index = q.index;
  g.setAttribute("position", q.attributes.position);
  g.setAttribute("iPos", new THREE.InstancedBufferAttribute(pos, 3));
  g.setAttribute("iData", new THREE.InstancedBufferAttribute(data, 4));
  g.instanceCount = pos.length / 3;
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  return m;
}

function build() {
  const cave = getCave();
  const rock = getRockTextures();
  const U = {
    uCam: { value: new THREE.Vector3(0, 0, 10) },
    uMVP: { value: new THREE.Matrix4() },
    uRad: { value: new THREE.Vector2(RX, RY) },
    uTime: { value: 0 },
    uPx: { value: 500 },
    uLight: { value: 1 },
    uWaterY: { value: WATER_Y },
    uPool: { value: new THREE.Vector4(POOL.x, POOL.z, POOL.rx, POOL.rz) },
  };
  const mats: THREE.Material[] = [];
  const shader = (o: THREE.ShaderMaterialParameters) => {
    const m = new THREE.ShaderMaterial(o);
    mats.push(m);
    return m;
  };
  const glowMat = (defs: Record<string, string>, color: THREE.Color) =>
    shader({
      vertexShader: pointsVert,
      fragmentShader: pointsFrag,
      defines: defs,
      uniforms: { ...U, uColor: { value: color } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

  const rockMat = shader({
    vertexShader: rockVert,
    fragmentShader: rockFrag,
    uniforms: { ...U, uNrm: { value: rock.normal }, uDat: { value: rock.data } },
    side: THREE.DoubleSide,
  });
  const shell = new THREE.Mesh(cave.shell, rockMat);
  const forms = new THREE.Mesh(cave.formations, rockMat);
  const water = new THREE.Mesh(
    cave.water,
    shader({ vertexShader: waterVert, fragmentShader: waterFrag, uniforms: U, transparent: true, depthWrite: true }),
  );
  water.renderOrder = 1;
  const threads = new THREE.LineSegments(
    cave.lines,
    shader({
      vertexShader: threadVert,
      fragmentShader: threadFrag,
      uniforms: { ...U, uColor: { value: new THREE.Color(0.6, 0.85, 1.0) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  threads.frustumCulled = false;
  threads.renderOrder = 2;
  const refl = billboards(cave.worms, cave.wormData, glowMat({ REFLECT: "", ASPECT: "2.6", MINPX: "3.0" }, GLOW));
  refl.renderOrder = 2;
  const drops = billboards(cave.drops, cave.dropData, glowMat({ DROP: "", ASPECT: "1.45", MINPX: "1.1" }, new THREE.Color(0.6, 0.86, 1.0)));
  drops.renderOrder = 3;
  const worms = billboards(cave.worms, cave.wormData, glowMat({ WORM: "", ASPECT: "1.0", MINPX: "5.0" }, GLOW));
  worms.renderOrder = 4;

  const caveGroup = new THREE.Group();
  const v2 = new THREE.Vector2();
  const inv = new THREE.Matrix4();
  // Keep the cave's view of the camera current for whichever of its parts draws first this frame.
  const sync = (renderer: THREE.WebGLRenderer, _s: THREE.Scene, camera: THREE.Camera) => {
    const m = caveGroup.matrixWorld;
    U.uMVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(m);
    inv.copy(m).invert();
    U.uCam.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv);
    const rt = renderer.getRenderTarget();
    const h = rt ? rt.height : renderer.getDrawingBufferSize(v2).y;
    U.uPx.value = (camera.projectionMatrix.elements[5] * h) / 2;
  };
  [shell, forms, water, threads, refl, drops, worms].forEach((o) => {
    o.onBeforeRender = sync;
    caveGroup.add(o);
  });

  // The doorway: a glowing edge, a corona of drifting light, and a dark film seen from behind.
  const R = { uTime: U.uTime, uBoost: { value: 1 }, uR: { value: new THREE.Vector2(RX, RY) }, uColor: { value: GLOW } };
  const curve = new THREE.EllipseCurve(0, 0, RX, RY, 0, Math.PI * 2);
  const path = new THREE.CatmullRomCurve3(
    curve.getPoints(240).slice(0, -1).map((p) => new THREE.Vector3(p.x, p.y, 0)),
    true,
  );
  const rim = new THREE.Mesh(
    new THREE.TubeGeometry(path, 360, 0.021, 12, true),
    shader({ vertexShader: rimVert, fragmentShader: rimFrag, uniforms: R, toneMapped: false }),
  );
  rim.renderOrder = 5;
  const halo = new THREE.Mesh(
    haloGeometry(-0.2, 0.31),
    shader({
      vertexShader: haloVert,
      fragmentShader: haloFrag,
      uniforms: R,
      transparent: true,
      depthWrite: false,
      ...GLOW_OVER,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  halo.renderOrder = 6;
  const film = new THREE.Mesh(
    new THREE.ShapeGeometry(ellipseShape(), 120),
    shader({ vertexShader: rimVert, fragmentShader: filmFrag, uniforms: R, side: THREE.BackSide, toneMapped: false }),
  );
  const doorGroup = new THREE.Group();
  doorGroup.add(film, rim, halo);

  const dispose = () => {
    mats.forEach((m) => m.dispose());
    [rim, halo, film].forEach((o) => o.geometry.dispose());
    [refl, drops, worms].forEach((o) => o.geometry.dispose());
  };
  let amount = -1;
  let clock = 0;
  /** Per frame: ease toward `open`, size the doorway, and run the cave's clock. */
  const tick = (dt: number, open: number, still: boolean) => {
    const step = Math.min(dt, 0.05);
    amount = amount < 0 ? open : THREE.MathUtils.damp(amount, open, 4.2, step);
    const o = amount < 0.001 ? 0 : amount;
    caveGroup.visible = doorGroup.visible = o > 0.01;
    // eased size, with a flare of light while it opens or closes
    const s = Math.max(1 - Math.pow(1 - o, 2.2), 0.0001);
    doorGroup.scale.setScalar(s);
    U.uRad.value.set(RX * s, RY * s);
    R.uBoost.value = 1 + 2.2 * Math.sin(Math.PI * Math.min(o, 1)) * Math.abs(open - amount);
    U.uLight.value = 0.4 + 0.6 * o;
    if (!still) clock += step;
    U.uTime.value = clock;
  };
  return { caveGroup, doorGroup, tick, dispose };
}

export function Portal({ open = 1 }: { open?: number }) {
  const reduced = useReducedMotion();
  const p = useMemo(() => build(), []);
  useEffect(() => p.dispose, [p]);
  useFrame((_, dt) => p.tick(dt, open, reduced));

  return (
    <group>
      <group position={[0, CENTER_Y, 0]}>
        <primitive object={p.caveGroup} />
        <primitive object={p.doorGroup} />
      </group>
      <PortalPlant position={[0.72, -1.5, 0.55]} scale={0.95} />
    </group>
  );
}
