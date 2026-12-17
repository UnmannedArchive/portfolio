import type { Metadata } from "next";
import { PosterAbout } from "@/components/poster/PosterAbout";

export const metadata: Metadata = {
  title: "About",
  description: "Where I have worked, what I study at USC, awards, and the classwork behind my projects.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return <PosterAbout />;
}
