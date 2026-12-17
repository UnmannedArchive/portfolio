import type { Metadata } from "next";
import Link from "next/link";
import { LiquidType } from "@/components/poster/LiquidType";
import { SiteNav } from "@/components/poster/SiteNav";
import { display } from "@/components/poster/fonts";
import s from "@/components/poster/site.module.css";
import { POSTER_INK } from "@/components/poster/theme";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className={`${display.variable} ${s.site}`}>
      <main id="main" tabIndex={-1} className={s.home}>
        <SiteNav />
        <h1 className={s.srOnly}>Page not found</h1>
        <LiquidType lines={["NOT HERE"]} fontFamily={display.style.fontFamily} weight={400} color={POSTER_INK} intro maxStretch={2.4} typeTop={0.12} typeHeight={0.62} className={s.homeType} />
        <div className={s.lost}>
          <p>There is no page at this address. It may have moved when I rebuilt the site.</p>
          <Link href="/#work" className={s.pill}>
            See my work
          </Link>
        </div>
      </main>
    </div>
  );
}
