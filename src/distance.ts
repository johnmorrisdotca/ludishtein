// Myers' bit-vector algorithm (1999): one column of the distance table is held in two 32-bit words, one bit for each
// place the column rises by one and one for each place it falls. Strings longer than 32 units go to long.ts.
import { checkTexts, wholeFrom } from "./checks.js";
import { few, within } from "./limited.js";
import { stripes } from "./long.js";
import { mayPack, pack, samePacked, samePackedEnd } from "./packed.js";
import { DISTANCES } from "./score.js";
import { alike, alikeEnd, walk } from "./walk.js";

// For each UTF-16 code unit, its places in the units being matched. Every function clears what it set, so the table is
// all zeros between calls.
const positions = new Int32Array(0x10000);
// Those units, kept so that they can be cleared without reading the string again.
const units = new Uint16Array(32);

// `a` from `start` for `n` units (1 to 32) against `b` from `start` for `m` units.
function oneWord(a: string, b: string, start: number, n: number, m: number): number {
  const top = n - 1;
  let rises = -1;
  let falls = 0;
  let score = n;
  for (let i = 0; i < n; i++) {
    const unit = a.charCodeAt(start + i);
    units[i] = unit;
    positions[unit] |= 1 << i;
  }
  for (let j = 0; j < m; j++) {
    const same = positions[b.charCodeAt(start + j)];
    const across = same | falls;
    const sum = (same & rises) + rises;
    const plus = falls | ~(sum | (rises | same));
    const minus = rises & (same | ~sum);
    score += ((plus >>> top) & 1) - ((minus >>> top) & 1);
    const right = (plus << 1) | 1;
    rises = (minus << 1) | ~(across | right);
    falls = right & across;
  }
  for (let i = 0; i < n; i++) positions[units[i]] = 0;
  return score;
}

// What is left of two short strings is often three or four units against two to four. Their distance depends only on
// which of them are the same: 16 bits, or 12 when there are only three units in one of them. Each answer is worked out
// once and kept here; 0 is one that nobody asked for yet, because two strings that differ at both ends are never the
// same.
const answers = new Uint8Array(20 << 12);

// How many bits of a number below 32 are set.
const BITS = Uint8Array.from(
  { length: 32 },
  (_, n) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1) + ((n >> 3) & 1) + (n >> 4),
);

// `x - 1` has its top bit set only when `x`, the difference of two units, is 0. A unit that is not there differs from
// all.
function fourUnits(a: string, b: string, start: number, n: number, m: number): number {
  const a0 = a.charCodeAt(start);
  const a1 = a.charCodeAt(start + 1);
  const a2 = a.charCodeAt(start + 2);
  const a3 = n > 3 ? a.charCodeAt(start + 3) : 0x10000;
  const b0 = b.charCodeAt(start);
  const b1 = b.charCodeAt(start + 1);
  const b2 = m > 2 ? b.charCodeAt(start + 2) : 0x20000;
  const b3 = m > 3 ? b.charCodeAt(start + 3) : 0x20000;
  const same =
    (((a0 ^ b0) - 1) >>> 31) |
    ((((a1 ^ b0) - 1) >>> 30) & 2) |
    ((((a2 ^ b0) - 1) >>> 29) & 4) |
    ((((a3 ^ b0) - 1) >>> 28) & 8) |
    ((((a0 ^ b1) - 1) >>> 27) & 16) |
    ((((a1 ^ b1) - 1) >>> 26) & 32) |
    ((((a2 ^ b1) - 1) >>> 25) & 64) |
    ((((a3 ^ b1) - 1) >>> 24) & 128) |
    ((((a0 ^ b2) - 1) >>> 23) & 256) |
    ((((a1 ^ b2) - 1) >>> 22) & 512) |
    ((((a2 ^ b2) - 1) >>> 21) & 1024) |
    ((((a3 ^ b2) - 1) >>> 20) & 2048) |
    ((((a0 ^ b3) - 1) >>> 19) & 4096) |
    ((((a1 ^ b3) - 1) >>> 18) & 8192) |
    ((((a2 ^ b3) - 1) >>> 17) & 16384) |
    ((((a3 ^ b3) - 1) >>> 16) & 32768);
  // Without a fourth unit in `b` the top four bits are free to say how many units there are.
  const at = m > 3 ? same : same + ((n * 2 + m + 8) << 12);
  const known = answers[at];
  if (known !== 0) return known;
  const edits = oneWord(a, b, start, n, m);
  answers[at] = edits;
  return edits;
}

