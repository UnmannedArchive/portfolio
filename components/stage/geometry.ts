import * as THREE from "three";
import { mergeVertices, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Sweep a circle of changing radius along a curve that lies roughly in the XY
 * plane. Using +Z as the fixed binormal keeps the tube from twisting, and the
 * ends are closed with rounded caps.
 */
export function sweepTube(
  curve: THREE.Curve<THREE.Vector3>,
  radius: (t: number) => number,
  { segments = 140, sides = 28, flatten = 1 }: { segments?: number; sides?: number; flatten?: number } = {},
) {
  const capRings = 8;
  const pos: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const nor = new THREE.Vector3();
  const bin = new THREE.Vector3();
  const zAxis = new THREE.Vector3(0, 0, 1);
  let rings = 0;

  const ring = (t: number, r: number, push: number) => {
    curve.getPointAt(t, p);
    curve.getTangentAt(t, tan);
    p.addScaledVector(tan, push);
    nor.crossVectors(zAxis, tan).normalize();
    bin.crossVectors(tan, nor).normalize();
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      const c = Math.cos(a) * r;
      const d = Math.sin(a) * r * flatten;
      pos.push(p.x + nor.x * c + bin.x * d, p.y + nor.y * c + bin.y * d, p.z + nor.z * c + bin.z * d);
    }
    rings++;
  };

  for (let i = 0; i < capRings; i++) {
    const a = ((i + 0.02) / capRings) * (Math.PI / 2);
    ring(0, radius(0) * Math.sin(a), -radius(0) * Math.cos(a));
  }
  for (let i = 0; i <= segments; i++) ring(i / segments, radius(i / segments), 0);
  for (let i = capRings - 1; i >= 0; i--) {
    const a = ((i + 0.02) / capRings) * (Math.PI / 2);
    ring(1, radius(1) * Math.sin(a), radius(1) * Math.cos(a));
  }

  for (let i = 0; i < rings - 1; i++) {
    for (let s = 0; s < sides; s++) {
      const a = i * sides + s;
      const b = i * sides + ((s + 1) % sides);
      idx.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function splineShape(points: [number, number][], tension = 0.5) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    true,
    "catmullrom",
    tension,
  );
  return new THREE.Shape(curve.getPoints(120).map((v) => new THREE.Vector2(v.x, v.y)));
}

/** A pebble-like half shell: domed on the +Z side, flat at z = 0. */
export function halfShell(shape: THREE.Shape, depth: number, round: number) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 0.001,
    bevelEnabled: true,
    bevelThickness: depth,
    bevelSize: round,
    bevelOffset: -round,
    bevelSegments: 14,
    curveSegments: 12,
  });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) p.setZ(i, 0);
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  return toCreasedNormals(mergeVertices(g, 1e-4), 0.75);
}

export function roundedRect(w: number, h: number, r: number) {
  const x = -w / 2;
  const y = -h / 2;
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

/** Flat rounded rectangle whose UVs cover a chosen part of a texture (0..1, y up). */
export function roundedPlane(w: number, h: number, r: number, uv: [number, number, number, number] = [0, 0, 1, 1]) {
  const g = new THREE.ShapeGeometry(roundedRect(w, h, r), 12);
  const p = g.attributes.position;
  const t = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w + 0.5;
    const v = p.getY(i) / h + 0.5;
    t.setXY(i, uv[0] + u * (uv[2] - uv[0]), uv[1] + v * (uv[3] - uv[1]));
  }
  return g;
}

/** Rounded slab, centred on z = 0. */
export function slab(shape: THREE.Shape, depth: number, bevel: number) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(depth - bevel * 2, 0.001),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 6,
    curveSegments: 20,
  });
  g.translate(0, 0, -Math.max(depth - bevel * 2, 0.001) / 2);
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  return toCreasedNormals(mergeVertices(g, 1e-4), 0.6);
}

/** The low crease angle below keeps the top face truly flat, so it doesn't streak as light crosses it.
 * Flat ring (or part of one) with soft edges, lying in the XY plane. */
export function annulus(mid: number, width: number, depth: number, bevel: number, span = Math.PI * 2) {
  const outer = mid + width / 2;
  const inner = mid - width / 2;
  const s = new THREE.Shape();
  if (span >= Math.PI * 2 - 1e-3) {
    s.absarc(0, 0, outer, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
    s.holes.push(hole);
  } else {
    s.absarc(0, 0, outer, 0, span, false);
    s.absarc(0, 0, inner, span, 0, true);
    s.closePath();
  }
  const g = new THREE.ExtrudeGeometry(s, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 5,
    curveSegments: 120,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  return toCreasedNormals(mergeVertices(g, 1e-4), 0.15);
}
