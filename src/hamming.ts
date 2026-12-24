import { checkTexts } from "./checks.js";
import { mayPack, pack, packedApart } from "./packed.js";
import { DISTANCES } from "./score.js";

/** How many of the first `n` places of two texts differ. */
export function placesApart(first: string, second: string, n: number): number {
  if (mayPack(first, n) && second.length <= 1020 && pack(first, second)) return packedApart(n);
  // Two at a time and without a branch, which the processor would guess wrong: minus a number above 0 has its top bit
  // set.
  let apart = 0;
  for (let i = n & 1; i < n; i += 2) {
    apart += -(first.charCodeAt(i) ^ second.charCodeAt(i)) >>> 31;
    apart += -(first.charCodeAt(i + 1) ^ second.charCodeAt(i + 1)) >>> 31;
  }
  return (n & 1) === 1 && first.charCodeAt(0) !== second.charCodeAt(0) ? apart + 1 : apart;
}

/**
 * The Hamming distance: how many places have a different letter. Where one string is longer, each letter that has no
 * partner counts as one.
 *
 * @param first One string.
 * @param second The other. The order makes no difference.
 * @returns 0 when they are the same, otherwise the number of places.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { hammingDistance } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(hammingDistance("V8W 1P6", "V8V 1P5"), hammingDistance("commit", "commits"));
 * // 2 1
 * ```
 */
export function hammingDistance(first: string, second: string): number {
  checkTexts(first, second, "hammingDistance");
  const n = first.length;
  const m = second.length;
  const both = Math.min(n, m);
  let places = n + m - 2 * both;
  if (both > 16) return places + placesApart(first, second, both);
  for (let i = 0; i < both; i++) if (first.charCodeAt(i) !== second.charCodeAt(i)) places++;
  return places;
}

DISTANCES.add(hammingDistance);
