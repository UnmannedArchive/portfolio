"use client";

import dynamic from "next/dynamic";
import { ResumePdfLink } from "@/components/ResumePdfLink";

const HeroScene = dynamic(() => import("@/components/HeroScene"), {
  ssr: false,
  loading: () => null,
});

const facts = [
  { value: "USC Marshall", label: "B.S. Business Administration" },
  { value: "USC Iovine and Young", label: "M.S. Integrated Design, Business and Technology" },
  { value: "1st place", label: "LavaLab Best Product" },
  { value: "$3B+", label: "AUM supported at Mariner" },
];

export function Hero() {
  return (
    <section
      id="top"
      className="relative z-10 overflow-hidden px-4 pb-16 pt-32 sm:px-6 sm:pb-24 sm:pt-36"
    >
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white px-3 py-1 text-xs font-medium text-neutral-600">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Los Angeles and New York City
          </p>

          <h1 className="mt-6 text-[clamp(2.75rem,6.4vw,5rem)] font-bold leading-[0.98] tracking-[-0.04em] text-neutral-900">
            <span className="chrome-silver">Joseph Solomon.</span>
            <br />
            <span className="font-serif text-[1.08em] font-normal italic tracking-[-0.02em] text-[#3a4552]">
              Business, product and AI.
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-lg leading-relaxed text-neutral-600">
            Co-founder of <span className="text-neutral-900">Lattice</span>, an
            AI patent analytics platform for pharma. At USC I&apos;m finishing a
            B.S. in Business Administration at Marshall and an M.S. in Integrated
            Design, Business and Technology at the Iovine and Young Academy.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a
              href="#projects"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#3a424c] to-[#14171b] px-5 py-3 text-sm font-medium text-[#e9ecf0] shadow-[0_8px_20px_-8px_rgba(0,0,0,0.5)] transition hover:bg-neutral-800"
            >
              View work <span aria-hidden>→</span>
            </a>
            <ResumePdfLink className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-5 py-3 text-sm font-medium text-neutral-800 shadow-[0_4px_12px_-6px_rgba(0,0,0,0.2)] transition hover:border-black/20">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
              Resume (PDF)
            </ResumePdfLink>
          </div>
        </div>

        {/* Real-time 3D scene (WebGL) */}
        <div className="relative mx-auto aspect-[1/0.92] w-full max-w-[620px] lg:-mr-10">
          <HeroScene />
        </div>
      </div>

      <dl className="mx-auto mt-16 grid w-full max-w-6xl grid-cols-2 gap-6 border-t border-black/[0.08] pt-8 sm:grid-cols-4">
        {facts.map((f) => (
          <div key={f.label}>
            <dt className="text-base font-semibold text-neutral-900">{f.value}</dt>
            <dd className="mt-1 text-sm leading-snug text-neutral-500">
              {f.label}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
