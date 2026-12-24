// The tasks that compare two strings.
import * as plain from "./plain.mjs";
import { CHECKED, LETTERS, once, PAIRS, pairsOf, SEED, seeded } from "./random-texts.mjs";

// Pairs of texts of one length: with nothing in common, or a few typing mistakes apart (one for every 16 letters).
export function lettersTask(length, kind) {
  const { pick, mistype } = seeded(SEED + length * 31 + kind.length);
  const text = () => Array.from({ length }, () => pick(LETTERS)).join("");
  const pairs = Array.from({ length: PAIRS }, () => {
    const one = text();
    return [one, kind === "random" ? text() : mistype(one, Math.max(1, length >> 4))];
  });
  return { name: `${length} characters, ${kind}`, length, kind, ...pairsOf("levenshtein", pairs) };
}

// Two texts one swap apart, every other one with a wrong letter as well. The unrestricted kind of swap has answers of its own.
export function swapPairsTask(length) {
  const { next, pick } = seeded(SEED + length);
  const pairs = Array.from({ length: PAIRS }, (_, i) => {
    const one = Array.from({ length }, () => pick(LETTERS)).join("");
    const at = 1 + Math.floor(next() * (length - 1));
    const swapped = one.slice(0, at - 1) + one[at] + one[at - 1] + one.slice(at + 1);
    const wrong = Math.floor(next() * length);
    return [one, i % 2 ? swapped.slice(0, wrong) + pick(LETTERS) + swapped.slice(wrong + 1) : swapped];
  });
  return {
    name: `the distance between two strings of ${length} characters, a swap as one edit`,
    length,
    ...pairsOf("osa", pairs),
    wantsFree: pairs.map(([one, other]) => plain.damerau(one, other)),
  };
}

export const TEXTS = ["words", "names", "sentences", "paragraphs"];

// In turn: mistyped, its words in another order, some of its words missing, and another text altogether.
export const textPairs = once((kind) => {
  const random = seeded(SEED + kind.length * 5);
  const { next, mistype, word, name } = random;
  const sentence = () =>
    Array.from({ length: 8 + Math.floor(next() * 7) }, () => word(1 + Math.floor(next() * 3))).join(" ");
  const make = {
    words: () => word(2 + Math.floor(next() * 2)),
    names: name,
    sentences: sentence,
    paragraphs: () => Array.from({ length: 5 }, sentence).join(" "),
  }[kind];
  return Array.from({ length: PAIRS }, (_, i) => {
    const one = make();
    const parts = one.split(" ");
    if (i % 4 === 3) return [one, make()];
    if (i % 4 === 1 && parts.length > 1) return [one, mistype([...parts.slice(1), parts[0]].join(" "), 1)];
    if (i % 4 === 2 && parts.length > 2) return [one, parts.filter((_part, at) => at % 3 !== 1).join(" ")];
    return [one, mistype(one, Math.max(1, Math.round(one.length / 12)))];
  });
});

export const MEASURES = ["levenshtein", "osa", "damerau", "indel", "lcs", "hamming", "jaro", "jaroWinkler"];
export const RATIOS = [
  "ratio",
  "partialRatio",
  "tokenSortRatio",
  "tokenSetRatio",
  "tokenRatio",
  "partialTokenSortRatio",
  "partialTokenSetRatio",
  "partialTokenRatio",
  "weightedRatio",
  "quickRatio",
];
export const EXTRA = [
  "commonSubstring",
  "ratcliffObershelp",
  "smithWaterman",
  "needlemanWunsch",
  "gotoh",
  "dice",
  "dicePairs",
  "jaccard",
  "jaccardPairs",
  "cosine",
  "cosinePairs",
  "overlap",
  "tversky",
  "bagDistance",
  "mongeElkan",
  "matchRating",
  "commonPrefix",
  "commonSuffix",
  "lengthSimilarity",
  "sift4",
];

export function measureTask(measure, kind) {
  // Hamming only compares texts of one length, so the other text is cut or filled up to fit.
  const pairs =
    measure === "hamming"
      ? textPairs(kind).map(([one, other]) => [one, other.slice(0, one.length).padEnd(one.length, "x")])
      : textPairs(kind);
  const task = { name: `${measure}, ${kind}`, kind, does: "pairs", measure, calls: pairs.length, pairs };
  // The plain calculation is slow on paragraphs, so the first hundred results are checked, the same ones for everyone.
  return {
    ...task,
    wants: pairs
      .slice(0, kind === "paragraphs" ? CHECKED : undefined)
      .map(([one, other]) => plain[measure](one, other)),
  };
}

export const editsTask = (form, kind) => ({
  does: "editSteps",
  name: `${form}, ${kind}`,
  form,
  kind,
  pairs: textPairs(kind),
  wants: textPairs(kind).map(([one, other]) => plain.levenshtein(one, other)),
});
