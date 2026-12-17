import type { Metadata } from "next";
import Image from "next/image";
import { CaseShell } from "@/components/poster/CaseShell";
import s from "@/components/poster/site.module.css";
import { getWork } from "@/lib/work";

const reharvest = getWork("reharvest")!;

export const metadata: Metadata = {
  title: "ReHarvest",
  description:
    "A semester venture from USC IDSN 599: produce waste pickup for LA County grocery stores, sorted with AI and turned into compost. My role, the numbers, and what I would test next.",
  alternates: { canonical: "/reharvest" },
  openGraph: { type: "article", url: "/reharvest", title: "ReHarvest, by Joseph Solomon", description: `${reharvest.line}.`, images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Joseph Solomon’s portfolio: five 3D products on a black turntable" }] },
};

function Figures({ items }: { items: [string, string][] }) {
  return (
    <dl className={s.figures}>
      {items.map(([value, note]) => (
        <div key={value}>
          <dt>{note}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Head({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={s.splitHead}>
      <h2 className={s.h2}>{title}</h2>
      <div className={s.copy}>{children}</div>
    </div>
  );
}

function Cells({ items }: { items: { t: string; d: string | string[] }[] }) {
  return (
    <div className={s.cells}>
      {items.map((c) => (
        <div key={c.t}>
          <h3 className={s.h3}>{c.t}</h3>
          {typeof c.d === "string" ? (
            <p>{c.d}</p>
          ) : (
            <ul>
              {c.d.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

const comparisonCols = [
  "ReHarvest",
  "Athens",
  "WM",
  "Recology LA",
  "Agromin",
  "Winnow",
  "Too Good To Go",
];

const comparisonRows: { row: string; marks: string[] }[] = [
  { row: "Picks up waste at the store", marks: ["yes", "yes", "yes", "yes", "no", "no", "no"] },
  { row: "Takes produce waste, not just edible food", marks: ["yes", "yes", "yes", "yes", "yes", "no", "no"] },
  { row: "AI separates produce from packaging", marks: ["yes", "no", "no", "no", "no", "no", "no"] },
  { row: "AI logs every ton for SB 1383", marks: ["yes", "no", "no", "no", "no", "yes", "no"] },
  { row: "Turns the waste into soil it sells", marks: ["yes", "partly", "partly", "partly", "yes", "no", "no"] },
];

const MARK: Record<string, string> = { yes: "Yes", no: "No", partly: "Partly" };

const financials = [
  { year: "2025", revenue: "$61K", ebitda: "($651K)", stores: "10 pilot stores" },
  { year: "2026", revenue: "$730K", ebitda: "($718K)", stores: "First 50 stores" },
  { year: "2027", revenue: "$2.3M", ebitda: "($643K)", stores: "Sales team added" },
  { year: "2028", revenue: "$4.5M", ebitda: "($327K)", stores: "200 stores" },
];

export default function ReHarvestPage() {
  return (
    <CaseShell work={reharvest}>
      <section className={s.block}>
        <Head title="What I owned on the team">
          <p>
            ReHarvest was a five person project, and most of what you see on this page came out of group work. I want to
            be specific about which parts were mine, because the useful thing about this page is showing how I think, not
            taking credit for the whole deck.
          </p>
        </Head>
        <Cells
          items={[
            { t: "Market sizing model", d: "I built the first TAM, SAM and SOM model as a spreadsheet with live formulas, so that when a price or a share assumption changed the whole funnel updated. I also set up the three expert interview cards we used to test my two weakest assumptions: what a store would pay per ton, and what share of LA County we could realistically win." },
            { t: "Competitive comparison chart", d: "Our competitive analysis had four parts and mine was the comparison chart. I picked the six competitors (three haulers, a composter, a kitchen AI company and a food rescue app) and the five rows, and I made the judgment calls on the “partly” marks, which I explain further down." },
            { t: "Pro forma assumptions", d: "In the team’s financial model I owned the overall model assumptions block: the pickup fee, compost price, growth rate and the other inputs every other tab reads from. When the pickup fee moved from $100 to $275 and then $300 per ton, that change ran through my section first." },
            { t: "Final numbers check", d: "Before we presented, I went through the pitch deck slide by slide and checked every figure against the pro forma. That pass caught a revenue number that mixed up an end of year run rate with actual annual revenue, which I describe in the reflection." },
          ]}
        />
      </section>

      <section className={s.block}>
        <Head title="Stores have to divert produce waste, and it costs them">
          <p>
            California&rsquo;s SB 1383 requires larger grocery stores to keep organic waste out of landfill. The trouble is
            that spoiled produce rarely leaves the store clean. It comes out of the back in plastic clamshells, bags and
            boxes, so stores pay a hauler to take it and nobody downstream can do much with it.
          </p>
          <p>
            Stores in LA County pay somewhere between $206 and $331 per ton today once you add hauling to tipping fees.
            They are paying to get rid of something that, if it were sorted, would have value. That gap between a disposal
            cost and a sellable material is the whole idea behind ReHarvest.
          </p>
        </Head>
        <div className={s.pair}>
          <figure>
            <Image src="/reharvest/before.jpg" alt="A box of spoiled bananas and oranges tangled in plastic bags" width={832} height={1200} sizes="46vw" />
            <figcaption>Before: produce tangled in packaging</figcaption>
          </figure>
          <figure>
            <Image src="/reharvest/after.jpg" alt="Hands sifting finished compost in a wooden bin" width={832} height={1200} sizes="46vw" />
            <figcaption>After: clean compost, sold to soil brands</figcaption>
          </figure>
        </div>
        <Figures
          items={[
            ["2.72M tons", "U.S. retail food waste a year that isn\u2019t donated (ReFED 2024)"],
            ["$206 to $331", "What a store pays per ton today for hauling plus tip fees"],
          ]}
        />
      </section>

      <section className={s.block}>
        <Head title="Regional grocery chains in LA County">
          <p>
            We aimed at stores of 10,000 square feet or more, which SB 1383 calls Tier 1 generators, and we started with
            regional chains so that one contract could cover many stores. The person who signs is a sustainability or
            operations director. The people who live with it every day are the store manager and the back of house team, so
            the service had to ask nothing of them: no sorting, no hauling, no paperwork.
          </p>
        </Head>
        <Cells
          items={[
            { t: "What hurts today", d: ["Proving SB 1383 compliance", "Paying to haul and tip waste", "Staff time spent sorting"] },
            { t: "What they get", d: ["Compliance reports handed over", "Waste turned into value", "A sustainability story that holds up"] },
            { t: "The second customer", d: "Soil and fertilizer brands that buy the finished compost, sold business to business in 50 lb bags." },
          ]}
        />
      </section>

      <section className={s.block}>
        <Head title="One service from the back dock to bagged compost">
          <p>
            Our line for this was &ldquo;get paid to take it, get paid to sell it.&rdquo; Each ton earns money twice.
          </p>
        </Head>
        <ol className={s.steps}>
          {[
            ["Grocery store", "Waste leaves mixed with packaging"],
            ["Pickup", "Three times a week through a hauler partner"],
            ["AI sorting", "Computer vision pulls out plastic and junk"],
            ["Composting", "At a partner plant, about three months"],
            ["Compost", "Bagged and sold to soil brands"],
          ].map(([t, d]) => (
            <li key={t}>
              <strong>{t}</strong>
              {d}
            </li>
          ))}
        </ol>
        <Cells
          items={[
            { t: "Pickup fee, $300 per ton", d: "It sits inside the $206 to $331 range stores already pay, so we are replacing a cost they have rather than adding one." },
            { t: "Compost sales, $225 per finished ton", d: "Composting shrinks the material, so a collected ton turns into about 0.575 finished tons." },
            { t: "SB 1383 reporting, $40 per store per month", d: "Tonnage records and a login an inspector can check." },
            { t: "Left out of the model on purpose", d: "Waste data products and carbon credits. They might be real, but I didn\u2019t want the numbers to depend on them." },
          ]}
        />
      </section>

      <section className={s.block}>
        <Head title="A $1.2B U.S. market. We start with $3.3M in LA">
          <p>
            This part was mine. The number that drives everything is $429 per collected ton: the $300 pickup fee plus $129
            from compost (0.575 finished tons at $225). I built the model so that one number sat in one cell, because I
            knew it would move. It did. My first version used $125 per ton ($100 fee plus $25 from the output), which gave a
            TAM of about $340M. As the team learned what stores actually pay and what compost sells for, the per ton value
            more than tripled and the TAM went with it. The structure of the model never had to change, only the input.
          </p>
          <p>
            Two inputs were my own guesses rather than sourced numbers: what a store would pay per ton, and the 10% share in
            the SOM. I said so on the slide, and those two guesses are what we took into our three expert interviews, with a
            former startup founder, a meal prep owner who used to run a produce department, and a government data
            contractor. Splitting the per ton value into a fee and an output price made it possible to argue about each one
            separately.
          </p>
        </Head>
        <Figures
          items={[
            ["$1.17B", "TAM: all U.S. grocery retail food waste. 2.72M tons at $429 per ton"],
            ["$134M", "SAM: California, where SB 1383 already requires diversion. About 5,250 supermarkets at 59.7 tons each"],
            ["$3.3M", "SOM: 10% of LA County stores by year 3, roughly one regional chain. About 129 stores"],
          ]}
        />
      </section>

      <section className={s.block}>
        <Head title="Haulers pick up. Agromin makes soil. Nobody does both with AI">
          <p>
            The hardest call on this chart, which was also mine, was the bottom row. WM, Athens and Recology do compost
            organics through LA&rsquo;s city contracts, so marking them with a flat no would have been unfair and easy for a
            judge to pick apart. But a store hires them for hauling, not for a soil product, and it never sees any value
            from what gets composted. &ldquo;Partly&rdquo; was the honest answer, and I added a footnote on the slide saying
            exactly that.
          </p>
          <p>
            I also chose to include Winnow and Too Good To Go even though they are not direct competitors. People hear
            &ldquo;food waste startup&rdquo; and think of them first, so leaving them off would raise the question anyway.
            Putting them on the chart answered it.
          </p>
        </Head>
        <div className={s.scroller} tabIndex={0} role="region" aria-label="Competitive comparison table">
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">What the store gets</th>
                {comparisonCols.map((c, i) => (
                  <th key={c} scope="col" data-us={i === 0 || undefined}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map((r) => (
                <tr key={r.row}>
                  <th scope="row">{r.row}</th>
                  {r.marks.map((m, i) => (
                    <td key={comparisonCols[i]} data-us={i === 0 || undefined}>
                      {MARK[m]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={s.block}>
        <Head title="We own the full loop. Incumbents own access to the store">
          <p>
            The takeaway we landed on: lead with the full loop to win grocers who are under SB 1383 pressure, and partner
            with a licensed hauler instead of trying to beat one. That partnership solves the exclusive zone problem and a
            big piece of the startup cost at the same time.
          </p>
        </Head>
        <Cells
          items={[
            { t: "Strengths", d: ["Only player that picks up, sorts with AI and sells the soil", "Two revenue streams on every ton", "SB 1383 reporting built in", "No work for store staff"] },
            { t: "Weaknesses", d: ["No trucks, routes, permits or track record yet", "Capital heavy: AI sorting lines plus partners", "Sort accuracy on spoiled produce is untested", "Brands only buy once our soil meets their standards"] },
            { t: "Opportunities", d: ["SB 1383 targets a 75% cut in organic disposal", "Cities must buy compost, 0.08 tons per resident a year", "LA\u2019s RecycLA hauler contracts rebid in Feb 2027", "Restaurants, Tier 2 generators, other counties"] },
            { t: "Threats", d: ["City of LA stores must use a franchise hauler", "WM, Athens or Recology could add AI sorting", "Agromin\u2019s scale could undercut our soil price", "Winnow or Leanpath could add SB 1383 reporting"] },
          ]}
        />
      </section>

      <section className={s.block}>
        <Head title="$3.1M gets us to 200 stores by 2028">
          <p>
            The ask is the EBITDA losses from 2025 to 2028 ($2.34M) plus the sorting lines and setup ($0.77M). It leaves out
            working capital and taxes, which I would add in a real raise.
          </p>
        </Head>
        <div className={s.scroller} tabIndex={0} role="region" aria-label="Pro forma by year">
          <table className={s.table} style={{ minWidth: 520 }}>
            <thead>
              <tr>
                <th scope="col">Year</th>
                <th scope="col">Revenue</th>
                <th scope="col">EBITDA</th>
                <th scope="col">Stage</th>
              </tr>
            </thead>
            <tbody>
              {financials.map((f) => (
                <tr key={f.year}>
                  <th scope="row">{f.year}</th>
                  <td>{f.revenue}</td>
                  <td>{f.ebitda}</td>
                  <td>{f.stores}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Figures
          items={[
            ["$750K", "Five AI sorting lines at $150K each (24%)"],
            ["$1.37M", "Launch losses, 2025 to 2026 (44%)"],
            ["$970K", "Scale up losses, 2027 to 2028 (31%)"],
            ["$20K", "One time setup before the first pickup (1%)"],
          ]}
        />
      </section>

      <section className={s.block}>
        <Head title="What I learned, and what I would test next">
          <p>
            The concept changed under us halfway through. We started with &ldquo;all grocery waste into biomaterials&rdquo;
            and narrowed it to produce waste into compost, because that was the version where we could actually name the
            buyer for the output. That narrowing is the reason every slide after it could be specific.
          </p>
          <p>
            The numbers check taught me the most. Our deck said $3.6M in 2027, but the pro forma showed $2.3M of actual 2027
            revenue. Both were right: $3.6M was the run rate at the end of the year, after stores had joined month by month.
            If a judge had compared the slide to the spreadsheet it would have looked like we didn&rsquo;t know our own model,
            so we changed the slide to show both numbers and say which was which. I now check every number in a deck against
            its source before I trust it, including the ones I wrote.
          </p>
          <p>
            The model still loses money in 2028. Losses peak in 2026 and shrink after that, but EBITDA is still about $327K negative. If I kept
            working on ReHarvest, the first two things I would test are whether AI sorting is accurate enough on bruised,
            wet, mixed produce to make compost brands will buy, and whether a RecycLA bidder would partner with us before
            the February 2027 rebid. Everything else depends on those two.
          </p>
        </Head>
      </section>

      <section className={s.credits}>
        <h2>Sources</h2>
        <p>
          ReFED 2024 retail data, FMI supermarket counts, U.S. Census 2025 population, CalRecycle SB 1383 guidance, LA County
          Sanitation tipping fees, Waste Dive and Waste360 reporting, and our team&rsquo;s pro forma. Photos are from the team
          deck.
        </p>
      </section>
    </CaseShell>
  );
}
