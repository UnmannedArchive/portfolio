import type { Quad } from "./types";

/** Solve A·x = b (n×n) by Gaussian elimination with partial pivoting. */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
    x[r] = s / M[r][r];
  }
  return x;
}

/**
 * CSS matrix3d that maps the rectangle (0,0)-(w,h) onto quad `q`
 * (TL, TR, BR, BL), for an element with transform-origin 0 0.
 */
export function quadToMatrix3d(w: number, h: number, q: Quad): string {
  if (!(w > 0 && h > 0)) return "none";
  const src = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  const A: number[][] = [];
  const b: number[] = [];
  src.forEach(([x, y], i) => {
    const { x: u, y: v } = q[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  });
  const [a, bb, c, d, e, f, g, hh] = solve(A, b);
  // u = (a x + b y + c) / (g x + h y + 1)
  const m = [a, d, 0, g, bb, e, 0, hh, 0, 0, 1, 0, c, f, 0, 1];
  if (!m.every(Number.isFinite)) return "none";
  return `matrix3d(${m.map((n) => +n.toFixed(10)).join(",")})`;
}

/** Size an image of iw×ih must take to cover a vw×vh view (like object-fit: cover). */
export function coverSize(vw: number, vh: number, iw: number, ih: number) {
  const s = Math.max(vw / iw, vh / ih);
  return { w: Math.round(iw * s), h: Math.round(ih * s) };
}

/** Clamp a centred pan offset so a stage of `stage` px never uncovers a `view` px window. */
export function clampPan(offset: number, stage: number, view: number): number {
  const max = Math.max(0, (stage - view) / 2);
  return Math.min(max, Math.max(-max, offset)) || 0;
}
