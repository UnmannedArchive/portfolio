export const educationPrograms: {
  school: string;
  college?: string;
  location: string;
  degree: string;
  detail: string;
  end: string;
  gpa?: { value: string; scale: string; note: string };
}[] = [
  {
    school: "University of Southern California",
    college: "Iovine and Young Academy · Marshall School of Business",
    location: "Los Angeles, California",
    degree:
      "M.S. Integrated Design, Business and Technology; B.S. Business Administration",
    detail:
      "Progressive degree program: the IYA master's runs alongside the Marshall undergrad.",
    end: "Expected graduation: May 2027",
    gpa: {
      value: "3.6",
      scale: "4.00",
      note: "Cumulative GPA.",
    },
  },
  {
    school: "Chaffey College",
    location: "Rancho Cucamonga, California",
    degree:
      "A.S. in Business Administration 2.0 for Transfer (AA-T); A.A. in Anthropology",
    detail:
      "Honors: Exemplary Honors, USC Transfer Merit Scholar, 2023 Honors Transfer Council of California Presenter. Transferred to USC.",
    end: "Completed",
  },
];

export const relevantCoursework = [
  "Machine learning & applied AI",
  "Quantitative methods & econometrics",
  "Corporate finance & valuation",
  "Investments & portfolio theory",
  "Financial modeling (Excel / Python)",
  "Data science for business",
];

export type Award = {
  title: string;
  issuer: string;
  year: string;
  detail: string;
  logo?: string;
  /** Optional prize line (e.g. cash award) — triggers featured callout UI */
  prizeLabel?: string;
};

export const awards: Award[] = [
  {
    title: "LavaLab Best Product Winner",
    issuer: "USC LavaLab",
    year: "—",
    detail:
      "Best Product across the LavaLab cohort, for Lattice. Pitched to a panel of VC judges and about 200 attendees; also took Judges’ Choice.",
    logo: "/images/orgs/lavalab.png",
    prizeLabel: "$1,000 awarded",
  },
  {
    title: "USC Merit Scholar & Dean’s List (6×)",
    issuer: "University of Southern California",
    year: "—",
    detail:
      "Merit scholarship plus Dean’s List in six semesters at USC.",
  },
  {
    title: "USC Transfer Merit Scholar",
    issuer: "University of Southern California",
    year: "—",
    detail:
      "Merit scholarship awarded to high-achieving transfer students admitted to USC.",
  },
  {
    title: "Exemplary Honors",
    issuer: "Chaffey College",
    year: "—",
    detail:
      "Highest academic distinction at Chaffey College — awarded for sustained excellence across coursework.",
  },
  {
    title: "HTCC Presenter (2023)",
    issuer: "Honors Transfer Council of California",
    year: "2023",
    detail:
      "Selected to present research at the annual Honors Transfer Council of California conference — competitive slot for top community-college scholars.",
  },
  {
    title: "Grismer Scholar",
    issuer: "USC Marshall",
    year: "—",
    detail:
      "Marshall Scholar designation for high-achieving undergraduates, often tied to leadership, academics, and school citizenship.",
  },
];

export type ExperienceItem = {
  period: string;
  role: string;
  org: string;
  location: string;
  /** Short plain-language hook before dense résumé bullets */
  summaryPlain: string;
  bullets: string[];
};

