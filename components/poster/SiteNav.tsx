"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { contact } from "@/lib/contact";
import { resume } from "@/lib/resume";
import s from "./site.module.css";

/** The ring-and-arc mark leads home; everything else a visitor needs is one tap away. */
export function SiteNav() {
  const path = usePathname();
  return (
    <header className={s.nav}>
      <a href="#main" className={s.skip}>
        Skip to content
      </a>
      <Link href="/" className={s.mark} aria-label="Joseph Solomon, home">
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="3.4" />
          <path d="M27.8 20 A7.8 7.8 0 1 1 14.5 14.5" fill="none" stroke="currentColor" strokeWidth="3.4" />
        </svg>
      </Link>
      <nav aria-label="Main" className={s.navLinks}>
        <Link href="/#work">Work</Link>
        <Link href="/about" aria-current={path === "/about" ? "page" : undefined}>
          About
        </Link>
        <Link href="/archive" aria-current={path === "/archive" ? "page" : undefined}>
          Archive
        </Link>
        <a href={resume.href}>Resume</a>
        <a href={`mailto:${contact.email.toLowerCase()}`}>Email</a>
      </nav>
    </header>
  );
}
