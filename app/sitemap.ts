import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { allProjects } from "@/lib/work";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/about", "/archive", ...allProjects.map((w) => w.href)].map((path) => ({ url: `${SITE_URL}${path}` }));
}
