"use client";

import Image from "next/image";
import { useState } from "react";
import type { Img } from "@/lib/work";
import s from "./site.module.css";

/** A native range input does the work, so it drags, taps and takes arrow keys for free. */
export function BeforeAfter({ before, after, beforeLabel, afterLabel }: { before: Img; after: Img; beforeLabel: string; afterLabel: string }) {
  const [v, setV] = useState(50);
  return (
    <div className={s.compare} style={{ "--cut": `${v}%` } as React.CSSProperties}>
      <Image src={after.src} alt={after.alt} width={after.w} height={after.h} sizes="(max-width: 1100px) 94vw, 1080px" />
      <Image src={before.src} alt={before.alt} width={before.w} height={before.h} sizes="(max-width: 1100px) 94vw, 1080px" className={s.compareTop} />
      <span className={s.compareLabel} data-side="left">
        {beforeLabel}
      </span>
      <span className={s.compareLabel} data-side="right">
        {afterLabel}
      </span>
      <span className={s.compareBar} aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="m9 6-6 6 6 6M15 6l6 6-6 6" />
        </svg>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={0.5}
        value={v}
        onChange={(e) => setV(Number(e.target.value))}
        aria-label={`Compare ${beforeLabel} with ${afterLabel}`}
        aria-valuetext={`${Math.round(v)}% ${beforeLabel}, ${Math.round(100 - v)}% ${afterLabel}`}
      />
    </div>
  );
}
