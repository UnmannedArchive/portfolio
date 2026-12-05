"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Exhibit } from "@/lib/palace/rooms";

export function LabelPanel({
  exhibit,
  side,
  index,
  count,
  onClose,
  onStep,
}: {
  exhibit: Exhibit | null;
  side: "left" | "right" | "bottom";
  index: number;
  count: number;
  onClose: () => void;
  onStep: (d: 1 | -1) => void;
}) {
  const closeBtn = useRef<HTMLButtonElement>(null);
  const openId = exhibit?.id;
  // Move keyboard focus into the label when a piece opens; give it back when it closes.
  useEffect(() => {
    if (!openId) return;
    const opener = document.activeElement as HTMLElement | null;
    const t = window.setTimeout(() => closeBtn.current?.focus({ preventScroll: true }), 60);
    return () => {
      window.clearTimeout(t);
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, [openId]);
  const from = side === "right" ? { x: 40, opacity: 0 } : side === "left" ? { x: -40, opacity: 0 } : { y: 60, opacity: 0 };
  return (
    <AnimatePresence>
      {exhibit && (
        <motion.aside
          key={`label-${side}`}
          role="dialog"
          aria-label={exhibit.title}
          initial={from}
          animate={{ x: 0, y: 0, opacity: 1 }}
          exit={from}
          transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1], delay: 0.15 }}
          className={
            side === "right"
              ? "absolute bottom-6 right-6 top-24 z-30 flex w-[380px] flex-col"
              : side === "left"
                ? "absolute bottom-6 left-6 top-24 z-30 flex w-[380px] flex-col"
              : "absolute inset-x-0 bottom-0 z-30 flex max-h-[62dvh] flex-col"
          }
        >
          <div
            className={`palace-label relative flex min-h-0 flex-1 flex-col overflow-hidden text-[#2a2118] shadow-[0_30px_80px_rgba(0,0,0,.55)] ${
              side === "bottom" ? "rounded-t-2xl" : "rounded-[3px]"
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#2a2118]/10 px-6 py-3">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onStep(-1)}
                  aria-label="Previous piece in this room"
                  className="grid h-8 w-8 place-items-center rounded-full hover:bg-black/5"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-sans text-[11px] tabular-nums tracking-widest text-[#2a2118]/60">
                  {index + 1} / {count}
                </span>
                <button
                  type="button"
                  onClick={() => onStep(1)}
                  aria-label="Next piece in this room"
                  className="grid h-8 w-8 place-items-center rounded-full hover:bg-black/5"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <button
                ref={closeBtn}
                type="button"
                onClick={onClose}
                aria-label="Step back"
                className="grid h-8 w-8 place-items-center rounded-full hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-7 pt-5">
              <p className="font-sans text-[10.5px] uppercase leading-relaxed tracking-[0.22em] text-[#8a6420]">
                {exhibit.context}
              </p>
              <h2 className="mt-2 font-palace text-[34px] font-semibold leading-[1.05]">{exhibit.title}</h2>
              <div className="my-4 h-px w-12 bg-[#b08d57]" />
              <p className="font-palace text-[18px] leading-[1.5] text-[#2a2118]/90">{exhibit.what}</p>
              {exhibit.mine && (
                <>
                  <h3 className="mt-6 font-sans text-[10.5px] uppercase tracking-[0.22em] text-[#8a6420]">My part</h3>
                  <p className="mt-2 font-palace text-[17px] leading-[1.5] text-[#2a2118]/85">{exhibit.mine}</p>
                </>
              )}
              {exhibit.links.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {exhibit.links.map((l) => {
                    const external = /^https?:/.test(l.href) || l.href.endsWith(".pdf");
                    return (
                      <a
                        key={l.href}
                        href={l.href}
                        target={external ? "_blank" : undefined}
                        rel={external ? "noreferrer" : undefined}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#8a6420]/40 bg-white/40 px-4 py-2 font-sans text-[13px] font-medium text-[#2a2118] transition hover:border-[#8a6420] hover:bg-[#f4dc96]/40"
                      >
                        {l.label}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
