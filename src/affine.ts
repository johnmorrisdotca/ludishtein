import { lines } from "./gaps.js";
import { room } from "./room.js";
import { left, read, right } from "./units.js";

// Gotoh's table (1982), one line at a time: the best score of each cell, and the best that ends in a gap in the second
// text, which the next line can make longer.

// What both texts start and end with is left out. These are where the rest starts, and its lengths.
let start = 0;
let n = 0;
let m = 0;

function trim(first: string, second: string): void {
  start = 0;
  n = first.length;
  m = second.length;
  const both = Math.min(n, m);
  while (start < both && first.charCodeAt(start) === second.charCodeAt(start)) start++;
  while (n > start && m > start && first.charCodeAt(n - 1) === second.charCodeAt(m - 1)) {
    n--;
    m--;
  }
  n -= start;
  m -= start;
}

let line = new Int32Array(256);
let falls = new Int32Array(256);
const FAR = -(1 << 29);

/** The score with 1 for a match, 0 for a mismatch, -1 for the first unit of a gap and -0.5 for each one after it. */
export function usualAffine(first: string, second: string): number {
  // Letters that both texts start or end with are always worth lining up. From here on, scores are doubled, which makes
  // them whole numbers.
  trim(first, second);
  const same = 2 * (first.length - n);
  if (n === 0 || m === 0) return (n + m === 0 ? same : same - (n + m + 1)) / 2;
  // With every unit of a gap at -1 the score is quick to work out, and this one is no lower. An alignment that goes
  // further from the straight way than `aside` has so many gaps that it cannot reach it.
  let aside = n + m;
  if (n > 8 && m > 8)
    aside = Math.max(0, (2 * Math.min(n, m) - Math.abs(m - n) - 2 - (2 * lines(first, second, false) - same)) >> 2);
  const low = Math.min(0, m - n) - aside;
  const high = Math.max(0, m - n) + aside;
  const a = read(first, left);
  const b = read(second, right);
  if (line.length <= m) {
    const size = room(m + 1, () => {
      line = new Int32Array(256);
      falls = new Int32Array(256);
    });
    falls = new Int32Array(size);
    line = new Int32Array(size);
  }
  const row = line;
  const down = falls;
  row[0] = 0;
  for (let j = 1; j <= m; j++) {
    row[j] = -(j + 1);
    down[j] = FAR;
  }
  for (let i = 1; i <= n; i++) {
    const unit = a[start + i - 1];
    const from = Math.max(1, i + low);
    const to = Math.min(m, i + high);
    let across = row[from - 1];
    let before = FAR;
    if (from === 1) {
      before = -(i + 1);
      row[0] = before;
    }
    let along = FAR;
    for (let j = from; j <= to; j++) {
      const above = row[j];
      along = Math.max(along - 1, before - 2) | 0;
      const falling = Math.max(down[j] - 1, above - 2) | 0;
      const cell = Math.max(across + (unit === b[start + j - 1] ? 2 : 0), along, falling) | 0;
      down[j] = falling;
      row[j] = cell;
      across = above;
      before = cell;
    }
  }
  return (same + row[m]) / 2;
}

let anyLine = new Float64Array(256);
let anyFalls = new Float64Array(256);

/** The score with any numbers: `open` for the first unit of a gap and `extend`, no lower, for each one after it. */
export function affine(
  first: string,
  second: string,
  match: number,
  mismatch: number,
  open: number,
  extend: number,
): number {
  trim(first, second);
  const same = (first.length - n) * match;
  const gapOf = (length: number) => (length === 0 ? 0 : open + (length - 1) * extend);
  if (n === 0 || m === 0) return same + gapOf(n + m);
  const a = read(first, left);
  const b = read(second, right);
  if (anyLine.length < m) {
    const size = room(m, () => {
      anyLine = new Float64Array(256);
      anyFalls = new Float64Array(256);
    });
    anyFalls = new Float64Array(size);
    anyLine = new Float64Array(size);
  }
  const row = anyLine;
  const down = anyFalls;
  for (let j = 0; j < m; j++) row[j] = gapOf(j + 1);
  down.fill(Number.NEGATIVE_INFINITY, 0, m);
  for (let i = 0; i < n; i++) {
    const unit = a[start + i];
    let across = gapOf(i);
    let before = gapOf(i + 1);
    let along = Number.NEGATIVE_INFINITY;
    for (let j = 0; j < m; j++) {
      const above = row[j];
      along = Math.max(along + extend, before + open);
      const falling = Math.max(down[j] + extend, above + open);
      const cell = Math.max(across + (unit === b[start + j] ? match : mismatch), along, falling);
      down[j] = falling;
      row[j] = cell;
      across = above;
      before = cell;
    }
  }
  return same + row[m - 1];
}
