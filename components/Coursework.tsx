import Image from "next/image";
import Link from "next/link";
import { courses, courseworkTerm } from "@/lib/coursework";
import { MotionSection } from "./MotionSection";
import { SectionLabel } from "./SectionLabel";
import { sectionPad, scrollAnchor } from "@/lib/section-classes";

export function Coursework() {
  return (
    <section
      id="coursework"
      className={`relative z-10 ${sectionPad} ${scrollAnchor}`}
    >
      <div className="mx-auto max-w-6xl">
        <MotionSection>
          <SectionLabel>Coursework</SectionLabel>
          <h2 className="mt-5 font-display text-3xl leading-snug sm:text-4xl">
            Graduate coursework
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-neutral-600">
            {courseworkTerm}. Most of this is team work, so each card says which
            part was mine.
          </p>
        </MotionSection>

        <div className="mt-12 space-y-14">
          {courses.map((course, ci) => (
            <MotionSection key={course.code} delay={0.04 * ci}>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-black/[0.08] pb-3">
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-accent/80">
                  {course.code}
                </span>
                <span className="text-base text-neutral-700">{course.name}</span>
              </div>

              <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {course.items.map((item) => {
                  const card = (
                    <article className="glass-card flex h-full flex-col overflow-hidden rounded-lg">
                      {item.image && (
                        <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-black/[0.08] bg-[#dfe3e8]">
                          <Image
                            src={item.image}
                            alt=""
                            fill
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="object-cover"
                          />
                        </div>
                      )}
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-lg font-semibold text-neutral-900">
                            {item.title}
                          </h3>
                          {item.status && (
                            <span className="shrink-0 rounded border border-slate-600/30 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-600">
                              {item.status}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                          {item.what}
                        </p>
                        <p className="mt-3 text-sm leading-relaxed text-neutral-500">
                          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent/70">
                            My part:{" "}
                          </span>
                          {item.mine}
                        </p>
                        {item.href && (
                          <span className="mt-auto pt-4 text-sm font-semibold text-accent group-hover:text-neutral-900">
                            {item.linkLabel ?? "Read more"} →
                          </span>
                        )}
                      </div>
                    </article>
                  );
                  return (
                    <li key={item.title} className="h-full">
                      {item.href ? (
                        <Link href={item.href} className="group block h-full">
                          {card}
                        </Link>
                      ) : (
                        card
                      )}
                    </li>
                  );
                })}
              </ul>
            </MotionSection>
          ))}
        </div>
      </div>
    </section>
  );
}
