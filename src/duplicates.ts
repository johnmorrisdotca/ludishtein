import { checkWords, keyFrom } from "./checks.js";
import { begin, editsTo, end, lettersTyped, limitFrom, longestOf, MANY, type MatchOptions } from "./match.js";
import { prepare, search, searchAcrossCuts } from "./pieces.js";

/** Two entries of one list that are close to each other.
 *
 * @example
 * ```ts
 * import { nearDuplicates, type Pair } from "@johnmorrisdotca/ludishtein-match";
 *
 * const pairs: Pair[] = nearDuplicates(["Jon Smith", "Mary Jones", "John Smith"], 1);
 * console.log(pairs);
 * // [ { first: 0, second: 2, distance: 1 } ]
 * ```
 */
export interface Pair {
  /** The place of the earlier entry in the list. */
  first: number;
  /** The place of the later entry. */
  second: number;
  /** How many edits apart they are. 0 is the same text twice. */
  distance: number;
}

/**
 * Finds every pair of entries in a list that are close to each other: the likely duplicates.
 *
 * @param words The list to check. It is not changed.
 * @param maxDistance The most edits between the two entries of a pair.
 * @param options Whether a swap of two letters is one edit, and how to change the entries before they are compared.
 * @returns The pairs, in list order. The same text twice is a pair at distance 0.
 * @throws {TypeError} When `words` is not an array of strings, or `maxDistance` is not a number.
 * @throws {RangeError} When `maxDistance` is below zero or `NaN`.
 *
 * @example
 * ```ts
 * import { nearDuplicates } from "@johnmorrisdotca/ludishtein-match";
 *
 * const names = ["Jon Smith", "Mary Jones", "John Smith"];
 * for (const { first, second } of nearDuplicates(names, 1)) console.log(names[first], "/", names[second]);
 * // Jon Smith / John Smith
 * ```
 */
export function nearDuplicates(
  words: readonly string[],
  maxDistance: number,
  { swaps = false, normalize }: MatchOptions = {},
): Pair[] {
  checkWords(words, "nearDuplicates");
  const keys = normalize === undefined ? words : words.map((word) => keyFrom(word, "an entry", normalize));
  const total = words.length;
  const longest = longestOf(keys);
  const most = limitFrom(maxDistance, 0, longest);
  // With swaps, one piece more than there are edits and `searchAcrossCuts` for one or two edits, and for three in a
  // long list. Otherwise more pieces.
  const across = swaps && most > 0 && most <= (total < MANY ? 2 : 3);
  const indexes: [number, number][] = [];
  if (across) for (let edits = 1; edits <= most; edits++) indexes.push([edits, edits + 1]);
  else indexes.push([most, swaps ? most * 2 + 1 : most + 1]);
  const list = prepare(keys, indexes, false);
  const pieces = list.pieces[indexes.length - 1];

  // Each entry against those as long that come after it, and against the longer ones.
  const pairs: Pair[] = [];
  const met = new Int32Array(total).fill(-1);
  let at = 0;
  const compare = (other: number) => {
    const longer = keys[other].length - keys[at].length;
    if (met[other] === at || longer < 0 || (longer === 0 && other <= at)) return total;
    met[other] = at;
    const edits = editsTo(keys[other], most);
    if (edits <= most) pairs.push({ first: Math.min(at, other), second: Math.max(at, other), distance: edits });
    return total;
  };
  for (; at < total; at++) {
    const n = keys[at].length;
    begin(keys[at], swaps);
    for (let length = n, last = Math.min(longest, n + most); length <= last; length++) {
      if (list.starts[length] === list.starts[length + 1]) continue;
      search(list, pieces, length, n, lettersTyped(), most, total, compare);
      if (across) searchAcrossCuts(list, most, length, n, lettersTyped(), most, total, compare);
    }
    end();
  }
  return pairs.sort((one, other) => one.first - other.first || one.second - other.second);
}
