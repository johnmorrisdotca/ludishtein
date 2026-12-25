import { checkWords, keyFrom } from "./checks.js";
import { checkCounts } from "./counts.js";
import { ANY, begin, editsTo, end, limitFrom, longestOf, type Match, type MatchOptions } from "./match.js";

/**
 * Finds the closest word in a list, without preparing the list. The answer is the same as `matcher(words)(query)`.
 *
 * @param query The word to look for.
 * @param words The words to choose from.
 * @param maxDistance The most edits allowed. Any number when left out.
 * @param options Whether a swap of two letters is one edit, how to change the words before they are compared, and how
 * common each word is.
 * @returns The closest word, or `undefined` when none is close enough. Of two words equally close, the commoner one where
 * `counts` is given, and otherwise the first in the list.
 * @throws {TypeError} When `query` is not a string, `words` is not an array of strings, or `maxDistance` or `counts`
 * is of the wrong type.
 * @throws {RangeError} When `maxDistance` or one of `counts` is below zero or `NaN`.
 *
 * @example
 * ```ts
 * import { closest } from "@johnmorrisdotca/ludishtein";
 *
 * console.log(closest("Quebeck", ["Ontario", "Quebec", "Manitoba"]));
 * // { word: 'Quebec', index: 1, distance: 1 }
 * ```
 */
export function closest(
  query: string,
  words: readonly string[],
  maxDistance: number = ANY,
  { swaps = false, normalize, counts }: MatchOptions = {},
): Match | undefined {
  const key = keyFrom(query, "the query", normalize);
  checkWords(words, "closest");
  if (counts !== undefined) checkCounts(counts, words);
  const keys = normalize === undefined ? words : words.map((word) => keyFrom(word, "a word", normalize));
  const total = keys.length;
  const n = key.length;
  let limit = limitFrom(maxDistance, n, longestOf(keys));
  let best = -1;
  let found = ANY;
  begin(key, swaps);
  // In list order, so after the first find only a closer word replaces it.
  for (let index = 0; index < total; index++) {
    const word = keys[index];
    const gap = word.length - n;
    if (gap > limit || -gap > limit) continue;
    const edits = word === key ? 0 : editsTo(word, limit);
    // Without counts the limit is below the best distance, so nothing equal gets this far.
    if (edits <= limit && (counts === undefined || edits < found || counts[index] > counts[best])) {
      best = index;
      found = edits;
      limit = counts === undefined ? edits - 1 : edits;
      if (edits === 0 && counts === undefined) break;
    }
  }
  end();
  return best === -1 ? undefined : { word: words[best], index: best, distance: found };
}
