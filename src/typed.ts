// One text read once and then used many times: the typed word of a lookup, or each word of a list in turn.

/** Texts longer than this are not indexed, so that one huge text cannot leave huge tables behind. */
export const LONGEST = 1 << 16;

// Another one in every process, so that nobody can make a list whose words all have the same number. With 5 in the last
// three bits, its powers take the longest to repeat.
const BASE = ((Math.random() * 0x20000000) << 3) | 5;

/** The units of the text read last. */
export let units = new Int32Array(64);
/** The number of the whole of it. */
export let textNumber = 0;
// The number of each start of it: sums[i] is that of the first `i` units.
let sums = new Int32Array(65);
let powers = powersTo(64);

function powersTo(size: number): Int32Array {
  const out = new Int32Array(size + 1);
  out[0] = 1;
  for (let i = 1; i <= size; i++) out[i] = Math.imul(out[i - 1], BASE);
  return out;
}

// Which of 32 kinds of letter a text has, which twice and which three times, in 32 bits. An edit takes at most one bit
// away and brings at most one in. Letters that share a bit only make the counts taken from it smaller.
const kindsOf = (once: number, twice: number, thrice: number): number =>
  once | (twice << 11) | (twice >>> 21) | (thrice << 22) | (thrice >>> 10);

/** Reads a text of up to LONGEST units, and returns which kinds of letter it has, up to three of each, as 32 bits. */
export function read(text: string): number {
  const n = text.length;
  if (n > units.length) {
    const size = Math.min(n * 2, LONGEST);
    units = new Int32Array(size);
    sums = new Int32Array(size + 1);
    powers = powersTo(size);
  }
  let sum = 0;
  let once = 0;
  let twice = 0;
  let thrice = 0;
  for (let i = 0; i < n; i++) {
    const unit = text.charCodeAt(i);
    units[i] = unit;
    const kind = 1 << unit;
    thrice |= twice & kind;
    twice |= once & kind;
    once |= kind;
    sum = (Math.imul(sum, BASE) + unit) | 0;
    sums[i + 1] = sum;
  }
  textNumber = sum;
  return kindsOf(once, twice, thrice);
}

/** The letters of a text of any length, as `read` gives them. */
export function lettersOf(text: string): number {
  let once = 0;
  let twice = 0;
  let thrice = 0;
  for (let i = 0; i < text.length; i++) {
    const kind = 1 << text.charCodeAt(i);
    thrice |= twice & kind;
    twice |= once & kind;
    once |= kind;
  }
  return kindsOf(once, twice, thrice);
}

/** The number of a whole text, without reading it for anything else. */
export function sumOf(text: string): number {
  let sum = 0;
  for (let i = 0; i < text.length; i++) sum = (Math.imul(sum, BASE) + text.charCodeAt(i)) | 0;
  return sum;
}

/**
 * A number for the units from `from` up to `to` of the text read last. The same units have the same number in any text.
 */
export function numberOf(from: number, to: number): number {
  return (sums[to] - Math.imul(sums[from], powers[to - from])) | 0;
}

/** Swaps units `at - 1` and `at` of the text read last, which has `n`. Done twice, it is as it was. */
export function swapAt(at: number, n: number): void {
  const unit = units[at];
  units[at] = units[at - 1];
  units[at - 1] = unit;
  for (let i = at - 1; i < n; i++) sums[i + 1] = Math.imul(sums[i], BASE) + units[i];
}

// For each UTF-16 code unit, its places in the held word. Whoever holds a word lets it go again, so the table is all
// zeros between lookups.
const positions = new Int32Array(0x10000);

/** Holds the word read last, of 1 to 32 units, ready to be compared with many. */
export function hold(n: number): void {
  for (let i = 0; i < n; i++) positions[units[i]] |= 1 << i;
}

/** Lets the held word go, of `n` units and read last. */
export function letGo(n: number): void {
  for (let i = 0; i < n; i++) positions[units[i]] = 0;
}

/** Lets go what a lookup held that broke off, when another word may have been read since. */
export function letGoOfAll(): void {
  positions.fill(0);
}

