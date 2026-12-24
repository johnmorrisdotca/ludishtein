// The data of a graph, as scripts/site-graphs writes it: one file for each graph and language.
export type Sign = "ours" | "rapidfuzz" | "one-at-a-time" | "all-cores" | "other" | "square" | "slower";
type Heading = { title: string; about: string[]; notes?: string[]; source: string; provisional: boolean };

export type Package = {
  name: string;
  version: string;
  language: string;
  sign: Sign;
  /** One for each test, or null where the package has none. */
  values: (number | null)[];
  /** The tests in which some of its results were different. */
  wrong?: number[];
  /** Milliseconds to prepare the list, for each test. */
  prepare?: (number | null)[];
  rank?: string;
  shown?: string;
  note?: string;
};
export type Test = { label: string; group: number; finding: string; x?: number; at?: string };
/** The same tests for many packages. */
export type Tests = Heading & {
  kind: "tests";
  unit: string;
  symbol: string;
  higher?: boolean;
  /** Not a time, so no package is faster than another. */
  amount?: boolean;
  /** A value to compare with, across every test. */
  line?: { value: number; label: string };
  /** The package that is highlighted at first. */
  follow?: string;
  /** What the note beside each package says. */
  noted?: string;
  across?: { label: string; log: boolean };
  groups: { name: string; finding: string }[];
  tests: Test[];
  /** The group that is shown first. */
  first?: number;
  packages: Package[];
  failed: { test: number; name: string; why: string }[];
};
/** One or two values for each row, in groups. */
export type Rows = Heading & {
  kind: "rows";
  finding: string;
  unit: string;
  log?: boolean;
  most?: number;
  series: { name: string; sign: Sign }[];
  groups: string[];
  rows: { group: number; label: string; values: number[]; shown: string[]; beside?: string }[];
};
/** A table with a mark or a colour in each cell. */
export type Grid = Heading & {
  kind: "grid";
  finding: string;
  corner: string;
  columns: { label: string; name: string; upright?: boolean; sign?: Sign }[];
  marks?: { text: string; name: string }[];
  rows: {
    label: string;
    number?: number;
    ours?: boolean;
    cells: { text: string; about?: string; shade?: number; few?: boolean }[];
  }[];
};
/** Every test as a dot, by how many times faster ours is than a chosen other. */
export type Every = Heading & {
  kind: "every";
  kinds: string[];
  /** Whom ours is compared with: the fastest of these packages. */
  rivals: { name: string; of: number[] }[];
  packages: { name: string; sign: Sign }[];
  benchmarks: { name: string; kind: number; symbol: string }[];
  /** `others` are the packages whose answers were all right, the fastest first, each with its time. */
  tests: { of: number; label: string; ours: number; others: [name: number, time: number][] }[];
};
/** Tests that were run on one core and on all of them. */
export type Cores = Heading & {
  kind: "cores";
  cores: number;
  /** The group that is shown first. */
  first: number;
  packages: { name: string; sign: Sign }[];
  groups: {
    name: string;
    finding: string;
    /** What the results on the right compare. */
    column: string;
    symbol: string;
    note: string;
    /** Each time is that of a package, or null where the package was not in the test. */
    rows: {
      label: string;
      one: (number | null)[];
      all: (number | null)[];
      beside: string;
      ratio: number;
      slower: boolean;
    }[];
  }[];
};
/** The time of one lookup against what it costs, in several views. */
export type Cost = Heading & {
  kind: "cost";
  /** The view that is shown first. */
  first: number;
  packages: { name: string; version: string; language: string; sign: Sign }[];
  /** For each package, or null where only its cost is known. */
  times: (number | null)[];
  views: {
    name: string;
    finding: string;
    axis: string;
    symbol: string;
    /** The place of the packages that cost nothing here. */
    none?: string;
    note: string;
    /** Which column the graph shows. The table has them all. */
    drawn: number;
    columns: { label: string; values: (number | null)[] }[];
  }[];
};
/** How many words of a list one lookup looks at, and how many it compares. */
export type Work = Heading & {
  kind: "work";
  /** The lists that the graph shows, each with its row in the table. The counts are whole words. */
  views: {
    name: string;
    at: number;
    size: number;
    looked: number;
    compared: number;
    finding: string;
    notes: string[];
  }[];
  rows: { label: string; limit: number | null; size: number; looked: number; compared: number }[];
};
export type Data = Tests | Rows | Grid | Every | Cores | Cost | Work;
