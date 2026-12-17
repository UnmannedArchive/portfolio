"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { TurntableControl } from "@/components/stage/Turntable";
import { work } from "@/lib/work";
import s from "./site.module.css";

const Turntable = dynamic(() => import("@/components/stage/Turntable"), { ssr: false });

const STEP = (Math.PI * 2) / work.length;

/** Drag, arrow keys, the list, or a tap on an object all turn the same table. */
export function HomeStage() {
  const router = useRouter();
  const control = useRef<TurntableControl>({ angle: 0, velocity: 0, target: 0, dragging: false, captionTop: 0.81 });
  const stage = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const [textIn, setTextIn] = useState(false);
  const [held, setHeld] = useState(false);
  const grab = useRef({ id: -1, x0: 0, x: 0, t: 0, moved: false, pull: 0.005 });

  const goTo = useCallback(
    (i: number) => {
      const c = control.current;
      // Take the short way round from wherever the table is heading.
      const turns = Math.round((c.target + i * STEP) / (Math.PI * 2));
      c.target = turns * Math.PI * 2 - i * STEP;
      if (!ready) setActive(i);
    },
    [ready],
  );
  const step = (dir: number) => {
    const c = control.current;
    c.target = Math.round(c.target / STEP) * STEP - dir * STEP;
    if (!ready) setActive((a) => (a + dir + work.length) % work.length);
  };
  const pick = useCallback(
    (i: number) => {
      if (grab.current.moved) return;
      if (i === active) router.push(work[i].href);
      else goTo(i);
    },
    [active, goTo, router],
  );
  const onReady = useCallback((played: boolean) => {
    setReady(true);
    // The opening ring fills the lower half of the screen, so the text waits for it to lie down.
    window.setTimeout(() => setTextIn(true), played ? 0 : 1600);
  }, []);
  // If 3D never starts (old browser, blocked WebGL), show the text anyway.
  useEffect(() => {
    const t = window.setTimeout(() => setTextIn(true), 3500);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const a = stage.current;
    const b = caption.current;
    if (!a || !b) return;
    const measure = () => {
      const box = a.getBoundingClientRect();
      control.current.captionTop = (b.getBoundingClientRect().top - box.top) / box.height;
    };
    const ro = new ResizeObserver(measure);
    ro.observe(a);
    ro.observe(b);
    return () => ro.disconnect();
  }, []);

  const end = () => {
    const c = control.current;
    if (grab.current.id === -1) return;
    grab.current.id = -1;
    if (c.dragging) {
      if (performance.now() - grab.current.t > 80) c.velocity = 0;
      c.dragging = false;
      // Where the spin would carry it, then the nearest stop to that.
      c.target = Math.round((c.angle + c.velocity * 0.22) / STEP) * STEP;
    }
    setHeld(false);
  };

  const w = work[active];
  return (
    <>
      <div
        ref={stage}
        className={s.stage}
        data-ready={ready}
        data-held={held}
        role="group"
        aria-label="Turntable of five projects. Use the left and right arrow keys to turn it."
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            step(e.key === "ArrowRight" ? 1 : -1);
          } else if (e.key === "Enter") router.push(w.href);
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          grab.current = { id: e.pointerId, x0: e.clientX, x: e.clientX, t: performance.now(), moved: false, pull: 3.1 / Math.max(e.currentTarget.clientWidth * 0.62, 320) };
        }}
        onPointerMove={(e) => {
          const g = grab.current;
          if (g.id !== e.pointerId) return;
          const c = control.current;
          if (!c.dragging) {
            if (Math.abs(e.clientX - g.x0) < 6) return;
            // Only now is it a drag, so a plain click still reaches the object under the pointer.
            e.currentTarget.setPointerCapture(e.pointerId);
            c.dragging = true;
            g.moved = true;
            g.x = e.clientX;
            g.t = performance.now();
            c.velocity = 0;
            setHeld(true);
            return;
          }
          const now = performance.now();
          const da = (e.clientX - g.x) * g.pull;
          const dt = Math.max((now - g.t) / 1000, 0.004);
          c.angle += da;
          c.velocity = Math.max(-12, Math.min(12, c.velocity * 0.6 + (da / dt) * 0.4));
          g.x = e.clientX;
          g.t = now;
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={(e) => {
          // Touch starts captured by the canvas. Taking it over makes the canvas "lose" it, which isn't a release.
          if (e.target === e.currentTarget) end();
        }}
      >
        <Turntable controlRef={control} active={active} onActive={setActive} onPick={pick} onReady={onReady} />
      </div>

      <div className={s.homeBar} data-in={textIn}>
        <div className={s.homeIntro}>
          <p className={s.homeClaim}>I design products and build them.</p>
          <p>Design, business and technology master&rsquo;s at USC&rsquo;s Iovine and Young Academy. Graduating May 2027.</p>
        </div>

        <div ref={caption} className={s.now}>
          <div className={s.nowRow}>
            <button type="button" onClick={() => step(-1)} aria-label="Previous project" className={s.round}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 4 7 12l8 8" />
              </svg>
            </button>
            <p className={s.nowName} aria-live="polite">
              {w.name}
            </p>
            <button type="button" onClick={() => step(1)} aria-label="Next project" className={s.round}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m9 4 8 8-8 8" />
              </svg>
            </button>
          </div>
          <p className={s.nowLine}>{w.line}</p>
          <Link href={w.href} className={s.pill}>
            See how I made {w.name}
          </Link>
        </div>

        <ul className={s.index} aria-label="Projects on the turntable">
          {work.map((p, i) => (
            <li key={p.slug}>
              <button type="button" onClick={() => goTo(i)} aria-pressed={i === active}>
                {p.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