export const experience: ExperienceItem[] = [
  {
    period: "May 2025 – August 2025",
    role: "Capital Markets Intern",
    org: "Mariner",
    location: "New York, New York",
    summaryPlain:
      "A summer on a wealth team managing billions in client assets. Most of my work was research and portfolio mechanics: screening holdings, running the tax-loss and rebalancing math, and writing it up so an advisor could take it to a client.",
    bullets: [
      "Conducted multi-asset research across equities and fixed income using Bloomberg Terminal and Morningstar Direct, deploying GPT and VLM-based tooling for quantitative screening and risk-factor decomposition across 100+ portfolios, contributing to allocation strategies that realized $500K+ in capital gains.",
      "Collaborated with the investment team to engineer tax-loss harvesting and rebalancing workflows across $3B+ AUM, optimizing after-tax risk-adjusted returns through data-driven portfolio construction and compliance-aware execution.",
    ],
  },
  {
    period: "December 2024 – Present",
    role: "AI Research Assistant",
    org: "USC Marshall Behavioral Lab",
    location: "Los Angeles, California",
    summaryPlain:
      "I take raw experiment data from professors and Ph.D. students and get it to the point where it can be written up. Lately that also means testing how far an LLM can be trusted to code survey responses before the accuracy drops off.",
    bullets: [
      "Cleaned, transformed, and analyzed large-scale datasets (N > 1,000) using R, Python, and SPSS — multivariate regression, ANOVA, and predictive modeling for behavioral patterns — while evaluating LLM outputs on multi-turn reasoning tasks for RLHF to improve model accuracy on quantitative and finance-adjacent problems.",
      "Engineered a custom GPT-based LLM parser to automate extraction, variable classification, and summary generation, cutting manual analysis by 3+ hours on datasets exceeding 1,000 observations.",
    ],
  },
  {
    period: "September 2024 – Present",
    role: "Co-founder",
    org: "Lattice",
    location: "Los Angeles, California",
    summaryPlain:
      "Lattice puts an AI layer on top of pharmaceutical patent and compound data so R&D teams can get from an idea to a defensible IP position faster. I split my time between the pitch, the business model, and the models themselves.",
    bullets: [
      "Co-founded Lattice, an AI-powered pharmaceutical patent analytics platform targeting a $14B IP intelligence market; led go-to-market strategy, financial modeling, and capital allocation as co-founder while pitching to VC judges and 200+ attendees, and took multiple rounds of interviews with Dorm Room Fund. Applied to Y Combinator F26.",
      "Deployed LSTM and VLM architectures to embed ~3M chemical compounds as vectors for similarity search and generative chemistry; secured four biopharmaceutical design partners through enterprise outreach and built unit economics and revenue models to validate commercial viability.",
    ],
  },
  {
    period: "November 2021 – May 2023",
    role: "Dean's Assistant",
    org: "Chaffey College",
    location: "Rancho Cucamonga, California",
    summaryPlain:
      "I supported the Dean's office and ran logistics, A/V, and IT for campus-wide events at the Health and Sciences campus.",
    bullets: [
      "Provided the Dean of Chaffey College and administration support by carrying out administrative duties.",
      "Oversaw logistical and technical aspects of school-wide events, coordinating activities for over 2,000 attendees on a monthly basis.",
      "Managed technology for the Chaffey College Health and Sciences campus, ensuring optimal functionality and professor/student experience.",
    ],
  },
];

