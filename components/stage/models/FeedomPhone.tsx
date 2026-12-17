"use client";

import { FEEDOM_TILES, Phone } from "./Phone";

const SCREENS = ["/work/feedom-home.jpg", "/work/feedom-preview.jpg", "/work/feedom-active.jpg"];

export default function FeedomPhone({ index }: { index: number }) {
  return <Phone screens={SCREENS} index={index} lifts={FEEDOM_TILES} lifted={0.8} />;
}