// Five units of `a` against 1 to 5 of `b`, with the same steps as `oneWord`. Each unit is compared with each, because for
// words this short that takes less time than to fill and clear the table.
function fiveUnits(a: string, b: string, start: number, m: number): number {
  const a0 = a.charCodeAt(start);
  const a1 = a.charCodeAt(start + 1);
  const a2 = a.charCodeAt(start + 2);
  const a3 = a.charCodeAt(start + 3);
  const a4 = a.charCodeAt(start + 4);
  let rises = -1;
  let falls = 0;
  for (let j = 0; j < m; j++) {
    const unit = b.charCodeAt(start + j);
    const same =
      (((a0 ^ unit) - 1) >>> 31) |
      ((((a1 ^ unit) - 1) >>> 30) & 2) |
      ((((a2 ^ unit) - 1) >>> 29) & 4) |
      ((((a3 ^ unit) - 1) >>> 28) & 8) |
      ((((a4 ^ unit) - 1) >>> 27) & 16);
    const across = same | falls;
    const sum = (same & rises) + rises;
    const plus = falls | ~(sum | (rises | same));
    const minus = rises & (same | ~sum);
    const right = (plus << 1) | 1;
    rises = (minus << 1) | ~(across | right);
    falls = right & across;
  }
  // The last column starts at `m` and goes up by one for each place it rises, and down for each it falls.
  return m + BITS[rises & 31] - BITS[falls & 31];
}

// The same with a swap of neighbours as one edit. A swap ends where this unit matches the place above and the unit
// before it matched this place, and the diagonal did not already carry (Hyyrö, 2003).
function oneWordSwaps(a: string, b: string, start: number, n: number, m: number): number {
  const top = n - 1;
  let rises = -1;
  let falls = 0;
  let across = 0;
  let before = 0;
  let score = n;
  for (let i = 0; i < n; i++) {
    const unit = a.charCodeAt(start + i);
    units[i] = unit;
    positions[unit] |= 1 << i;
  }
  for (let j = 0; j < m; j++) {
    const same = positions[b.charCodeAt(start + j)];
    const swapped = ((~across & same) << 1) & before;
    across = (((same & rises) + rises) ^ rises) | same | falls | swapped;
    const plus = falls | ~(across | rises);
    const minus = across & rises;
    score += ((plus >>> top) & 1) - ((minus >>> top) & 1);
    const right = (plus << 1) | 1;
    rises = (minus << 1) | ~(across | right);
    falls = right & across;
    before = same;
  }
  for (let i = 0; i < n; i++) positions[units[i]] = 0;
  return score;
}

// `n` units of `longer` against `m` of `shorter`, both from `start`, that differ at the first unit and at the last.
function whole(longer: string, shorter: string, start: number, n: number, m: number, swaps: boolean): number {
  if (m === 0 || n === 1) return n;
  if (n <= 4 && m > 1 && !swaps) return fourUnits(longer, shorter, start, n, m);
  if (n === 5 && !swaps) return fiveUnits(longer, shorter, start, m);
  if (n <= 32) return swaps ? oneWordSwaps(longer, shorter, start, n, m) : oneWord(longer, shorter, start, n, m);
  if (m <= 32) return swaps ? oneWordSwaps(shorter, longer, start, m, n) : oneWord(shorter, longer, start, m, n);
  // Long strings that begin much alike, 8 edits or fewer in the first 32 letters, are probably much alike altogether.
  // Then it is quicker to suppose few edits, and twice as many when that turns out wrong. Up to 1,536 letters it starts
  // from an eighth of the length. Longer ones have their first eighth compared, and ten times its edits, where eight is
  // what to expect, is a guess that seldom has to be made twice. Above a quarter of the length the whole table is
  // quicker.
  if (n >= 256 && oneWord(longer, shorter, start, 32, 32) <= 8) {
    const part = n >> 3;
    for (
      let most =
        n < 1536 ? Math.min(part, 128) : whole(longer, shorter, start, part, Math.min(part, m), swaps) * 10 + 16;
      most <= n >> 2;
      most *= 2
    ) {
      const edits = stripes(longer, shorter, start, n, m, most, swaps);
      if (edits <= most) return edits;
    }
  }
  return stripes(longer, shorter, start, n, m, n, swaps);
}

