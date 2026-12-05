"use client";

import Image from "next/image";
import { MotionSection } from "./MotionSection";
import { SectionLabel } from "./SectionLabel";
import { sectionPad, scrollAnchor } from "@/lib/section-classes";

export function About() {
  return (
    <section
      id="about"
      className={`section-streak relative z-10 ${sectionPad} ${scrollAnchor}`}
    >
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-start">
          <div>
            <MotionSection>
              <SectionLabel>About</SectionLabel>
              <h2 className="mt-5 font-display text-3xl leading-snug sm:text-4xl md:text-[2.5rem]">
                Business, design and technology
              </h2>
            </MotionSection>

            <MotionSection
              delay={0.08}
              className="mt-8 space-y-5 text-base leading-[1.85] text-neutral-600"
            >
              <p className="max-w-3xl">
                Most of the work I take on sits between two rooms: the one where
                a model gets built and the one where someone has to decide what
                to do about it. At USC that meant pairing a B.S. in Business
                Administration at Marshall with an M.S. at the Iovine and Young
                Academy, which is a design and technology program. I wanted the
                engineering vocabulary without giving up the business side.
              </p>
              <p className="max-w-3xl">
                Outside class I work at the Marshall Behavioral Lab, where I test
                what LLMs can and cannot be trusted with on research data, and at
                BlackGen, where a signal has to survive an investment committee
                before it counts. Before that I supported a $3B+ book at Mariner,
                and I co-founded Lattice, a patent analytics startup that won Best
                Product at LavaLab.
              </p>
            </MotionSection>
          </div>

          <MotionSection
            delay={0.06}
            className="mx-auto w-full max-w-[220px] lg:mx-0 lg:max-w-none"
          >
            <div className="flex aspect-square w-full max-w-[220px] items-center justify-center overflow-hidden rounded-xl border border-black/[0.08] bg-black/[0.03] lg:max-w-none">
              <Image
                src="/images/headshot.jpg"
                alt="Joseph Solomon"
                width={800}
                height={800}
                className="h-full w-full object-cover"
              />
            </div>
          </MotionSection>
        </div>
      </div>
    </section>
  );
}
