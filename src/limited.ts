// The distance when it is at most a limit. Each way is good where the others are not: `walk` for strings a few edits
// apart, however long; `band` for strings that turn out to be unlike and a limit of up to 29, `wide` for one of up to
// 61, and `small` where it all fits one word; `stripes` for the rest.
//
// Two facts carry all of it. Diagonal `d` is where the longer string is `d` units ahead, so a path begins on diagonal 0
// and ends on `n - m`, and every step to a neighbouring diagonal is an edit. And along a diagonal the table never
// falls, with swaps too: a path that ends in a swap can end one place earlier with a replacement, for the same price.
import { band, bandSwaps, NARROW, small, WIDE, wide } from "./band.js";
import { LONG, stripes } from "./long.js";
import { forecast, near, walk } from "./walk.js";

// Up to this many units, `band` is done before `walk` has got going, and `wide` up to LONG.
const SHORT = 128;

// Whether two edits are enough. One has to mend the first unit and the other the last, so all between them must be the
// same: straight across, or one place on in the string that has a unit too many at its start.
function two(a: string, b: string, start: number, n: number, m: number): boolean {
  const inner = n - 2;
  if (inner === 0) return true;
  const next = start + 1;
  if (n - m === 2) return equal(a, next, b, start, m);
  if (n - m === 1) return equal(a, next, b, start, inner) || equal(a, next, b, next, inner);
  return equal(a, next, b, next, inner) || equal(a, next, b, start, inner + 1) || equal(a, start, b, next, inner + 1);
}

const equal = (a: string, i: number, b: string, j: number, length: number): boolean =>
  a.charCodeAt(i) === b.charCodeAt(j) && a.slice(i, i + length) === b.slice(j, j + length);

function narrow(a: string, b: string, start: number, n: number, m: number, most: number, swaps: boolean): number {
  if (swaps) return bandSwaps(a, b, start, n, m, most);
  // Two typing mistakes far apart are common, and take a look or two.
  return n - m <= 2 && two(a, b, start, n, m) ? 2 : band(a, b, start, n, m, most);
}

/**
 * For no limit and too few units for `walk` to pay: the distance when it is at most a quarter of them, and otherwise
 * -1. Strings that differ in most places are told by their ends, before `band` is begun. It takes the same strings as
 * `within`.
 */
export function few(a: string, b: string, start: number, n: number, m: number, swaps: boolean): number {
  const most = Math.min(m >> 2, NARROW);
  if (n - m > most || !near(a, b, start, start, 1) || !near(a, b, start + n - 1, start + m - 1, -1)) return -1;
  const edits = narrow(a, b, start, n, m, most, swaps);
  return edits > most ? -1 : edits;
}

/**
 * The distance between `a` from `start` for `n` units and `b` from `start` for `m`, when it is at most `most`, and
 * otherwise `most + 1`. `a` is the longer one, `most` a whole number, and the two differ at their first unit and at
 * their last.
 */
export function within(
  a: string,
  b: string,
  start: number,
  n: number,
  m: number,
  most: number,
  swaps: boolean,
): number {
  if (n - m > most) return most + 1;
  if (m === 0) return n;
  // It never takes more than `n`.
  if (most > n) most = n;
  if (most === 0 || n === 1) return 1;
  // One edit cannot mend both ends, but for a swap that is all there is.
  if (most === 1 && !swaps) return 2;
  if (most === 2 && !swaps) return two(a, b, start, n, m) ? 2 : 3;
  if (n <= 32) return small(a, b, start, n, m, most, swaps);
  let expected = 0;
  if (m > (most <= NARROW ? SHORT : LONG)) {
    const edits = walk(a, b, start, n, m, most, swaps);
    if (edits !== -1) return edits;
    expected = forecast;
  }
  if (most <= NARROW) return narrow(a, b, start, n, m, most, swaps);
  if (most <= WIDE && n >= LONG && !swaps) return wide(a, b, start, n, m, most);
  // Half as many again as it looked like. When that is too few after all, it was a cheap mistake.
  const guess = Math.max(NARROW, n - m + Math.ceil(expected * 1.5));
  if (expected > 0 && guess < most && guess < n >> 2) {
    const edits = stripes(a, b, start, n, m, guess, swaps);
    if (edits <= guess) return edits;
  }
  return Math.min(stripes(a, b, start, n, m, most, swaps), most + 1);
}
