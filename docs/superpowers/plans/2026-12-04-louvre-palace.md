# Louvre Palace Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the home page with a clickable Louvre palace: real room photos, his work hung on the walls, and floor arrows that move room to room.

**Architecture:** Each room is a full-bleed photo in a "stage" sized to cover the viewport in image coordinates (percent), so hotspots stay fixed at any size. Exhibits are DOM frames mapped onto wall quads with CSS `matrix3d`. Navigation state (room, open exhibit) lives in one client component and syncs to `location.hash`.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind 3, Framer Motion 12, Vitest (new dev dep) for the pure logic.

**Spec:** `docs/superpowers/specs/2026-12-04-louvre-palace-design.md`

## Global Constraints
- Branch `palace` only; never push to `main` (pushing main deploys production).
- No Louvre logo or official branding; the site is titled "The Solomon Collection".
- Every photo is credited with its author, license, and Commons URL (CC BY / BY-SA terms).
- Keep-off content stays off: @billfromunicef, OVO, Virgil/Off-White, Lattice as headline.
- Content comes from the existing `lib/portfolio-data.ts`, `lib/coursework.ts`, and `lib/project-details.ts`; no copy is duplicated.
- Photos are under 600 KB each, at most 2800 px wide, JPEG q≈78.

## Review Focus
1. Portrait phones (390×844): the stage is far wider than the screen. Dragging must pan, and every arrow and exhibit must be reachable by panning.
2. A deep link `/#grande-galerie` or `/#grande-galerie/signspeak` opens that room and exhibit; an unknown hash falls back to the courtyard.
3. Double-clicking an arrow during a transition must not skip rooms or leave a blank stage.
4. Keyboard only: Tab reaches every exhibit and arrow, Enter opens it, Esc closes the label.
5. Very wide screens (2560×1080) and short ones (1280×600): the cover math must not leave gaps.

---

### Task 1: Photos + credits
**Files:** Create `public/palace/{courtyard,grande-galerie,apollon,napoleon,caryatides,marly,victory}.jpg`, `lib/palace/photos.ts`
**Interfaces — Produces:** `type Photo = { src: string; w: number; h: number; title: string; author: string; license: string; url: string }`, `photos: Record<RoomId, Photo>`
- [ ] Resize the scratchpad `full-*.jpg` files to ≤2800 px wide at q78 with PIL; record the final w/h.
- [ ] Write `photos.ts` with the Commons metadata (author and license from the API query).
- [ ] Check: `ls -l public/palace` shows all 7 files under 600 KB.

### Task 2: Geometry
**Files:** Create `lib/palace/geometry.ts`, `lib/palace/geometry.test.ts`; add `vitest` and a `"test": "vitest run"` script.
**Interfaces — Produces:** `type Pt = { x: number; y: number }`; `type Quad = [Pt, Pt, Pt, Pt]` (TL, TR, BR, BL); `quadToMatrix3d(w: number, h: number, q: Quad): string` maps the rect `0,0,w,h` onto `q`; `coverSize(vw, vh, iw, ih): { w: number; h: number }`; `clampPan(offset: number, stage: number, view: number): number`.
- [ ] Tests: identity quad → matrix maps corners to themselves (apply the matrix to each corner and compare within 1e-6); a scaled quad (2×) maps (w,h) → (2w,2h); `coverSize(1000,500,2000,2000)` → `{w:1000,h:1000}`; `coverSize(390,844,3,2)` → height 844, width 1266; `clampPan` keeps the stage covering the view.
- [ ] Implement with the standard homography: solve the 8×8 system, then emit a column-major `matrix3d(...)`.
- [ ] `npm test` passes, then commit.

### Task 3: Rooms + exhibits data
**Files:** Create `lib/palace/rooms.ts`, `lib/palace/rooms.test.ts`
**Interfaces — Produces:** `type RoomId = 'courtyard'|'grande-galerie'|'apollon'|'napoleon'|'caryatides'|'marly'|'victory'`; `type Exit = { to: RoomId; at: Pt; label: string }`; `type Exhibit = { id: string; quad: Quad; title: string; context: string; what: string; mine?: string; image?: string; links: { label: string; href: string }[]; poster?: { tone: string } }`; `type Room = { id: RoomId; name: string; caption: string; exits: Exit[]; exhibits: Exhibit[]; plaques?: ... }`; `rooms: Record<RoomId, Room>`; `roomOrder: RoomId[]`; `parseHash(h: string): { room: RoomId; exhibit?: string }`.
- [ ] Tests: every exit's `to` exists; every room is reachable from the courtyard; every project slug and every coursework item title appears exactly once across the exhibits; every quad point is in [0,100]; `parseHash('#nope')` → courtyard; `parseHash('#apollon/reharvest')` → the apollon room with exhibit reharvest.
- [ ] Build the exhibits from the existing data modules by room, following the spec table. Use placeholder quads for now (Task 4 calibrates them).
- [ ] Tests pass, then commit.

### Task 4: Calibrate quads + exits
- [ ] For each photo, render a 5 % grid overlay (PIL), pick the wall painting or panel positions for each exhibit and floor positions for the exits, and write them into `rooms.ts`.
- [ ] Render a PIL preview with the quads drawn on each photo; every quad sits on a wall, with no frame over a doorway or person's face. Commit.

### Task 5: Palace UI
**Files:** Create `components/palace/{Palace,Stage,ExhibitFrame,Poster,ExitArrow,LabelPanel,FloorPlan,Catalogue,Credits}.tsx`; modify `app/page.tsx` (render `<Palace/>`), `app/layout.tsx` (add Cormorant Garamond as `--font-palace`; title "Joseph Solomon · The Solomon Collection"), and hide `ChromeCursor` on `/`.
- [ ] `Palace` owns `{room, exhibit, transitioning}`, syncs the hash, and ignores navigation while transitioning (Review Focus 3). Arrow keys cycle the exits, Esc closes.
- [ ] `Stage`: cover-sized and centered; pointer parallax ±1.5 % on desktop; drag/touch pan clamped on overflow (Review Focus 1, 5). Zooming to a point is a transform-origin scale of 1.8 with a 600 ms ease, then a crossfade.
- [ ] `ExhibitFrame`: a gilt-bordered div with `transform: matrix3d` from the quad, showing the image or a `Poster`, with a hover glow. It's a button with an aria-label of the title.
- [ ] `LabelPanel`: ivory museum label with title, context, what, "My part", and links. Opens with the zoom.
- [ ] `FloorPlan`: a small schematic of the 7 rooms; clicking one jumps there. `Catalogue`: a full-screen plain list of every exhibit, the résumé, and contact. `Credits`: the photo list.
- [ ] `npm run build && npm run lint` are clean; commit.

### Task 6: Verify + review + preview
- [ ] Run `npm run dev` and use Playwright: screenshot every room at 1440×900, 390×844, and 2560×1080; open every exhibit; test a deep link, a double-click on an arrow, and the keyboard path. Look at each screenshot at full size.
- [ ] Have Codex review the branch diff; fix the real findings.
- [ ] Push `palace` (a Vercel preview, not production) and report the preview URL.
