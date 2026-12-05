import { courses } from "@/lib/coursework";
import { caseStudies, experience, leadership, projects } from "@/lib/portfolio-data";
import { projectDetails } from "@/lib/project-details";
import type { Pt, Quad, RoomId } from "./types";

export type { RoomId } from "./types";

export type Exit = {
  to: RoomId;
  /** Where the floor arrow sits, in percent of the photo. */
  at: Pt;
  dir: "forward" | "left" | "right";
};

/**
 * How a piece is hung:
 * - canvas: replaces the canvas of a real painting in the photo (the photo's gilt frame stays)
 * - frame:  our own gilt frame on a bare wall
 * - easel:  a framed board on a gilt easel standing on the floor
 * - banner: an exhibition banner hanging from the ceiling
 */
export type Mount = "canvas" | "frame" | "easel" | "banner";

export type ExhibitLink = { label: string; href: string };

export type Exhibit = {
  id: string;
  mount: Mount;
  quad: Quad;
  title: string;
  /** Small caps line on the label: course, company, dates. */
  context: string;
  what: string;
  mine?: string;
  image?: string;
  links: ExhibitLink[];
  /** True width/height of the piece when the wall is seen at a steep angle. */
  aspect?: number;
  /** Accent colour for typographic posters when there is no image. */
  tone: string;
  /** Project slugs and coursework titles this exhibit stands for (used by tests). */
  sources: string[];
};

export type Room = {
  id: RoomId;
  name: string;
  /** One line under the room name: what hangs here. */
  caption: string;
  back?: RoomId;
  exits: Exit[];
  exhibits: Exhibit[];
};

/* ---------- helpers ---------- */

const q = (...n: number[]): Quad => [
  { x: n[0], y: n[1] },
  { x: n[2], y: n[3] },
  { x: n[4], y: n[5] },
  { x: n[6], y: n[7] },
];
/** Axis-aligned rectangle quad. */
const rect = (x: number, y: number, w: number, h: number): Quad =>
  q(x, y, x + w, y, x + w, y + h, x, y + h);

const slug = (s: string) =>
  s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function course(code: string) {
  const c = courses.find((x) => x.code === code);
  if (!c) throw new Error(`Unknown course ${code}`);
  return c;
}

function coursework(code: string, title: string, mount: Mount, quad: Quad, tone: string, extra: ExhibitLink[] = []): Exhibit {
  const c = course(code);
  const item = c.items.find((i) => i.title === title);
  if (!item) throw new Error(`Unknown coursework ${code} / ${title}`);
  const links: ExhibitLink[] = item.href ? [{ label: item.linkLabel ?? "Open", href: item.href }] : [];
  return {
    id: slug(title),
    mount,
    quad,
    title: item.title,
    context: `${c.code} · ${c.name}${item.status ? ` · ${item.status}` : ""}`,
    what: item.what,
    mine: item.mine,
    image: item.image,
    links: [...links, ...extra],
    tone,
    sources: [`course:${title}`],
  };
}

/** Live screenshots of the apps (the case-study SVGs read as black at gallery size). */
const projectArt: Record<string, string> = {
  "jarvis-life-os": "/palace/work/jarvis.jpg",
  signspeak: "/palace/work/signspeak.jpg",
  clearread: "/palace/work/clearread.jpg",
};

function project(slugId: string, mount: Mount, quad: Quad, tone: string, aspect: number, alsoCourse?: string): Exhibit {
  const p = projects.find((x) => x.slug === slugId);
  if (!p) throw new Error(`Unknown project ${slugId}`);
  const d = projectDetails[slugId];
  const links: ExhibitLink[] = [{ label: "Full case study", href: `/projects/${slugId}` }];
  if (d?.liveUrl) links.push({ label: "Live demo", href: d.liveUrl });
  if (d?.repo) links.push({ label: "Source", href: d.repo });
  return {
    id: slugId,
    mount,
    quad,
    title: p.title,
    context: p.tags.join(" · "),
    what: p.description,
    mine: d?.role,
    image: projectArt[slugId] ?? p.image,
    links,
    tone,
    aspect,
    sources: [`project:${slugId}`, ...(alsoCourse ? [`course:${alsoCourse}`] : [])],
  };
}

