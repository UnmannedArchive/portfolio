"use client";

import Image from "next/image";
import {
  awards,
  educationPrograms,
  relevantCoursework,
} from "@/lib/portfolio-data";
import { FeaturedAwardCallout } from "./FeaturedAwardCallout";
import { MotionSection } from "./MotionSection";
import { SectionLabel } from "./SectionLabel";
import { sectionPad, scrollAnchor } from "@/lib/section-classes";

export function Education() {
  return (
    <section
      id="education"
      className={`section-streak relative z-10 ${sectionPad} ${scrollAnchor}`}
    >
      <div className="mx-auto max-w-6xl">
        <MotionSection>
          <SectionLabel>Education</SectionLabel>
          <h2 className="mt-5 font-display text-3xl leading-snug sm:text-4xl">
            Degrees and honors
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-neutral-600">
            The dual-degree path at USC, plus GPA, awards, and the coursework
            that&apos;s actually relevant.
          </p>
        </MotionSection>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_minmax(0,1.05fr)] lg:items-start">
          <MotionSection delay={0.06} className="space-y-6">
            {educationPrograms.map((prog) => (
              <div
                key={prog.school + prog.degree}
                className="glass-card rounded-lg p-6"
              >
                {prog.college ? (
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
                    {prog.college}
                  </p>
                ) : null}
                <h3 className="mt-3 text-xl font-semibold tracking-wide text-neutral-900">
                  {prog.school}
                </h3>
                <p className="mt-1 text-xs text-neutral-500">{prog.location}</p>
                <p className="mt-3 text-sm font-medium text-neutral-700">
                  {prog.degree}
                </p>
                {prog.detail ? (
                  <p className="mt-2 text-sm text-neutral-600">
                    {prog.detail}
                  </p>
                ) : null}
                {prog.end ? (
                  <p className="mt-2 font-mono text-xs uppercase tracking-wider text-neutral-500">
                    {prog.end}
                  </p>
                ) : null}

                {prog.gpa ? (
                  <div className="mt-8 border-t border-black/[0.08] pt-8">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
                      Grade Point Average
                    </p>
                    <p className="mt-3 flex items-baseline gap-2">
                      <span className="text-4xl font-semibold tabular-nums tracking-tight text-neutral-900 sm:text-5xl">
                        {prog.gpa.value}
                      </span>
                      <span className="text-lg font-medium text-neutral-500">
                        / {prog.gpa.scale}
                      </span>
                    </p>
                    <p className="mt-3 max-w-sm text-sm leading-relaxed text-neutral-600">
                      {prog.gpa.note}
                    </p>
                  </div>
                ) : null}
              </div>
            ))}
          </MotionSection>

          <MotionSection delay={0.1}>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.28em] text-neutral-500">
                Awards And Honors
              </p>
              <ul className="mt-6 space-y-5">
                {awards.map((a) => (
                  <li key={a.title} className="glass-card rounded-lg p-5">
                    {a.prizeLabel && a.logo ? (
                      <>
                        <FeaturedAwardCallout
                          title={a.title}
                          prizeLabel={a.prizeLabel}
                          logoSrc={a.logo}
                          year={a.year}
                        />
                        <p className="mt-4 text-sm font-medium text-neutral-700">
                          {a.issuer}
                        </p>
                        <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                          {a.detail}
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            {a.logo ? (
                              <Image
                                src={a.logo}
                                alt=""
                                width={40}
                                height={40}
                                className="mt-0.5 h-10 w-10 shrink-0 rounded-md object-contain object-center ring-1 ring-black/10 bg-white"
                              />
                            ) : null}
                            <div className="min-w-0">
                              <h4 className="text-base font-semibold tracking-wide text-neutral-900">
                                {a.title}
                              </h4>
                            </div>
                          </div>
                          {a.year && a.year !== "—" ? (
                            <time className="font-mono text-xs uppercase tracking-wider text-neutral-400">
                              {a.year}
                            </time>
                          ) : null}
                        </div>
                        <p className="mt-1 text-sm font-medium text-neutral-700">
                          {a.issuer}
                        </p>
                        <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                          {a.detail}
                        </p>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </MotionSection>
        </div>

        <MotionSection delay={0.12} className="mt-10">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.28em] text-neutral-500">
            Relevant Coursework
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {relevantCoursework.map((c) => (
              <li
                key={c}
                className="rounded border border-black/[0.08] bg-black/[0.03] px-3 py-1.5 text-sm text-neutral-600 transition-colors hover:border-black/15 hover:text-neutral-900"
              >
                {c}
              </li>
            ))}
          </ul>
        </MotionSection>
      </div>
    </section>
  );
}