// The same, but `limit + 1` when it is above `limit`. Here `n` and `m` can be 0 too.
function middle(
  longer: string,
  shorter: string,
  start: number,
  n: number,
  m: number,
  limit: number,
  swaps: boolean,
): number {
  if (n > limit) return limit === 0 ? 1 : within(longer, shorter, start, n, m, limit, swaps);
  // Strings of more than 64 letters that are only a few edits apart: `few` is quickest for those up to 127 letters and
  // `walk` for longer ones, as measured. Both soon see when there are more edits, and give -1.
  const edits =
    m <= 64 ? -1 : m < 128 ? few(longer, shorter, start, n, m, swaps) : walk(longer, shorter, start, n, m, n, swaps);
  return edits === -1 ? whole(longer, shorter, start, n, m, swaps) : edits;
}

// With one edit to spare, what follows the first difference is the same or it is more than one edit: in long strings
// one comparison of the two tails is quicker than looking for where they end alike.
function oneAfter(longer: string, shorter: string, start: number): number {
  if (start === longer.length) return 0;
  const step = longer.length === shorter.length ? 1 : 0;
  return longer.slice(start + 1) === shorter.slice(start + step) ? 1 : 2;
}

/** The distance when it is at most `limit`, a whole number or Infinity, and otherwise `limit + 1`. */
export function atMost(first: string, second: string, limit: number, swaps: boolean): number {
  let longer = first;
  let shorter = second;
  if (longer.length < shorter.length) {
    longer = second;
    shorter = first;
  }
  const n = longer.length;
  const m = shorter.length;
  if (n - m > limit) return limit + 1;
  // A shared start and a shared end change nothing, so only the middle is compared. In strings of more than 48 units
  // the first few are looked at one by one, and the rest a slice at a time. In Node, 80 to 1,020 ASCII letters are
  // quicker to compare four at a time as bytes.
  const quick = m >= 80 && mayPack(longer, n);
  const close = m <= 48 ? m : quick ? 12 : 24;
  let start = 0;
  while (start < close && longer.charCodeAt(start) === shorter.charCodeAt(start)) start++;
  let held = false;
  if (start === close && start < m) {
    held = quick && pack(longer, shorter);
    start += held ? samePacked(start, m - start) : alike(longer, start, shorter, start, m - start);
  }
  if (start >= close && limit === 1 && !swaps && m >= 256) return oneAfter(longer, shorter, start);
  const most = m - start;
  const soon = held ? 0 : Math.min(close, most);
  let end = 0;
  while (end < soon && longer.charCodeAt(n - 1 - end) === shorter.charCodeAt(m - 1 - end)) end++;
  if (end === soon && end < most) {
    if (held || (quick && pack(longer, shorter))) end += samePackedEnd(n - end, m - end, most - end);
    else end += alikeEnd(longer, n - end, shorter, m - end, most - end);
  }
  return middle(longer, shorter, start, n - start - end, m - start - end, limit, swaps);
}

/**
 * The Levenshtein distance between two strings: the fewest letters to add, remove or replace to turn one into the
 * other. Letters are UTF-16 code units, as `String.prototype.length` counts them.
 *
 * @param first One string.
 * @param second The other. The order makes no difference.
 * @param limit The most edits of interest, when only a small distance matters. Above it the answer is `limit + 1`, and
 * comes much sooner.
 * @returns 0 when they are the same, otherwise the number of edits.
 * @throws {TypeError} When either is not a string, or `limit` is not a number.
 * @throws {RangeError} When `limit` is below zero or `NaN`.
 *
 * @example
 * ```ts
 * import { distance } from "@johnmorrisdotca/ludishtein";
 *
 * console.log(distance("kitten", "sitting"));
 * // 3
 * console.log(distance("kitten", "sitting", 1));
 * // 2, which says: more than 1
 * ```
 */
