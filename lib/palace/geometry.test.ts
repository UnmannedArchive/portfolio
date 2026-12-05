import { describe, expect, it } from "vitest";
import { clampPan, coverSize, quadToMatrix3d } from "./geometry";
import type { Quad } from "./types";

function apply(m: string, x: number, y: number) {
  const v = m.replace("matrix3d(", "").replace(")", "").split(",").map(Number);
  // column-major 4x4
  const X = v[0] * x + v[4] * y + v[12];
  const Y = v[1] * x + v[5] * y + v[13];
  const W = v[3] * x + v[7] * y + v[15];
  return { x: X / W, y: Y / W };
}

describe("quadToMatrix3d", () => {
  it("identity quad maps corners onto themselves", () => {
    const q: Quad = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }, { x: 0, y: 50 }];
    const m = quadToMatrix3d(100, 50, q);
    for (const [x, y] of [[0, 0], [100, 0], [100, 50], [0, 50]]) {
      const p = apply(m, x, y);
      expect(p.x).toBeCloseTo(x, 6);
      expect(p.y).toBeCloseTo(y, 6);
    }
  });
  it("scaled quad maps (w,h) to (2w,2h)", () => {
    const q: Quad = [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 100 }, { x: 0, y: 100 }];
    const p = apply(quadToMatrix3d(100, 50, q), 100, 50);
    expect(p.x).toBeCloseTo(200, 6);
    expect(p.y).toBeCloseTo(100, 6);
  });
  it("perspective quad maps every corner", () => {
    const q: Quad = [{ x: 10, y: 5 }, { x: 80, y: 20 }, { x: 78, y: 70 }, { x: 12, y: 90 }];
    const m = quadToMatrix3d(300, 200, q);
    const src = [[0, 0], [300, 0], [300, 200], [0, 200]];
    src.forEach(([x, y], i) => {
      const p = apply(m, x, y);
      expect(p.x).toBeCloseTo(q[i].x, 6);
      expect(p.y).toBeCloseTo(q[i].y, 6);
    });
  });
});

describe("quadToMatrix3d guards", () => {
  it("returns no transform instead of NaN for a collapsed quad or empty size", () => {
    const dot: Quad = [{ x: 5, y: 5 }, { x: 5, y: 5 }, { x: 5, y: 5 }, { x: 5, y: 5 }];
    expect(quadToMatrix3d(100, 50, dot)).toBe("none");
    const q: Quad = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
    expect(quadToMatrix3d(0, 50, q)).toBe("none");
  });
});

describe("coverSize", () => {
  it("covers a wide view with a square image", () => {
    expect(coverSize(1000, 500, 2000, 2000)).toEqual({ w: 1000, h: 1000 });
  });
  it("covers a portrait phone with a 3:2 photo", () => {
    expect(coverSize(390, 844, 3, 2)).toEqual({ w: 1266, h: 844 });
  });
});

describe("clampPan", () => {
  it("keeps the stage covering the view", () => {
    // stage 1266 wide in a 390 view: offset from centre may be at most ±438
    expect(clampPan(1000, 1266, 390)).toBe(438);
    expect(clampPan(-1000, 1266, 390)).toBe(-438);
    expect(clampPan(100, 1266, 390)).toBe(100);
    expect(clampPan(50, 500, 500)).toBe(0);
  });
});
