"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, BookOpen, FileText, Mail } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { photos } from "@/lib/palace/photos";
import { parseHash, roomOrder, rooms, toHash, type Exit, type RoomId } from "@/lib/palace/rooms";
import { resume } from "@/lib/resume";
import { Catalogue } from "./Catalogue";
import { LabelPanel } from "./LabelPanel";
import { Stage, type Leaving } from "./Stage";

const LEAVE_MS = 560;

function setUrl(hash: string, push: boolean) {
  // Keep any ?query (tracking links etc.); change only the hash.
  const url = `${window.location.pathname}${window.location.search}${hash}`;
  if (push) window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

export function Palace() {
  const [roomId, setRoomId] = useState<RoomId>("courtyard");
  const [focusId, setFocusId] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<Leaving>(null);
  const [catalogue, setCatalogue] = useState<null | "top" | "contact" | "credits">(null);
  const [side, setSide] = useState<"right" | "bottom">("right");
  const busy = useRef(false);
  const timers = useRef<number[]>([]);
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const room = rooms[roomId];
  const focus = focusId ? room.exhibits.find((e) => e.id === focusId) ?? null : null;

  // Deep links + browser back/forward.
  useEffect(() => {
    const sync = () => {
      // Back/forward wins over any walk still in flight.
      clearTimers();
      busy.current = false;
      setLeaving(null);
      const { room: r, exhibit } = parseHash(window.location.hash);
      setRoomId(r);
      setFocusId(exhibit ?? null);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      clearTimers();
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)");
    const f = () => setSide(mq.matches ? "right" : "bottom");
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);

  // The palace is one screen: no page scroll behind it.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Warm the photos of the rooms you can walk to next.
  useEffect(() => {
    const next = [...room.exits.map((e) => e.to), ...(room.back ? [room.back] : [])];
    next.forEach((id) => {
      const img = new Image();
      img.src = photos[id].src;
    });
  }, [room]);

  const go = useCallback(
    (to: RoomId, how: Leaving = null, exhibit?: string) => {
      if (busy.current) return;
      if (to === roomId) {
        setFocusId(exhibit ?? null);
        setUrl(toHash(to, exhibit), false);
        return;
      }
      busy.current = true;
      setFocusId(null);
      // Don't fade out until the next room's photo is ready (or 2.5 s pass), so a slow
      // connection never shows an empty black room.
      const img = new Image();
      img.src = photos[to].src;
      const ready = Promise.race([
        img.decode().catch(() => undefined),
        new Promise((r) => timers.current.push(window.setTimeout(r, 2500))),
      ]);
      const gen = timers.current;
      ready.then(() => {
        if (timers.current !== gen || !busy.current) return; // cancelled by back/forward
        setLeaving(how ?? { at: { x: 50, y: 50 }, back: true });
        timers.current.push(
          window.setTimeout(() => {
            setRoomId(to);
            setLeaving(null);
            setFocusId(exhibit ?? null);
            setUrl(toHash(to, exhibit), true);
            timers.current.push(window.setTimeout(() => (busy.current = false), 250));
          }, LEAVE_MS),
        );
      });
    },
    [roomId],
  );

  const walk = useCallback((exit: Exit) => go(exit.to, { at: exit.at, back: false }), [go]);
  const back = useCallback(() => room.back && go(room.back, { at: { x: 50, y: 50 }, back: true }), [go, room.back]);

  const open = useCallback(
    (id: string) => {
      if (busy.current) return;
      setFocusId(id);
      setUrl(toHash(roomId, id), false);
    },
    [roomId],
  );
  const close = useCallback(() => {
    setFocusId(null);
    setUrl(toHash(roomId), false);
  }, [roomId]);

  const index = focus ? room.exhibits.indexOf(focus) : -1;
  // On wide screens the label sits on whichever side the piece isn't.
  const panelSide =
    side === "bottom" ? "bottom" : focus && focus.quad.reduce((a, p) => a + p.x, 0) / 4 > 55 ? "left" : "right";
  const step = useCallback(
    (d: 1 | -1) => {
      const n = room.exhibits.length;
      if (!n || index < 0) return;
      open(room.exhibits[(index + d + n) % n].id);
    },
    [room.exhibits, index, open],
  );

  // Keyboard: arrows walk (or flip through pieces when one is open), Esc steps back.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (catalogue) {
        if (e.key === "Escape") setCatalogue(null);
        return;
      }
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.key === "Escape") {
        if (focus) close();
        return;
      }
      if (focus) {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
        return;
      }
      const byDir = (dir: Exit["dir"]) => room.exits.find((x) => x.dir === dir);
      const exit =
        e.key === "ArrowUp" ? byDir("forward") : e.key === "ArrowLeft" ? byDir("left") : e.key === "ArrowRight" ? byDir("right") : undefined;
      if (exit) {
        e.preventDefault();
        walk(exit);
      } else if (e.key === "ArrowDown" && room.back) {
        e.preventDefault();
        back();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [catalogue, focus, close, step, room, walk, back]);

  const showChrome = !focus && !leaving;

  return (
    <div className="palace fixed inset-0 overflow-hidden bg-[#0b0906] font-palace text-[#f6efe0]">
      <Stage
        key={roomId}
        inert={!!catalogue}
        room={room}
        photo={photos[roomId]}
        focusId={focusId}
        leaving={leaving}
        panelSide={panelSide}
        onOpen={open}
        onExit={walk}
      />

      {/* Clicking the dimmed room steps back out of a close look. */}
      {focus && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          className="absolute inset-0 z-20 cursor-zoom-out"
          onClick={close}
        />
      )}

      {/* Header */}
      <header
        inert={!!catalogue}
        className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-4 bg-gradient-to-b from-black/55 to-transparent px-5 pb-10 pt-4 sm:px-8">
        <button
          type="button"
          onClick={() => go("courtyard")}
          className="pointer-events-auto text-left leading-none"
          aria-label="Back to the entrance"
        >
          <span className="block text-[22px] font-semibold tracking-wide sm:text-[26px]">Joseph Solomon</span>
          <span className="mt-1 block font-sans text-[10px] uppercase tracking-[0.32em] text-[#e9d3a0]/85">
            The Solomon Collection
          </span>
        </button>
        <nav className="pointer-events-auto flex items-center gap-1.5 font-sans text-[13px] font-medium">
          <HeaderButton onClick={() => setCatalogue("top")} icon={<BookOpen className="h-4 w-4" />} label="Catalogue" />
          <a href={resume.href} target="_blank" rel="noreferrer" aria-label="Résumé (PDF)" className="palace-pill">
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">Résumé</span>
          </a>
          <HeaderButton onClick={() => setCatalogue("contact")} icon={<Mail className="h-4 w-4" />} label="Contact" />
        </nav>
      </header>

      {/* Entrance card */}
      <AnimatePresence>
        {roomId === "courtyard" && showChrome && (
          <motion.section
            key="welcome"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="pointer-events-none absolute inset-x-0 top-[13%] z-30 flex justify-center px-5"
          >
            <div className="relative max-w-2xl px-6 py-6 text-center [text-shadow:0_2px_18px_rgba(0,0,0,.75)]">
              <div
                aria-hidden
                className="absolute -inset-x-10 -inset-y-6 -z-10 rounded-[50%] bg-[radial-gradient(closest-side,rgba(6,10,24,.72),rgba(6,10,24,.45)_60%,transparent)] blur-md"
              />
              <p className="font-sans text-[11px] uppercase tracking-[0.4em] text-[#e9d3a0]">Welcome to the palace</p>
              <h1 className="mt-3 text-[44px] font-semibold leading-[0.95] sm:text-[72px]">Joseph Solomon</h1>
              <p className="mx-auto mt-4 max-w-xl text-[17px] leading-snug text-[#f6efe0]/90 sm:text-[19px]">
                USC · M.S. Integrated Design, Business and Technology · B.S. Business Administration ·
                May 2027. Every room of this palace holds a piece of my work.
              </p>
              <p className="mt-4 font-sans text-[12px] tracking-wide text-[#f6efe0]/75">
                Click the arrows on the ground to walk. Click anything on the walls to look closer.
              </p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Room plaque, with the ways out as plain buttons (always reachable, even on a phone) */}
      <AnimatePresence>
        {showChrome && (
          <motion.div
            key={`plaque-${roomId}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, delay: 0.25 }}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-3 bg-gradient-to-t from-black/70 via-black/30 to-transparent px-4 pb-5 pt-16"
          >
            <div className="text-center [text-shadow:0_2px_16px_rgba(0,0,0,.7)]">
              <h2 className="text-[26px] font-semibold leading-none sm:text-[32px]">{room.name}</h2>
              <p className="mt-1.5 font-sans text-[11px] uppercase tracking-[0.26em] text-[#e9d3a0]">{room.caption}</p>
            </div>
            <div className="pointer-events-auto flex flex-wrap justify-center gap-2 font-sans text-[13px]">
              {room.back && (
                <button type="button" onClick={back} className="palace-pill">
                  <ArrowLeft className="h-3.5 w-3.5" /> {rooms[room.back].name}
                </button>
              )}
              {room.exits.map((x) => (
                <button key={x.to} type="button" onClick={() => walk(x)} className="palace-pill palace-pill-gold">
                  {rooms[x.to].name} →
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {showChrome && <FloorPlan current={roomId} onGo={(id) => go(id)} />}

      {showChrome && (
        <button
          type="button"
          onClick={() => setCatalogue("credits")}
          className="absolute bottom-2 left-3 z-30 font-sans text-[10px] tracking-wide text-white/55 hover:text-white/90"
        >
          Photo credits
        </button>
      )}

      <LabelPanel exhibit={focus} side={panelSide} index={index} count={room.exhibits.length} onClose={close} onStep={step} />

      <AnimatePresence>
        {catalogue && (
          <Catalogue
            key="cat"
            section={catalogue}
            onClose={() => setCatalogue(null)}
            onVisit={(id, ex) => {
              setCatalogue(null);
              go(id, null, ex);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function HeaderButton({ onClick, icon, label }: { onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button type="button" onClick={onClick} className="palace-pill">
      {icon}
      <span className="hidden sm:inline">{label}</span>
      <span className="sr-only sm:hidden">{label}</span>
    </button>
  );
}

/** Schematic plan of the wings, roughly as they sit in the real palace. */
const PLAN: Record<RoomId, { x: number; y: number; w: number; h: number }> = {
  marly: { x: 58, y: 6, w: 30, h: 20 },
  napoleon: { x: 90, y: 6, w: 24, h: 20 },
  courtyard: { x: 120, y: 30, w: 34, h: 34 },
  caryatides: { x: 108, y: 36, w: 9, h: 24 },
  victory: { x: 86, y: 44, w: 18, h: 14 },
  apollon: { x: 80, y: 64, w: 34, h: 9 },
  "grande-galerie": { x: 4, y: 80, w: 110, h: 9 },
};

function FloorPlan({ current, onGo }: { current: RoomId; onGo: (id: RoomId) => void }) {
  return (
    <nav
      aria-label="Floor plan"
      className="absolute bottom-5 right-5 z-30 hidden rounded-md border border-[#e9d3a0]/30 bg-black/45 p-3 backdrop-blur-md md:block"
    >
      <p className="mb-1.5 font-sans text-[9px] uppercase tracking-[0.3em] text-[#e9d3a0]/80">Floor plan</p>
      <svg viewBox="0 0 160 94" className="h-[94px] w-[160px]">
        {roomOrder.map((id) => {
          const r = PLAN[id];
          const on = id === current;
          return (
            <g
              key={id}
              className="palace-plan-room cursor-pointer outline-none"
              onClick={() => onGo(id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onGo(id);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`Go to ${rooms[id].name}`}
              aria-current={on ? "location" : undefined}
            >
              <title>{rooms[id].name}</title>
              <rect
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.h}
                rx={1.5}
                className="transition-colors"
                fill={on ? "#d9b45e" : "rgba(246,239,224,.14)"}
                stroke={on ? "#f4dc96" : "rgba(233,211,160,.45)"}
                strokeWidth={0.8}
              />
            </g>
          );
        })}
      </svg>
      <p className="mt-1 text-center text-[13px] italic text-[#f6efe0]/85">{rooms[current].name}</p>
    </nav>
  );
}
