import Image from "next/image";
import type { Block, Work } from "@/lib/work";
import { BeforeAfter } from "./BeforeAfter";
import { CaseShell } from "./CaseShell";
import { Clip } from "./Clip";
import s from "./site.module.css";

function Render({ b }: { b: Block }) {
  switch (b.type) {
    case "text":
      return (
        <section className={s.split}>
          <h2 className={s.h2}>{b.title}</h2>
          <div className={s.copy}>
            {b.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </section>
      );
    case "figures":
      return (
        <section className={s.block}>
          <div className={s.splitHead}>
            <h2 className={s.h2}>{b.title}</h2>
            <div className={s.copy}>
              {b.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
          <dl className={s.figures}>
            {b.figures.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      );
    case "bars":
      return (
        <section className={s.block}>
          <div className={s.splitHead}>
            <h2 className={s.h2}>{b.title}</h2>
            <div className={s.copy}>
              {b.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
          <dl className={s.bars}>
            {b.bars.map((x, i) => (
              <div key={x.label} data-best={i === b.bars.length - 1}>
                <dt>{x.label}</dt>
                <dd>
                  <i style={{ width: `${x.value}%` }} aria-hidden="true" />
                  <span>{x.value.toFixed(1)}%</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      );
    case "compare":
      return (
        <section className={s.block}>
          <div className={s.splitHead}>
            <h2 className={s.h2}>{b.title}</h2>
            <div className={s.copy}>
              <p>{b.body}</p>
            </div>
          </div>
          <BeforeAfter before={b.before} after={b.after} beforeLabel={b.beforeLabel} afterLabel={b.afterLabel} />
        </section>
      );
    case "video":
      return (
        <section className={s.block}>
          <div className={s.splitHead}>
            <h2 className={s.h2}>{b.title}</h2>
            <div className={s.copy}>
              <p>{b.body}</p>
            </div>
          </div>
          <Clip src={b.src} poster={b.poster} label={b.label} />
        </section>
      );
    case "decisions":
      return (
        <section className={s.block}>
          <h2 className={s.h2}>{b.title}</h2>
          <div className={s.decisions}>
            {b.items.map((d) => (
              <article key={d.title} className={s.decision} data-media={!!d.images}>
                <div className={s.decisionText}>
                  <h3 className={s.h3}>{d.title}</h3>
                  <p>{d.body}</p>
                </div>
                {d.images && (
                  <div className={s.media} data-tone={d.tone} data-count={d.images.length}>
                    {d.images.map((i) => (
                      <Image
                        key={i.src}
                        src={i.src}
                        alt={i.alt}
                        width={i.w}
                        height={i.h}
                        sizes={i.h > i.w ? "(max-width: 760px) 42vw, 260px" : "(max-width: 760px) 94vw, 720px"}
                        data-phone={i.h > i.w}
                      />
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      );
    case "credits":
      return (
        <section className={s.credits}>
          <h2>{b.title}</h2>
          {b.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>
      );
  }
}

export function CaseStudy({ work }: { work: Work }) {
  return (
    <CaseShell work={work}>
      {work.blocks.map((b) => (
        <Render key={b.title} b={b} />
      ))}
    </CaseShell>
  );
}
