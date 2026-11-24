"use client";

import { caseStudies } from "@/lib/portfolio-data";
import { MotionSection } from "./MotionSection";
import { SectionLabel } from "./SectionLabel";
import { sectionPad, scrollAnchor } from "@/lib/section-classes";

export function CaseStudies() {
  return (
    <section
      id="strategy"
      className={`relative z-10 ${sectionPad} ${scrollAnchor}`}
    >
      <div className="mx-auto max-w-6xl">
        <MotionSection>
          <SectionLabel>Strategy</SectionLabel>
          <h2 className="mt-5 font-display text-3xl leading-snug sm:text-4xl">
            Strategy and analysis
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-neutral-600">
            Business analysis from my coursework at USC Marshall.
          </p>
        </MotionSection>

        {caseStudies.map((c, index) => (
          <MotionSection key={c.title} delay={0.06 * index} className="mt-10">
            <article className="glass-card relative overflow-hidden rounded-xl p-6 sm:p-9">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                {c.context}
              </p>
              <h3 className="mt-4 text-2xl font-semibold tracking-wide text-neutral-900 sm:text-3xl">
                {c.title}
              </h3>
              <p className="mt-2 text-base text-neutral-600">{c.subtitle}</p>

              <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {c.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-lg border border-black/[0.08] bg-black/[0.03] p-4"
                  >
                    <div className="font-display text-2xl sm:text-3xl">
                      {m.value}
                    </div>
                    <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 grid gap-8 lg:grid-cols-2">
                <div>
                  <h4 className="font-mono text-[10px] uppercase tracking-[0.22em] text-accent/70">
                    The thesis
                  </h4>
                  <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                    {c.thesis}
                  </p>
                  <h4 className="mt-6 font-mono text-[10px] uppercase tracking-[0.22em] text-accent/70">
                    My role
                  </h4>
                  <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                    {c.role}
                  </p>
                </div>
                <div>
                  <h4 className="font-mono text-[10px] uppercase tracking-[0.22em] text-accent/70">
                    What the brief covers
                  </h4>
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed text-neutral-600">
                    {c.covered.map((item) => (
                      <li key={item} className="flex gap-2.5">
                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent/50" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-2">
                {c.tags.map((t) => (
                  <span
                    key={t}
                    className="border border-black/[0.08] bg-black/[0.03] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-neutral-500"
                  >
                    {t}
                  </span>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <a
                  href={c.deckUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded border border-accent/40 bg-accent/[0.12] px-4 py-2 text-sm font-semibold text-neutral-900 transition hover:bg-accent/20"
                >
                  View deck (PDF) →
                </a>
                <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-500">
                  {c.deckMeta}
                </span>
              </div>
            </article>
          </MotionSection>
        ))}
      </div>
    </section>
  );
}
