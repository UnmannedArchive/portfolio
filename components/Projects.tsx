"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { projects } from "@/lib/portfolio-data";
import {
  isMbrlLogo,
  mbrlLogoImageClass,
  mbrlLogoTileClass,
} from "@/lib/org-logos";
import { MotionSection } from "./MotionSection";
import { SectionLabel } from "./SectionLabel";
import { sectionPad, scrollAnchor } from "@/lib/section-classes";

export function Projects() {
  return (
    <section
      id="projects"
      className={`section-streak relative z-10 ${sectionPad} ${scrollAnchor}`}
    >
      <div className="mx-auto max-w-6xl">
        <MotionSection>
          <SectionLabel>Projects</SectionLabel>
          <h2 className="mt-5 font-display text-3xl leading-snug sm:text-4xl">
            Selected projects
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-neutral-600">
            Each project links to a short write-up: the problem, my role, the
            tools, and the result.
          </p>
        </MotionSection>

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-2">
          {projects.map((p, index) => {
            const mbrlThumb = isMbrlLogo(p.image);
            return (
              <MotionSection
                key={p.slug}
                delay={0.06 * index}
                className="h-full"
              >
                <motion.div
                  
                  transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  className="glass-card group relative h-full overflow-hidden rounded-lg"
                >
                  <Link
                    href={`/projects/${p.slug}`}
                    className="flex h-full flex-col"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-black/[0.08] bg-[#dfe3e8]">
                      {mbrlThumb ? (
                        <div className="absolute inset-0 flex items-center justify-center p-6 sm:p-10">
                          <div
                            className={`relative h-full max-h-[88%] w-full max-w-[94%] ${mbrlLogoTileClass()} p-4 sm:p-6`}
                          >
                            <Image
                              src={p.image}
                              alt=""
                              fill
                              className={`${mbrlLogoImageClass()} object-contain object-center p-3 sm:p-4 opacity-90 transition group-hover:opacity-100`}
                              sizes="(max-width: 768px) 100vw, 50vw"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center p-6 sm:p-10">
                          <Image
                            src={p.image}
                            alt=""
                            fill
                            className="object-contain object-center opacity-85 transition group-hover:opacity-100"
                            sizes="(max-width: 768px) 100vw, 50vw"
                          />
                        </div>
                      )}
                    </div>
                    <article className="flex flex-1 flex-col p-5">
                      <h3 className="text-xl font-semibold tracking-wide text-neutral-900">
                        {p.title}
                      </h3>
                      <p className="mt-3 flex-1 text-sm leading-relaxed text-neutral-600">
                        {p.description}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {p.tags.map((t) => (
                          <span
                            key={t}
                            className="border border-black/[0.08] bg-black/[0.03] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-neutral-500"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                      <span className="mt-5 inline-flex text-sm font-semibold text-neutral-600 transition group-hover:text-neutral-900">
                        Case study →
                      </span>
                    </article>
                  </Link>
                </motion.div>
              </MotionSection>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
