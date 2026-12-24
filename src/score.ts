// What a scorer has to be, and what it has to give.

/** Gives two texts a number, the higher the more alike they are.
 *
 * @example
 * ```ts
 * import { hammingDistance, ranker, type Scorer } from "@johnmorrisdotca/ludishtein-match";
 *
 * const samePlaces: Scorer = (first, second) => -hammingDistance(first, second);
 * console.log(ranker(["V8W 1P6", "V5K 0A1"], { score: samePlaces })("V8V 1P6"));
 * // { word: 'V8W 1P6', index: 0, score: -1 }
 * ```
 */
export type Scorer = (first: string, second: string) => number;

/**
 * The functions that are lower for more similar texts. Each adds itself, so that a bundle has no more of them than are
 * used.
 */
export const DISTANCES = new Set<unknown>();

/**
 * Throws unless the value is a function that can be a scorer. As one, a distance would put the least similar text
 * first.
 */
export function checkScorer(score: unknown): asserts score is Scorer {
  if (typeof score !== "function") throw new TypeError("score must be a function");
  if (DISTANCES.has(score))
    throw new TypeError("a distance is lower for more similar strings: use similarity, or matcher");
}

/** What a scorer gave, once it is certain to be a number. A scorer without a `return` gives `undefined`. */
export function scoreFrom(score: unknown): number {
  if (typeof score !== "number" || Number.isNaN(score))
    throw new TypeError(`the score must be a number, not ${typeof score === "string" ? "a string" : String(score)}`);
  return score;
}
