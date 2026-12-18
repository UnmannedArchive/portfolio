"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { roundedPlane } from "../geometry";
import {
  BH,
  BR,
  BW,
  GLASS_IN,
  GLASS_T,
  HALF,
  MM,
  backStudio,
  brushed,
  flashMap,
  frameGeometry,
  fromTop,
  frost,
  glassReflection,
  inlay,
  lathe,
  onFrame,
  plate,
} from "./PhoneBody";

/** Camera plateau: centre (x, y) on the back, side, corner radius, and how far it stands off the glass. */
const PLATEAU = { x: BW / 2 - 0.07 - 0.4, y: BH / 2 - 0.07 - 0.4, size: 0.8, r: 0.2, rise: 0.03 };
/** Lenses on the plateau, [x, y, element size]. Seen from the back, +x is on the left. */
const LENSES: [number, number, number][] = [
  [0.2, 0.2, 1],
  [0.2, -0.2, 0.92],
  [-0.19, 0, 0.82],
];
const FLASH: [number, number] = [-0.2, 0.29];
const LIDAR: [number, number] = [-0.2, -0.29];
const MIC: [number, number] = [-0.065, 0.31];

function build() {
  const frame = frameGeometry([
    [-0.3, BH / 2],
    [-0.47, -BH / 2],
    [0.47, -BH / 2],
    [-BW / 2, fromTop(17.5)],
    [-BW / 2, fromTop(132)],
    [BW / 2, fromTop(17.5)],
    [BW / 2, fromTop(132)],
  ]);
  const glass = plate(BW - GLASS_IN * 2, BH - GLASS_IN * 2, BR - GLASS_IN, GLASS_T, 0.0045, 10, 32);

  // Side keys: [face, mm from the top to the centre, length in mm]
  const keys: ["left" | "right", number, number][] = [
    ["left", 31, 7.5],
    ["left", 45.5, 10.5],
    ["left", 59, 10.5],
    ["right", 49, 17],
  ];
  const control = { at: fromTop(104), len: 18.5 * MM };
  const buttons = mergeGeometries(
    keys.map(([f, mm, len]) => onFrame(plate(len * MM, 0.05, 0.025, 0.034, 0.009, 8, 16), f, fromTop(mm), 0.014 - 0.017)),
  )!;
  const pockets = mergeGeometries([
    ...keys.map(([f, mm, len]) => inlay(f, fromTop(mm), len * MM + 0.008, 0.058, 0.0014)),
    inlay("right", control.at, control.len + 0.007, 0.056, 0.0014),
    // USB-C: the receptacle's dark mouth, and the bottom speaker and microphone holes
    inlay("bottom", 0, 0.176, 0.046, 0.0036),
    ...[-1, 1].flatMap((side) =>
      Array.from({ length: 6 }, (_, k) => onFrame(new THREE.CircleGeometry(0.0135, 20).toNonIndexed(), "bottom", side * (0.17 + k * 0.038), 0.0036)),
    ),
    ...[-1, 1].map((side) => onFrame(new THREE.CircleGeometry(0.0042, 5).toNonIndexed(), "bottom", side * 0.135, 0.0042)),
  ])!;
  // Polished rims: the Camera Control's surround, the port's chamfer, the holes' countersinks and two screws
  const polished = mergeGeometries([
    inlay("right", control.at, control.len, 0.048, 0.0028),
    inlay("bottom", 0, 0.206, 0.073, 0.0016),
    ...[-1, 1].flatMap((side) =>
      Array.from({ length: 6 }, (_, k) => onFrame(new THREE.RingGeometry(0.0134, 0.0178, 20).toNonIndexed(), "bottom", side * (0.17 + k * 0.038), 0.0026)),
    ),
    ...[-1, 1].map((side) => onFrame(new THREE.CircleGeometry(0.0115, 20).toNonIndexed(), "bottom", side * 0.135, 0.0032)),
  ])!;
  const sapphire = inlay("right", control.at, control.len - 0.011, 0.037, 0.0042, 0.0016);
  const shell = inlay("bottom", 0, 0.19, 0.06, 0.0026);
  const tongue = inlay("bottom", 0, 0.128, 0.016, 0.0046, 0.001);

  // Camera: a polished housing around each lens, a stepped black barrel, the coated front element, and a cover glass.
  const ring = lathe([
    [0.165, -0.008],
    [0.165, 0.036],
    ...Array.from({ length: 7 }, (_, i): [number, number] => {
      const a = ((i + 1) / 7) * (Math.PI / 2);
      return [0.151 + 0.014 * Math.cos(a), 0.036 + 0.014 * Math.sin(a)];
    }),
    [0.135, 0.05],
    ...Array.from({ length: 4 }, (_, i): [number, number] => {
      const a = Math.PI / 2 + ((i + 1) / 4) * (Math.PI / 2);
      return [0.135 + 0.004 * Math.cos(a), 0.046 + 0.004 * Math.sin(a)];
    }),
    [0.1265, 0.04],
    [0.1265, 0.026],
  ]);
  const barrel = lathe([
    [0.127, 0.034],
    [0.111, 0.034],
    [0.111, 0.029],
    [0.098, 0.029],
    [0.098, 0.024],
    [0.087, 0.024],
    [0.087, 0.018],
    [0.076, 0.016],
    [0.076, 0.008],
    [0.058, 0.008],
  ]);
  const R = (0.076 ** 2 + 0.011 ** 2) / 0.022;
  const element = new THREE.SphereGeometry(R, 64, 10, 0, Math.PI * 2, 0, Math.asin(0.076 / R)).translate(0, 0.021 - R, 0);
  const up = (g: THREE.BufferGeometry, y: number) => g.rotateX(-Math.PI / 2).translate(0, y, 0);
  const cover = up(new THREE.CircleGeometry(0.1275, 64), 0.0405);
  const dot = (r: number, y: number) => up(new THREE.CircleGeometry(r, 48), y);
  const rim = (r0: number, r1: number) => up(new THREE.RingGeometry(r0, r1, 48), 0.0026);

  return {
    frame,
    glass,
    plateau: plate(PLATEAU.size, PLATEAU.size, PLATEAU.r, PLATEAU.rise * 2, 0.014, 10, 32),
    earpiece: roundedPlane(0.2, 0.0066, 0.0032),
    buttons,
    pockets,
    polished,
    sapphire,
    shell,
    tongue,
    ring,
    barrel,
    element,
    cover,
    flash: dot(0.0475, 0.0016),
    flashRim: rim(0.047, 0.055),
    lidar: dot(0.0445, 0.0016),
    lidarRim: rim(0.044, 0.051),
    mic: dot(0.0095, 0.0016),
    micRim: rim(0.0094, 0.0124),
  };
}

