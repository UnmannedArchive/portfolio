"use client";

import { usePathname } from "next/navigation";
import { ChromeCursor } from "@/components/ChromeCursor";

/** The silver cursor belongs to the case-study pages; the poster pages use the normal pointer. */
export function ChromeCursorGate() {
  const path = usePathname();
  return path === "/" || path === "/about" ? null : <ChromeCursor />;
}
