// The distance and `closest` in the smallest download, in JavaScript only and with no other file but the checks of what
// they are given. The answers and errors are those of the package's main import, which has a quicker way for each kind
// of string. The method is Myers' bit-vector algorithm (1999), with Hyyrö's (2003) step for swaps.
import { checkWords, keyFrom, wholeFrom } from "./checks.js";
import { checkCounts } from "./counts.js";
import type { Match, MatchOptions } from "./match.js";

export type { Match, MatchOptions };

// For each UTF-16 code unit, its places in the 32 units of the pattern. All zeros between calls.
const positions = new Int32Array(0x10000);
// For long strings, what the 32 units before these carried into each unit of the text: 1 up, 2 down, 4 half a swap.
let carried = new Uint8Array(64);

// Whether the table has units in it. It still does when a call begins only if a stack overflow, which the caller
// caught, broke off the one before.
let held = false;

// Puts `n` units of `pattern` (1 to 32) in the table.
function hold(pattern: string, start: number, n: number): void {
  if (held) positions.fill(0);
  held = true;
  for (let i = 0; i < n; i++) positions[pattern.charCodeAt(start + i)] |= 1 << i;
}

function letGo(pattern: string, start: number, n: number): void {
  for (let i = 0; i < n; i++) positions[pattern.charCodeAt(start + i)] = 0;
  held = false;
}

// The `n` units in the table against `m` units of `text`. Stops once the distance is certain to be above `limit`.
function scan(text: string, start: number, n: number, m: number, limit: number): number {
  const top = n - 1;
  const stop = limit + m - 1;
  let rises = -1;
  let falls = 0;
  let score = n;
  for (let j = 0; j < m; j++) {
    const same = positions[text.charCodeAt(start + j)];
    const down = same | falls;
    const sum = (same & rises) + rises;
    const plus = falls | ~(sum | rises | same);
    const minus = rises & (same | ~sum);
    score += ((plus >>> top) & 1) - ((minus >>> top) & 1);
    // Each unit that is left can take off one at most.
    if (score + j > stop) break;
    const right = (plus << 1) | 1;
    rises = (minus << 1) | ~(down | right);
    falls = right & down;
  }
  return score;
}

// The same with a swap of neighbours as one edit.
function scanSwaps(text: string, start: number, n: number, m: number, limit: number): number {
  const top = n - 1;
  const stop = limit + m - 1;
  let rises = -1;
  let falls = 0;
  let zero = 0;
  let before = 0;
  let score = n;
  for (let j = 0; j < m; j++) {
    const same = positions[text.charCodeAt(start + j)];
    zero = (((same & rises) + rises) ^ rises) | same | falls | (((~zero & same) << 1) & before);
    const plus = falls | ~(zero | rises);
    const minus = rises & zero;
    score += ((plus >>> top) & 1) - ((minus >>> top) & 1);
    if (score + j > stop) break;
    const right = (plus << 1) | 1;
    rises = (minus << 1) | ~(zero | right);
    falls = right & zero;
    before = same;
  }
  return score;
}

// Strings of more than 32 units each: 32 units of `a` at a time along `b`, which is not shorter. Only the cells within
// `limit` of the diagonal can lead to an answer of `limit` or less, so the others are left out.
function blocksPlain(a: string, b: string, start: number, n: number, m: number, limit: number): number {
  if (carried.length < m) carried = new Uint8Array(m * 2);
  carried.fill(1, 0, m);
  // The value of the table above the first cell that these 32 units work out.
  let corner = 0;
  for (let from = 0; ; from += 32) {
    const size = Math.min(32, n - from);
    const last = from + size === n;
    const first = Math.max(0, from - limit);
    const next = Math.max(0, from + 32 - limit);
    let rises = -1;
    let falls = 0;
    let score = corner + size;
    hold(a, start + from, size);
    for (let j = first, end = Math.min(m, from + 32 + limit); j < end; j++) {
      const carry = carried[j];
      const same = positions[b.charCodeAt(start + j)];
      const down = same | falls;
      const equal = same | (carry >> 1);
      const across = (((equal & rises) + rises) ^ rises) | equal;
      const plus = falls | ~(across | rises);
      const minus = rises & across;
      const right = (plus << 1) | (carry & 1);
      rises = (minus << 1) | (carry >> 1) | ~(down | right);
      falls = right & down;
      if (last) {
        score += ((plus >>> (size - 1)) & 1) - ((minus >>> (size - 1)) & 1);
        if (score - (m - 1 - j) > limit) break;
      } else {
        carried[j] = (plus >>> 31) | ((minus >>> 31) << 1);
      }
    }
    letGo(a, start + from, size);
    if (last) return score;
    corner += 32;
    // With a limit, the row below these 32 units says where the next ones start, and whether to stop: every way to the
    // end crosses that row.
    if (limit < m + 32) {
      let row = corner;
      let low = row;
      for (let j = first, end = Math.min(m, from + 32 + limit); j < end; j++) {
        row += (carried[j] & 1) - ((carried[j] >> 1) & 1);
        if (j < next) corner = row;
        if (row < low) low = row;
      }
      if (low > limit) return low;
    }
  }
}

