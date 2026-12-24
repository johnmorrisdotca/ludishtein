import { ones } from "./bits.js";
import { checkTexts } from "./checks.js";
import { ALL, BITS, run } from "./column.js";
import { commonLong, ONCE } from "./lcs-long.js";
import { room } from "./room.js";
import { DISTANCES } from "./score.js";
import { left, read, right } from "./units.js";
import { wasmRoom } from "./wasm.js";

// For each UTF-16 code unit, its places in the pattern. Every function clears what it set, so the tables are all zeros
// between calls.
const places = new Int32Array(0x10000);

// For longer patterns, four words side by side for each unit.
const GROUP = BITS * 4;
const fourPlaces = new Int32Array(0x40000);
// The same table two words at a time, which is quicker to clear.
const pairs = new Float64Array(fourPlaces.buffer);
// Whether `manyWords` has filled it. When a call finds it so, one before it broke off at the end of the stack. With
// `try` and `finally` in place of that, long texts take 3% longer.
let filled = false;

function empty(): void {
  if (filled) fourPlaces.fill(0);
  filled = false;
}

let carried = new Uint8Array(512);
const column = new Int32Array(4);

const kept = new Uint16Array(64);

// How many units of the shorter of two texts that look nearly the same may have no partner in the other.
const NEAR = 32;
// How far from its own place a stretch of one is looked for in the other.
const ASIDE = 12;

function oneWord(a: Uint16Array, aFrom: number, n: number, b: Uint16Array, bFrom: number, bTo: number): number {
  for (let i = 0; i < n; i++) places[a[aFrom + i]] |= 1 << i;
  let rest = -1;
  for (let j = bFrom; j < bTo; j++) {
    const same = places[b[j]] & rest;
    rest = (rest + same) | (rest - same);
  }
  for (let i = 0; i < n; i++) places[a[aFrom + i]] = 0;
  return ones(~rest);
}

// For a pattern that fits in four words, all of it at once, with no carry to keep between units.
function fourWords(b: Uint16Array, bFrom: number, m: number): number {
  let one = ALL;
  let two = ALL;
  let three = ALL;
  let four = ALL;
  for (let j = bFrom; j < bFrom + m; j++) {
    const row = b[j] << 2;
    let same = fourPlaces[row] & one;
    let sum = (one + same) | 0;
    one = (sum | (one - same)) & ALL;
    same = fourPlaces[row | 1] & two;
    sum = (two + same + (sum >>> BITS)) | 0;
    two = (sum | (two - same)) & ALL;
    same = fourPlaces[row | 2] & three;
    sum = (three + same + (sum >>> BITS)) | 0;
    three = (sum | (three - same)) & ALL;
    same = fourPlaces[row | 3] & four;
    sum = (four + same + (sum >>> BITS)) | 0;
    four = (sum | (four - same)) & ALL;
  }
  return ones(one ^ ALL) + ones(two ^ ALL) + ones(three ^ ALL) + ones(four ^ ALL);
}

// The pattern up to 124 units at a time, each time once along the other text. As `commonLong`, for where there is no
// WebAssembly.
function manyWords(
  a: Uint16Array,
  aFrom: number,
  n: number,
  b: Uint16Array,
  bFrom: number,
  m: number,
  most = n,
): number {
  if (carried.length < m) {
    const size = room(m, () => {
      carried = new Uint8Array(512);
    });
    carried = new Uint8Array(size);
  }
  carried.fill(0, 0, m);
  empty();
  const end = aFrom + n;
  let total = 0;
  for (let start = aFrom; start < end; start += GROUP) {
    const stop = Math.min(end, start + GROUP);
    const from = Math.max(0, start - aFrom - most);
    const to = Math.min(m, stop - aFrom + m - n + most);
    filled = true;
    let words = 0;
    for (let i = start; i < stop; words++) {
      const last = Math.min(stop, i + BITS);
      for (let bit = 1; i < last; i++, bit <<= 1) fourPlaces[(a[i] << 2) | words] |= bit;
    }
    column.fill(ALL);
    // This one does not touch `column`, so nothing is added to its total below.
    if (n <= GROUP && words > 2) total = fourWords(b, bFrom, m);
    else run(fourPlaces, 4, 0, words, b, bFrom + from, 1, to - from, carried.subarray(from), column);
    for (let i = start; i < stop; i++) {
      const at = a[i] << 1;
      pairs[at] = 0;
      pairs[at | 1] = 0;
    }
    filled = false;
    for (let word = 0; word < words; word++) total += ones(column[word] ^ ALL);
    if (stop - aFrom - total > most) return -1;
  }
  return total;
}

// Whether two texts look nearly the same: four units in a row of `a`, at a third of it or at two thirds, stand near the
// same part of `b`. This is a guess, and a wrong one costs time and nothing else.
function lookAlike(a: Uint16Array, aFrom: number, n: number, b: Uint16Array, bFrom: number, m: number): boolean {
  for (let third = 1; third < 3; third++) {
    const at = aFrom + Math.floor((n * third) / 3);
    const place = bFrom + Math.floor((m * third) / 3);
    for (let j = place - ASIDE; j <= place + ASIDE; j++)
      if (b[j] === a[at] && b[j + 1] === a[at + 1] && b[j + 2] === a[at + 2] && b[j + 3] === a[at + 3]) return true;
  }
  return false;
}

