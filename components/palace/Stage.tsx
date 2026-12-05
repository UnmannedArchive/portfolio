"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ChevronUp, ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { clampPan, coverSize } from "@/lib/palace/geometry";
import type { Photo } from "@/lib/palace/photos";
import { rooms, type Exit, type Room } from "@/lib/palace/rooms";
import { ExhibitFrame } from "./ExhibitFrame";

/** Extra size over plain "cover" so desktop parallax never shows an edge. */
const SLACK = 1.05;
const EASE = [0.45, 0, 0.2, 1] as const;

export type Leaving = { at: { x: number; y: number }; back: boolean } | null;

export function Stage({
  room,
  photo,
  focusId,
  leaving,
  panelSide,
  onOpen,
  onExit,
  inert,
}: {
  inert?: boolean;
  room: Room;
  photo: Photo;
  focusId: string | null;
  leaving: Leaving;
  panelSide: "left" | "right" | "bottom";
  onOpen: (id: string) => void;
  onExit: (exit: Exit) => void;
}) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ w: 0, h: 0 });
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const drag = useRef<{ sx: number; sy: number; px: number; py: number; moved: boolean } | null>(null);
  const [loaded, setLoaded] = useState(false);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setView({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Each room mounts a fresh Stage (keyed by room), so only the photo needs waiting on.
  useEffect(() => {
    let live = true;
    const img = new Image();
    img.src = photo.src;
    img
      .decode()
      .catch(() => undefined)
      .then(() => live && setLoaded(true));
    return () => {
      live = false;
    };
  }, [photo.src]);

  const cover = coverSize(view.w, view.h, photo.w, photo.h);
  const sw = Math.round(cover.w * SLACK);
  const sh = Math.round(cover.h * SLACK);

  const offX = clampPan(pan.x + parallax.x, sw, view.w);
  const offY = clampPan(pan.y + parallax.y, sh, view.h);
  const restX = (view.w - sw) / 2 + offX;
  const restY = (view.h - sh) / 2 + offY;

  const focus = focusId ? room.exhibits.find((e) => e.id === focusId) ?? null : null;

  let target = { x: restX, y: restY, scale: 1, opacity: 1 };
  if (focus && view.w) {
    const pts = focus.quad.map((p) => ({ x: (p.x / 100) * sw, y: (p.y / 100) * sh }));
    const cx = pts.reduce((a, p) => a + p.x, 0) / 4;
    const cy = pts.reduce((a, p) => a + p.y, 0) / 4;
    const qh = Math.max(...pts.map((p) => p.y)) - Math.min(...pts.map((p) => p.y));
    const side = panelSide !== "bottom";
    const want = side ? view.h * 0.62 : view.h * 0.3;
    const z = Math.min(3.2, Math.max(1.15, want / qh));
    const tx = panelSide === "right" ? (view.w - 420) / 2 : panelSide === "left" ? 420 + (view.w - 420) / 2 : view.w / 2;
    const ty = side ? view.h / 2 : view.h * 0.27;
    // Keep the photo covering everything the label doesn't already cover.
    const minX = view.w - (panelSide === "right" ? 420 : 0) - sw * z;
    const maxX = panelSide === "left" ? 420 : 0;
    const minY = (panelSide === "bottom" ? view.h * 0.45 : view.h) - sh * z;
    target = {
      x: Math.min(maxX, Math.max(minX, tx - z * cx)),
      y: Math.min(0, Math.max(minY, ty - z * cy)),
      scale: z,
      opacity: 1,
    };
  } else if (leaving && view.w) {
    if (leaving.back) {
      // Stepping back: a plain fade (shrinking would uncover the edges).
      target = { x: restX, y: restY, scale: 1, opacity: 0 };
    } else {
      const z = 1.8;
      const ex = (leaving.at.x / 100) * sw;
      const ey = (leaving.at.y / 100) * sh;
      target = {
        x: Math.min(0, Math.max(view.w - sw * z, view.w / 2 - z * ex)),
        y: Math.min(0, Math.max(view.h - sh * z, view.h * 0.55 - z * ey)),
        scale: z,
        opacity: 0,
      };
    }
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (focus) return;
    drag.current = { sx: e.clientX, sy: e.clientY, px: offX - parallax.x, py: offY - parallax.y, moved: false };
  };
  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      const d = drag.current;
      if (d) {
        const dx = e.clientX - d.sx;
        const dy = e.clientY - d.sy;
        if (!d.moved && Math.hypot(dx, dy) > 6) {
          d.moved = true;
          (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        }
        if (d.moved) setPan({ x: clampPan(d.px + dx, sw, view.w), y: clampPan(d.py + dy, sh, view.h) });
        return;
      }
      if (e.pointerType === "mouse" && !reduce && !focus && view.w) {
        // Gentle look-around: up to the slack on each side.
        const sx = ((sw - cover.w) / 2) * 0.9;
        const sy = ((sh - cover.h) / 2) * 0.9;
        setParallax({ x: -((e.clientX / view.w) * 2 - 1) * sx, y: -((e.clientY / view.h) * 2 - 1) * sy });
      }
    },
    [sw, sh, view.w, view.h, cover.w, cover.h, reduce, focus],
  );
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) {
      // Swallow the click that ends a drag.
      const stop = (ev: Event) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      window.addEventListener("click", stop, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 0);
    }
  };

  const dur = reduce ? 0 : leaving ? 0.55 : focus ? 0.8 : 0.5;

  return (
    <div
      ref={box}
      inert={inert}
      className="absolute inset-0 touch-none select-none overflow-hidden bg-[#0b0906]"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {view.w > 0 && (
        <motion.div
          className="absolute left-0 top-0"
          style={{ width: sw, height: sh, transformOrigin: "0 0" }}
          initial={
            reduce
              ? false
              : {
                  // Arrive slightly zoomed in and settle; scale > 1 keeps the edges covered.
                  x: Math.min(0, view.w / 2 - 1.06 * (view.w / 2 - restX)),
                  y: Math.min(0, view.h / 2 - 1.06 * (view.h / 2 - restY)),
                  scale: 1.06,
                  opacity: 0,
                }
          }
          animate={loaded ? target : { ...target, opacity: 0 }}
          transition={{
            x: { duration: dur, ease: EASE },
            y: { duration: dur, ease: EASE },
            scale: { duration: dur, ease: EASE },
            opacity: { duration: leaving ? dur * 0.9 : 0.6, ease: "easeOut" },
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.src}
            alt={`${room.name}, Louvre Palace`}
            draggable={false}
            className="absolute inset-0 h-full w-full"
          />
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,.35))]" />

          <div className="absolute inset-0" style={{ perspective: "none" }}>
            {room.exhibits.map((ex) => (
              <ExhibitFrame
                key={ex.id}
                exhibit={ex}
                stageW={sw}
                stageH={sh}
                focused={ex.id === focusId}
                dimmed={!!focus && ex.id !== focusId}
                onOpen={onOpen}
              />
            ))}
          </div>

          {!focus &&
            room.exits.map((exit) => (
              <ExitArrow key={exit.to} exit={exit} left={(exit.at.x / 100) * sw} top={(exit.at.y / 100) * sh} onExit={onExit} />
            ))}
        </motion.div>
      )}
    </div>
  );
}

function ExitArrow({ exit, left, top, onExit }: { exit: Exit; left: number; top: number; onExit: (e: Exit) => void }) {
  const Icon = exit.dir === "left" ? ChevronLeft : exit.dir === "right" ? ChevronRight : ChevronUp;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onExit(exit);
      }}
      aria-label={`Walk to ${rooms[exit.to].name}`}
      className="palace-exit group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 outline-none"
      style={{ left, top }}
    >
      <span className="palace-exit-ring relative grid h-14 w-14 place-items-center rounded-full border border-white/70 bg-black/35 text-white shadow-[0_8px_30px_rgba(0,0,0,.5)] backdrop-blur-sm transition-transform duration-300 group-hover:scale-110 group-focus-visible:scale-110">
        <Icon className="h-7 w-7" strokeWidth={2.2} />
      </span>
      <span className="whitespace-nowrap rounded-full bg-black/55 px-3 py-1 font-palace text-[15px] italic text-[#f6efe0] shadow-lg backdrop-blur-sm">
        {rooms[exit.to].name}
      </span>
    </button>
  );
}
