import Link from "next/link";
import { LiquidType } from "./LiquidType";
import { SiteFooter } from "./SiteFooter";
import { SiteNav } from "./SiteNav";
import { display } from "./fonts";
import { POSTER_INK } from "./theme";
import { courses } from "@/lib/coursework";
import { caseStudies, educationPrograms, experience } from "@/lib/portfolio-data";
import { allProjects } from "@/lib/work";
import s from "./poster.module.css";
import site from "./site.module.css";

/** "May 2025 – August 2025" -> "2025"; "December 2024 – Present" -> "2024 - present". */
function years(period: string) {
  const ys = period.match(/\d{4}/g) ?? [];
  const present = /present/i.test(period);
  const first = ys[0] ?? "";
  const last = present ? "present" : ys[ys.length - 1];
  return !last || last === first ? first : `${first} - ${last}`;
}

const jobs = experience.filter((e) => e.org !== "Chaffey College");

const tally = [
  { n: "6", label: "Dean's List semesters" },
  { n: "1", label: "LavaLab Best Product" },
  { n: "1", label: "LavaLab Judges' Choice" },
  { n: "1", label: "Grismer Scholar" },
  { n: "1", label: "HTCC Presenter" },
];

/** Classwork that doesn't have its own case study. */
const FEATURED = new Set(["ReHarvest", "SoundForm Drift", "Classport", "AI and personalization"]);
const classwork = courses.flatMap((c) => c.items.filter((i) => !FEATURED.has(i.title)).map((i) => ({ ...i, course: c.name })));
const swot = caseStudies[0];

export function PosterAbout() {
  return (
    <div className={`${display.variable} ${site.site} ${s.page}`}>
      <SiteNav />
      <main id="main" tabIndex={-1} className={s.about}>
        <h1 className={s.srOnly}>OK. Here we go.</h1>
        <LiquidType
          lines={["OK.", "HERE WE GO."]}
          fontFamily={display.style.fontFamily}
          weight={400}
          color={POSTER_INK}
          align="left"
          maxStretch={2.4}
          typeTop={{ wide: 0.09, tall: 0.16 }}
          typeHeight={{ wide: 0.9, tall: 0.8 }}
          intro
          className={s.aboutHero}
        />

        <div className={s.columns}>
          <section aria-labelledby="exp-h">
            <h2 id="exp-h" className={s.label}>
              Experiences
            </h2>
            <ul className={s.bigList}>
              {jobs.map((j) => (
                <li key={j.org}>
                  <span className={s.big}>{j.org === "USC Marshall Behavioral Lab" ? "Marshall Behavioral Lab" : j.org}</span>
                  <span className={s.small}>{years(j.period)}</span>
                </li>
              ))}
            </ul>
            <div className={s.prose}>
              <p>
                I&rsquo;m finishing an M.S. in Integrated Design, Business and Technology at USC&rsquo;s Iovine and Young
                Academy, alongside a B.S. in Business Administration from Marshall.
              </p>
              {jobs.map((j) => (
                <p key={j.org}>{j.summaryPlain}</p>
              ))}
            </div>
          </section>

          <section aria-labelledby="awards-h">
            <h2 id="awards-h" className={s.label}>
              Awards
            </h2>
            <ul className={s.tally}>
              {tally.map((t) => (
                <li key={t.label}>
                  <span className={s.num}>{t.n}</span>
                  <span className={s.small}>{t.label}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className={s.columns}>
          <section aria-labelledby="work-h">
            <h2 id="work-h" className={s.label}>
              Projects
            </h2>
            <ul className={s.bigList}>
              {allProjects.map((w) => (
                <li key={w.slug}>
                  <Link href={w.href} className={s.bigLink}>
                    <span className={s.big}>{w.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="edu-h">
            <h2 id="edu-h" className={s.label}>
              Education
            </h2>
            <ul className={s.eduList}>
              {educationPrograms.map((e) => (
                <li key={e.school}>
                  <span className={s.mid}>{e.school === "University of Southern California" ? "USC" : e.school}</span>
                  <span className={s.small}>{e.degree}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className={s.classwork} aria-labelledby="class-h">
          <h2 id="class-h" className={s.label}>
            Other classwork
          </h2>
          <ul>
            {classwork.map((c) => (
              <li key={c.title}>
                <h3>{c.title}</h3>
                <p>{c.what}</p>
                <p className={s.mine}>{c.mine}</p>
              </li>
            ))}
            <li>
              <h3>{swot.title}</h3>
              <p>A four person strategy brief on EA and its $55B buyout, built from the FY25 10-K and press coverage.</p>
              <p className={s.mine}>
                One of four analysts. <a href={swot.deckUrl}>Read the 23 slides (PDF)</a>
              </p>
            </li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