/** How long the longest common subsequence is of `a` from `aFrom` up to `aTo` and `b` from `bFrom` up to `bTo`. */
export function common(a: Uint16Array, aFrom: number, aTo: number, b: Uint16Array, bFrom: number, bTo: number): number {
  let from = aFrom;
  let to = aTo;
  let start = bFrom;
  let stop = bTo;
  while (from < to && start < stop && a[from] === b[start]) {
    from++;
    start++;
  }
  while (from < to && start < stop && a[to - 1] === b[stop - 1]) {
    to--;
    stop--;
  }
  const n = to - from;
  const m = stop - start;
  const ends = aTo - aFrom - n;
  if (n === 0 || m === 0) return ends;
  if (n <= 32 && n <= m) return ends + oneWord(a, from, n, b, start, stop);
  if (m <= 32) return ends + oneWord(b, start, m, a, from, to);
  return ends + (n < m ? longer(a, from, n, b, start, m) : longer(b, start, m, a, from, n));
}

// For texts over 32 units, `b` no shorter than `a`. Texts that look nearly the same are first compared only near the
// straight way through the table.
function longer(a: Uint16Array, aFrom: number, n: number, b: Uint16Array, bFrom: number, m: number): number {
  const room = wasmRoom(ONCE + m);
  if (n > ONCE && lookAlike(a, aFrom, n, b, bFrom, m)) {
    const total = room ? commonLong(room, a, aFrom, n, b, bFrom, m, NEAR) : manyWords(a, aFrom, n, b, bFrom, m, NEAR);
    if (total !== -1) return total;
  }
  return room ? commonLong(room, a, aFrom, n, b, bFrom, m) : manyWords(a, aFrom, n, b, bFrom, m);
}

// For 33 to 64 units of `a` from `start`, and `b` from there up to `end`.
function twoWords(a: string, b: string, start: number, n: number, end: number): number {
  empty();
  for (let i = 0; i < n; i++) {
    const unit = a.charCodeAt(start + i);
    kept[i] = unit;
    fourPlaces[(unit << 2) | (i >> 5)] |= 1 << i;
  }
  let one = -1;
  let two = -1;
  for (let j = start; j < end; j++) {
    const row = b.charCodeAt(j) << 2;
    let same = fourPlaces[row] & one;
    const sum = (one + same) | 0;
    const over = (same | (one & ~sum)) >>> 31;
    one = sum | (one - same);
    same = fourPlaces[row | 1] & two;
    two = (two + same + over) | (two - same);
  }
  for (let i = 0; i < n; i++) pairs[kept[i] << 1] = 0;
  return ones(~one) + ones(~two);
}

/** How long the longest common subsequence of two strings is. */
export function commonOf(first: string, second: string): number {
  let shorter = first;
  let longer = second;
  if (longer.length < shorter.length) {
    shorter = second;
    longer = first;
  }
  let n = shorter.length;
  let m = longer.length;
  // Two words are quicker here than in WebAssembly, unless the other text is so long that a copy of it pays.
  if (n > 64 || (n > 32 && m > 1000)) {
    if (first === second) return n;
    return common(read(shorter, left), 0, n, read(longer, right), 0, m);
  }
  let start = 0;
  while (start < n && shorter.charCodeAt(start) === longer.charCodeAt(start)) start++;
  if (start === n) return n;
  while (n > start && shorter.charCodeAt(n - 1) === longer.charCodeAt(m - 1)) {
    n--;
    m--;
  }
  const size = n - start;
  const ends = shorter.length - size;
  if (size === 0) return ends;
  if (size > 32) return ends + twoWords(shorter, longer, start, size, m);
  for (let i = 0; i < size; i++) {
    const unit = shorter.charCodeAt(start + i);
    kept[i] = unit;
    places[unit] |= 1 << i;
  }
  let rest = -1;
  for (let j = start; j < m; j++) {
    const same = places[longer.charCodeAt(j)] & rest;
    rest = (rest + same) | (rest - same);
  }
  for (let i = 0; i < size; i++) places[kept[i]] = 0;
  return ends + ones(~rest);
}

/**
 * How long the longest common subsequence of two strings is: the most letters that both have in the same order,
 * whatever stands between them.
 *
 * @param first One string.
 * @param second The other. The order makes no difference.
 * @returns The number of letters.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { lcsLength } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(lcsLength("Saskatoon", "Saskatchewan"));
 * // 7
 * ```
 */
export function lcsLength(first: string, second: string): number {
  checkTexts(first, second, "lcsLength");
  return commonOf(first, second);
}

/**
 * The Indel distance: the fewest letters to add or remove to turn one string into the other. Replacing a letter is two
 * edits, one out and one in.
 *
 * @param first One string.
 * @param second The other. The order makes no difference.
 * @returns 0 when they are the same, otherwise the number of edits.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { distance, indelDistance } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(indelDistance("kitten", "sitting"), distance("kitten", "sitting"));
 * // 5 3
 * ```
 */
export function indelDistance(first: string, second: string): number {
  checkTexts(first, second, "indelDistance");
  return first.length + second.length - 2 * commonOf(first, second);
}

DISTANCES.add(indelDistance);