function job(org: string, mount: Mount, quad: Quad, tone: string, opts: { showRole: boolean; title?: string; extra?: string }): Exhibit {
  const e = [...experience, ...leadership].find((x) => x.org === org);
  if (!e) throw new Error(`Unknown org ${org}`);
  return {
    id: slug(org),
    mount,
    quad,
    title: opts.title ?? e.org,
    // Club titles stay off (his rule): jobs show the role, clubs show only the club and dates.
    context: opts.showRole ? `${e.role} · ${e.period}` : e.period,
    what: e.summaryPlain + (opts.extra ? ` ${opts.extra}` : ""),
    mine: e.bullets.join(" "),
    links: [],
    tone,
    sources: [`org:${org}`],
  };
}

/* ---------- the palace ---------- */

const ea = caseStudies[0];

export const rooms: Record<RoomId, Room> = {
  courtyard: {
    id: "courtyard",
    name: "Cour Carrée",
    caption: "The entrance. Choose a wing.",
    exits: [
      { to: "grande-galerie", at: { x: 22, y: 76 }, dir: "left" },
      { to: "victory", at: { x: 50, y: 60 }, dir: "forward" },
      { to: "marly", at: { x: 78, y: 76 }, dir: "right" },
    ],
    exhibits: [],
  },

  "grande-galerie": {
    id: "grande-galerie",
    name: "Grande Galerie",
    caption: "Software I designed and built",
    back: "courtyard",
    exits: [{ to: "caryatides", at: { x: 51, y: 72 }, dir: "forward" }],
    exhibits: [
      project("jarvis-life-os", "canvas", q(5.6, 38.2, 15.8, 46.6, 14.5, 64.8, 2.3, 61.3), "#7a5c2e", 1.3),
      project("signspeak", "canvas", q(18.8, 49.5, 24.3, 54.9, 23.2, 68.6, 17.1, 66.6), "#2e4a7a", 0.8),
      project("clearread", "canvas", q(74.4, 54.6, 79.4, 52.6, 83.0, 90.2, 75.3, 86.6), "#3d6b4f", 0.72),
      project("entering-the-forest-2", "canvas", q(82.9, 51.4, 98.3, 36.6, 99.0, 92.0, 86.3, 89.4), "#1f5a5a", 0.8, "Entering the Forest"),
    ],
  },

  caryatides: {
    id: "caryatides",
    name: "Salle des Caryatides",
    caption: "IDSN 540 · Processes and Perspectives",
    back: "grande-galerie",
    exits: [{ to: "victory", at: { x: 50, y: 82 }, dir: "forward" }],
    exhibits: [
      coursework("IDSN 540", "Rebuilding Theranos", "easel", rect(16, 48, 15, 19), "#8a2e2e"),
      coursework("IDSN 540", "AI and personalization", "easel", rect(56.5, 49, 13, 17), "#4a3a7a"),
      coursework("IDSN 540", "How people get ideas", "easel", rect(72.5, 51, 12, 16), "#7a6a2e"),
    ],
  },

  victory: {
    id: "victory",
    name: "The Winged Victory",
    caption: "Where I've worked",
    back: "courtyard",
    exits: [
      { to: "apollon", at: { x: 22, y: 82 }, dir: "left" },
      { to: "napoleon", at: { x: 78, y: 82 }, dir: "right" },
    ],
    exhibits: [
      job("Mariner", "frame", rect(24, 18, 14, 21), "#2e4a6a", { showRole: true }),
      job("USC Marshall Behavioral Lab", "frame", rect(24, 47, 14, 21), "#5a2e4a", { showRole: true, title: "Marshall Behavioral Lab" }),
      job("BlackGen Capital USC", "frame", rect(62, 18, 14, 21), "#2e5a3a", { showRole: false, title: "BlackGen Capital" }),
      job("Lattice", "frame", rect(62, 47, 14, 21), "#6a4a1e", {
        showRole: true,
        extra: "Built through USC LavaLab, where it won Best Product and Judges' Choice.",
      }),
    ],
  },

  apollon: {
    id: "apollon",
    name: "Galerie d'Apollon",
    caption: "IDSN 599 · Product Management",
    back: "victory",
    exits: [{ to: "napoleon", at: { x: 50, y: 83 }, dir: "forward" }],
    exhibits: [
      coursework("IDSN 599", "ReHarvest", "canvas", q(13.9, 55.3, 18.2, 56.4, 18.2, 76.2, 13.9, 76.9), "#3d6b2e"),
      coursework("IDSN 599", "Netflix pricing strategy", "canvas", q(83.0, 55.4, 87.4, 54.6, 87.4, 77.2, 83.0, 76.4), "#8a1e1e"),
      coursework("IDSN 599", "AI Concept Validation Copilot", "canvas", q(72.5, 65.6, 74.7, 65.0, 74.7, 79.3, 72.5, 79.8), "#2e3d7a"),
    ],
  },

  napoleon: {
    id: "napoleon",
    name: "Napoleon III Apartments",
    caption: "PRIN 520 and IDSN 581: products and luxury",
    back: "apollon",
    exits: [{ to: "marly", at: { x: 57, y: 84 }, dir: "forward" }],
    exhibits: [
      coursework("PRIN 520", "SoundForm Drift", "canvas", q(68.2, 55.6, 77.6, 55.4, 77.6, 73.3, 68.2, 73.4), "#1e3a5a"),
      coursework("IDSN 581", "Brunello Cucinelli PR brief", "easel", rect(19, 62, 11, 15), "#6a5a3e"),
    ],
  },

  marly: {
    id: "marly",
    name: "Cour Marly",
    caption: "Strategy and media",
    back: "napoleon",
    exits: [{ to: "courtyard", at: { x: 38, y: 72 }, dir: "forward" }],
    exhibits: [
      {
        id: "ea-swot",
        mount: "banner",
        quad: rect(21, 9, 9, 36),
        title: ea.title,
        context: ea.context,
        what: `${ea.subtitle} ${ea.thesis}`,
        mine: ea.role,
        links: [{ label: `Read the deck (${ea.deckMeta})`, href: ea.deckUrl }],
        tone: "#1e3a6a",
        sources: ["case:ea"],
      },
      coursework("IDSN 579", "Educational shorts", "banner", rect(36, 9, 8, 32), "#8a3a1e"),
      coursework("IDSN 579", "Yanimal Creates", "banner", rect(56, 9, 8, 32), "#5a1e6a"),
      coursework("IDSN 579", "sophishy", "banner", rect(70, 9, 9, 36), "#1e6a5a"),
    ],
  },
};

/** Order used by the floor plan and the catalogue. */
export const roomOrder: RoomId[] = [
  "courtyard",
  "grande-galerie",
  "caryatides",
  "victory",
  "apollon",
  "napoleon",
  "marly",
];

export function parseHash(hash: string): { room: RoomId; exhibit?: string } {
  const [r, e] = hash.replace(/^#/, "").split("/");
  if (!r || !Object.prototype.hasOwnProperty.call(rooms, r)) return { room: "courtyard" };
  const room = r as RoomId;
  const exhibit = e && rooms[room].exhibits.some((x) => x.id === e) ? e : undefined;
  return { room, exhibit };
}

export function toHash(room: RoomId, exhibit?: string) {
  return room === "courtyard" && !exhibit ? "" : `#${room}${exhibit ? `/${exhibit}` : ""}`;
}
