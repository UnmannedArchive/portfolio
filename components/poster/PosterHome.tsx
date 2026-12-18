import Image from "next/image";
import Link from "next/link";
import { alsoBuilt, getWork } from "@/lib/work";
import { HomeStage } from "./HomeStage";
import { LiquidType } from "./LiquidType";
import { SiteFooter } from "./SiteFooter";
import { SiteNav } from "./SiteNav";
import { display } from "./fonts";
import { POSTER_INK } from "./theme";
import s from "./site.module.css";

const PHONES: Record<string, string[]> = {
  drift: ["drift-tonight", "drift-night"],
  feedom: ["feedom-home", "feedom-preview", "feedom-active"],
};
const PHOTO: Record<string, string> = {
  classport: "/work/classport-portal.jpg",
  signspeak: "/work/signspeak-card.jpg",
  lattice: "/work/lattice-search.jpg",
};
const ROLE: Record<string, string> = {
  drift: "Product strategy and the iPhone app, team of four",
  classport: "Designed and built solo",
  signspeak: "Designed and built solo",
  feedom: "Visual design and the iPhone app, team of five",
  lattice: "Product manager, team of four",
};

function Card({ slug, area }: { slug: string; area: string }) {
  const w = getWork(slug)!;
  return (
    <Link href={w.href} className={`${s.card} ${s[area]}`}>
      <div className={s.cardArt} data-slug={slug}>
        {PHONES[slug] ? (
          <div className={s.phones}>
            {slug === "drift" ? (
              <Image src="/work/drift-earpiece.webp" alt="" width={859} height={1400} sizes="(max-width: 760px) 30vw, 16vw" className={s.device} />
            ) : null}
            {PHONES[slug].map((p) => (
              <Image key={p} src={`/work/${p}.jpg`} alt="" width={720} height={1565} sizes="(max-width: 760px) 34vw, 18vw" />
            ))}
          </div>
        ) : (
          <Image src={PHOTO[slug]} alt="" fill sizes="(max-width: 760px) 92vw, 55vw" className={s.cover} />
        )}
      </div>
      <h3 className={s.cardName}>{w.name}</h3>
      <p className={s.cardLine}>{w.line}</p>
      <p className={s.cardRole}>{ROLE[slug]}</p>
    </Link>
  );
}

export function PosterHome() {
  return (
    <div className={`${display.variable} ${s.site}`}>
      <section className={s.home} aria-label="Introduction">
        <SiteNav />
        <h1 className={s.srOnly}>Joseph Solomon. I design products and build them.</h1>
        <LiquidType
          lines={["JOSEPH SOLOMON"]}
          fontFamily={display.style.fontFamily}
          weight={400}
          color={POSTER_INK}
          intro
          wrap
          maxStretch={2.6}
          typeTop={{ wide: 0.1, tall: 0.085 }}
          typeHeight={{ wide: 0.43, tall: 0.375 }}
          className={s.homeType}
        />
        <HomeStage />
      </section>

      <main id="main" tabIndex={-1} className={s.paper}>
        <section id="work" className={s.work} aria-labelledby="work-h">
          <h2 id="work-h" className={s.h2}>
            Five products, and the decisions behind them
          </h2>
          <div className={s.grid}>
            <Card slug="drift" area="wide" />
            <Card slug="classport" area="narrow" />
            <Card slug="signspeak" area="narrow" />
            <Card slug="feedom" area="wide" />
            <Card slug="lattice" area="full" />
          </div>
        </section>

        <section className={s.also} aria-labelledby="also-h">
          <h2 id="also-h" className={s.h3}>
            Also built
          </h2>
          <ul>
            {alsoBuilt.map((p) => (
              <li key={p.slug}>
                <Link href={p.href}>
                  <span className={s.alsoName}>{p.name}</span>
                  <span>{p.line}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/archive" className={s.alsoMore}>
            See everything I’ve built
          </Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
