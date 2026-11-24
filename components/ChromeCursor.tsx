"use client";

import { useEffect, useRef } from "react";

/** Polished chrome cursor: a solid silver bead with a trailing metallic ring
 *  that swells over anything clickable. Mouse and trackpad only. */
export function ChromeCursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.documentElement.classList.add("has-chrome-cursor");

    let x = -100, y = -100, rx = -100, ry = -100;
    let sc = 1, hover = false, down = false, visible = false, raf = 0;

    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const t = e.target as Element | null;
      hover = !!t?.closest("a, button, [role='button'], input, textarea, select, label, summary, canvas");
      if (!visible) {
        visible = true;
        rx = x; ry = y;
        dot.current?.style.setProperty("opacity", "1");
        ring.current?.style.setProperty("opacity", "1");
      }
    };
    const onLeave = () => {
      visible = false;
      dot.current?.style.setProperty("opacity", "0");
      ring.current?.style.setProperty("opacity", "0");
    };
    const onDown = () => (down = true);
    const onUp = () => (down = false);

    const tick = () => {
      const k = reduce ? 1 : 0.18;
      rx += (x - rx) * k;
      ry += (y - ry) * k;
      const s = (hover ? 1.9 : 1) * (down ? 0.8 : 1);
      sc += (s - sc) * (reduce ? 1 : 0.2);
      if (dot.current)
        dot.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${hover ? 0.5 : 1})`;
      if (ring.current) {
        ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${sc})`;
        ring.current.dataset.hover = hover ? "1" : "0";
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
      document.documentElement.classList.remove("has-chrome-cursor");
    };
  }, []);

  return (
    <>
      <div ref={ring} aria-hidden className="chrome-cursor-ring" />
      <div ref={dot} aria-hidden className="chrome-cursor-dot" />
    </>
  );
}
