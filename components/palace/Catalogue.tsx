"use client";

import { motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { contact } from "@/lib/contact";
import { photos } from "@/lib/palace/photos";
import { roomOrder, rooms, type RoomId } from "@/lib/palace/rooms";
import { resume } from "@/lib/resume";

export function Catalogue({
  section,
  onClose,
  onVisit,
}: {
  section: "top" | "contact" | "credits";
  onClose: () => void;
  onVisit: (room: RoomId, exhibit?: string) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  // Focus the catalogue on open, keep Tab inside it, hand focus back on close.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus({ preventScroll: true });
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !scroller.current) return;
      const f = scroller.current.querySelectorAll<HTMLElement>("a[href], button");
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trap);
    return () => {
      document.removeEventListener("keydown", trap);
      opener?.focus?.({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    if (section === "top") return;
    scroller.current?.querySelector(`#cat-${section}`)?.scrollIntoView({ block: "start" });
  }, [section]);

  return (
    <motion.div
      role="dialog"
      aria-label="Catalogue"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-50 bg-[#0b0906]/70 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        ref={scroller}
        onClick={(e) => e.stopPropagation()}
        className="palace-label mx-auto h-full max-w-3xl overflow-y-auto px-6 pb-24 pt-6 text-[#2a2118] sm:px-12"
      >
        <div className="sticky top-0 z-10 -mx-6 flex items-center justify-between bg-[inherit] px-6 py-3 sm:-mx-12 sm:px-12">
          <p className="font-sans text-[11px] uppercase tracking-[0.3em] text-[#8a6420]">Catalogue</p>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label="Close the catalogue"
            className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h1 className="mt-6 font-palace text-5xl font-semibold leading-none">The Solomon Collection</h1>
        <p className="mt-4 max-w-xl font-palace text-lg leading-relaxed text-[#2a2118]/80">
          Everything in the palace, as a plain list. Click a title to walk straight to it.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <a
            href={resume.href}
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-[#2a2118] px-5 py-2.5 font-sans text-sm font-medium text-[#f6efe0] hover:bg-[#4a3a28]"
          >
            Download résumé (PDF)
          </a>
          <a
            href="#cat-contact"
            onClick={(e) => {
              e.preventDefault();
              scroller.current?.querySelector("#cat-contact")?.scrollIntoView({ behavior: "smooth" });
            }}
            className="rounded-full border border-[#2a2118]/25 px-5 py-2.5 font-sans text-sm font-medium hover:border-[#2a2118]/60"
          >
            Contact
          </a>
        </div>

        {roomOrder.map((id) => {
          const r = rooms[id];
          return (
            <section key={id} className="mt-12">
              <button
                type="button"
                onClick={() => onVisit(id)}
                className="text-left font-palace text-[28px] font-semibold hover:text-[#8a6420]"
              >
                {r.name}
              </button>
              <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-[#8a6420]">{r.caption}</p>
              {r.exhibits.length > 0 && (
                <ul className="mt-4 divide-y divide-[#2a2118]/10 border-y border-[#2a2118]/10">
                  {r.exhibits.map((ex) => (
                    <li key={ex.id} className="py-4">
                      <button
                        type="button"
                        onClick={() => onVisit(id, ex.id)}
                        className="text-left font-palace text-xl font-semibold hover:text-[#8a6420]"
                      >
                        {ex.title}
                      </button>
                      <p className="mt-0.5 font-sans text-[11px] uppercase tracking-[0.16em] text-[#2a2118]/55">{ex.context}</p>
                      <p className="mt-2 line-clamp-2 font-palace text-[16px] leading-snug text-[#2a2118]/80">{ex.what}</p>
                      {ex.links.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                          {ex.links.map((l) => (
                            <a
                              key={l.href}
                              href={l.href}
                              target={/^https?:/.test(l.href) || l.href.endsWith(".pdf") ? "_blank" : undefined}
                              rel="noreferrer"
                              className="font-sans text-[13px] font-medium text-[#8a6420] underline-offset-4 hover:underline"
                            >
                              {l.label} ↗
                            </a>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}

        <section id="cat-contact" className="mt-16 scroll-mt-16">
          <h2 className="font-palace text-[28px] font-semibold">Contact</h2>
          <p className="mt-2 font-palace text-lg text-[#2a2118]/80">
            Internships, full time roles, collaborations, or a conversation about any of the work here.
          </p>
          <ul className="mt-4 space-y-2 font-sans text-[15px]">
            <li>
              <a className="font-medium text-[#8a6420] hover:underline" href={`mailto:${contact.email}`}>
                {contact.email}
              </a>
            </li>
            <li>
              <a className="font-medium text-[#8a6420] hover:underline" href={contact.linkedInHref} target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            </li>
            <li>
              <a className="font-medium text-[#8a6420] hover:underline" href={contact.githubHref} target="_blank" rel="noreferrer">
                GitHub
              </a>
            </li>
          </ul>
        </section>

        <section id="cat-credits" className="mt-16 scroll-mt-16">
          <h2 className="font-palace text-[28px] font-semibold">Photo credits</h2>
          <p className="mt-2 font-sans text-[13px] leading-relaxed text-[#2a2118]/70">
            The rooms are real photographs of the Louvre Palace in Paris, used under their free licenses via
            Wikimedia Commons. This site is not affiliated with the Musée du Louvre.
          </p>
          <ul className="mt-4 space-y-2 font-sans text-[13px] text-[#2a2118]/80">
            {roomOrder.map((id) => {
              const p = photos[id];
              return (
                <li key={id}>
                  <span className="font-medium">{rooms[id].name}</span>:{" "}
                  <a href={p.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-[#8a6420]">
                    “{p.title}”
                  </a>{" "}
                  by {p.author}, {p.license}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </motion.div>
  );
}