export function distance(first: string, second: string, limit?: number): number {
  if (typeof first !== "string" || typeof second !== "string") throw new TypeError("distance takes two strings");
  let longer = first;
  let shorter = second;
  if (longer.length < shorter.length) {
    longer = second;
    shorter = first;
  }
  let n = longer.length;
  let m = shorter.length;
  if (m > 32) return atMost(longer, shorter, limit === undefined ? n : wholeFrom(limit, "limit"), false);
  let start = 0;
  while (start < m && longer.charCodeAt(start) === shorter.charCodeAt(start)) start++;
  while (m > start && longer.charCodeAt(n - 1) === shorter.charCodeAt(m - 1)) {
    n--;
    m--;
  }
  n -= start;
  m -= start;
  // Two units or less that differ at both ends share nothing.
  if (limit === undefined) {
    if (m === 0 || n <= 2) return n;
  } else {
    const most = wholeFrom(limit, "limit");
    if (m === 0 || n <= 2) return Math.min(n, most + 1);
    if (n > most) return within(longer, shorter, start, n, m, most, false);
  }
  if (n <= 4 && m > 1) return fourUnits(longer, shorter, start, n, m);
  if (n === 5) return fiveUnits(longer, shorter, start, m);
  return n <= 32 ? oneWord(longer, shorter, start, n, m) : oneWord(shorter, longer, start, m, n);
}

/**
 * The distance between two strings when swapping two neighbouring letters, a common typing mistake, is one edit and not
 * two. Also known as the restricted Damerau-Levenshtein, or optimal string alignment, distance.
 *
 * @param first One string.
 * @param second The other. The order makes no difference.
 * @param limit The most edits of interest, when only a small distance matters. Above it the answer is `limit + 1`, and
 * comes much sooner.
 * @returns 0 when they are the same, otherwise the number of edits.
 * @throws {TypeError} When either is not a string, or `limit` is not a number.
 * @throws {RangeError} When `limit` is below zero or `NaN`.
 *
 * @example
 * ```ts
 * import { distance, osaDistance } from "@johnmorrisdotca/ludishtein";
 *
 * console.log(distance("psuh", "push"), osaDistance("psuh", "push"));
 * // 2 1
 * ```
 */
export function osaDistance(first: string, second: string, limit?: number): number {
  if (typeof first !== "string" || typeof second !== "string") throw new TypeError("osaDistance takes two strings");
  let longer = first;
  let shorter = second;
  if (longer.length < shorter.length) {
    longer = second;
    shorter = first;
  }
  let n = longer.length;
  let m = shorter.length;
  if (m > 32) return atMost(longer, shorter, limit === undefined ? n : wholeFrom(limit, "limit"), true);
  let start = 0;
  while (start < m && longer.charCodeAt(start) === shorter.charCodeAt(start)) start++;
  while (m > start && longer.charCodeAt(n - 1) === shorter.charCodeAt(m - 1)) {
    n--;
    m--;
  }
  n -= start;
  m -= start;
  if (limit !== undefined) return middle(longer, shorter, start, n, m, wholeFrom(limit, "limit"), true);
  if (m === 0 || n === 1) return n;
  return n <= 32 ? oneWordSwaps(longer, shorter, start, n, m) : oneWordSwaps(shorter, longer, start, m, n);
}

/**
 * How alike two strings are, by their Levenshtein distance: from 1 for the same text down to 0 when every letter has to
 * change.
 *
 * @param first One string.
 * @param second The other. The order makes no difference.
 * @returns 1 minus the distance over the longer length. Two empty strings give 1.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { similarity } from "@johnmorrisdotca/ludishtein";
 *
 * console.log(similarity("Toronto", "Toronto"), similarity("Taranto", "Toronto"), similarity("abc", "xyz"));
 * // 1 0.7142857142857143 0
 * ```
 */
export function similarity(first: string, second: string): number {
  checkTexts(first, second, "similarity");
  const longer = Math.max(first.length, second.length);
  return longer === 0 ? 1 : 1 - distance(first, second) / longer;
}

DISTANCES.add(distance).add(osaDistance);