// The same with swaps. Each number carried also says whether a swap of neighbours may end one unit further on.
function blocksSwaps(a: string, b: string, start: number, n: number, m: number, limit: number): number {
  if (carried.length < m) carried = new Uint8Array(m * 2);
  carried.fill(1, 0, m);
  // The value of the table above the first cell that these 32 units work out.
  let corner = 0;
  for (let from = 0; ; from += 32) {
    const size = Math.min(32, n - from);
    const last = from + size === n;
    const first = Math.max(0, from - limit);
    const next = Math.max(0, from + 32 - limit);
    let rises = -1;
    let falls = 0;
    let zero = 0;
    let before = 0;
    let score = corner + size;
    hold(a, start + from, size);
    for (let j = first, end = Math.min(m, from + 32 + limit); j < end; j++) {
      const carry = carried[j];
      const same = positions[b.charCodeAt(start + j)];
      const swapped = (((~zero & same) << 1) | (carry >> 2)) & before;
      const half = (~zero & same) >>> 31;
      const down = same | falls | swapped;
      const equal = same | ((carry >> 1) & 1);
      const across = (((equal & rises) + rises) ^ rises) | equal | swapped;
      const plus = falls | ~(across | rises);
      const minus = rises & across;
      const right = (plus << 1) | (carry & 1);
      rises = (minus << 1) | ((carry >> 1) & 1) | ~(down | right);
      falls = right & down;
      zero = across | down;
      before = same;
      if (last) {
        score += ((plus >>> (size - 1)) & 1) - ((minus >>> (size - 1)) & 1);
        if (score - (m - 1 - j) > limit) break;
      } else {
        carried[j] = (plus >>> 31) | ((minus >>> 31) << 1) | (half << 2);
      }
    }
    letGo(a, start + from, size);
    if (last) return score;
    corner += 32;
    // With a limit, the row below these 32 units says where the next ones start, and whether to stop: every way to the
    // end crosses that row.
    if (limit < m + 32) {
      let row = corner;
      let low = row;
      for (let j = first, end = Math.min(m, from + 32 + limit); j < end; j++) {
        row += (carried[j] & 1) - ((carried[j] >> 1) & 1);
        if (j < next) corner = row;
        if (row < low) low = row;
      }
      if (low > limit) return low;
    }
  }
}

// The distance when it is at most `limit`, a whole number or Infinity, and otherwise `limit + 1`.
function atMost(first: string, second: string, limit: number, one: typeof scan, many: typeof blocksPlain): number {
  let a = first;
  let b = second;
  if (a.length > b.length) {
    a = second;
    b = first;
  }
  let n = a.length;
  let m = b.length;
  // A shared start and a shared end change nothing.
  let start = 0;
  while (start < n && a.charCodeAt(start) === b.charCodeAt(start)) start++;
  while (n > start && a.charCodeAt(n - 1) === b.charCodeAt(m - 1)) {
    n--;
    m--;
  }
  n -= start;
  m -= start;
  if (m - n > limit) return limit + 1;
  // Two units or less that differ at both ends share nothing.
  if (n === 0 || (m <= 2 && one === scan)) return m > limit ? limit + 1 : m;
  if (n > 32) {
    // Long strings that begin much alike are probably much alike altogether, so few edits are supposed first, and twice
    // as many when that turns out wrong. Each try leaves out the cells further from the diagonal than it supposes.
    if (n >= 128) {
      hold(a, start, 32);
      const alike = scan(b, start, 32, 32, 32) <= 8;
      letGo(a, start, 32);
      if (alike)
        for (let most = Math.max(32, m - n); most < limit && most < n >> 2; most *= 2) {
          const found = many(a, b, start, n, m, most);
          if (found <= most) return found;
        }
    }
    const edits = many(a, b, start, n, m, limit);
    return edits > limit ? limit + 1 : edits;
  }
  // The longer of the two goes in the table when it fits, so that there are fewer steps.
  if (m <= 32) {
    const shorter = a;
    a = b;
    b = shorter;
    const fewer = n;
    n = m;
    m = fewer;
  }
  hold(a, start, n);
  const edits = one(b, start, n, m, limit);
  letGo(a, start, n);
  return edits > limit ? limit + 1 : edits;
}

