/**
 * Every case study on the site. Numbers and claims here come from the project
 * files themselves; estimates are labelled as estimates.
 */

export type Img = { src: string; alt: string; w: number; h: number; caption?: string };

const phone = (src: string, alt: string, caption?: string): Img => ({ src: `/work/${src}.jpg`, alt, w: 720, h: 1565, caption });
const shot = (src: string, alt: string, caption?: string): Img => ({ src: `/work/${src}.jpg`, alt, w: 1600, h: 900, caption });

export type Decision = { title: string; body: string; images?: Img[]; tone?: "navy" | "dark" | "lilac" | "plain" };

export type Block =
  | { type: "text"; title: string; body: string[] }
  | { type: "decisions"; title: string; items: Decision[] }
  | { type: "compare"; title: string; body: string; before: Img; after: Img; beforeLabel: string; afterLabel: string }
  | { type: "video"; title: string; body: string; src: string; poster: string; label: string }
  | { type: "bars"; title: string; body: string[]; bars: { label: string; value: number; note?: string }[] }
  | { type: "figures"; title: string; body: string[]; figures: { value: string; label: string }[] }
  | { type: "credits"; title: string; body: string[] };

export type Work = {
  slug: string;
  href: string;
  name: string;
  /** One line for the home page and link previews. */
  line: string;
  intro: string;
  facts: { label: string; value: string }[];
  links: { label: string; href: string }[];
  blocks: Block[];
};

