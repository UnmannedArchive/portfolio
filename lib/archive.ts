/**
 * Everything on the archive page. Dates come from each project's own history;
 * only public links are listed.
 */

export type ArchiveItem = {
  name: string;
  what: string;
  when: string;
  status: string;
  href?: string;
  linkLabel?: string;
};

export const now: ArchiveItem[] = [
  {
    name: "Keyline",
    what: "Proof for every car a valet parks: GPS-logged drives, photo check-in and return, and a private link for each guest. A web dashboard and an iPhone app for drivers.",
    when: "2026",
    status: "Beta, demo mode",
    href: "https://keyline-beta.vercel.app",
    linkLabel: "Open the beta",
  },
  {
    name: "Koshi",
    what: "Finds the same question priced differently on Kalshi and Polymarket. It only reads prices and flags gaps; it doesn’t trade.",
    when: "2026",
    status: "In progress",
  },
  {
    name: "Drift for iPhone",
    what: "The sleep app from our Drift concept, built in SwiftUI. It runs on my phone with the iPhone standing in for the earpiece.",
    when: "2026",
    status: "In progress",
    href: "/projects/drift",
    linkLabel: "Case study",
  },
  {
    name: "This site",
    what: "The turntable, every 3D model and every case study, built from scratch in Next.js and three.js.",
    when: "2026",
    status: "Live",
  },
];

export const made: ArchiveItem[] = [
  { name: "Lattice", what: "Lets a chemist check if a chemical is already patented, then suggests similar ones nobody has claimed. LavaLab Best Product and Judges’ Choice.", when: "2024 to 2025", status: "Startup, team of four", href: "/projects/lattice", linkLabel: "Case study" },
  { name: "Feedom for iPhone", what: "Changes how YouTube treats you with one tap: pick a mode, see what it will change, confirm.", when: "2026", status: "Code is public", href: "/projects/feedom", linkLabel: "Case study" },
  { name: "Classport", what: "A field trip to a glow-worm cave that starts in your own classroom.", when: "2026", status: "Runs on a Mac", href: "/projects/classport", linkLabel: "Case study" },
  { name: "Drift", what: "A sleep earpiece you can wear lying on your side. Class concept for Belkin’s SoundForm line.", when: "2026", status: "Concept and app", href: "/projects/drift", linkLabel: "Case study" },
  { name: "ReHarvest", what: "Grocery stores pay to throw produce away. We designed a service that turns it into compost.", when: "2026", status: "Venture pitch", href: "/reharvest", linkLabel: "Case study" },
  { name: "SignSpeak", what: "Recognizes 18 ASL signs in your browser and teaches them back.", when: "2026", status: "Live", href: "/projects/signspeak", linkLabel: "Case study" },
  { name: "Invincibles", what: "Draft a soccer XI from football history, then find out if it can go a 38-game season unbeaten.", when: "2026", status: "Live", href: "https://invincibles-sage.vercel.app", linkLabel: "Play it" },
  { name: "ClearRead", what: "Paste an article and read it your way: dyslexia-friendly type, speed reading, read aloud.", when: "2026", status: "Live", href: "/projects/clearread", linkLabel: "Case study" },
  { name: "JARVIS Life OS", what: "Daily habits, run like a role-playing game.", when: "2026", status: "Built for me", href: "/projects/jarvis-life-os", linkLabel: "Case study" },
  { name: "Playoff redraft", what: "A roster tracker for a 16-club Premier League redraft my friends play in EA FC.", when: "2026", status: "Built for friends" },
  { name: "Show Shelf", what: "A small tracker for the TV shows I’m watching.", when: "2026", status: "Built for me" },
];
