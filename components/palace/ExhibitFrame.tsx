"use client";

import { useMemo } from "react";
import { quadToMatrix3d } from "@/lib/palace/geometry";
import type { Exhibit } from "@/lib/palace/rooms";

const BASE_W = 360;

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

/** Typographic poster for pieces without a picture. */
export function Poster({ exhibit, compact = false }: { exhibit: Exhibit; compact?: boolean }) {
  const kicker = exhibit.context.split(" · ")[0];
  return (
    <div
      className="flex h-full w-full flex-col justify-between overflow-hidden p-[9%] text-[#f6efe0]"
      style={{
        background: `radial-gradient(120% 90% at 30% 20%, ${exhibit.tone} 0%, #14110d 115%)`,
      }}
    >
      <p className="font-sans text-[11px] uppercase tracking-[0.32em] opacity-80">{kicker}</p>
      <div>
        <div className="mb-4 h-px w-10 bg-[#d8b46a]" />
        <h3
          className={`font-palace font-semibold leading-[1.02] ${compact ? "text-[30px]" : "text-[40px]"}`}
          style={{ textWrap: "balance" }}
        >
          {exhibit.title}
        </h3>
      </div>
      <p className="font-palace text-[15px] italic opacity-75">Joseph Solomon</p>
    </div>
  );
}

function Picture({ exhibit }: { exhibit: Exhibit }) {
  if (!exhibit.image) return <Poster exhibit={exhibit} compact={exhibit.mount === "banner"} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={exhibit.image} alt="" draggable={false} className="h-full w-full object-cover" />
  );
}

const gilt =
  "linear-gradient(135deg,#6b4a15 0%,#e6c473 18%,#8a6420 36%,#f4dc96 52%,#7a5618 70%,#d9b45e 86%,#5e4112 100%)";

export function ExhibitFrame({
  exhibit,
  stageW,
  stageH,
  focused,
  dimmed,
  onOpen,
}: {
  exhibit: Exhibit;
  stageW: number;
  stageH: number;
  focused: boolean;
  dimmed: boolean;
  onOpen: (id: string) => void;
}) {
  const { w, h, transform } = useMemo(() => {
    const qp = exhibit.quad.map((p) => ({ x: (p.x / 100) * stageW, y: (p.y / 100) * stageH }));
    const aspect =
      exhibit.aspect ?? (dist(qp[0], qp[1]) + dist(qp[3], qp[2])) / (dist(qp[0], qp[3]) + dist(qp[1], qp[2]));
    const W = BASE_W;
    const H = Math.round(W / aspect);
    return { w: W, h: H, transform: quadToMatrix3d(W, H, qp as typeof exhibit.quad) };
  }, [exhibit, stageW, stageH]);

  const m = exhibit.mount;
  const framed = m === "frame" || m === "easel";

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpen(exhibit.id);
      }}
      aria-label={`Look closer: ${exhibit.title}`}
      data-exhibit={exhibit.id}
      className={`palace-exhibit group absolute left-0 top-0 block text-left outline-none transition-opacity duration-500 ${
        dimmed ? "opacity-40" : "opacity-100"
      } ${focused ? "is-focused" : ""}`}
      style={{ width: w, height: h, transform, transformOrigin: "0 0" }}
    >
      {m === "easel" && (
        <span aria-hidden className="pointer-events-none absolute left-0 top-full block h-[60%] w-full">
          <span className="absolute left-[18%] top-0 h-full w-[5%] origin-top rotate-[9deg] rounded-b bg-[linear-gradient(90deg,#5e4112,#d9b45e,#6b4a15)]" />
          <span className="absolute right-[18%] top-0 h-full w-[5%] origin-top -rotate-[9deg] rounded-b bg-[linear-gradient(90deg,#5e4112,#d9b45e,#6b4a15)]" />
          <span className="absolute left-[47.5%] top-0 h-[78%] w-[4%] rounded-b bg-[linear-gradient(90deg,#3e2c0c,#8a6420,#3e2c0c)] opacity-80" />
          <span className="absolute left-[10%] top-[-6%] h-[7%] w-[80%] rounded-sm bg-[linear-gradient(180deg,#e6c473,#7a5618)]" />
        </span>
      )}

      {m === "banner" && (
        <span aria-hidden className="pointer-events-none absolute -left-[6%] -top-[3.5%] block h-[3.5%] w-[112%] rounded-full bg-[linear-gradient(180deg,#f4dc96,#7a5618)] shadow-md" />
      )}

      <span
        className={`relative block h-full w-full ${m === "banner" ? "palace-banner-sway" : ""}`}
        style={
          framed
            ? {
                padding: "7%",
                background: gilt,
                boxShadow: "0 18px 40px rgba(0,0,0,.45), inset 0 0 0 2px rgba(255,236,180,.35)",
              }
            : m === "banner"
              ? { boxShadow: "0 24px 50px rgba(0,0,0,.35)" }
              : undefined
        }
      >
        <span
          className="relative block h-full w-full overflow-hidden"
          style={framed ? { padding: "3%", background: "#efe6d2" } : undefined}
        >
          <span className="relative block h-full w-full overflow-hidden">
            <Picture exhibit={exhibit} />
            {/* varnish and room light so the piece sits in the photo */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  m === "canvas"
                    ? "linear-gradient(140deg,rgba(255,236,196,.16),transparent 45%,rgba(20,10,0,.28))"
                    : "linear-gradient(140deg,rgba(255,255,255,.10),transparent 50%,rgba(0,0,0,.18))",
                boxShadow: m === "canvas" ? "inset 0 0 40px rgba(0,0,0,.45)" : "inset 0 0 18px rgba(0,0,0,.3)",
              }}
            />
          </span>
        </span>
        <span aria-hidden className="palace-exhibit-glow pointer-events-none absolute -inset-[3%] rounded-[2px]" />
      </span>
    </button>
  );
}
