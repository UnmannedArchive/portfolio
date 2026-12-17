import { contact } from "@/lib/contact";
import { resume } from "@/lib/resume";
import s from "./site.module.css";

export function SiteFooter() {
  const email = contact.email.toLowerCase();
  return (
    <footer className={s.footer}>
      <p className={s.footLead}>I graduate in May 2027 and I&rsquo;m looking for a full-time role in product.</p>
      <a href={`mailto:${email}`} className={s.footMail}>
        {email}
      </a>
      <p className={s.footLinks}>
        <a href={contact.linkedInHref}>LinkedIn</a>
        <a href={contact.githubHref}>GitHub</a>
        <a href={resume.href}>Resume (PDF)</a>
        <span>Los Angeles, California</span>
      </p>
    </footer>
  );
}
