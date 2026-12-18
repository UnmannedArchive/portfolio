import * as THREE from "three";
import { noise2, normalFromHeight } from "../textures";
import { BATTERY, BOARD, PARTS, passives, rng } from "./DriftGeometry";

/**
 * One 1024 px atlas for every printed or patterned internal surface of the Drift:
 * the main board, the battery label, the contact-face grille, chip markings, the
 * haptic motor's lid, pouch foil and flex. Drawn three times from the same recipe
 * (colour, height for the normal map, and roughness/metal) so everything lines up.
 */

const S = 1024;
/** Atlas regions in canvas pixels: [x0, y0, x1, y1]. */
export const REGION = {
  pcb: [0, 0, 512, 1024],
  label: [512, 0, 1024, 512],
  grille: [512, 512, 768, 768],
  chip: [768, 512, 896, 640],
  lra: [896, 512, 1024, 640],
  foil: [768, 640, 1024, 768],
  ppg: [512, 768, 768, 1024],
  flex: [768, 768, 1024, 1024],
} as const;
export type RegionName = keyof typeof REGION;

/** Map (fu, fv) in 0..1 (v up) inside a region to atlas UVs. */
export function regionUV(name: RegionName, fu: number, fv: number): [number, number] {
  const [x0, y0, x1, y1] = REGION[name];
  return [(x0 + fu * (x1 - x0)) / S, 1 - (y1 - fv * (y1 - y0)) / S];
}

type Ink = { c: string; h: number; r: number; m: number };
const INK = {
  fr4: { c: "#a39457", h: 0.45, r: 0.7, m: 0 },
  mask: { c: "#0c4429", h: 0.5, r: 0.36, m: 0 },
  pour: { c: "#115a36", h: 0.54, r: 0.34, m: 0 },
  trace: { c: "#1b7443", h: 0.6, r: 0.33, m: 0 },
  pad: { c: "#dcb65f", h: 0.57, r: 0.22, m: 1 },
  silk: { c: "#eef0ea", h: 0.63, r: 0.78, m: 0 },
  hole: { c: "#171309", h: 0.12, r: 0.9, m: 0 },
  tent: { c: "#2b8a55", h: 0.62, r: 0.33, m: 0 },
  label: { c: "#f2f1ec", h: 0.5, r: 0.55, m: 0 },
  labelBlue: { c: "#1d4f9a", h: 0.5, r: 0.5, m: 0 },
  labelInk: { c: "#1c1d20", h: 0.5, r: 0.6, m: 0 },
  foil: { c: "#bcc0c4", h: 0.5, r: 0.3, m: 0.9 },
  face: { c: "#dfe2e6", h: 0.85, r: 0.42, m: 0 },
  grilleHole: { c: "#040506", h: 0.0, r: 1, m: 0 },
  chip: { c: "#18191c", h: 0.5, r: 0.62, m: 0 },
  chipInk: { c: "#7e8187", h: 0.47, r: 0.8, m: 0 },
  steel: { c: "#c3c6ca", h: 0.5, r: 0.3, m: 1 },
  steelDark: { c: "#9da1a6", h: 0.6, r: 0.36, m: 1 },
  ppg: { c: "#111214", h: 0.5, r: 0.4, m: 0 },
  flex: { c: "#b5701c", h: 0.5, r: 0.28, m: 0 },
} satisfies Record<string, Ink>;
type InkName = keyof typeof INK;
type Mode = "color" | "height" | "orm";

function style(mode: Mode, ink: Ink) {
  if (mode === "color") return ink.c;
  if (mode === "height") {
    const g = Math.round(ink.h * 255);
    return `rgb(${g},${g},${g})`;
  }
  return `rgb(255,${Math.round(ink.r * 255)},${Math.round(ink.m * 255)})`;
}

