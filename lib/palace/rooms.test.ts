import { describe, expect, it } from "vitest";
import { courses } from "@/lib/coursework";
import { caseStudies, projects } from "@/lib/portfolio-data";
import { parseHash, roomOrder, rooms } from "./rooms";
import type { RoomId } from "./types";

const all = Object.values(rooms);
const exhibits = all.flatMap((r) => r.exhibits);

describe("rooms", () => {
  it("every exit and back link points to a real room", () => {
    for (const r of all) {
      for (const e of r.exits) expect(rooms[e.to]).toBeDefined();
      if (r.back) expect(rooms[r.back]).toBeDefined();
    }
  });

  it("every room is reachable from the courtyard", () => {
    const seen = new Set<RoomId>(["courtyard"]);
    const stack: RoomId[] = ["courtyard"];
    while (stack.length) {
      const r = rooms[stack.pop()!];
      for (const n of [...r.exits.map((e) => e.to), ...(r.back ? [r.back] : [])])
        if (!seen.has(n)) {
          seen.add(n);
          stack.push(n);
        }
    }
    expect([...seen].sort()).toEqual([...roomOrder].sort());
  });

  it("every project and every coursework piece hangs exactly once", () => {
    const sources = exhibits.flatMap((e) => e.sources);
    const want = [
      ...projects.map((p) => `project:${p.slug}`),
      ...courses.flatMap((c) => c.items.map((i) => `course:${i.title}`)),
      ...caseStudies.map(() => "case:ea"),
    ];
    for (const w of want) expect(sources.filter((s) => s === w), w).toHaveLength(1);
  });

  it("exhibit ids are unique and quads sit inside the photo", () => {
    const ids = exhibits.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of exhibits)
      for (const p of e.quad) {
        expect(p.x, e.id).toBeGreaterThanOrEqual(0);
        expect(p.x, e.id).toBeLessThanOrEqual(100);
        expect(p.y, e.id).toBeGreaterThanOrEqual(0);
        expect(p.y, e.id).toBeLessThanOrEqual(100);
      }
  });

  it("every quad is a real, non-collapsed shape", () => {
    for (const e of exhibits) {
      const q = e.quad;
      let area = 0;
      for (let i = 0; i < 4; i++) {
        const a = q[i];
        const b = q[(i + 1) % 4];
        area += a.x * b.y - b.x * a.y;
      }
      expect(Math.abs(area) / 2, e.id).toBeGreaterThan(1);
    }
  });

  it("parses hashes, falling back to the courtyard", () => {
    expect(parseHash("#nope")).toEqual({ room: "courtyard" });
    expect(parseHash("")).toEqual({ room: "courtyard" });
    expect(parseHash("#apollon/reharvest")).toEqual({ room: "apollon", exhibit: "reharvest" });
    expect(parseHash("#apollon/nope")).toEqual({ room: "apollon" });
    expect(parseHash("#constructor")).toEqual({ room: "courtyard" });
    expect(parseHash("#constructor/signspeak")).toEqual({ room: "courtyard" });
    expect(parseHash("#__proto__")).toEqual({ room: "courtyard" });
  });
});
