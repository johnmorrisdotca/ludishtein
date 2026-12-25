import { checkTexts } from "./checks.js";

// What two texts have in common at their ends and in their lengths.

/**
 * How many letters two texts have in common at their start.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @returns The number of letters.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { commonPrefixLength } from "@johnmorrisdotca/ludishtein/extra";
 *
 * console.log(commonPrefixLength("Saskatoon", "Saskatchewan"));
 * // 6
 * ```
 */
export function commonPrefixLength(first: string, second: string): number {
  checkTexts(first, second, "commonPrefixLength");
  const most = Math.min(first.length, second.length);
  let same = 0;
  while (same < most && first.charCodeAt(same) === second.charCodeAt(same)) same++;
  return same;
}

/**
 * How many letters two texts have in common at their end.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @returns The number of letters.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { commonSuffixLength } from "@johnmorrisdotca/ludishtein/extra";
 *
 * console.log(commonSuffixLength("Kingston", "Hamilton"));
 * // 3
 * ```
 */
export function commonSuffixLength(first: string, second: string): number {
  checkTexts(first, second, "commonSuffixLength");
  const n = first.length;
  const m = second.length;
  const most = Math.min(n, m);
  let same = 0;
  while (same < most && first.charCodeAt(n - 1 - same) === second.charCodeAt(m - 1 - same)) same++;
  return same;
}

/**
 * How alike the lengths of two texts are. It says nothing about their letters. It is a quick way to rule out pairs: no
 * measure that counts edits against the longer text can give more.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @returns The shorter length over the longer one. Two empty texts give 1.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { lengthSimilarity } from "@johnmorrisdotca/ludishtein/extra";
 *
 * console.log(lengthSimilarity("Yukon", "Nova Scotia").toFixed(3));
 * // 0.455
 * ```
 */
export function lengthSimilarity(first: string, second: string): number {
  // Asked first: called for every pair, the check is not always inlined, and costs as much as all the rest.
  if (typeof first !== "string" || typeof second !== "string") checkTexts(first, second, "lengthSimilarity");
  const n = first.length;
  const m = second.length;
  if (n === m) return 1;
  return n < m ? n / m : m / n;
}
