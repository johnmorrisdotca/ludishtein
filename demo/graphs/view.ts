// What every view of a graph is given: the choices that were made, and what a click or the pointer does.
import type { Tip } from "./parts.js";

export type State = {
  /** Which group of tests, and which test of it if one is open. */
  group: number;
  test?: number;
  view: "graph" | "numbers";
  /** Bars from zero, although the values are far apart. */
  linear: boolean;
  /** The package that is highlighted. */
  follow: string;
  /** The column that the numbers were sorted by. */
  sort?: { at: number; up: boolean };
};
export type View = {
  state: State;
  tip: Tip;
  /** Changes a choice and draws the graph again. */
  change: (to: Partial<State>) => void;
};
/** What a kind of graph puts in its figure. */
export type Drawing = {
  finding: string;
  /** Rows of choices over the one for graph or numbers, and choices beside that one. */
  above: HTMLElement[];
  beside: HTMLElement[];
  graph: () => Element[];
  notes: string[];
  /** The tests that are shown, for the table of numbers. */
  shown?: number[];
  /** That table, of a graph that is not of tests and packages. */
  table?: () => Table;
};
export type Cell = { words: string; value?: string | number; slower?: boolean };
export type Table = { heads: string[]; rows: { cells: Cell[]; ours?: boolean; lit?: boolean }[] };