export const work: Work[] = [
  {
    slug: "drift",
    href: "/projects/drift",
    name: "Drift",
    line: "A sleep earpiece you can wear lying on your side",
    intro:
      "Earbuds press into your ear when you sleep on your side. Drift hooks around the outside of the ear and plays sound through the bone, so nothing sits in the ear canal. It is a class concept for Belkin’s SoundForm line, not a product you can buy.",
    facts: [
      { label: "My part", value: "An early concept, personas, market, pricing, unit economics, and the iPhone app" },
      { label: "Team", value: "Parissa Teli, Laurence Diarra, Kai McDaniel and me. Laurence modeled the final hardware." },
      { label: "When", value: "Fall 2026, PRIN 520 at USC" },
      { label: "Built with", value: "SwiftUI, HealthKit, Core Motion" },
    ],
    links: [],
    blocks: [
      {
        type: "figures",
        title: "We asked people what stops them",
        body: [
          "The team talked to seven people about wearing something to bed. Comfort came up most, so we treated it as the thing the whole product had to get right.",
        ],
        figures: [
          { value: "5 of 7", label: "brought up comfort" },
          { value: "3 of 7", label: "brought up style" },
          { value: "1 of 7", label: "wanted to mold it to their ear" },
        ],
      },
      {
        type: "decisions",
        title: "Four decisions I can walk you through",
        items: [
          {
            title: "Keep it out of the ear canal",
            body: "My early concept was called Rollover, and it used bone conduction so you could roll over without anything pressing in. Bone conduction stayed through to the final design, where Laurence modeled it as a soft hook and a thin pod. I rebuilt that shape in code for the top of this page, so you can turn it around and take it apart.",
            images: [phone("drift-puton", "Drift app screen showing how to put the earpiece on in three steps")],
            tone: "navy",
          },
          {
            title: "Test the app before the hardware exists",
            body: "We had no working earpiece, so I used what a phone already has. Put the iPhone on the mattress and its motion sensor can tell when you stop moving. Ten still minutes and the sound fades out early. Movement inside your wake window starts the alarm.",
            images: [
              phone("drift-tonight", "Drift app screen for setting up tonight’s sound and wake time"),
              phone("drift-sounds", "Drift app sound library"),
            ],
            tone: "navy",
          },
          {
            title: "One number and one button at night",
            body: "At 2 a.m. nobody wants a dashboard. Night mode shows how long until the sound fades and one big Turn off button, and the screen goes nearly black after ten seconds. The sleep details wait until morning.",
            images: [
              phone("drift-night", "Drift night mode: 45 minutes until fade-out, and a large Turn off button"),
              phone("drift-morning", "Drift morning screen with hours asleep and a sleep score"),
            ],
            tone: "navy",
          },
          {
            title: "Read the ring people already wear",
            body: "People testing the app already wore an Oura ring. Oura writes to Apple Health, so the app reads sleep from there. They keep their history and don’t have to set up another tracker.",
            images: [phone("drift-sleep", "Drift sleep screen with the night’s sleep stages from Apple Health")],
            tone: "navy",
          },
        ],
      },
      {
        type: "figures",
        title: "The business behind it",
        body: [
          "I first modeled three prices, $89, $129 and $169. The final pitch has one. These are our own estimates from a bill of materials and market reports, not factory quotes.",
        ],
        figures: [
          { value: "$129", label: "retail price. Ozlo’s sleep earbuds are $299" },
          { value: "$30", label: "estimated cost to make one" },
          { value: "$31", label: "left per unit after selling through a retailer" },
          { value: "$21M", label: "what we think we could win by year three, from a $2.28B market" },
        ],
      },
      {
        type: "text",
        title: "What I would test next",
        body: [
          "A full night. The app runs on a phone today, but the earpiece is still a model. Comfort is the entire promise, so before any more software I would put a wearable mockup on side sleepers and see who still has it on in the morning.",
        ],
      },
      {
        type: "credits",
        title: "About the 3D model",
        body: ["The outside follows the team’s final renders. The parts inside come from our bill of materials, but where they sit is my illustration, not an engineering drawing."],
      },
    ],
  },
  {
    slug: "classport",
    href: "/projects/classport",
    name: "Classport",
    line: "A field trip to a glow-worm cave that starts in your own classroom",
    intro:
      "A portal opens behind a plant in the classroom. The class steps through, finds five living things in New Zealand’s Waitomo cave, and walks back to their desks. I designed and built it for my extended reality class.",
    facts: [
      { label: "My part", value: "All of it: concept, interaction, scenes, sound and code" },
      { label: "When", value: "Fall 2026, IDSN 538 at USC" },
      { label: "Built with", value: "Swift, RealityKit" },
      { label: "Status", value: "Runs on a Mac, with characters standing in for classmates. Designed for Meta Quest 3S, ages 10 and up." },
    ],
    links: [],
    blocks: [
      {
        type: "video",
        title: "Through the portal",
        body: "Fifteen seconds from the running app, no sound.",
        src: "/work/classport-portal.mp4",
        poster: "/work/classport-portal-poster.jpg",
        label: "Screen recording: a class stands in front of a glowing portal, then steps through into a dark cave with glow-worms",
      },
      {
        type: "compare",
        title: "Feedback moved it into a classroom",
        body: "In November the portal opened in a room with curtains and sunlight, and the feedback was that it looked like a living room. Why would a class be there? I rebuilt the opening as a real classroom with a teacher and classmates. Drag to compare the same moment in both versions.",
        before: shot("classport-before", "Earlier version: the portal floating in a sunlit living room"),
        after: shot("classport-portal", "Final version: the portal open in a classroom with a teacher and students"),
        beforeLabel: "November",
        afterLabel: "Final",
      },
      {
        type: "decisions",
        title: "Choices that shaped the trip",
        items: [
          {
            title: "Go to one real place",
            body: "The idea started with a rainforest on Mount Lico and then a cave I made up. A made-up cave can’t teach you much. Waitomo is real, so every creature and fact in the cave is something a class can look up afterward.",
            images: [shot("classport-cave", "Students spreading out inside the dark cave under glow-worm lights")],
            tone: "plain",
          },
          {
            title: "Give the class something to find",
            body: "Five species are hidden along the path, and each one you find goes into a field journal. It gives a group a reason to look closely and something to talk about when they get back.",
            images: [shot("classport-mush", "Glowing mushrooms on a log inside the cave"), shot("classport-butterfly", "Close up of a red admiral butterfly on a glowing leaf")],
            tone: "plain",
          },
          {
            title: "Keep everything within reach",
            body: "You tap things at arm’s length with your own hand, so there is no controller to explain to thirty kids. The hand came out of feedback too, along with the voices and a menu at the start.",
            images: [shot("classport-hand", "The player’s hand reaching toward the potted plant that opens the portal")],
            tone: "plain",
          },
        ],
      },
      {
        type: "text",
        title: "What I would test next",
        body: [
          "Real kids. Nobody in the target age group has used it yet, and it hasn’t run on the headset it was designed for. I would start with one class and watch whether they find all five species without being told where to look, and whether anyone feels sick walking through the portal.",
        ],
      },
      {
        type: "credits",
        title: "Credits",
        body: [
          "Classroom photo by PantheraLeo1359531, CC BY 4.0. Characters from Microsoft Rocketbox, MIT license. Red admiral photo from Auckland Museum, CC BY 4.0.",
        ],
      },
    ],
  },
  {
    slug: "signspeak",
    href: "/projects/signspeak",
    name: "SignSpeak",
    line: "Recognizes 18 ASL signs in your browser and teaches them back",
    intro:
      "Turn on your camera, sign a word, and SignSpeak tells you what it saw. It knows 18 whole signs. It is not a translator, and the site says so, because real ASL has grammar this doesn’t touch.",
    facts: [
      { label: "My part", value: "All of it: data, model, interface and launch" },
      { label: "When", value: "2026, live now" },
      { label: "Built with", value: "PyTorch, MediaPipe, JavaScript" },
      { label: "Data", value: "308 video clips, about 17 per sign" },
    ],
    links: [
      { label: "Try it with your camera", href: "https://asl-web-one.vercel.app" },
      { label: "See the code", href: "https://github.com/UnmannedArchive/signspeak" },
    ],
    blocks: [
      {
        type: "bars",
        title: "From 40% to 87% right",
        body: [
          "Tested on 45 clips the model had never seen. The full pipeline, which also has to decide when a sign starts and stops, gets 82.5%.",
          "The clips were filmed well. On a laptop camera in a dim room I would expect less.",
        ],
        bars: [
          { label: "Random guess", value: 5.6 },
          { label: "My first model", value: 40.0 },
          { label: "Current model", value: 86.7 },
        ],
      },
      {
        type: "decisions",
        title: "Decisions behind it",
        items: [
          {
            title: "Look at the skeleton, not the person",
            body: "Every frame becomes a set of points on the hands and upper body, and the model only sees those. Skin tone, clothes and background never reach it. The hand at the top of this page is that data, taken from a real training clip.",
          },
          {
            title: "Keep the video on your device",
            body: "Asking someone to turn on a camera takes trust. The whole model runs in the browser, so the video is never uploaded, and the page tells you that before you press start.",
            images: [{ src: "/work/signspeak-learn.jpg", alt: "SignSpeak page with the camera panel on the left and the Learn a sign panel on the right", w: 1600, h: 1000 }],
            tone: "plain",
          },
          {
            title: "Wait until your hands settle",
            body: "A guess that keeps changing while you are still moving looks broken, even if it ends up right. So SignSpeak waits for your hands to come to rest and then commits to one word.",
          },
          {
            title: "Teach the sign as well",
            body: "If you don’t know any ASL, a recognizer is a blank screen. So you can pick a word, watch a figure traced from a real signer, slow it down, and copy it.",
          },
        ],
      },
      {
        type: "text",
        title: "What I would do next",
        body: [
          "Put it in front of people who sign every day. I can measure accuracy on clips by myself, but only they can tell me whether the signs look right and whether a tool like this is useful to them.",
        ],
      },
    ],
  },
  {
    slug: "feedom",
    href: "/projects/feedom",
    name: "Feedom",
    line: "Pick a mode for your feed and skip the settings menu",
    intro:
      "Most feeds give you a page of switches and no idea what they do. Feedom gives you four modes: Relax, Discover, Accessibility and Guest. You see exactly what each one changes before you turn it on, and a timer always turns it back off.",
    facts: [
      { label: "My part", value: "Visual direction, design spec, evaluation, and the iPhone app" },
      { label: "Team", value: "Shuai Bai built the Chrome extension. With Ruolan, Kira Giummo and Chloe." },
      { label: "When", value: "Fall 2026, IDSN 540 at USC" },
      { label: "Built with", value: "SwiftUI" },
    ],
    links: [{ label: "See the code", href: "https://github.com/UnmannedArchive/feedom-ios" }],
    blocks: [
      {
        type: "text",
        title: "Modes, not settings",
        body: [
          "We started with AI personalization in entertainment and ended up with three concepts. Each of us scored them alone before we talked, then we tried to break them, argued it out and voted. Modes won 3 to 2.",
          "The weak spot of a mode is that it can hide what it’s doing. Most of the rules below exist to stop that.",
        ],
      },
      {
        type: "decisions",
        title: "Rules the design follows",
        items: [
          {
            title: "Show the change before it happens",
            body: "Tapping a mode doesn’t start it. You get a short list of what will change first, and then you decide.",
            images: [phone("feedom-home", "Feedom home screen with four mode tiles"), phone("feedom-preview", "Feedom preview: Discover for 30 minutes, with a list of exactly what will change")],
            tone: "lilac",
          },
          {
            title: "Every mode ends",
            body: "A mode you forget about turns into another hidden setting. So each one runs on a timer, and End now is always on the screen.",
            images: [phone("feedom-active", "Feedom with a mode running, a countdown and an End now button")],
            tone: "lilac",
          },
          {
            title: "Color that people can read",
            body: "The template we started from put white text on light accents, and it failed contrast. I rebuilt the palette and checked 28 text and background pairs. All of them pass WCAG AA.",
            images: [phone("feedom-discover", "Feedom Discover mode screen")],
            tone: "lilac",
          },
          {
            title: "Nothing leaves the phone",
            body: "An app about control over your feed shouldn’t collect anything. There is no account, and your choices stay on the device.",
          },
        ],
      },
      {
        type: "text",
        title: "What we didn’t get to",
        body: [
          "We never tested it with people outside the team before we presented. The first thing I would check is whether someone can say what Relax does after seeing the preview once. If they can’t, the idea doesn’t work yet.",
        ],
      },
    ],
  },
  {
    slug: "lattice",
    href: "/projects/lattice",
    name: "Lattice",
    line: "Lets a chemist check if a chemical is already patented",
    intro:
      "Before a company can sell a new chemical, patent attorneys check that nobody already owns it. That check is called freedom to operate, and it can take weeks of billed hours. Lattice let chemists run the first pass themselves, then suggested similar compounds nobody had claimed. I was the product manager on a team of four at LavaLab, USC’s startup incubator.",
    facts: [
      { label: "My part", value: "Product manager: what we built and in what order, the pitch, pricing, market sizing and how we would find customers" },
      { label: "Team", value: "Evan Adami and Shruti Natala (developers), Bodie Currier (designer) and me" },
      { label: "When", value: "2024 to 2025, LavaLab at USC" },
      { label: "Result", value: "LavaLab Best Product and Judges’ Choice" },
    ],
    links: [],
    blocks: [
      {
        type: "figures",
        title: "What one patent check costs today",
        body: ["These are the numbers we pitched. Some companies run this check several times a year, once for every chemical they want to sell."],
        figures: [
          { value: "$500", label: "an hour for a chemical patent attorney" },
          { value: "50 to 100", label: "hours of their time per check" },
          { value: "$50K+", label: "for one check, spread over weeks" },
        ],
      },
      {
        type: "decisions",
        title: "Four decisions I can walk you through",
        items: [
          {
            title: "Search what the patent implies, not just what it shows",
            body: "Chemical patents are written to be hard to search. One drawing can cover hundreds of compounds, with blanks like “R1 is alkyl or aryl.” Existing tools find patents with a similar drawing, but they can’t tell you whether your exact compound is inside one. Lattice turns the drawing into chemical code and checks whether your version falls inside the claim.",
            images: [{ src: "/work/lattice-search.jpg", alt: "Lattice patent search for C104-12 Glycol Dibenzoate: a 94% confidence ring and a list of similar patented compounds", w: 2000, h: 1299, caption: "Patent search for the demo compound" }],
            tone: "plain",
          },
          {
            title: "Always say how sure it is",
            body: "A chemist who trusts a wrong answer can lose a year of work. So every result carries a confidence score, and a low score tells you to do a manual search or call a patent expert before you go further.",
          },
          {
            title: "If it’s taken, show what isn’t",
            body: "“Yes, it’s patented” is a dead end. Lattice also suggests compounds with a similar structure, each with its own score, so the answer comes with somewhere to go next.",
            images: [{ src: "/work/lattice-genchem.jpg", alt: "Lattice generative chemistry screen: a grid of similar structures, each with a confidence score and an Explore button", w: 2000, h: 1299, caption: "Similar structures to explore instead" }],
            tone: "plain",
          },
          {
            title: "Help chemists, don’t replace attorneys",
            body: "Investors asked if Lattice replaces patent lawyers. It doesn’t, and saying so made the pitch stronger. Chemists use it early and often, so by the time they pay for a formal review they already know where they stand. We also promised not to store anyone’s unreleased formulas after a search ends.",
            images: [{ src: "/work/lattice-compare.jpg", alt: "Comparison chart: Lattice against Patsnap, Chemaxon and SciFinder on four features", w: 1800, h: 996, caption: "How we compared ourselves to Patsnap, Chemaxon and SciFinder" }],
            tone: "plain",
          },
        ],
      },
      {
        type: "figures",
        title: "The business behind it",
        body: ["I sized the market from the top down and priced by team size, so a small lab and a large firm could both start."],
        figures: [
          { value: "$30B", label: "US chemistry synthesis and IP market" },
          { value: "$3B", label: "spent on freedom to operate checks each year" },
          { value: "$1B", label: "our target: small and medium companies" },
          { value: "$500 to $3,500", label: "a month, across three plans" },
        ],
      },
      {
        type: "text",
        title: "Where it got to",
        body: [
          "We interviewed 20 chemists and signed four design partners, including Nitto and CureScience. At LavaLab’s demo day we pitched to a panel of venture investors and about 200 people, and Lattice won both Best Product and Judges’ Choice. We also went through several rounds of interviews with Dorm Room Fund.",
        ],
      },
      {
        type: "credits",
        title: "About the 3D model",
        body: ["It’s ethylene glycol dibenzoate, the compound in our demo, and the similar compounds Lattice listed for it. Atoms and bonds are placed from real molecular geometry."],
      },
    ],
  },
];

