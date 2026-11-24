"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { contact } from "@/lib/contact";
import { ResumePdfLink } from "@/components/ResumePdfLink";

const links = [
  { href: "#about", label: "About" },
  { href: "#education", label: "Education" },
  { href: "#organizations", label: "Orgs" },
  { href: "#projects", label: "Projects" },
  { href: "#coursework", label: "Coursework" },
  { href: "#strategy", label: "Strategy" },
  { href: "#experience", label: "Experience" },
  { href: "#leadership", label: "Leadership" },
  { href: "#skills", label: "Skills" },
  { href: "#contact", label: "Contact" },
];

function NavLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      className="nav-link relative px-0.5 py-1 text-[13px] font-medium text-neutral-600 transition-colors hover:text-neutral-900"
    >
      {children}
    </a>
  );
}

export function Navigation() {
  const [open, setOpen] = useState(false);

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      // A fixed header re-samples its backdrop on every scroll frame, so the
      // blur radius is kept small and the fill does more of the work.
      className="fixed left-0 right-0 top-0 z-50 border-b border-black/[0.08] bg-[#e9ecf0]/80 backdrop-blur-md"
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <a
          href="#top"
          className="font-display text-lg tracking-wide text-neutral-900 transition-opacity hover:opacity-70"
        >
          JS
        </a>

        <ul className="hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <NavLink href={l.href}>{l.label}</NavLink>
            </li>
          ))}
          <li>
            <a
              href={contact.githubHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-0.5 py-1 text-[13px] font-medium text-neutral-600 transition-colors hover:text-neutral-900"
            >
              GitHub
            </a>
          </li>
          <li>
            <ResumePdfLink className="ml-2 inline-flex items-center rounded-full border border-black/15 px-4 py-1.5 text-xs font-medium tracking-wide text-neutral-600 transition-all hover:border-black/15 hover:text-neutral-900 hover:shadow-[0_0_20px_-6px_rgba(255,255,255,0.15)]">
              Resume
            </ResumePdfLink>
          </li>
        </ul>

        <button
          type="button"
          className="flex h-9 w-9 flex-col items-center justify-center gap-1.5 md:hidden"
          aria-expanded={open}
          aria-label="Open menu"
          onClick={() => setOpen((v) => !v)}
        >
          <motion.span
            animate={open ? { rotate: 45, y: 4 } : { rotate: 0, y: 0 }}
            className="block h-px w-5 bg-neutral-400"
          />
          <motion.span
            animate={open ? { opacity: 0 } : { opacity: 1 }}
            className="block h-px w-5 bg-neutral-400"
          />
          <motion.span
            animate={open ? { rotate: -45, y: -4 } : { rotate: 0, y: 0 }}
            className="block h-px w-5 bg-neutral-400"
          />
        </button>
      </nav>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-black/[0.08] bg-[#e9ecf0] md:hidden"
          >
            <ul className="flex flex-col gap-0.5 px-4 py-4">
              {links.map((l, i) => (
                <motion.li
                  key={l.href}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * i, duration: 0.3 }}
                >
                  <a
                    href={l.href}
                    className="block py-2.5 text-sm font-medium text-neutral-600 transition-colors hover:text-neutral-900"
                    onClick={() => setOpen(false)}
                  >
                    {l.label}
                  </a>
                </motion.li>
              ))}
              <motion.li
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.04 * links.length, duration: 0.3 }}
              >
                <a
                  href={contact.githubHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block py-2.5 text-sm font-medium text-neutral-600"
                  onClick={() => setOpen(false)}
                >
                  GitHub
                </a>
              </motion.li>
              <motion.li
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  delay: 0.04 * (links.length + 1),
                  duration: 0.3,
                }}
              >
                <ResumePdfLink
                  className="block py-2.5 text-sm font-medium text-neutral-600"
                  onNavigate={() => setOpen(false)}
                >
                  Resume
                </ResumePdfLink>
              </motion.li>
            </ul>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.header>
  );
}
