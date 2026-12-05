"use client";

import { usePathname } from "next/navigation";
import { ChromeCursor } from "@/components/ChromeCursor";

/** The silver cursor belongs to the case-study pages; the palace uses the normal pointer. */
export function ChromeCursorGate() {
  return usePathname() === "/" ? null : <ChromeCursor />;
}
