import { checkNumber, checkTexts } from "./checks.js";
import { count, firstSquare, firstTotal, product, secondSquare, secondTotal, shared } from "./grams.js";

/** What two texts are cut into before they are counted.
 *
 * @example
 * ```ts
 * import { dice, type GramOptions } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * const pairs: GramOptions = { size: 2 };
 * console.log(dice("night", "nacht"), dice("night", "nacht", pairs));
 * // 0.6 0.25
 * ```
 */
export interface GramOptions {
  /**
   * How many letters go together, each group starting one letter after the one before: "maple" in twos is ma, ap, pl,
   * le. 1 when left out, which is each letter by itself.
   */
  size?: number;
}

// Counts both texts. False when one of them has nothing to count, and then only the same text twice is alike.
function counted(
  first: string,
  second: string,
  options: GramOptions | undefined,
  name: string,
  squares = false,
): boolean {
  checkTexts(first, second, name);
  const size = options?.size ?? 1;
  checkNumber(size, "size");
  if (!(Number.isInteger(size) && size >= 1)) throw new RangeError("size must be a whole number, 1 or more");
  return count(first, second, size, squares);
}

/**
 * The Sorensen-Dice likeness: twice the letters that two texts share over the letters of both. Their order makes no
 * difference, and a letter that comes twice in both counts twice.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @param options Whether to count groups of letters. In twos, `{ size: 2 }`, is the usual way to compare names and
 * titles.
 * @returns 1 for the same letters, 0 for none in common. A text too short for one group is like nothing but itself.
 * @throws {TypeError} When either is not a string, or `size` is not a number.
 * @throws {RangeError} When `size` is not a whole number, 1 or more.
 *
 * @example
 * ```ts
 * import { dice } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * console.log(dice("night", "nacht", { size: 2 }), dice("listen", "silent"));
 * // 0.25 1
 * ```
 */
export function dice(first: string, second: string, options?: GramOptions): number {
  if (!counted(first, second, options, "dice")) return first === second ? 1 : 0;
  return (2 * shared) / (firstTotal + secondTotal);
}

/**
 * The Jaccard likeness: the letters that two texts share over the letters that either has.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @param options Whether to count groups of letters.
 * @returns 1 for the same letters, 0 for none in common. A text too short for one group is like nothing but itself.
 * @throws {TypeError} When either is not a string, or `size` is not a number.
 * @throws {RangeError} When `size` is not a whole number, 1 or more.
 *
 * @example
 * ```ts
 * import { jaccard } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * console.log(jaccard("maple", "ample"), jaccard("maple", "apple", { size: 2 }).toFixed(3));
 * // 1 0.600
 * ```
 */
export function jaccard(first: string, second: string, options?: GramOptions): number {
  if (!counted(first, second, options, "jaccard")) return first === second ? 1 : 0;
  return shared / (firstTotal + secondTotal - shared);
}

/**
 * The cosine likeness: the angle between two texts, each taken as a list of how often every letter comes. A letter that
 * comes often weighs more than in `dice`.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @param options Whether to count groups of letters.
 * @returns 1 for the same letters in the same proportion, 0 for none in common. A text too short for one group is like
 * nothing but itself.
 * @throws {TypeError} When either is not a string, or `size` is not a number.
 * @throws {RangeError} When `size` is not a whole number, 1 or more.
 *
 * @example
 * ```ts
 * import { cosine } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * console.log(cosine("hello", "hallo").toFixed(3), cosine("ha", "haha"));
 * // 0.857 1
 * ```
 */
export function cosine(first: string, second: string, options?: GramOptions): number {
  if (!counted(first, second, options, "cosine", true)) return first === second ? 1 : 0;
  return product / Math.sqrt(firstSquare * secondSquare);
}

/**
 * The overlap, or Szymkiewicz-Simpson, likeness: the letters that two texts share over the letters of the shorter one.
 * It is 1 when one text has everything the other has.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @param options Whether to count groups of letters.
 * @returns From 0 to 1. A text too short for one group is like nothing but itself.
 * @throws {TypeError} When either is not a string, or `size` is not a number.
 * @throws {RangeError} When `size` is not a whole number, 1 or more.
 *
 * @example
 * ```ts
 * import { overlap } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * console.log(overlap("Banff", "Banff National Park", { size: 3 }));
 * // 1
 * ```
 */
export function overlap(first: string, second: string, options?: GramOptions): number {
  if (!counted(first, second, options, "overlap")) return first === second ? 1 : 0;
  return shared / Math.min(firstTotal, secondTotal);
}

/**
 * The Tversky likeness, for when what is missing on one side matters more than on the other. It is the letters that
 * both have, over those plus `alpha` times what only the first has and `beta` times what only the second has.
 *
 * @param first The text you have.
 * @param second The one to compare it with. The order matters unless `alpha` and `beta` are equal.
 * @param alpha What a letter that only `first` has counts for. 0 or more.
 * @param beta What a letter that only `second` has counts for. 0 or more. Both 1 is `jaccard`, and both 0.5 is `dice`.
 * @param options Whether to count groups of letters.
 * @returns From 0 to 1. A text too short for one group is like nothing but itself.
 * @throws {TypeError} When either is not a string, or `alpha`, `beta` or `size` is not a number.
 * @throws {RangeError} When `alpha` or `beta` is below 0 or infinite, or `size` is not a whole number, 1 or more.
 *
 * @example
 * ```ts
 * import { tversky } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * console.log(tversky("maple", "maple syrup", 1, 0), tversky("maple syrup", "maple", 1, 0).toFixed(3));
 * // 1 0.455
 * ```
 */
export function tversky(first: string, second: string, alpha = 1, beta = 1, options?: GramOptions): number {
  checkNumber(alpha, "alpha");
  checkNumber(beta, "beta");
  for (const weight of [alpha, beta])
    if (!(weight >= 0 && weight < Number.POSITIVE_INFINITY)) throw new RangeError("alpha and beta must be 0 or more");
  if (!counted(first, second, options, "tversky")) return first === second ? 1 : 0;
  return shared === 0 ? 0 : shared / (shared + alpha * (firstTotal - shared) + beta * (secondTotal - shared));
}

/**
 * The bag distance: how many letters of the longer text the other one does not have, whatever their order. Counted
 * letter by letter, it is never more than the Levenshtein distance.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @param options Whether to count groups of letters.
 * @returns 0 when both have the same letters, otherwise a whole number. For a likeness from 0 to 1, use `compare` with
 * "bagDistance".
 * @throws {TypeError} When either is not a string, or `size` is not a number.
 * @throws {RangeError} When `size` is not a whole number, 1 or more.
 *
 * @example
 * ```ts
 * import { bagDistance } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * console.log(bagDistance("kitten", "sitting"), bagDistance("listen", "silent"));
 * // 3 0
 * ```
 */
export function bagDistance(first: string, second: string, options?: GramOptions): number {
  counted(first, second, options, "bagDistance");
  return Math.max(firstTotal, secondTotal) - shared;
}
