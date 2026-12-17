import type { NextConfig } from "next";
import { SITE_URL } from "./lib/site";

/**
 * Vercel gives every deploy an immutable `*.vercel.app` hash URL that serves
 * that exact build forever. Those get bookmarked and then quietly hand people a
 * months-old copy of the site, so send every *.vercel.app host to the canonical
 * domain instead.
 *
 * Production only: preview deploys are also *.vercel.app, and redirecting those
 * would make every preview useless. VERCEL_ENV is "preview" during those
 * builds, so the rule is simply never compiled in.
 */
const isProduction = process.env.VERCEL_ENV === "production";

const nextConfig: NextConfig = {
  async redirects() {
    const moved = [
      { source: "/projects/entering-the-forest-2", destination: "/projects/classport", permanent: true },
      { source: "/projects/reharvest", destination: "/reharvest", permanent: true },
    ];
    if (!isProduction) return moved;

    return [
      ...moved,
      {
        source: "/:path*",
        has: [{ type: "host", value: ".*\\.vercel\\.app" }],
        destination: `${SITE_URL}/:path*`,
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
