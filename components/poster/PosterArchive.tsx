import Link from "next/link";
import { made, now, type ArchiveItem } from "@/lib/archive";
import { courses, courseworkTerm } from "@/lib/coursework";
import { LiquidType } from "./LiquidType";
import { SiteFooter } from "./SiteFooter";
import { SiteNav } from "./SiteNav";
import { display } from "./fonts";
import { POSTER_INK } from "./theme";
import s from "./site.module.css";

function Row({ item }: { item: ArchiveItem }) {
  const external = item.href?.startsWith("http");
  return (
    <li className={s.arRow}>
      <span className={s.arWhen}>{item.when}</span>
      <span className={s.arName}>{item.name}</span>
      <span className={s.arWhat}>{item.what}</span>
      <span className={s.arStatus}>
        {item.status}
        {item.href &&
          (external ? (
            <a href={item.href} className={s.arLink}>
              {item.linkLabel}
            </a>
          ) : (
            <Link href={item.href} className={s.arLink}>
              {item.linkLabel}
            </Link>
          ))}
      </span>
    </li>
  );
}

export function PosterArchive() {
  return (
    <div className={`${display.variable} ${s.site}`}>
      <section className={`${s.hero} ${s.heroShort}`} aria-label="Archive">
        <SiteNav />
        <h1 className={s.srOnly}>Archive</h1>
        <LiquidType
          lines={["ARCHIVE"]}
          fontFamily={display.style.fontFamily}
          weight={400}
          color={POSTER_INK}
          intro
          maxStretch={1.6}
          typeTop={{ wide: 0.16, tall: 0.16 }}
          typeHeight={0.8}
          className={s.homeType}
        />
      </section>

      <main id="main" tabIndex={-1} className={s.paper}>
        <p className={s.intro}>Everything I’ve built, and what I’m building now. The five on the home page have full case studies.</p>

        <section className={s.arSection} aria-labelledby="now-h">
          <h2 id="now-h" className={s.h3}>
            Working on now
          </h2>
          <ul>
            {now.map((i) => (
              <Row key={i.name} item={i} />
            ))}
          </ul>
        </section>

        <section className={s.arSection} aria-labelledby="made-h">
          <h2 id="made-h" className={s.h3}>
            Made
          </h2>
          <ul>
            {made.map((i) => (
              <Row key={i.name} item={i} />
            ))}
          </ul>
        </section>

        <section className={`${s.arSection} ${s.arLast}`} aria-labelledby="class-h">
          <h2 id="class-h" className={s.h3}>
            Class work
          </h2>
          <p className={s.arNote}>{courseworkTerm.replace(" · ", ", ")}</p>
          <ul>
            {courses.flatMap((c) =>
              c.items.map((i) => (
                <Row
                  key={`${c.code}${i.title}`}
                  item={{ name: i.title, what: i.what, when: c.code, status: "", href: i.href, linkLabel: i.linkLabel ? "Case study" : undefined }}
                />
              )),
            )}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
