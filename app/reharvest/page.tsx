import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ReHarvest: Joseph Solomon",
  description:
    "A semester venture from USC IDSN 599: produce waste pickup for LA County grocery stores, sorted with AI and turned into compost. My role, the numbers, and what I would test next.",
};

const label =
  "font-mono text-[10px] uppercase tracking-[0.22em] text-accent/70";
const h2 =
  "mt-3 font-display text-3xl leading-snug text-neutral-900 sm:text-4xl";
const body = "leading-relaxed text-neutral-700";

function Section({
  id,
  kicker,
  title,
  children,
}: {
  id: string;
  kicker: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-black/[0.08] py-16">
      <p className={label}>{kicker}</p>
      <h2 className={h2}>{title}</h2>
      <div className="mt-6 space-y-5">{children}</div>
    </section>
  );
}

function Stat({ value, note }: { value: string; note: string }) {
  return (
    <div className="rounded-lg border border-black/[0.08] bg-black/[0.03] p-5">
      <div className="font-display text-3xl">
        {value}
      </div>
      <div className="mt-2 text-sm leading-snug text-neutral-600">{note}</div>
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

function Mark({ v }: { v: string }) {
  if (v === "yes") return <span className="text-emerald-700">✓</span>;
  if (v === "no") return <span className="text-neutral-400">✕</span>;
  return <span className="text-xs text-slate-600">Partly</span>;
}

const financials = [
  { year: "2025", revenue: "$61K", ebitda: "($651K)", stores: "10 pilot stores" },
  { year: "2026", revenue: "$730K", ebitda: "($718K)", stores: "First 50 stores" },
  { year: "2027", revenue: "$2.3M", ebitda: "($643K)", stores: "Sales team added" },
  { year: "2028", revenue: "$4.5M", ebitda: "($327K)", stores: "200 stores" },
];

export default function ReHarvestPage() {
  return (
    <main className="min-h-dvh bg-chrome-void px-4 pb-24 pt-24 text-neutral-700 sm:px-6">
      <article className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="font-mono text-xs uppercase tracking-wider text-accent/70 transition hover:text-neutral-900"
        >
          ← Joseph Solomon
        </Link>

        {/* Hero */}
        <header className="mt-8">
          <div className="relative aspect-[16/8] w-full overflow-hidden rounded-xl">
            <Image
              src="/reharvest/hero.jpg"
              alt="Fresh produce laid out on burlap"
              fill
              priority
              sizes="(max-width: 896px) 100vw, 896px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/70">
                Semester project · USC IDSN 599 Product Management · Fall 2026
              </p>
              <h1 className="mt-3 font-display text-5xl text-white sm:text-7xl">
                ReHarvest
              </h1>
              <p className="mt-3 max-w-2xl text-lg text-white/85">
                Grocery stores pay to throw away produce. We designed a service
                that gets paid to take it, sorts it from the packaging with AI,
                and sells what comes out as compost.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 text-sm text-neutral-600 sm:grid-cols-3">
            <p>
              <span className="text-neutral-800">Team:</span> Kira Giummo, Hanyan
              Yang, Shuai Bai, Suramya Sud, and me
            </p>
            <p>
              <span className="text-neutral-800">Format:</span> final BoF venture
              pitch plus a pro forma, built over the semester
            </p>
            <p>
              <span className="text-neutral-800">My focus:</span> market sizing,
              competitive comparison, model assumptions, and the final numbers
              check
            </p>
          </div>
        </header>

        {/* My role first, since this page is about my part */}
        <Section id="role" kicker="My role" title="What I owned on the team">
          <p className={body}>
            ReHarvest was a five person project, and most of what you see on
            this page came out of group work. I want to be specific about which
            parts were mine, because I think the useful thing about this page
            is showing how I think, not taking credit for the whole deck.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                t: "Market sizing model",
                d: "I built the first TAM, SAM and SOM model as a spreadsheet with live formulas, so that when a price or a share assumption changed the whole funnel updated. I also set up the three expert interview cards we used to test my two weakest assumptions: what a store would pay per ton, and what share of LA County we could realistically win.",
              },
              {
                t: "Competitive comparison chart",
                d: "Our competitive analysis had four parts and mine was the comparison chart. I picked the six competitors (three haulers, a composter, a kitchen AI company and a food rescue app) and the five rows, and I made the judgment calls on the \"partly\" marks, which I explain further down.",
              },
              {
                t: "Pro forma assumptions",
                d: "In the team's financial model I owned the overall model assumptions block: the pickup fee, compost price, growth rate and the other inputs every other tab reads from. When the pickup fee moved from $100 to $275 and then $300 per ton, that change ran through my section first.",
              },
              {
                t: "Final numbers check",
                d: "Before we presented, I went through the pitch deck slide by slide and checked every figure against the pro forma. That pass caught a revenue number that mixed up an end of year run rate with actual annual revenue, which I describe in the reflection.",
              },
            ].map((c) => (
              <div
                key={c.t}
                className="glass-card rounded-xl p-6"
              >
                <h3 className="text-lg font-semibold text-neutral-900">{c.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                  {c.d}
                </p>
              </div>
            ))}
          </div>
        </Section>

        {/* Problem */}
        <Section
          id="problem"
          kicker="The problem"
          title="Stores have to divert produce waste, and it costs them"
        >
          <div className="grid gap-8 sm:grid-cols-[1fr_280px]">
            <div className="space-y-5">
              <p className={body}>
                California&apos;s SB 1383 requires larger grocery stores to keep
                organic waste out of landfill. The trouble is that spoiled
                produce rarely leaves the store clean. It comes out of the back
                in plastic clamshells, bags and boxes, so stores pay a hauler to
                take it and nobody downstream can do much with it.
              </p>
              <p className={body}>
                Stores in LA County pay somewhere between $206 and $331 per ton
                today once you add hauling to tipping fees. They are paying to
                get rid of something that, if it were sorted, would have value.
                That gap between a disposal cost and a sellable material is the
                whole idea behind ReHarvest.
              </p>
            </div>
            <div className="relative aspect-[3/4] overflow-hidden rounded-xl">
              <Image
                src="/reharvest/before.jpg"
                alt="A box of spoiled bananas and oranges tangled in plastic bags"
                fill
                sizes="280px"
                className="object-cover"
              />
              <p className="absolute bottom-0 w-full bg-black/60 px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-[#f5f5f5]">
                Before: produce tangled in packaging
              </p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat value="2.72M tons" note="U.S. retail food waste a year that isn't donated (ReFED 2024)" />
            <Stat value="$206 to $331" note="What a store pays per ton today for hauling plus tip fees" />
            <Stat value="SB 1383" note="Requires larger California stores to divert organics" />
          </div>
        </Section>

        {/* Customer */}
        <Section
          id="customer"
          kicker="Customer"
          title="Regional grocery chains in LA County"
        >
          <p className={body}>
            We aimed at stores of 10,000 square feet or more, which SB 1383
            calls Tier 1 generators, and we started with regional chains so
            that one contract could cover many stores. The person who signs is
            a sustainability or operations director. The people who live with
            it every day are the store manager and the back of house team, so
            the service had to ask nothing of them: no sorting, no hauling, no
            paperwork.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="glass-card rounded-xl p-5">
              <p className={label}>Pains</p>
              <ul className="mt-3 space-y-1.5 text-sm text-neutral-600">
                <li>Proving SB 1383 compliance</li>
                <li>Paying to haul and tip waste</li>
                <li>Staff time spent sorting</li>
              </ul>
            </div>
            <div className="glass-card rounded-xl p-5">
              <p className={label}>Gains</p>
              <ul className="mt-3 space-y-1.5 text-sm text-neutral-600">
                <li>Compliance reports handed over</li>
                <li>Waste turned into value</li>
                <li>A sustainability story that holds up</li>
              </ul>
            </div>
            <div className="glass-card rounded-xl p-5">
              <p className={label}>Second customer</p>
              <p className="mt-3 text-sm text-neutral-600">
                Soil and fertilizer brands that buy the finished compost,
                sold business to business in 50 lb bags.
              </p>
            </div>
          </div>
        </Section>

        {/* Solution */}
        <Section
          id="solution"
          kicker="The solution"
          title="One service from the back dock to bagged compost"
        >
          <ol className="grid gap-3 sm:grid-cols-5">
            {[
              ["Grocery store", "Waste leaves mixed with packaging"],
              ["Pickup", "Three times a week through a hauler partner"],
              ["AI sorting", "Computer vision pulls out plastic and junk"],
              ["Composting", "At a partner plant, about three months"],
              ["Compost", "Bagged and sold to soil brands"],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-lg border border-black/[0.08] bg-black/[0.03] p-4">
                <span className="font-mono text-xs text-accent/70">0{i + 1}</span>
                <p className="mt-1 font-semibold text-neutral-900">{t}</p>
                <p className="mt-1 text-sm text-neutral-600">{d}</p>
              </li>
            ))}
          </ol>
          <div className="grid gap-8 sm:grid-cols-[280px_1fr]">
            <div className="relative aspect-[3/4] overflow-hidden rounded-xl">
              <Image
                src="/reharvest/after.jpg"
                alt="Hands sifting finished compost in a wooden bin"
                fill
                sizes="280px"
                className="object-cover"
              />
              <p className="absolute bottom-0 w-full bg-black/60 px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-[#f5f5f5]">
                After: clean compost, sold to soil brands
              </p>
            </div>
            <div className="space-y-5">
              <p className={body}>
                Our line for this was &ldquo;get paid to take it, get paid to
                sell it.&rdquo; Each ton earns money twice.
              </p>
              <ul className="space-y-3 text-sm text-neutral-700">
                <li>
                  <span className="text-neutral-900">Pickup fee, $300 per ton.</span>{" "}
                  It sits inside the $206 to $331 range stores already pay, so
                  we are replacing a cost they have rather than adding one.
                </li>
                <li>
                  <span className="text-neutral-900">Compost sales, $225 per finished ton.</span>{" "}
                  Composting shrinks the material, so a collected ton turns into
                  about 0.575 finished tons.
                </li>
                <li>
                  <span className="text-neutral-900">SB 1383 reporting, $40 per store per month.</span>{" "}
                  Tonnage records and a login an inspector can check.
                </li>
                <li>
                  <span className="text-neutral-900">Left out of the model on purpose:</span>{" "}
                  waste data products and carbon credits. They might be real,
                  but I didn&apos;t want the numbers to depend on them.
                </li>
              </ul>
            </div>
          </div>
          <blockquote className="rounded-xl border-l-2 border-accent/50 bg-black/[0.03] p-6 text-neutral-700">
            For LA County grocery stores who must keep produce waste out of
            landfill under SB 1383, ReHarvest is a produce waste pickup and
            upcycling service that picks up the waste, sorts out the packaging
            with AI, and reports every ton for compliance. Unlike their current
            hauler, ReHarvest turns the waste into soil we sell, so every ton has
            value.
          </blockquote>
        </Section>

        {/* Market size */}
        <Section
          id="market"
          kicker="Market size · my part"
          title="A $1.2B U.S. market. We start with $3.3M in LA."
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat value="$1.17B" note="TAM: all U.S. grocery retail food waste. 2.72M tons × $429 per ton" />
            <Stat value="$134M" note="SAM: California, where SB 1383 already requires diversion. About 5,250 supermarkets × 59.7 tons × $429" />
            <Stat value="$3.3M" note="SOM: 10% of LA County stores by year 3, roughly one regional chain. About 129 stores × 59.7 tons × $429" />
          </div>
          <p className={body}>
            The number that drives everything is $429 per collected ton: the
            $300 pickup fee plus $129 from compost (0.575 finished tons at
            $225). I built the model so that one number sat in one cell, because
            I knew it would move. It did. My first version used $125 per ton
            ($100 fee plus $25 from the output), which gave a TAM of about
            $340M. As the team learned what stores actually pay and what compost
            sells for, the per ton value more than tripled and the TAM went with
            it. The structure of the model never had to change, only the input.
          </p>
          <p className={body}>
            Two inputs were my own guesses rather than sourced numbers: what a
            store would pay per ton, and the 10% share in the SOM. I said so on
            the slide, and those two guesses are what we took into our three
            expert interviews, with a former startup founder, a meal prep owner
            who used to run a produce department, and a government data
            contractor. Splitting the per ton value into a fee and an output
            price made it possible to argue about each one separately.
          </p>
        </Section>

        {/* Competition */}
        <Section
          id="competition"
          kicker="Competitive comparison · my part"
          title="Haulers pick up. Agromin makes soil. Nobody does both with AI."
        >
          <div className="overflow-x-auto rounded-xl border border-black/[0.08]">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-black/[0.08] bg-black/[0.03]">
                  <th className="p-3 font-normal text-neutral-500">What the store gets</th>
                  {comparisonCols.map((c) => (
                    <th
                      key={c}
                      className={`p-3 text-center font-semibold ${c === "ReHarvest" ? "text-emerald-700" : "text-neutral-800"}`}
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((r) => (
                  <tr key={r.row} className="border-b border-black/[0.08] last:border-0">
                    <td className="p-3 text-neutral-700">{r.row}</td>
                    {r.marks.map((m, i) => (
                      <td key={i} className="p-3 text-center">
                        <Mark v={m} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={body}>
            The hardest call on this chart was the bottom row. WM, Athens and
            Recology do compost organics through LA&apos;s city contracts, so
            marking them with a flat ✕ would have been unfair and easy for a
            judge to pick apart. But a store hires them for hauling, not for a
            soil product, and it never sees any value from what gets composted.
            &ldquo;Partly&rdquo; was the honest answer, and I added a footnote
            on the slide saying exactly that.
          </p>
          <p className={body}>
            I also chose to include Winnow and Too Good To Go even though they
            are not direct competitors. People hear &ldquo;food waste
            startup&rdquo; and think of them first, so leaving them off would
            raise the question anyway. Putting them on the chart answered it.
          </p>
        </Section>

        {/* SWOT */}
        <Section
          id="swot"
          kicker="Strategy"
          title="We own the full loop. Incumbents own access to the store."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ["Strengths", ["Only player that picks up, sorts with AI and sells the soil", "Two revenue streams on every ton", "SB 1383 reporting built in", "No work for store staff"]],
              ["Weaknesses", ["No trucks, routes, permits or track record yet", "Capital heavy: AI sorting lines plus partners", "Sort accuracy on spoiled produce is untested", "Brands only buy once our soil meets their standards"]],
              ["Opportunities", ["SB 1383 targets a 75% cut in organic disposal", "Cities must buy compost, 0.08 tons per resident a year", "LA's RecycLA hauler contracts rebid in Feb 2027", "Restaurants, Tier 2 generators, other counties"]],
              ["Threats", ["City of LA stores must use a franchise hauler", "WM, Athens or Recology could add AI sorting", "Agromin's scale could undercut our soil price", "Winnow or Leanpath could add SB 1383 reporting"]],
            ].map(([t, items]) => (
              <div key={t as string} className="glass-card rounded-xl p-5">
                <p className={label}>{t as string}</p>
                <ul className="mt-3 space-y-1.5 text-sm text-neutral-600">
                  {(items as string[]).map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className={body}>
            The takeaway we landed on: lead with the full loop to win grocers
            who are under SB 1383 pressure, and partner with a licensed hauler
            instead of trying to beat one. That partnership solves the exclusive
            zone problem and a big piece of the startup cost at the same time.
          </p>
        </Section>

        {/* Financials */}
        <Section
          id="financials"
          kicker="Pro forma and use of funds"
          title="$3.1M gets us to 200 stores by 2028"
        >
          <div className="overflow-x-auto rounded-xl border border-black/[0.08]">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-black/[0.08] bg-black/[0.03] text-neutral-600">
                  <th className="p-3 font-normal">Year</th>
                  <th className="p-3 font-normal">Revenue</th>
                  <th className="p-3 font-normal">EBITDA</th>
                  <th className="p-3 font-normal">Stage</th>
                </tr>
              </thead>
              <tbody>
                {financials.map((f) => (
                  <tr key={f.year} className="border-b border-black/[0.08] last:border-0">
                    <td className="p-3 font-mono text-neutral-900">{f.year}</td>
                    <td className="p-3 text-neutral-800">{f.revenue}</td>
                    <td className="p-3 text-neutral-600">{f.ebitda}</td>
                    <td className="p-3 text-neutral-600">{f.stores}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <Stat value="$750K" note="Five AI sorting lines at $150K each (24%)" />
            <Stat value="$1.37M" note="Launch losses, 2025 to 2026 (44%)" />
            <Stat value="$970K" note="Scale up losses, 2027 to 2028 (31%)" />
            <Stat value="$20K" note="One time setup before the first pickup (1%)" />
          </div>
          <p className={body}>
            The ask is the EBITDA losses from 2025 to 2028 ($2.34M) plus the
            sorting lines and setup ($0.77M). It leaves out working capital and
            taxes, which I would add in a real raise.
          </p>
        </Section>

        {/* Reflection */}
        <Section
          id="reflection"
          kicker="Reflection"
          title="What I learned, and what I would test next"
        >
          <p className={body}>
            The concept changed under us halfway through. We started with
            &ldquo;all grocery waste into biomaterials&rdquo; and narrowed it to
            produce waste into compost, because that was the version where we
            could actually name the buyer for the output. That narrowing is the
            reason every slide after it could be specific.
          </p>
          <p className={body}>
            The numbers check taught me the most. Our deck said $3.6M in 2027,
            but the pro forma showed $2.3M of actual 2027 revenue. Both were
            right: $3.6M was the run rate at the end of the year, after stores
            had joined month by month. If a judge had compared the slide to the
            spreadsheet it would have looked like we didn&apos;t know our own
            model, so we changed the slide to show both numbers and say which
            was which. I now check every number in a deck against its source
            before I trust it, including the ones I wrote.
          </p>
          <p className={body}>
            I am also honest that the model still loses money in 2028. EBITDA
            improves every year but stays negative at about $327K. If I kept
            working on ReHarvest, the first two things I would test are whether
            AI sorting is accurate enough on bruised, wet, mixed produce to make
            compost brands will buy, and whether a RecycLA bidder would partner
            with us before the February 2027 rebid. Everything else depends on
            those two.
          </p>
        </Section>

        <footer className="border-t border-black/[0.08] pt-10 text-sm text-neutral-500">
          <p>
            Sources used in the deck: ReFED 2024 retail data, FMI supermarket
            counts, U.S. Census 2025 population, CalRecycle SB 1383 guidance, LA
            County Sanitation tipping fees, Waste Dive and Waste360 reporting,
            and our team&apos;s pro forma. Photos are from the team deck.
          </p>
          <p className="mt-6">
            <Link href="/" className="font-semibold text-accent hover:text-neutral-900">
              ← See the rest of my work
            </Link>
          </p>
        </footer>
      </article>
    </main>
  );
}