export const leadership: ExperienceItem[] = [
  {
    period: "January 2024 – Present",
    role: "Co-President & Consultant",
    org: "180 Degrees Consulting at USC",
    location: "Los Angeles, California",
    summaryPlain:
      "180 does pro-bono consulting for nonprofits. The work is mostly figuring out where a small organization’s limited money should actually go, and being able to defend the answer to the person who has to spend it.",
    bullets: [
      "Selected into 180 Degrees Consulting (sub-3% acceptance rate); conducted informational interviews with presidents and CEOs of nonprofit organizations to build evidence-based strategy recommendations for smaller nonprofit clients.",
      "Built an AI-driven grant scoring model for the National Health Foundation — NLP classification across 20+ national funding sources to rank opportunities by expected value and strategic fit, mirroring buyside research and portfolio construction workflows.",
    ],
  },
  {
    period: "August 2023 – Present",
    role: "Head of Outreach & Analyst",
    org: "BlackGen Capital USC",
    location: "Los Angeles, California",
    summaryPlain:
      "BlackGen is a student-run fund, so every recommendation has to survive an investment committee. It is the first place my quant side projects had to hold up to someone else’s questions.",
    bullets: [
      "Engineered a proprietary Python quantitative trading system with ensemble ML (gradient boosting and LSTM) and NLP sentiment on earnings calls and news to generate alpha signals across equities and fixed income.",
      "Conducted cross-sector equity research (technology and healthcare) with DCF and comparable-company models in Python and Excel; applied factor-based portfolio construction and mean-variance optimization for recommendations to BlackGen’s investment committee.",
    ],
  },
  {
    period: "August 2024 – Present",
    role: "Technical Product Manager & Co-founder — Lattice",
    org: "LavaLab USC",
    location: "Los Angeles, California",
    summaryPlain:
      "LavaLab is where Lattice went from an idea to something we could demo. Weekly builds, a lot of blunt feedback, and a room of people who have raised real money before.",
    bullets: [
      "Accepted into LavaLab, USC’s product incubator (28 students per semester), whose alumni have raised significant VC funding; led cross-functional teams through a YC-style curriculum to build and pitch AI ventures to top firms.",
      "Pitched Lattice’s full-stack AI infrastructure, including LLM/VLM model training, and the business model to a panel of venture capital firms and 200+ attendees, earning both LavaLab Best Product and Judges’ Choice.",
    ],
  },
  {
    period: "August 2023 – Present",
    role: "Vice President",
    org: "African Diaspora Social Society (D Society)",
    location: "Los Angeles, California",
    summaryPlain:
      "I run fundraising and event operations for D Society: five figures raised each semester, and campus events that usually draw 250 or more people.",
    bullets: [
      "Lead campaigns to raise a minimum of $25,000 per semester and secure 3+ new sponsorships or partnerships to support the society's activities and growth.",
      "Oversee the organization of 5+ major events annually, coordinating logistics, marketing, and partnerships to ensure high-quality experiences with 250+ attendees per event.",
    ],
  },
  {
    period: "August 2021 – Present",
    role: "Founder & President",
    org: "Student For Students (SFS)",
    location: "Rancho Cucamonga, California",
    summaryPlain:
      "I started SFS at Chaffey because the tutoring I wanted did not exist. Free Zoom study groups, run by students, which ended up serving 40+ people ranging from 18 to 41 years old.",
    bullets: [
      "Founded one of Chaffey College's most prominent youth organizations, establishing a nonprofit tutoring program on campus that facilitated academic success and fostered a growth mindset among fellow students.",
      "Provided free tutoring through Zoom study groups, creating personal relationships with classmates and achieving highly successful academic outcomes.",
      "Recruited and managed a team of volunteers utilizing virtual platforms for study groups, scaling from a solo effort to a recognized campus organization.",
    ],
  },
];

export type ProjectCard = {
  slug: string;
  title: string;
  description: string;
  tags: string[];
  image: string;
};

export const projects: ProjectCard[] = [
  {
    slug: "jarvis-life-os",
    title: "JARVIS Life OS",
    description:
      "A gamified personal life operating system with a sci-fi HUD: track 6 life pillars, earn XP, level up, and keep streaks. A smart priority queue auto-ranks daily quests by urgency, streak risk, pillar balance, and energy. Next.js 16 + Zustand + Supabase, deployed on Vercel.",
    tags: ["Next.js", "TypeScript", "Product"],
    image: "/images/projects/jarvis.svg",
  },
  {
    slug: "signspeak",
    title: "SignSpeak",
    description:
      "Real-time American Sign Language word recognizer: webcam → MediaPipe skeleton → bidirectional LSTM, trained on real WLASL clips (44.1% across 18 signs, ~8× the random baseline), with a Claude layer that renders recognized glosses as fluent English.",
    tags: ["Python", "PyTorch", "Computer Vision"],
    image: "/images/projects/signspeak.svg",
  },
  {
    slug: "clearread",
    title: "ClearRead",
    description:
      "An accessible AI-powered article reader: paste a URL or text and get a Claude-generated summary, plus dyslexia-friendly fonts, bionic reading, adjustable speed-reading, and text-to-speech. Built as a single zero-dependency HTML/CSS/JS app.",
    tags: ["AI", "Accessibility", "JavaScript"],
    image: "/images/projects/clearread.svg",
  },
  {
    slug: "entering-the-forest-2",
    title: "Entering the Forest 2",
    description:
      "A native mixed reality app for Mac, iPhone and Apple Vision Pro. You start in a real room, a portal opens, and you step into a bioluminescent cave you can walk through, with water you can stir and a rare butterfly from Mount Lico you can study up close. Built in Swift and RealityKit.",
    tags: ["Swift", "RealityKit", "visionOS"],
    image: "/coursework/forest-cave.jpg",
  },
];