/** Everything but the screen: titanium frame, glass front and back, keys, port and the camera plateau. */
export function PhoneShell({ body }: { body: string }) {
  const g = useMemo(() => build(), []);
  const m = useMemo(() => {
    const ti = new THREE.Color(body);
    const tint = (k: number) => ti.clone().multiplyScalar(k);
    const studio = backStudio();
    return {
      titanium: new THREE.MeshPhysicalMaterial({
        color: ti,
        metalness: 1,
        roughness: 0.3,
        anisotropy: 0.75,
        anisotropyRotation: Math.PI / 2,
        normalMap: brushed(),
        normalScale: new THREE.Vector2(0.18, 0.18),
      }),
      polished: new THREE.MeshPhysicalMaterial({ color: tint(1.1), metalness: 1, roughness: 0.13 }),
      band: new THREE.MeshPhysicalMaterial({ color: tint(0.42), roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.45 }),
      front: new THREE.MeshPhysicalMaterial({ color: "#020203", roughness: 0.07, ior: 1.5 }),
      // Frosted glass in a titanium grey: rough enough that the softbox spreads into one broad, soft sheen.
      back: new THREE.MeshPhysicalMaterial({
        color: tint(1.1),
        roughness: 0.55,
        normalMap: frost(),
        normalScale: new THREE.Vector2(0.08, 0.08),
        envMap: studio,
        envMapIntensity: 1.8,
        sheen: 0.3,
        sheenRoughness: 0.6,
        sheenColor: new THREE.Color("#e4e6ea"),
      }),
      plateau: new THREE.MeshPhysicalMaterial({ color: tint(0.38), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, envMap: studio, envMapIntensity: 1.6 }),
      dark: new THREE.MeshStandardMaterial({ color: "#040405", roughness: 0.85 }),
      slit: new THREE.MeshStandardMaterial({ color: "#17171a", roughness: 0.75 }),
      sapphire: new THREE.MeshPhysicalMaterial({
        color: tint(0.55),
        metalness: 0.5,
        roughness: 0.06,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        iridescence: 0.4,
        iridescenceIOR: 1.6,
        iridescenceThicknessRange: [220, 420],
      }),
      shell: new THREE.MeshStandardMaterial({ color: "#4a4a4e", metalness: 1, roughness: 0.38 }),
      tongue: new THREE.MeshStandardMaterial({ color: "#1b1b1d", roughness: 0.5 }),
      barrel: new THREE.MeshStandardMaterial({ color: "#0b0b0d", roughness: 0.62 }),
      element: new THREE.MeshPhysicalMaterial({
        color: "#030308",
        roughness: 0.05,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        iridescence: 1,
        iridescenceIOR: 1.35,
        iridescenceThicknessRange: [380, 540],
        envMap: studio,
        envMapIntensity: 2.2,
      }),
      cover: glassReflection(0.22, 0.03, studio),
      ring: new THREE.MeshPhysicalMaterial({ color: tint(1.1), metalness: 1, roughness: 0.13, envMap: studio, envMapIntensity: 1.5 }),
      flash: new THREE.MeshStandardMaterial({ map: flashMap(), roughness: 0.42 }),
      lidar: new THREE.MeshPhysicalMaterial({ color: "#060608", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }),
    };
  }, [body]);

  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m]);
  useEffect(
    () => () =>
      Object.values(g).forEach((x) => {
        if (x instanceof THREE.BufferGeometry) x.dispose();
        else Object.values(x).forEach((y) => y.dispose());
      }),
    [g],
  );

  const top = -HALF - PLATEAU.rise; // the plateau's face
  return (
    <group>
      <mesh geometry={g.frame.metal} material={m.titanium} castShadow receiveShadow />
      <mesh geometry={g.frame.bands} material={m.band} castShadow receiveShadow />
      <mesh geometry={g.glass} material={m.front} position={[0, 0, HALF - GLASS_T / 2]} castShadow receiveShadow />
      <mesh geometry={g.glass} material={m.back} position={[0, 0, -HALF + GLASS_T / 2]} castShadow receiveShadow />
      <mesh geometry={g.earpiece} material={m.slit} position={[0, BH / 2 - GLASS_IN - 0.0095, HALF + 0.001]} />

      <mesh geometry={g.buttons} material={m.titanium} castShadow receiveShadow />
      <mesh geometry={g.pockets} material={m.dark} />
      <mesh geometry={g.polished} material={m.polished} />
      <mesh geometry={g.sapphire} material={m.sapphire} />
      <mesh geometry={g.shell} material={m.shell} />
      <mesh geometry={g.tongue} material={m.tongue} />

      <mesh geometry={g.plateau} material={m.plateau} position={[PLATEAU.x, PLATEAU.y, -HALF]} castShadow receiveShadow />
      <group position={[PLATEAU.x, PLATEAU.y, top]} rotation={[-Math.PI / 2, 0, 0]}>
        {LENSES.map(([x, y, k]) => (
          <group key={`${x}${y}`} position={[x, 0, y]}>
            <mesh geometry={g.ring} material={m.ring} castShadow receiveShadow />
            <mesh geometry={g.barrel} material={m.barrel} />
            <mesh geometry={g.element} material={m.element} scale={[k, 1, k]} />
            <mesh geometry={g.cover} material={m.cover} renderOrder={5} />
          </group>
        ))}
        <group position={[FLASH[0], 0, FLASH[1]]}>
          <mesh geometry={g.flash} material={m.flash} />
          <mesh geometry={g.flashRim} material={m.polished} />
        </group>
        <group position={[LIDAR[0], 0, LIDAR[1]]}>
          <mesh geometry={g.lidar} material={m.lidar} />
          <mesh geometry={g.lidarRim} material={m.polished} />
        </group>
        <group position={[MIC[0], 0, MIC[1]]}>
          <mesh geometry={g.mic} material={m.dark} />
          <mesh geometry={g.micRim} material={m.polished} />
        </group>
      </group>
    </group>
  );
}
