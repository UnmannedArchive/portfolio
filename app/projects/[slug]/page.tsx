import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudy } from "@/components/poster/CaseStudy";
import { allProjects, getWork } from "@/lib/work";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return allProjects.filter((w) => w.blocks.length > 0).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const w = getWork((await params).slug);
  if (!w) return {};
  return {
    title: w.name,
    description: w.intro,
    alternates: { canonical: w.href },
    openGraph: { type: "article", url: w.href, title: `${w.name}, by Joseph Solomon`, description: `${w.line}.`, images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Joseph Solomon’s portfolio: five 3D products on a black turntable" }] },
  };
}

export default async function ProjectPage({ params }: Props) {
  const w = getWork((await params).slug);
  if (!w || w.blocks.length === 0) notFound();
  return <CaseStudy work={w} />;
}
