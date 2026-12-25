declare module "*/compare/places.mjs" {
  type Point = { x: number; y: number; wide: number; cost: number; time: number };
  type Edges = { left: number; right: number; top: number; bottom: number };
  export const front: <T extends Pick<Point, "cost" | "time">>(points: T[]) => T[];
  export const field: (
    list: { size: number; looked: number; compared: number },
    width: number,
    height: number,
  ) => {
    rows: string;
    looked: string;
    compared: string;
    cell: number;
    dot: number;
    ring: number;
    height: number;
    larger: boolean;
  };
  export const placed: <T extends Pick<Point, "x" | "y" | "wide">>(
    points: T[],
    edges: Edges,
    high: number,
  ) => (T & { at: number; line: number })[];
}
declare module "*/compare/figures.mjs" {
  type Found = { kind: "faster" | "slower" | "same"; by: number };
  type Say = (en: string, ja: string) => string;
  export const SAME: number;
  export const spaced: (text: string) => string;
  export const figure: (value: number) => string;
  export const compare: (ours: number, theirs: number) => Found;
  export const factor: (found: Found, t: Say) => string;
  export const said: (one: Found & { title: string; label: string; other: string }, t: Say) => string;
  export const pileOf: (ratio: number) => number;
  export const counted: (counts: Partial<Record<Found["kind"], number>>, t: Say) => string;
}
declare module "*/scripts/figures/drawing.mjs" {
  export const COLOURS: Record<"light" | "dark", Record<string, string>>;
  export const colours: (set: Record<string, string>) => string;
  export const EDGE: number;
  export const SHAPES: string;
}