/**
 * The distance from the held word (`n` units) to `word`, or `limit + 1` once it is certain to be above `limit`: each
 * unit of `word` still to come can lower it by one at most. The method is `oneWord`'s in distance.ts.
 */
export function within(word: string, n: number, limit: number): number {
  const m = word.length;
  const top = n - 1;
  let rises = -1;
  let falls = 0;
  let score = n;
  for (let j = 0; j < m; j++) {
    const same = positions[word.charCodeAt(j)];
    const across = same | falls;
    const sum = (same & rises) + rises;
    const plus = falls | ~(sum | (rises | same));
    const minus = rises & (same | ~sum);
    score += ((plus >>> top) & 1) - ((minus >>> top) & 1);
    if (score - (m - j - 1) > limit) return limit + 1;
    const right = (plus << 1) | 1;
    rises = (minus << 1) | ~(across | right);
    falls = right & across;
  }
  return score;
}

// The column of the table after the first units of a word, which every word with the same start comes to.
let startRises = -1;
let startFalls = 0;
let startScore = 0;
let startLength = 0;

/** Compares the held word (`n` units) with the first `length` units of `word`, for `withinAfter` to go on from. */
export function passStart(word: string, n: number, length: number): void {
  const top = n - 1;
  let rises = -1;
  let falls = 0;
  let score = n;
  for (let j = 0; j < length; j++) {
    const same = positions[word.charCodeAt(j)];
    const across = same | falls;
    const sum = (same & rises) + rises;
    const plus = falls | ~(sum | (rises | same));
    const minus = rises & (same | ~sum);
    score += ((plus >>> top) & 1) - ((minus >>> top) & 1);
    const right = (plus << 1) | 1;
    rises = (minus << 1) | ~(across | right);
    falls = right & across;
  }
  startRises = rises;
  startFalls = falls;
  startScore = score;
  startLength = length;
}

/** As `within`, for a word that begins with the units `passStart` was given. */
export function withinAfter(word: string, n: number, limit: number): number {
  const m = word.length;
  const top = n - 1;
  let rises = startRises;
  let falls = startFalls;
  let score = startScore;
  for (let j = startLength; j < m; j++) {
    const same = positions[word.charCodeAt(j)];
    const across = same | falls;
    const sum = (same & rises) + rises;
    const plus = falls | ~(sum | (rises | same));
    const minus = rises & (same | ~sum);
    score += ((plus >>> top) & 1) - ((minus >>> top) & 1);
    if (score - (m - j - 1) > limit) return limit + 1;
    const right = (plus << 1) | 1;
    rises = (minus << 1) | ~(across | right);
    falls = right & across;
  }
  return score > limit ? limit + 1 : score;
}

/** As `within`, with a swap of neighbours as one edit. */
export function withinSwaps(word: string, n: number, limit: number): number {
  const m = word.length;
  const top = n - 1;
  let rises = -1;
  let falls = 0;
  let across = 0;
  let before = 0;
  let score = n;
  for (let j = 0; j < m; j++) {
    const same = positions[word.charCodeAt(j)];
    const swapped = ((~across & same) << 1) & before;
    across = (((same & rises) + rises) ^ rises) | same | falls | swapped;
    const plus = falls | ~(across | rises);
    const minus = across & rises;
    score += ((plus >>> top) & 1) - ((minus >>> top) & 1);
    if (score - (m - j - 1) > limit) return limit + 1;
    const right = (plus << 1) | 1;
    rises = (minus << 1) | ~(across | right);
    falls = right & across;
    before = same;
  }
  return score;
}

/** The distance from the text read last (`n` units) to `word` when it is 0 or 1, otherwise 2. */
export function oneEdit(word: string, n: number): number {
  const m = word.length;
  // The units the edit takes from the text and from the word: one of either, or one of both.
  const mine = n >= m ? 1 : 0;
  const theirs = m >= n ? 1 : 0;
  if (n - m !== mine - theirs) return 2;
  let i = 0;
  while (i < n && i < m && units[i] === word.charCodeAt(i)) i++;
  if (i === n && i === m) return 0;
  while (i + mine < n && units[i + mine] === word.charCodeAt(i + theirs)) i++;
  return i + mine >= n ? 1 : 2;
}
