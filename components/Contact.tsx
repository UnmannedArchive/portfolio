"use client";

import { motion } from "framer-motion";
import { contact } from "@/lib/contact";
import { resume } from "@/lib/resume";
import { ContactForm } from "./ContactForm";
import { MotionSection } from "./MotionSection";
import { SectionLabel } from "./SectionLabel";
import { sectionPad, scrollAnchor } from "@/lib/section-classes";

export function Contact() {
  return (
    <section
      id="contact"
      className={`section-streak relative z-10 ${sectionPad} ${scrollAnchor}`}
    >
      <div className="mx-auto max-w-6xl">
        <MotionSection>
          <SectionLabel>Contact</SectionLabel>
          <h2 className="mt-5 font-display text-3xl leading-snug sm:text-4xl">
            Get in touch
          </h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-neutral-600">
            Collaborations, introductions, or conversations related to Lattice,
            Mariner, Marshall Behavioral Lab, BlackGen, and 180 Degrees
            Consulting.
          </p>
        </MotionSection>

        <MotionSection delay={0.05} className="glass-card mt-8 rounded-lg p-6">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            What I&apos;m Looking For
          </p>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600">
            Mostly{" "}
            <strong className="font-medium text-neutral-800">
              co-founder and advisor
            </strong>{" "}
            conversations with people who know the pharma IP space, plus
            collaborations across investing, product, and data/ML work that
            touches finance. Still open to research and volunteer consulting
            through USC student organizations.
          </p>
        </MotionSection>

        <MotionSection delay={0.06} className="mt-12">
          <SectionLabel>Resume</SectionLabel>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-600">
            PDF — file size is approximate.
          </p>
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
            <motion.a
              href={resume.href}
              download={resume.fileName}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              className="glass-card flex flex-1 flex-col justify-center rounded-lg px-6 py-5 sm:min-w-[240px] sm:max-w-sm"
            >
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
                {resume.label}
              </span>
              <span className="mt-2 text-base font-medium text-neutral-700">
                Download PDF →
              </span>
              <span className="mt-1 font-mono text-[11px] text-neutral-400">
                {resume.sizeLabel}
              </span>
            </motion.a>
          </div>
        </MotionSection>

        <MotionSection delay={0.08}>
          <ContactForm />
        </MotionSection>

        <MotionSection
          delay={0.1}
          className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <motion.a
            href={`mailto:${contact.email}`}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className="group relative flex flex-col justify-center overflow-hidden rounded-lg p-[1px] bg-gradient-to-br from-black/20 via-black/5 to-transparent lg:col-span-2"
          >
            <div className="flex flex-1 flex-col justify-center rounded-lg border border-black/[0.08] bg-white px-6 py-5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
                Email
              </span>
              <span className="mt-2 text-sm font-medium text-neutral-900 sm:text-base">
                {contact.email}
              </span>
            </div>
          </motion.a>
          <motion.a
            href={`tel:${contact.phoneTel}`}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className="glass-card flex flex-col justify-center rounded-lg px-6 py-5"
          >
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
              Phone
            </span>
            <span className="mt-2 text-sm font-medium text-neutral-700 sm:text-base">
              {contact.phoneDisplay}
            </span>
          </motion.a>
          <motion.a
            href={contact.linkedInHref}
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className="glass-card flex flex-col justify-center rounded-lg px-6 py-5"
          >
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
              LinkedIn
            </span>
            <span className="mt-2 text-sm font-medium text-neutral-700 sm:text-base">
              Profile →
            </span>
          </motion.a>
          <motion.a
            href={contact.githubHref}
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className="glass-card flex flex-col justify-center rounded-lg px-6 py-5 sm:col-span-2 lg:col-span-4"
          >
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
              GitHub
            </span>
            <span className="mt-2 text-sm font-medium text-neutral-700 sm:text-base">
              {contact.githubHref.replace("https://", "")} →
            </span>
          </motion.a>
        </MotionSection>
      </div>
    </section>
  );
}
