export type CourseworkItem = {
  title: string;
  what: string;
  mine: string;
  image?: string;
  href?: string;
  linkLabel?: string;
  status?: string;
};

export type Course = {
  code: string;
  name: string;
  items: CourseworkItem[];
};

export const courseworkTerm = "Fall 2026 · USC Iovine and Young Academy";

export const courses: Course[] = [
  {
    code: "IDSN 599",
    name: "Product Management for Challenge-Based Innovation",
    items: [
      {
        title: "ReHarvest",
        what: "Our semester venture: produce waste pickup for LA County grocery stores, sorted from its packaging with AI and turned into compost we sell. Pitched with a full pro forma.",
        mine: "Market sizing model, the competitive comparison chart, the pro forma's model assumptions, and a final check of every number in the deck.",
        image: "/reharvest/hero.jpg",
        href: "/reharvest",
        linkLabel: "Read the full case study",
      },
      {
        title: "Netflix pricing strategy",
        what: "Playing Netflix's product manager, I moved away from a single flat subscription toward a ladder: free with ads, a $1.99 one night pass, a $14.99 monthly cap, and a $29.99 Studio tier for superfans.",
        mine: "Solo assignment. Pricing approach, price levels, target customers and competitive position across four slides.",
      },
      {
        title: "AI Concept Validation Copilot",
        what: "Final team project. An AI tool for small product design studios: one agent generates concepts, another tests them against synthetic users, and the loop repeats before anyone pays for a prototype.",
        mine: "Vision and strategy, the problem framing, and the customer profile.",
        status: "In progress",
      },
    ],
  },
  {
    code: "PRIN 520",
    name: "Product Innovation (Belkin brief)",
    items: [
      {
        title: "SoundForm Drift",
        what: "A bone conduction sleep wearable for Belkin's SoundForm line. It hooks around the ear instead of sitting in it, so you can sleep on your side, and it plays sound you can hear through the bone.",
        mine: "I designed \"Rollover,\" one of the team's early bone conduction concepts. Later I built the business half of the final deck (personas, a $2.28B market, $89 to $169 pricing, unit economics, go to market) and a working SwiftUI companion app that reads sleep from Apple Health and generates its sleep sounds on the phone.",
        image: "/coursework/drift.jpg",
      },
    ],
  },
  {
    code: "IDSN 540",
    name: "Processes and Perspectives",
    items: [
      {
        title: "Rebuilding Theranos",
        what: "Two group projects on Theranos, using Bad Blood as the source: first mapping the real org chart, deals and big moments, then redesigning the company's culture so the fraud couldn't happen again.",
        mine: "The senior leadership redesign. The people who spoke up at the real company are kept and promoted, the scientific advisor reports to the board instead of the CEO, and the chief scientist signs off on every launch.",
        image: "/coursework/theranos.jpg",
      },
      {
        title: "AI and personalization",
        what: "A five person design process on AI personalization in entertainment, from research through concept selection. We scored three concepts on our own, stress tested them, debated and voted. \"Modes, not Settings\" won 3 to 2 and became our business model canvas.",
        mine: "The opportunities and concerns research, the design brief, and later the visuals and slides lead for the final concept and business model canvas.",
      },
      {
        title: "How people get ideas",
        what: "I interviewed three people about how they come up with ideas and solve problems, mapped each process, and compared them to a map of my own.",
        mine: "Solo assignment.",
      },
    ],
  },
  {
    code: "IDSN 581",
    name: "Introduction to the Global Fashion System",
    items: [
      {
        title: "OVO \"Night Owl\" parka",
        what: "A material innovation pitch for OVO: the Explore Parka rebuilt with aerogel insulation and no goose down, pitched as OVO x Canada Goose and launched on Drake's birthday. Twelve slides and a 30 second concept film.",
        mine: "Solo. The concept, the research on Drake's style and OVO's collaborations, the deck and the film.",
      },
      {
        title: "Brand studies: Virgil Abloh and OVO",
        what: "Brand decks covering heritage, aesthetic, design philosophy, consumer and key products, first for Virgil Abloh's Off-White and then for OVO.",
        mine: "Solo.",
      },
      {
        title: "Brunello Cucinelli PR brief",
        what: "An in-class exercise: brief a PR agency on a brand. I chose Brunello Cucinelli and kept the focus on the clothes, built around a $2,500 cashmere sweater.",
        mine: "Solo, presented in class.",
      },
    ],
  },
  {
    code: "IDSN 579",
    name: "Social Media Incubator",
    items: [
      {
        title: "@billfromunicef content strategy",
        what: "Reverse engineered a TikTok creator's breakout month. I logged all 161 August posts with exact views, the spoken hook of each one, and what it gave the viewer, then turned the patterns into a strategy deck and a Hell Week posting plan for him.",
        mine: "The full post grid and both decks.",
      },
      {
        title: "Educational shorts",
        what: "Talking head videos written in the class's seven part structure (hook, ask, prove, shock, explain, reframe, empower). So far: Leicester City's 5000 to 1 title and the Battle of Adwa.",
        mine: "Wrote, filmed on my iPhone, and edited each one, with captions and cleaned up audio.",
      },
      {
        title: "Yanimal Creates",
        what: "Brand work for my own faceless YouTube Shorts channel: a researched audience persona and a social media direction covering niche, voice, page type and mood board.",
        mine: "Solo.",
      },
      {
        title: "sophishy",
        what: "Team venture: an AI scam checker. I broke down a reference short line by line (tool, the job each line does, notes) to model our own educational script on.",
        mine: "The script breakdown.",
      },
    ],
  },
  {
    code: "IDSN 538",
    name: "Extended Reality Technologies",
    items: [
      {
        title: "Entering the Forest",
        what: "A mixed reality scene about Afriodinia lico, a butterfly from Mount Lico in Mozambique, first built in Spline for class and then rebuilt as a native app for Mac, iPhone and Apple Vision Pro.",
        mine: "Solo. Spline scenes and tutorials for the course, then the native RealityKit version.",
        image: "/coursework/forest-cave.jpg",
        href: "/projects/entering-the-forest-2",
        linkLabel: "See the native app",
      },
    ],
  },
];