function draw(ctx: CanvasRenderingContext2D, mode: Mode) {
  const ink = (n: InkName) => {
    ctx.fillStyle = ctx.strokeStyle = style(mode, INK[n]);
  };
  const rr = (x: number, y: number, w: number, h: number, r: number | number[]) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  };
  const circle = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  };
  const text = (s: string, x: number, y: number, px: number, weight = "600", align: CanvasTextAlign = "center") => {
    ctx.font = `${weight} ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(s, x, y);
  };
  const speckle = (x0: number, y0: number, w: number, h: number, n: number, seed: number, light: string, dark: string) => {
    if (mode !== "color") return;
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = r() < 0.5 ? light : dark;
      ctx.fillRect(x0 + r() * w, y0 + r() * h, 1 + r() * 1.5, 1 + r() * 1.5);
    }
  };

  // ---------- Main board ----------
  {
    const k = 512 / BOARD.w; // px per unit (same both ways)
    const X = (bx: number) => (bx / BOARD.w + 0.5) * 512;
    const Y = (by: number) => (0.5 - by / BOARD.h) * 1024;
    ink("fr4");
    ctx.fillRect(0, 0, 512, 1024);
    ink("mask");
    rr(3, 3, 506, 1018, BOARD.r * k - 3);
    ctx.fill();
    speckle(0, 0, 512, 1024, 2600, 3, "rgba(40,120,80,0.35)", "rgba(0,20,10,0.35)");
    // ground pour, with clearance around parts and out of the antenna zone
    ink("pour");
    rr(18, Y(0.33), 476, Y(-BOARD.h / 2) - Y(0.33) - 16, BOARD.r * k - 18);
    ctx.fill();
    ink("mask");
    for (const p of PARTS) {
      rr(X(p.x - p.w / 2) - 10, Y(p.y + p.h / 2) - 10, p.w * k + 20, p.h * k + 20, 8);
      ctx.fill();
    }
    const pas = passives();
    for (const q of pas) {
      const w = (q.rot ? q.h : q.w) * k + 12;
      const h = (q.rot ? q.w : q.h) * k + 12;
      ctx.fillRect(X(q.x) - w / 2, Y(q.y) - h / 2, w, h);
    }
    // traces: each passive runs to the nearest big part with a 45 degree dog-leg
    ink("trace");
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const r = rng(11);
    for (const q of pas) {
      let best = PARTS[0];
      let bd = Infinity;
      for (const p of PARTS) {
        if (p.kind === "ant") continue;
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < bd) [bd, best] = [d, p];
      }
      const x0 = X(q.x);
      const y0 = Y(q.y);
      const tx = X(THREE.MathUtils.clamp(q.x, best.x - best.w / 2 + 0.01, best.x + best.w / 2 - 0.01));
      const ty = Y(THREE.MathUtils.clamp(q.y, best.y - best.h / 2 + 0.01, best.y + best.h / 2 - 0.01));
      const dx = tx - x0;
      const dy = ty - y0;
      const diag = Math.min(Math.abs(dx), Math.abs(dy));
      ctx.lineWidth = r() < 0.3 ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      if (Math.abs(dx) > Math.abs(dy)) ctx.lineTo(tx - Math.sign(dx) * diag, y0);
      else ctx.lineTo(x0, ty - Math.sign(dy) * diag);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
    // power and audio buses
    ctx.lineWidth = 7;
    for (const [a, b] of [
      [[-0.09, -0.5], [-0.1, -0.36]],
      [[0.09, -0.5], [0.09, -0.36]],
      [[-0.1, -0.06], [-0.1, 0.04]],
      [[0.12, -0.11], [0.12, 0.04]],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(X(a[0]), Y(a[1]));
      ctx.lineTo(X(b[0]), Y(b[1]));
      ctx.stroke();
    }
    // meander antenna in the keep-out at the top of the board
    ink("tent");
    ctx.lineWidth = 6;
    ctx.beginPath();
    let mx = X(-0.2);
    const my0 = Y(0.38);
    const my1 = Y(0.5);
    ctx.moveTo(mx, Y(0.33));
    ctx.lineTo(mx, my0);
    for (let i = 0; i < 7; i++) {
      ctx.lineTo(mx, i % 2 ? my0 : my1);
      mx += 20;
      ctx.lineTo(mx, i % 2 ? my0 : my1);
    }
    ctx.stroke();
    // copper pads under every part
    ink("pad");
    for (const q of pas) {
      const w = q.rot ? q.h : q.w;
      const h = q.rot ? q.w : q.h;
      for (const s of [-1, 1]) {
        const cx = X(q.x + (q.rot ? 0 : (s * w) / 2.6));
        const cy = Y(q.y + (q.rot ? (s * h) / 2.6 : 0));
        const pw = (q.rot ? w * 1.15 : w * 0.42) * k;
        const ph = (q.rot ? h * 0.42 : h * 1.15) * k;
        ctx.fillRect(cx - pw / 2, cy - ph / 2, pw, ph);
      }
    }
    for (const p of PARTS) {
      if (p.kind === "chip") {
        const n = p.w > 0.1 ? 8 : 5;
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n - 0.5;
          for (const s of [-1, 1]) {
            ctx.fillRect(X(p.x + t * p.w * 0.86) - 3, Y(p.y + (s * (p.h + 0.012)) / 2) - 4, 6, 8);
            ctx.fillRect(X(p.x + (s * (p.w + 0.012)) / 2) - 4, Y(p.y + t * p.h * 0.86) - 3, 8, 6);
          }
        }
      }
      if (p.kind === "can") {
        ctx.lineWidth = 6;
        rr(X(p.x - p.w / 2) - 2, Y(p.y + p.h / 2) - 2, p.w * k + 4, p.h * k + 4, 6);
        ctx.stroke();
      }
      if (p.kind === "conn") {
        for (let i = 0; i < 10; i++) {
          const x = X(p.x - p.w / 2 + 0.02 + (i * (p.w - 0.04)) / 9);
          for (const s of [-1, 1]) ctx.fillRect(x - 3, Y(p.y + (s * (p.h + 0.02)) / 2) - 6, 6, 12);
        }
      }
      if (p.kind === "ant" || p.kind === "xtal")
        for (const s of [-1, 1]) ctx.fillRect(X(p.x + (s * p.w) / 2) - 9, Y(p.y + p.h / 2) - 4, 18, p.h * k + 8);
    }
    // battery pads, test points, fiducials
    for (const [x, lbl] of [
      [-0.09, "B+"],
      [0.09, "B-"],
    ] as const) {
      ink("pad");
      rr(X(x) - 26, Y(-0.5) - 15, 52, 30, 6);
      ctx.fill();
      ink("silk");
      text(lbl, X(x), Y(-0.5) + 30, 15, "700");
    }
    for (const [x, y, i] of [
      [-0.2, -0.28, 1],
      [0.21, -0.27, 2],
      [-0.22, 0.02, 3],
      [0.22, -0.42, 4],
    ] as const) {
      ink("pad");
      circle(X(x), Y(y), 8);
      ctx.fill();
      ink("silk");
      text(`TP${i}`, X(x), Y(y) - 17, 11, "600");
    }
    for (const [x, y] of [
      [-0.19, 0.3],
      [0.2, -0.5],
    ]) {
      ink("mask");
      circle(X(x), Y(y), 13);
      ctx.fill();
      ink("pad");
      circle(X(x), Y(y), 6);
      ctx.fill();
    }
    // vias
    const rv = rng(5);
    for (let n = 0, made = 0; n < 400 && made < 70; n++) {
      const x = (rv() - 0.5) * (BOARD.w - 0.08);
      const y = (rv() - 0.5) * (BOARD.h - 0.12);
      if (y > 0.33) continue;
      if (PARTS.some((p) => Math.abs(x - p.x) < p.w / 2 + 0.02 && Math.abs(y - p.y) < p.h / 2 + 0.02)) continue;
      if (pas.some((q) => Math.abs(x - q.x) < 0.035 && Math.abs(y - q.y) < 0.03)) continue;
      made++;
      if (rv() < 0.55) {
        ink("tent");
        circle(X(x), Y(y), 5);
        ctx.fill();
      } else {
        ink("pad");
        circle(X(x), Y(y), 5);
        ctx.fill();
        ink("hole");
        circle(X(x), Y(y), 2.2);
        ctx.fill();
      }
    }
    // silkscreen
    ink("silk");
    ctx.lineWidth = 2;
    for (const p of PARTS) {
      if (p.kind === "can") continue;
      ctx.strokeRect(X(p.x - p.w / 2) - 7, Y(p.y + p.h / 2) - 7, p.w * k + 14, p.h * k + 14);
      if (p.kind === "chip") {
        circle(X(p.x - p.w / 2) - 12, Y(p.y + p.h / 2) - 12, 3);
        ctx.fill();
      }
      const below = p.kind === "ant" ? -1 : 1;
      text(p.id, X(p.x), Y(p.y - (below * p.h) / 2) + below * 18, 13, "700");
    }
    text("SH1", X(0.2), Y(0.3) - 2, 13, "700");
    text("ANT", X(-0.13), Y(0.53), 12, "700");
    ctx.save();
    ctx.translate(X(-0.215), Y(-0.08));
    ctx.rotate(-Math.PI / 2);
    text("DRIFT MAIN R3", 0, 0, 16, "700");
    ctx.restore();
    ctx.lineWidth = 2;
    ctx.strokeRect(X(0.12) - 22, Y(-0.33) - 9, 44, 18);
    text("2647", X(0.12), Y(-0.33), 11, "700");
  }

  // ---------- Battery label ----------
  {
    const [x0, y0] = REGION.label;
    ink("foil");
    ctx.fillRect(x0, y0, 512, 512);
    speckle(x0, y0, 512, 512, 900, 9, "rgba(255,255,255,0.4)", "rgba(80,85,90,0.3)");
    // Draw in proportional space: the cell is wider in px per unit across than along.
    const sy = (512 / BATTERY.h) / (512 / BATTERY.w);
    ctx.save();
    ctx.translate(x0, y0);
    ctx.scale(1, sy);
    const H = 512 / sy;
    ink("label");
    rr(26, 30, 460, H - 60, 14);
    ctx.fill();
    ink("labelBlue");
    rr(26, 30, 460, 150, [14, 14, 0, 0]);
    ctx.fill();
    ctx.fillStyle = mode === "color" ? "#ffffff" : style(mode, INK.label);
    text("Li-Polymer", 256, 88, 58, "700");
    text("Rechargeable Cell", 256, 146, 30, "500");
    ink("labelInk");
    text("3.7V", 140, 300, 78, "700");
    ctx.fillRect(256, 250, 3, 100);
    text("401230", 375, 280, 42, "700");
    text("1S1P", 375, 326, 30, "500");
    ctx.fillRect(60, 400, 392, 3);
    text("Do not short circuit,", 256, 460, 28, "500");
    text("puncture or incinerate.", 256, 498, 28, "500");
    // recycling bin and polarity marks
    ctx.lineWidth = 4;
    ctx.strokeRect(90, 610, 46, 62);
    ctx.beginPath();
    ctx.moveTo(80, 600);
    ctx.lineTo(146, 600);
    ctx.moveTo(72, 590);
    ctx.lineTo(154, 684);
    ctx.moveTo(154, 590);
    ctx.lineTo(72, 684);
    ctx.stroke();
    text("Li-ion", 260, 640, 36, "700");
    text("+", 392, 636, 58, "700");
    text("-", 440, 632, 58, "700");
    ctx.restore();
  }

  // ---------- Grille (contact face) ----------
  {
    const [x0, y0] = REGION.grille;
    const c = 128;
    ink("face");
    ctx.fillRect(x0, y0, 256, 256);
    speckle(x0, y0, 256, 256, 500, 13, "rgba(255,255,255,0.5)", "rgba(120,120,120,0.3)");
    const pitch = 15;
    for (let j = -9; j <= 9; j++)
      for (let i = -9; i <= 9; i++) {
        const x = (i + (j & 1 ? 0.5 : 0)) * pitch;
        const y = j * pitch * 0.866;
        if (Math.hypot(x, y) > 104) continue;
        if (mode === "height") {
          const g = ctx.createRadialGradient(x0 + c + x, y0 + c + y, 0, x0 + c + x, y0 + c + y, 6.5);
          g.addColorStop(0, style(mode, INK.grilleHole));
          g.addColorStop(0.62, style(mode, INK.grilleHole));
          g.addColorStop(1, style(mode, INK.face));
          ctx.fillStyle = g;
        } else ink("grilleHole");
        circle(x0 + c + x, y0 + c + y, mode === "height" ? 6.5 : 4.4);
        ctx.fill();
      }
  }

  // ---------- Chip marking ----------
  {
    const [x0, y0] = REGION.chip;
    ink("chip");
    ctx.fillRect(x0, y0, 128, 128);
    speckle(x0, y0, 128, 128, 300, 17, "rgba(70,72,78,0.5)", "rgba(0,0,0,0.4)");
    ink("chipInk");
    text("DRF53", x0 + 64, y0 + 52, 22, "700");
    text("A1 2647", x0 + 64, y0 + 80, 15, "600");
    ink("hole");
    circle(x0 + 18, y0 + 18, 6);
    ctx.fill();
  }

  // ---------- Haptic motor lid (spun steel) ----------
  {
    const [x0, y0] = REGION.lra;
    ink("steel");
    ctx.fillRect(x0, y0, 128, 128);
    if (mode === "color")
      for (let r = 2; r < 64; r += 1.5) {
        ctx.strokeStyle = `rgba(${r % 3 < 1.5 ? "255,255,255" : "90,95,100"},0.12)`;
        ctx.lineWidth = 1;
        circle(x0 + 64, y0 + 64, r);
        ctx.stroke();
      }
    ink("steelDark");
    ctx.lineWidth = 3;
    circle(x0 + 64, y0 + 64, 34);
    ctx.stroke();
    circle(x0 + 64, y0 + 64, 8);
    ctx.fill();
  }

  // ---------- Pouch foil ----------
  {
    const [x0, y0] = REGION.foil;
    ink("foil");
    ctx.fillRect(x0, y0, 256, 128);
    if (mode !== "orm")
      for (let y = 0; y < 128; y += 2)
        for (let x = 0; x < 256; x += 2) {
          const n = noise2(x / 256, y / 128, 6, 21, 3);
          const g = mode === "color" ? Math.round(170 + n * 40) : Math.round(110 + n * 40);
          ctx.fillStyle = mode === "color" ? `rgb(${g},${g + 3},${g + 6})` : `rgb(${g},${g},${g})`;
          ctx.fillRect(x0 + x, y0 + y, 2, 2);
        }
  }

  // ---------- Heart rate sensor board ----------
  {
    const [x0, y0] = REGION.ppg;
    ink("ppg");
    ctx.fillRect(x0, y0, 256, 256);
    ink("pad");
    ctx.lineWidth = 5;
    rr(x0 + 24, y0 + 24, 208, 208, 30);
    ctx.stroke();
    for (const [x, y] of [
      [60, 60],
      [196, 60],
      [60, 196],
      [196, 196],
    ]) {
      circle(x0 + x, y0 + y, 7);
      ctx.fill();
    }
  }

  // ---------- Flex (polyimide with copper) ----------
  {
    const [x0, y0] = REGION.flex;
    ink("flex");
    ctx.fillRect(x0, y0, 256, 256);
    ink("pad");
    ctx.lineWidth = 8;
    for (const x of [96, 160]) {
      ctx.beginPath();
      ctx.moveTo(x0 + x, y0);
      ctx.lineTo(x0 + x, y0 + 200);
      ctx.stroke();
      rr(x0 + x - 22, y0 + 196, 44, 44, 6);
      ctx.fill();
    }
  }
}

let atlas: { map: THREE.Texture; normalMap: THREE.Texture; orm: THREE.Texture } | null = null;

function canvas(mode: Mode) {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d", { willReadFrequently: mode === "height" })!;
  draw(ctx, mode);
  return c;
}

export function driftAtlas() {
  if (atlas) return atlas;
  const mk = (c: HTMLCanvasElement, color: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };
  const hc = canvas("height");
  const hd = hc.getContext("2d")!.getImageData(0, 0, S, S).data;
  const normalMap = normalFromHeight(
    "drift-atlas",
    S,
    (u, v) => hd[(Math.min(S - 1, Math.round(v * S)) * S + Math.min(S - 1, Math.round(u * S))) * 4] / 255,
    3,
  );
  normalMap.wrapS = normalMap.wrapT = THREE.ClampToEdgeWrapping;
  atlas = { map: mk(canvas("color"), true), normalMap, orm: mk(canvas("orm"), false) };
  return atlas;
}

/** Fine stipple for silicone and the moulded shell, tiled through each part's own UVs. */
export const driftMicro = () =>
  normalFromHeight("drift-stipple", 256, (u, v) => 0.65 * noise2(u, v, 64, 31, 2) + 0.35 * noise2(u, v, 128, 37, 1), 1.6, 1);