export type CaseStudy = {
  title: string;
  subtitle: string;
  context: string;
  role: string;
  thesis: string;
  metrics: { value: string; label: string }[];
  covered: string[];
  tags: string[];
  deckUrl: string;
  deckMeta: string;
};

export const caseStudies: CaseStudy[] = [
  {
    title: "Electronic Arts at the Inflection",
    subtitle: "A strategic SWOT of EA around its record $55B take-private.",
    context:
      "MOR 443 · The Business of Digital Hollywood — USC Marshall, Spring 2026. Four-person team: Corey Cheung, David Verba, Neeka Sedigh, and me.",
    role:
      "One of four analysts on the brief. We worked from EA's FY25 10-K and press coverage to pressure-test whether the PIF buyout is a chance to diversify — or a debt load that forces EA back onto its safest franchises.",
    thesis:
      "EA's $7.4B scale and iconic franchises are offset by real fragility: brand distrust, portfolio concentration, and sports IP it doesn't own. The $55B take-private adds international upside and a $20B debt burden, and the whole thesis turns on whether leadership treats privatization as long-term portfolio development or short-term cost-cutting.",
    metrics: [
      { value: "$7.4B", label: "FY25 net bookings" },
      { value: "$55B", label: "PIF take-private" },
      { value: "$20B", label: "buyout debt" },
      { value: "73%", label: "live-service revenue" },
    ],
    covered: [
      "Full SWOT — four strengths, four weaknesses, five opportunities, six threats.",
      "The PIF / Silver Lake / Affinity buyout and its $20B debt overhang.",
      "Revenue composition: why 73% of bookings are earned after the box ships.",
      "Five post-buyout priorities — brand rehab, diversification, mobile monetization, disciplined AI, and FC retention depth.",
    ],
    tags: ["Strategy", "SWOT", "Media & Gaming", "Financial Analysis"],
    deckUrl: "/ea-sports-swot.pdf",
    deckMeta: "23 slides · PDF",
  },
];

export const skillGroups = {
  languagesFrameworks: ["Python", "R", "Java", "C++", "C#", "SQL"],
  dataMl: [
    "Snowflake",
    "AWS",
    "Generative AI",
    "Tableau",
    "GitHub",
    "Machine Learning (coursework)",
  ],
  financePlatforms: [
    "Bloomberg",
    "FactSet",
    "Morningstar",
    "Orion",
    "Fidelity",
    "Charles Schwab",
    "eMoney",
    "CAIS",
  ],
  productDesign: ["Figma", "Amplitude", "Mixpanel", "Segment", "Salesforce"],
  collaboration: ["Notion", "Slack", "Jira"],
} as const;

/** Highlight depth for a subset of tools */
export const skillProficiency: {
  name: string;
  level: "day-to-day" | "advanced" | "proficient";
}[] = [
  { name: "Python", level: "day-to-day" },
  { name: "SQL", level: "advanced" },
  { name: "Bloomberg", level: "advanced" },
  { name: "R", level: "proficient" },
  { name: "Excel / Financial Modeling", level: "day-to-day" },
];

export const certifications: { name: string; issuer: string; year?: string }[] =
  [
    {
      name: "Forward Program",
      issuer: "McKinsey & Company",
      year: "2026",
    },
    { name: "eMoney", issuer: "eMoney Advisor" },
    { name: "Social Media Marketing", issuer: "HubSpot" },
  ];

export const organizations = [
  "LavaLab",
  "180 Degrees Consulting",
  "Marshall Behavioral Lab",
  "Trojan Investment Society",
  "BlackGen Capital",
];

export const humanLanguages = [
  "English (native)",
  "Spanish (working proficiency)",
  "French (working proficiency)",
];

export const interests: { label: string; href?: string; hint?: string }[] = [
  {
    label: "Y2K-era music",
    href: "https://open.spotify.com/",
    hint: "Playlist rabbit holes",
  },
  {
    label: "Tottenham Hotspur",
    href: "https://www.tottenhamhotspur.com/",
  },
  { label: "Anime" },
  { label: "World War II history" },
  { label: "Zoology" },
  { label: "Watches" },
  { label: "Pickup basketball" },
];
