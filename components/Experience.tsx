"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import {
  experience,
  leadership,
  type ExperienceItem,
} from "@/lib/portfolio-data";
import {
  isMbrlLogo,
  logoForExperienceOrg,
  mbrlLogoImageClass,
  mbrlLogoTileClass,
} from "@/lib/org-logos";
import { MotionSection } from "./MotionSection";
import { SectionLabel } from "./SectionLabel";
import { sectionPad, scrollAnchor } from "@/lib/section-classes";

function Timeline({ items }: { items: ExperienceItem[] }) {
  return (
    <div className="relative mt-10">
      <div
        className="absolute bottom-2 left-[9px] top-2 w-px bg-gradient-to-b from-black/20 via-black/10 to-transparent sm:left-[13px]"
        aria-hidden
      />
      <ol className="space-y-12">
        {items.map((item, i) => {
          const orgLogo = logoForExperienceOrg(item.org);
          return (
            <MotionSection
              key={item.org + item.period + item.role}
              delay={0.06 * i}
            >
              <li className="relative pl-12 sm:pl-16">
                <motion.span
                  className="absolute left-0 top-2 flex h-5 w-5 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-black/15 bg-[#dfe3e8] shadow-[0_0_12px_rgba(255,255,255,0.05)] sm:left-1 sm:h-7 sm:w-7"
                  aria-hidden
                  whileHover={{
                    scale: 1.12,
                    borderColor: "rgba(255,255,255,0.4)",
                    boxShadow: "0 0 20px rgba(255,255,255,0.15)",
                  }}
                  transition={{ type: "spring", stiffness: 400, damping: 22 }}
                >
                  {orgLogo ? (
                    <span
                      className={`flex h-full w-full items-center justify-center overflow-hidden ${
                        isMbrlLogo(orgLogo)
                          ? `${mbrlLogoTileClass()} p-0.5`
                          : ""
                      }`}
                    >
                      <Image
                        src={orgLogo}
                        alt=""
                        width={28}
                        height={28}
                        className={
                          isMbrlLogo(orgLogo)
                            ? `h-full w-full ${mbrlLogoImageClass()} object-contain object-center`
                            : "h-full w-full object-contain object-center p-0.5"
                        }
                      />
                    </span>
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-neutral-400 shadow-[0_0_8px_rgba(255,255,255,0.3)]" />
                  )}
                </motion.span>
                <time className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                  {item.period}
                </time>
                <h3 className="mt-2 text-lg font-semibold tracking-wide text-neutral-900 sm:text-xl">
                  {item.role}
                </h3>
                <p className="mt-1 text-sm font-medium text-neutral-700">
                  {item.org}
                </p>
                <p className="mt-0.5 text-xs text-neutral-400">
                  {item.location}
                </p>
                <p className="mt-4 max-w-3xl text-sm leading-relaxed text-neutral-600">
                  {item.summaryPlain}
                </p>
                <ul className="mt-4 max-w-3xl list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-neutral-500 marker:text-neutral-400">
                  {item.bullets.map((b, j) => (
                    <li key={`${item.org}-${item.period}-${j}`}>{b}</li>
                  ))}
                </ul>
              </li>
            </MotionSection>
          );
        })}
      </ol>
    </div>
  );
}

export function Experience() {
  return (
    <>
      <section
        id="experience"
        className={`section-streak relative z-10 ${sectionPad} ${scrollAnchor}`}
      >
        <div className="mx-auto max-w-6xl">
          <MotionSection>
            <SectionLabel>Experience</SectionLabel>
            <h2 className="mt-5 font-display text-3xl leading-snug sm:text-4xl">
              Industry and research roles
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-neutral-600">
              Each role opens with a plain-English summary, then the résumé
              bullets.
            </p>
          </MotionSection>
          <Timeline items={experience} />
        </div>
      </section>

      <section
        id="leadership"
        className={`section-streak relative z-10 bg-black/[0.03] ${sectionPad} ${scrollAnchor}`}
      >
        <div className="mx-auto max-w-6xl">
          <MotionSection>
            <SectionLabel>Leadership</SectionLabel>
            <h2 className="mt-5 font-display text-3xl leading-snug sm:text-4xl">
              Campus leadership
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-neutral-600">
              Organizations where I own the analysis and whatever gets handed to
              the client at the end of it.
            </p>
          </MotionSection>
          <Timeline items={leadership} />
        </div>
      </section>
    </>
  );
}
