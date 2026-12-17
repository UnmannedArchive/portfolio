import { League_Gothic } from "next/font/google";

/** Free stand-in for the ultra-condensed display face on the reference site. */
export const display = League_Gothic({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-poster",
  display: "block",
});
