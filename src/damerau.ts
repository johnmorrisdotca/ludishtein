import { checkTexts } from "./checks.js";
import { room } from "./room.js";
import { DISTANCES } from "./score.js";
import { left, read, right } from "./units.js";

// The true Damerau-Levenshtein distance in bit vectors, 32 cells of a column at a time. It is Hyyrö's method (2003),
// which has room for a swap of two neighbours only, with the wider swaps added.
//
// A swap that has letters put in or taken out between its two is worth its price only when they all are in one of the
// texts (Zhao and Sahni, 2019). It then ends one edit above the cell two up and two back, and only if the table rises
// by one with every one of those letters. So one bit for each place, carried along while the table keeps rising, says
// that a swap can still end there: `open` along the text, and `within` along the pattern.
const places = new Int32Array(0x10000);

function oneWord(a: Uint16Array, start: number, n: number, b: Uint16Array, m: number): number {
  const top = n - 1;
  let rises = -1;
  let falls = 0;
  let across = -1;
  let before = 0;
  let open = 0;
  let risesBefore = -1;
  let plusBefore = -1;
  let plusTwoBefore = -1;
  let score = n;
  for (let i = 0; i < n; i++) places[a[start + i]] |= 1 << i;
  for (let j = 0; j < m; j++) {
    const same = places[b[start + j]];
    open = before | (open & ((plusTwoBefore << 1) | 1));
    const within = (((same & risesBefore) + risesBefore) ^ risesBefore) | same;
    const swapped = (((~across & within) << 1) & before) | (((~across & same) << 1) & open);
    across = (((same & rises) + rises) ^ rises) | same | falls | swapped;
    let plus = falls | ~(across | rises);
    let minus = across & rises;
    score += ((plus >>> top) & 1) - ((minus >>> top) & 1);
    plus = (plus << 1) | 1;
    minus <<= 1;
    risesBefore = rises;
    rises = minus | ~(across | plus);
    falls = plus & across;
    before = same;
    plusTwoBefore = plusBefore;
    plusBefore = plus;
  }
  for (let i = 0; i < n; i++) places[a[start + i]] = 0;
  return score;
}

// What a column hands to the block below it, and in which bit: a rise at the bottom, a rise one place above it, a fall
// at the bottom, a wide swap still open along the pattern, and the two kinds of swap that end just below.
const RISE = 0;
const RISE_ABOVE = 1;
const FALL = 2;
const WITHIN = 3;
const ENDS_WITHIN = 4;
const ENDS_OPEN = 5;
// The top row of the table rises everywhere.
const TOP = (1 << RISE) | (1 << RISE_ABOVE);

let handed = new Uint8Array(512);

function manyWords(a: Uint16Array, start: number, n: number, b: Uint16Array, m: number): number {
  if (handed.length < m) {
    const size = room(m, () => {
      handed = new Uint8Array(512);
    });
    handed = new Uint8Array(size);
  }
  const carry = handed;
  carry.fill(TOP, 0, m);
  let score = n;
  for (let from = 0; from < n; from += 32) {
    const size = Math.min(32, n - from);
    const top = size - 1;
    for (let i = 0; i < size; i++) places[a[start + from + i]] |= 1 << i;
    let rises = -1;
    let falls = 0;
    let across = -1;
    let before = 0;
    let open = 0;
    let risesBefore = -1;
    let plusBefore = -1;
    let plusTwoBefore = -1;
    let entersBefore = TOP;
    let entersTwoBefore = TOP;
    score = n;
    for (let j = 0; j < m; j++) {
      const same = places[b[start + j]];
      const enters = carry[j];
      open = before | (open & ((plusTwoBefore << 1) | ((entersTwoBefore >> RISE_ABOVE) & 1)));
      const within = (((same & risesBefore) + risesBefore + ((enters >> WITHIN) & 1)) ^ risesBefore) | same;
      const endsWithin = ~across & within;
      const endsOpen = ~across & same;
      const swapped =
        (((endsWithin << 1) | ((enters >> ENDS_WITHIN) & 1)) & before) |
        (((endsOpen << 1) | (enters >> ENDS_OPEN)) & open);
      const seen = same | ((enters >> FALL) & 1);
      across = (((seen & rises) + rises) ^ rises) | seen | falls | swapped;
      let plus = falls | ~(across | rises);
      let minus = across & rises;
      const up = (plus >>> top) & 1;
      const down = (minus >>> top) & 1;
      score += up - down;
      // Only the last block can be shorter than 32, and nothing reads what it hands on.
      carry[j] =
        (up << RISE) |
        (((plus >>> 30) & 1) << RISE_ABOVE) |
        (down << FALL) |
        ((((within & risesBefore) >>> top) & 1) << WITHIN) |
        (((endsWithin >>> top) & 1) << ENDS_WITHIN) |
        (((endsOpen >>> top) & 1) << ENDS_OPEN);
      plus = (plus << 1) | ((enters >> RISE) & 1);
      minus = (minus << 1) | ((enters >> FALL) & 1);
      risesBefore = rises;
      rises = minus | ~(across | plus);
      falls = plus & across;
      before = same;
      plusTwoBefore = plusBefore;
      plusBefore = plus;
      entersTwoBefore = entersBefore;
      entersBefore = enters;
    }
    for (let i = 0; i < size; i++) places[a[start + from + i]] = 0;
  }
  return score;
}

/**
 * The true Damerau-Levenshtein distance: the fewest letters to add, remove, replace or swap with their neighbour to
 * turn one string into the other. Unlike `osaDistance`, letters can be added or removed between two that were swapped.
 *
 * @param first One string.
 * @param second The other. The order makes no difference.
 * @returns 0 when they are the same, otherwise the number of edits.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { damerauDistance, distance, osaDistance } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(damerauDistance("ca", "abc"), osaDistance("ca", "abc"), distance("ca", "abc"));
 * // 2 3 3
 * ```
 */
export function damerauDistance(first: string, second: string): number {
  checkTexts(first, second, "damerauDistance");
  if (first === second) return 0;
  const shorter = first.length <= second.length ? first : second;
  const longer = first.length <= second.length ? second : first;
  let n = shorter.length;
  let m = longer.length;
  const a = read(shorter, left);
  const b = read(longer, right);
  let start = 0;
  while (start < n && a[start] === b[start]) start++;
  while (n > start && a[n - 1] === b[m - 1]) {
    n--;
    m--;
  }
  n -= start;
  m -= start;
  if (n === 0) return m;
  return n <= 32 ? oneWord(a, start, n, b, m) : manyWords(a, start, n, b, m);
}

DISTANCES.add(damerauDistance);
