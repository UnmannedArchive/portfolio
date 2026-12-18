"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { greyMap, microBump, noise2 } from "../textures";
import { PLINTH_TOP } from "./MoleculeData";

/**
 * The display base: a hexagonal navy plinth (echoing Lattice's hexagon), with a
 * recessed foot so it sits on a shadow line, a thin light seam under the top cap
 * and a dark glass lens the molecule floats over. Bottom face at y = -1.5.
 */

const R = 0.92; // corner radius of the hexagon (centre to corner)
const BOTTOM = -1.5;
const FOOT = 0.03;
const SEAM_Y = -1.252;
const SEAM_H = 0.014;

/** Hexagon with softened corners, flat side facing the viewer once laid flat. */
function hexShape(r: number, round: number) {
  const s = new THREE.Shape();
  const pts = Array.from({ length: 6 }, (_, i) => new THREE.Vector2(Math.cos((i * Math.PI) / 3) * r, Math.sin((i * Math.PI) / 3) * r));
  pts.forEach((p, i) => {
    const prev = pts[(i + 5) % 6];
    const next = pts[(i + 1) % 6];
    const a = p.clone().lerp(prev, round / r);
    const b = p.clone().lerp(next, round / r);
    if (i === 0) s.moveTo(a.x, a.y);
    else s.lineTo(a.x, a.y);
    s.quadraticCurveTo(p.x, p.y, b.x, b.y);
  });
  s.closePath();
  return s;
}

/** A bevelled hex slab from y0 to y1, standing upright. */
function slab(r: number, y0: number, y1: number, bevel: number, round = 0.07) {
  const g = new THREE.ExtrudeGeometry(hexShape(r, round), {
    depth: y1 - y0 - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 5,
    curveSegments: 8,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0 + bevel, 0);
  g.computeVertexNormals();
  return g;
}

let labelTexture: THREE.CanvasTexture | null = null;
function label() {
  if (labelTexture) return labelTexture;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.font = "600 64px 'Helvetica Neue', Helvetica, Arial, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "26px";
  ctx.fillText("LATTICE", 512 + 13, 66);
  labelTexture = new THREE.CanvasTexture(c);
  labelTexture.colorSpace = THREE.SRGBColorSpace;
  labelTexture.anisotropy = 8;
  return labelTexture;
}

export function MoleculePlinth({ seam }: { seam: THREE.Material }) {
  const parts = useMemo(() => {
    const speck = greyMap("lattice-paint", 512, (u, v) => 0.75 + 0.35 * noise2(u, v, 48, 21, 3), 3);
    const body = new THREE.MeshPhysicalMaterial({
      color: "#0c1a2c",
      metalness: 0.45,
      roughness: 0.42,
      roughnessMap: speck,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      clearcoatNormalMap: microBump(5),
      clearcoatNormalScale: new THREE.Vector2(0.06, 0.06),
    });
    const cap = body.clone();
    cap.color.set("#0a1624");
    cap.metalness = 0.2; // keeps the top reading navy under the overhead softbox
    cap.clearcoatRoughness = 0.06;
    const foot = new THREE.MeshStandardMaterial({ color: "#04080d", roughness: 0.7 });
    const lens = new THREE.MeshPhysicalMaterial({ color: "#03060a", roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02 });
    const print = new THREE.MeshStandardMaterial({
      map: label(),
      color: "#b9c8d4",
      metalness: 0.7,
      roughness: 0.32,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const top = PLINTH_TOP;
    return {
      mats: [body, cap, foot, lens, print],
      foot: slab(R - 0.07, BOTTOM, BOTTOM + FOOT + 0.01, 0.006),
      body: slab(R, BOTTOM + FOOT, SEAM_Y, 0.022),
      seam: slab(R - 0.02, SEAM_Y - 0.005, SEAM_Y + SEAM_H + 0.005, 0, 0.055),
      cap: slab(R, SEAM_Y + SEAM_H, top, 0.02),
      lens: new THREE.CylinderGeometry(0.43, 0.43, 0.012, 96),
      ring: new THREE.TorusGeometry(0.447, 0.0065, 12, 128),
      label: new THREE.PlaneGeometry(0.56, 0.07),
      body_m: body,
      cap_m: cap,
      foot_m: foot,
      lens_m: lens,
      print_m: print,
      // the front facet: flat side of the hexagon facing +z
      front: R * Math.cos(Math.PI / 6),
    };
  }, []);

  useEffect(
    () => () => {
      [parts.foot, parts.body, parts.seam, parts.cap, parts.lens, parts.ring, parts.label].forEach((g) => g.dispose());
      parts.mats.forEach((m) => m.dispose());
    },
    [parts],
  );

  const midBody = (BOTTOM + FOOT + SEAM_Y) / 2;
  return (
    <group>
      <mesh geometry={parts.foot} material={parts.foot_m} receiveShadow />
      <mesh geometry={parts.body} material={parts.body_m} castShadow receiveShadow />
      <mesh geometry={parts.seam} material={seam} />
      <mesh geometry={parts.cap} material={parts.cap_m} castShadow receiveShadow />
      <mesh geometry={parts.lens} material={parts.lens_m} position={[0, PLINTH_TOP - 0.004, 0]} receiveShadow />
      <mesh geometry={parts.ring} material={seam} position={[0, PLINTH_TOP + 0.0005, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      <mesh geometry={parts.label} material={parts.print_m} position={[0, midBody, parts.front + 0.002]} />
    </group>
  );
}
