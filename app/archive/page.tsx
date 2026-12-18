import type { Metadata } from "next";
import { PosterArchive } from "@/components/poster/PosterArchive";

export const metadata: Metadata = {
  title: "Archive",
  description: "Everything Joseph Solomon has built, and what he is working on now.",
  alternates: { canonical: "/archive" },
};

export default function Archive() {
  return <PosterArchive />;
}
