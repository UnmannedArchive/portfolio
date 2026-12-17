import Link from "next/link";
import type { ReactNode } from "react";
import { nextWork, type Work } from "@/lib/work";
import { LiquidType } from "./LiquidType";
import { ProductStage } from "./ProductStage";
import { SiteFooter } from "./SiteFooter";
import { SiteNav } from "./SiteNav";
import { display } from "./fonts";
import { POSTER_INK } from "./theme";
import s from "./site.module.css";

const ON_STAGE = new Set(["drift", "classport", "signspeak", "feedom", "reharvest"]);

/** Shared frame for every project: poster hero, facts, body, next project. */
export function CaseShell({ work: w, children }: { work: Work; children: ReactNode }) {
  const staged = ON_STAGE.has(w.slug);
  const next = nextWork(w.slug);
  return (
    <div className={`${display.variable} ${s.site}`}>
      <section className={`${s.hero} ${staged ? "" : s.heroShort}`} aria-label={w.name}>
        <SiteNav />
        <h1 className={s.srOnly}>{w.name}</h1>
        <LiquidType
          lines={[w.name.toUpperCase()]}
          fontFamily={display.style.fontFamily}
          weight={400}
          color={POSTER_INK}
          intro
          maxStretch={staged ? 1.9 : 1.6}
          typeTop={staged ? { wide: 0.1, tall: 0.1 } : { wide: 0.16, tall: 0.16 }}
          typeHeight={staged ? { wide: 0.62, tall: 0.24 } : 0.8}
          className={s.homeType}
        />
        <ProductStage slug={w.slug} />
      </section>

      <main id="main" tabIndex={-1} className={s.paper}>
        <div className={s.lead}>
          <p className={s.intro}>{w.intro}</p>
          <div>
            <dl className={s.facts}>
              {w.facts.map((f) => (
                <div key={f.label}>
                  <dt>{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
            {w.links.length > 0 && (
              <p className={s.leadLinks}>
                {w.links.map((l, i) => (
                  <a key={l.href} href={l.href} className={i === 0 ? s.pill : s.textLink}>
                    {l.label}
                  </a>
                ))}
              </p>
            )}
          </div>
        </div>
        {children}
        <Link href={next.href} className={s.next}>
          <span>Next project</span>
          <span className={s.nextName}>{next.name}</span>
          <span>{next.line}</span>
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
