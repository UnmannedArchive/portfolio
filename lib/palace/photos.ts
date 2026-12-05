import type { RoomId } from "./types";

export type Photo = {
  src: string;
  w: number;
  h: number;
  title: string;
  author: string;
  license: string;
  url: string;
};

const commons = (file: string) =>
  `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, "_"))}`;

export const photos: Record<RoomId, Photo> = {
  courtyard: {
    src: "/palace/courtyard.jpg",
    w: 2800,
    h: 1242,
    title: "Cour Carrée, Louvre Museum, 2 April 2009",
    author: "Benh LIEU SONG",
    license: "CC BY-SA 3.0",
    url: commons("Cour Carrée, Louvre Museum, 2 April 2009.jpg"),
  },
  "grande-galerie": {
    src: "/palace/grande-galerie.jpg",
    w: 2400,
    h: 1600,
    title: "Grande Galerie du Louvre",
    author: "KimonBerlin",
    license: "CC BY-SA 2.0",
    url: commons("Grande Galerie du Louvre (16104912397).jpg"),
  },
  apollon: {
    src: "/palace/apollon.jpg",
    w: 2000,
    h: 1466,
    title: "Galerie d'Apollon (Louvre)",
    author: "Wilfredo Rodríguez",
    license: "CC0",
    url: commons("Galerie d'Apollon (Louvre).jpg"),
  },
  napoleon: {
    src: "/palace/napoleon.jpg",
    w: 2000,
    h: 1333,
    title: "Napoleon III Apartments",
    author: "Bradley Weber",
    license: "CC BY 2.0",
    url: commons("Napoleon III Apartments (44883695984).jpg"),
  },
  caryatides: {
    src: "/palace/caryatides.jpg",
    w: 2400,
    h: 1598,
    title: "Salle des Caryatides",
    author: "Fred Romero",
    license: "CC BY 2.0",
    url: commons("Salle des Caryatides (30626929053).jpg"),
  },
  marly: {
    src: "/palace/marly.jpg",
    w: 2800,
    h: 1444,
    title: "Cour Marly, Musée du Louvre",
    author: "Wilfredo Rodríguez",
    license: "CC0",
    url: commons("Cour Marly, Musée du Louvre from Paris.jpg"),
  },
  victory: {
    src: "/palace/victory.jpg",
    w: 2400,
    h: 1600,
    title: "Nike of Samothrace, Louvre",
    author: "Wilfredo Rodríguez",
    license: "CC0",
    url: commons("Nike of Samothrace, Louvre.jpg"),
  },
};