/** Smaller projects. They get a page, but not a spot on the turntable. */
export const alsoBuilt: Work[] = [
  {
    slug: "reharvest",
    href: "/reharvest",
    name: "ReHarvest",
    line: "Grocery stores pay to throw produce away. We turn it into compost",
    intro:
      "Grocery stores pay to throw away produce. We designed a service that gets paid to take it, sorts it from the packaging with AI, and sells what comes out as compost.",
    facts: [
      { label: "My part", value: "Market sizing, the competitive comparison, model assumptions, and the final numbers check" },
      { label: "Team", value: "Kira Giummo, Hanyan Yang, Shuai Bai, Suramya Sud and me" },
      { label: "When", value: "Fall 2026, IDSN 599 at USC" },
      { label: "Format", value: "Venture pitch and a full pro forma" },
    ],
    links: [],
    blocks: [],
  },
  {
    slug: "clearread",
    href: "/projects/clearread",
    name: "ClearRead",
    line: "Paste an article and read it your way",
    intro:
      "Long articles are hard to get through if you have dyslexia, ADHD, low vision or ten minutes. ClearRead puts the reading aids that help in one place, so you can pick the ones that work for you.",
    facts: [
      { label: "My part", value: "All of it" },
      { label: "Built with", value: "HTML, CSS, JavaScript, Claude API, Web Speech API" },
    ],
    links: [
      { label: "Open ClearRead", href: "https://clearread-eight.vercel.app" },
      { label: "See the code", href: "https://github.com/UnmannedArchive/clearread" },
    ],
    blocks: [
      {
        type: "decisions",
        title: "How it works",
        items: [
          {
            title: "Every aid is a switch",
            body: "Dyslexia-friendly type, bold word stems, speed reading and read aloud can each be turned on alone or mixed. What helps one reader can get in the way of another, so I didn’t choose for them.",
            images: [{ src: "/work/clearread.jpg", alt: "ClearRead start screen with a box to paste an article", w: 1600, h: 1000 }],
            tone: "plain",
          },
          {
            title: "A summary first, if you want one",
            body: "Claude writes a short summary so you can decide whether the article is worth your time before you start it.",
          },
          {
            title: "One file, no install",
            body: "The whole app is a single page with no dependencies. It loads fast and anyone can host their own copy.",
          },
        ],
      },
    ],
  },
  {
    slug: "jarvis-life-os",
    href: "/projects/jarvis-life-os",
    name: "JARVIS Life OS",
    line: "Daily habits, run like a role-playing game",
    intro:
      "Habit apps start to feel like chores. I tried the opposite: six parts of your life, each with its own level, and a short list of quests for today that the app ranks for you.",
    facts: [
      { label: "My part", value: "All of it" },
      { label: "Built with", value: "Next.js, TypeScript, Zustand, Supabase" },
    ],
    links: [],
    blocks: [
      {
        type: "decisions",
        title: "How it works",
        items: [
          {
            title: "It decides what comes first",
            body: "A long list is easy to ignore. The app ranks your quests by how urgent they are, which streak is at risk, which part of your life you’ve neglected and how much energy you have.",
          },
          {
            title: "Streaks that pay off",
            body: "Harder tasks earn more points, and a streak can double them. Finishing something in several areas on the same day adds a bonus, so doing only the easy one isn’t the best strategy.",
          },
          {
            title: "Works before you sign up",
            body: "It runs on sample data in the browser with no account. Signing in only adds saving across devices.",
          },
        ],
      },
    ],
  },
];

export const allProjects = [...work, ...alsoBuilt];
export const getWork = (slug: string) => allProjects.find((w) => w.slug === slug);
export const nextWork = (slug: string) => {
  const i = work.findIndex((w) => w.slug === slug);
  return work[(i + 1) % work.length];
};
