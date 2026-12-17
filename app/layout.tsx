import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const sans = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Joseph Solomon, product designer and builder", template: "%s | Joseph Solomon" },
  description:
    "I design products and build them. Five case studies: a sleep wearable, a classroom field trip in mixed reality, a sign language recognizer, a feed app and a compost venture. USC Iovine and Young Academy, graduating May 2027.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Joseph Solomon",
    title: "Joseph Solomon",
    description: "I design products and build them.",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ff3d00" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body
        className={`${sans.variable} min-h-dvh bg-[#ff3d00] font-sans text-[#121212] antialiased`}
      >
        {children}
        <Analytics />
      </body>
    </html>
  );
}
