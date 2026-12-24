// Every benchmark test: what is asked, and which packages can answer it.

export const OURS = "ludishtein-match";
const FASTEST = "fastest-levenshtein";
const JS = "js-levenshtein";
const LEVEN = "leven";
const LEVENJS = "levenjs";
const UKKONEN = "ukkonen";
const RAPIDFUZZ = "rapidfuzz-js";
const RUST = "string-metrics-wasm (Rust)";
const SYMSPELL = "mnemonist (SymSpell)";
const PASSJOIN = "mnemonist (Pass-Join)";

export type List = "english" | "japanese" | "madeUp" | "dictionary";
export type Measure =
  | "levenshtein"
  | "swaps"
  | "damerau"
  | "indel"
  | "lcs"
  | "hamming"
  | "jaro"
  | "jaroWinkler"
  | "operations"
  | "ratio"
  | "partial"
  | "tokenSort"
  | "tokenSet"
  | "weighted";
/** `near` texts are a few edits apart, `far` ones have nothing to do with each other, and `mixed` ones are half and half. */
export type Texts =
  | { of: "words" | "japanese" | "sentences" | "paragraphs" }
  | { of: "letters"; length: number }
  | { of: "long"; length: number; apart: "near" | "far"; edits?: number };

export type Job =
  | { does: "closest"; list: List; limit: number }
  | { does: "duplicates"; list: List; count: number; limit: number }
  | { does: "pairs"; measure: Measure; texts: Texts; limit?: number }
  | { does: "everyDistance"; count: number };

export type Group = "lists" | "strings" | "scores" | "theirs";
export type Test = {
  id: string;
  group: Group;
  row: string;
  column: string;
  values?: Record<string, number>;
  job: Job;
  by: string[];
};

const DISTANCES = [OURS, FASTEST, JS, LEVEN, LEVENJS, UKKONEN, RAPIDFUZZ, RUST];
const SEARCHES = [OURS, FASTEST, JS, LEVEN, RAPIDFUZZ, RUST, SYMSPELL, PASSJOIN];
const BY: Record<Measure, string[]> = {
  levenshtein: DISTANCES,
  swaps: [OURS, RAPIDFUZZ, RUST],
  damerau: [OURS, RAPIDFUZZ, RUST],
  indel: [OURS, RAPIDFUZZ, RUST],
  lcs: [OURS, RAPIDFUZZ, RUST],
  hamming: [OURS, RAPIDFUZZ],
  jaro: [OURS, RAPIDFUZZ, RUST],
  jaroWinkler: [OURS, RAPIDFUZZ, RUST],
  operations: [OURS, RAPIDFUZZ],
  ratio: [OURS, RAPIDFUZZ, RUST],
  // The Rust package gives other answers for these two, so it is another test.
  partial: [OURS, RAPIDFUZZ],
  tokenSet: [OURS, RAPIDFUZZ],
  tokenSort: [OURS, RAPIDFUZZ, RUST],
  weighted: [OURS, RAPIDFUZZ],
};

const TESTS: Test[] = [];
const add = (group: Group, row: string, column: string, job: Job, by: string[], values?: Record<string, number>) =>
  TESTS.push({
    id: [group, row, column, ...Object.values(values ?? {})].join("-"),
    group,
    row,
    column,
    values,
    job,
    by,
  });

for (const list of ["english", "japanese", "madeUp"] as const)
  for (const n of [1, 2]) add("lists", list, "edits", { does: "closest", list, limit: n }, SEARCHES, { n });
// SymSpell's index of this list takes hundreds of megabytes with one edit, and stops with an error with two.
for (const n of [1, 2])
  add(
    "lists",
    "dictionary",
    "edits",
    { does: "closest", list: "dictionary", limit: n },
    SEARCHES.filter((name) => name !== SYMSPELL),
    { n },
  );
for (const [list, row] of [
  ["english", "englishTwice"],
  ["japanese", "japaneseTwice"],
] as const) {
  for (const n of [1, 2])
    add("lists", row, "edits", { does: "duplicates", list, count: 2000, limit: n }, SEARCHES, { n });
}
for (const measure of [
  "levenshtein",
  "swaps",
  "damerau",
  "indel",
  "lcs",
  "hamming",
  "jaro",
  "jaroWinkler",
  "operations",
] as const) {
  for (const of of ["words", "sentences", "japanese"] as const)
    add("strings", measure, of, { does: "pairs", measure, texts: { of } }, BY[measure]);
}
for (const measure of ["ratio", "partial", "tokenSort", "tokenSet", "weighted"] as const) {
  for (const of of ["words", "sentences", "paragraphs"] as const)
    add("scores", measure, of, { does: "pairs", measure, texts: { of } }, BY[measure]);
}
for (const n of [4, 8, 16, 32, 64, 128, 256, 512, 1024])
  add(
    "theirs",
    "fastest",
    "letters",
    { does: "pairs", measure: "levenshtein", texts: { of: "letters", length: n } },
    DISTANCES,
    { n },
  );
for (const of of ["words", "sentences", "paragraphs"] as const)
  add("theirs", "js", of, { does: "pairs", measure: "levenshtein", texts: { of } }, DISTANCES);
const long = (column: string, apart: "near" | "far", edits: number | undefined, limit?: number) =>
  add(
    "theirs",
    "levenjs",
    column,
    { does: "pairs", measure: "levenshtein", texts: { of: "long", length: 900, apart, edits }, limit },
    DISTANCES,
    limit === undefined ? undefined : { n: limit },
  );
long("near", "near", 15);
long("nearLimit", "near", 5, 3);
long("nearLimit", "near", 15, 20);
long("far", "far", undefined);
long("farLimit", "far", undefined, 40);
add("theirs", "rapidfuzz", "strings", { does: "everyDistance", count: 100_000 }, DISTANCES, { n: 100_000 });

export { TESTS };
export const GROUPS: Group[] = ["lists", "strings", "scores", "theirs"];
