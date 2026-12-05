export type RoomId =
  | "courtyard"
  | "grande-galerie"
  | "apollon"
  | "napoleon"
  | "caryatides"
  | "marly"
  | "victory";

export type Pt = { x: number; y: number };
/** Corners in percent of the photo: top-left, top-right, bottom-right, bottom-left. */
export type Quad = [Pt, Pt, Pt, Pt];
