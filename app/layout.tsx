import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Instrument_Serif, Cormorant_Garamond } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SITE_URL } from "@/lib/site";
import { ChromeCursorGate } from "@/components/palace/ChromeCursorGate";
import "./globals.css";

const sans = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});
const mono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});
const palace = Cormorant_Garamond({
  variable: "--font-palace",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});
const serif = Instrument_Serif({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Joseph Solomon · The Solomon Collection",
  description:
    "USC Iovine and Young Academy (M.S. Integrated Design, Business and Technology) and Marshall (B.S. Business Administration). Product strategy, market sizing and AI work across Mariner, Marshall Behavioral Lab, BlackGen and USC coursework.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Joseph Solomon",
    title: "Joseph Solomon",
    description:
      "Product strategy, finance and AI work across Mariner, Marshall Behavioral Lab, BlackGen and USC coursework.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body
        className={`${sans.variable} ${mono.variable} ${serif.variable} ${palace.variable} min-h-dvh bg-chrome-void font-sans antialiased text-neutral-900`}
      >
        <ChromeCursorGate />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