/**
 * The Levenshtein distance between two strings: the fewest letters to add, remove or replace to turn one into the
 * other. The answers and errors are those of `distance` from the main import.
 *
 * @param first One string.
 * @param second The other. The order makes no difference.
 * @param limit The most edits of interest. Above it the answer is `limit + 1`, and comes sooner.
 * @returns 0 when they are the same, otherwise the number of edits.
 * @throws {TypeError} When either is not a string, or `limit` is not a number.
 * @throws {RangeError} When `limit` is below zero or `NaN`.
 *
 * @example
 * ```ts
 * import { distance } from "@johnmorrisdotca/ludishtein/small";
 *
 * console.log(distance("kitten", "sitting"), distance("kitten", "sitting", 1));
 * // 3 2
 * ```
 */
export function distance(first: string, second: string, limit?: number): number {
  if (typeof first !== "string" || typeof second !== "string") throw new TypeError("distance takes two strings");
  return atMost(first, second, limit === undefined ? Infinity : wholeFrom(limit, "limit"), scan, blocksPlain);
}

/**
 * The closest word in a list. The arguments, the answers and the errors are those of `closest` from the main import.
 *
 * @param query The word to look for.
 * @param words The words to choose from.
 * @param maxDistance The most edits allowed. Any number when left out.
 * @param options Whether a swap of two letters is one edit, how to change the words before they are compared, and how
 * common each word is.
 * @returns The closest word, or `undefined` when none is close enough. Of two words equally close, the commoner one where
 * `counts` is given, and otherwise the first in the list.
 * @throws {TypeError} When `query` is not a string, `words` is not an array of strings, or `maxDistance` or `counts` is of
 * the wrong type.
 * @throws {RangeError} When `maxDistance` or one of `counts` is below zero or `NaN`.
 *
 * @example
 * ```ts
 * import { closest } from "@johnmorrisdotca/ludishtein/small";
 *
 * console.log(closest("Quebeck", ["Ontario", "Quebec", "Manitoba"]));
 * // { word: 'Quebec', index: 1, distance: 1 }
 * ```
 */
export function closest(
  query: string,
  words: readonly string[],
  maxDistance: number = Infinity,
  { swaps = false, normalize, counts }: MatchOptions = {},
): Match | undefined {
  const key = keyFrom(query, "the query", normalize);
  checkWords(words, "closest");
  if (counts !== undefined) checkCounts(counts, words);
  const keys = normalize === undefined ? words : words.map((word) => keyFrom(word, "a word", normalize));
  let limit = wholeFrom(maxDistance, "maxDistance");
  const n = key.length;
  // A query of up to 32 units stays in the table for the whole list.
  const short = n > 0 && n <= 32;
  if (short) hold(key, 0, n);
  const one = swaps ? scanSwaps : scan;
  const many = swaps ? blocksSwaps : blocksPlain;
  let best = -1;
  let found = Infinity;
  // In list order, so after the first find only a closer word replaces it.
  for (let index = 0; index < keys.length; index++) {
    const word = keys[index];
    const m = word.length;
    if (m - n > limit || n - m > limit) continue;
    const edits = word === key ? 0 : short ? one(word, 0, n, m, limit) : atMost(key, word, limit, one, many);
    // Without counts the limit is below the best distance, so nothing equal gets this far.
    if (edits <= limit && (counts === undefined || edits < found || counts[index] > counts[best])) {
      best = index;
      found = edits;
      limit = counts === undefined ? edits - 1 : edits;
      if (edits === 0 && counts === undefined) break;
    }
  }
  if (short) letGo(key, 0, n);
  return best === -1 ? undefined : { word: words[best], index: best, distance: found };
}
