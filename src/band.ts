// The ways for strings that turn out to be unlike, and for short ones (see limited.ts). Both keep the table in bits, as
// distance.ts does.

/** The most edits `band` has room for: 32 diagonals, less one at each side for a swap to look at. */
export const NARROW = 29;
/** The same for `wide`, which has 64. */
export const WIDE = 61;

// For each unit, its places in the 32 rows that the band was over at some moment, and which moment that was. The
// moments go on counting from call to call, so what an earlier call left is always too old to matter, and nothing needs
// clearing.
const places = new Int32Array(0x20000);
let clock = 32;

// The moment to begin at. Once in a long while the counting starts again, long before the numbers run out.
function begin(): number {
  if (clock > 0x1000000) {
    places.fill(0);
    clock = 32;
  }
  return clock;
}

// The rows of a unit in the 32 up to the one of moment `now`, the last at the top. No branch asks how old they are,
// here and in `enter`: how long ago a letter came by last is anyone's guess, and a processor that guesses wrong loses
// more than all the rest takes.
function rowsOf(unit: number, now: number): number {
  const at = unit << 1;
  const age = now - places[at + 1];
  return (places[at] >>> age) & ((age - 32) >> 31);
}

function enter(unit: number, now: number): void {
  places[unit << 1] = rowsOf(unit, now) | 0x80000000;
  places[(unit << 1) + 1] = now;
}

/**
 * The columns of the table in bits, as in distance.ts, but with a word that goes down one row with every column and so
 * stays on the same 32 diagonals (Hyyrö, 2003). What comes in at its edges is taken as an edit more than the cell
 * before, which is never too low, and a path of `most` edits does not get there. The score is that of the diagonal the
 * last corner is on. It never falls, so above `most` it is over. No unit is read before the band gets to it.
 */
export function band(a: string, b: string, start: number, n: number, m: number, most: number): number {
  // A path that goes `d` diagonals out has to come back to `n - m`, so this is as far as it gets, and one more for a
  // swap.
  const top = ((most + n - m) >> 1) + 1;
  const corner = 31 - top + n - m;
  let now = begin();
  for (let row = 0, rows = Math.min(top, n); row < rows; row++) enter(a.charCodeAt(start + row), now + row);
  now += top - 1;
  let rises = -1 << (31 - top);
  let falls = 0;
  let score = n - m;
  for (let j = 0; j < m && score <= most; j++) {
    now++;
    if (j + top < n) enter(a.charCodeAt(start + j + top), now);
    const same = rowsOf(b.charCodeAt(start + j), now);
    const diagonal = (((same & rises) + rises) ^ rises) | same | falls;
    score += (~diagonal >>> corner) & 1;
    const plus = falls | ~(diagonal | rises);
    const next = diagonal >>> 1;
    rises = (diagonal & rises) | ~(next | plus);
    falls = next & plus;
  }
  clock = now + 32;
  return score <= most ? score : most + 1;
}

// The same with a swap of neighbours as one edit. A swap ends here when this unit is the one above, the unit before is
// this row's, and the cell between cost an edit. Apart from `band`, because asking which it is takes a sixth of its
// time.
export function bandSwaps(a: string, b: string, start: number, n: number, m: number, most: number): number {
  const top = ((most + n - m) >> 1) + 1;
  const corner = 31 - top + n - m;
  let now = begin();
  for (let row = 0, rows = Math.min(top, n); row < rows; row++) enter(a.charCodeAt(start + row), now + row);
  now += top - 1;
  let rises = -1 << (31 - top);
  let falls = 0;
  let across = 0;
  let before = 0;
  let score = n - m;
  for (let j = 0; j < m && score <= most; j++) {
    now++;
    if (j + top < n) enter(a.charCodeAt(start + j + top), now);
    const same = rowsOf(b.charCodeAt(start + j), now);
    across = (((same & rises) + rises) ^ rises) | same | falls | (~across & (same << 1) & (before >>> 1));
    before = same;
    score += (~across >>> corner) & 1;
    const plus = falls | ~(across | rises);
    const next = across >>> 1;
    rises = (across & rises) | ~(next | plus);
    falls = next & plus;
  }
  clock = now + 32;
  return score <= most ? score : most + 1;
}

// The rows of each unit in the 32 below those in `places`, for `wide`.
const lower = new Int32Array(0x10000);

/**
 * `band` with two words, so 64 diagonals, for limits of up to WIDE. What the lower word adds is carried to the upper
 * one, and what the upper one moves down goes to the lower.
 */
export function wide(a: string, b: string, start: number, n: number, m: number, most: number): number {
  const top = ((most + n - m) >> 1) + 1;
  // In the upper word, up to a limit of WIDE.
  const corner = 31 - top + n - m;
  // What an earlier call left is older than both words.
  let now = begin() + 32;
  for (let row = 0, rows = Math.min(top, n); row < rows; row++) enterWide(a.charCodeAt(start + row), now + row);
  now += top - 1;
  let rises = top > 31 ? -1 << (63 - top) : 0;
  let falls = 0;
  let rises2 = top > 31 ? -1 : -1 << (31 - top);
  let falls2 = 0;
  let score = n - m;
  for (let j = 0; j < m && score <= most; j++) {
    now++;
    if (j + top < n) enterWide(a.charCodeAt(start + j + top), now);
    const unit = b.charCodeAt(start + j);
    const same = lowerRowsOf(unit, now);
    const same2 = rowsOf(unit, now);
    const seen = same & rises;
    const sum = (seen + rises) | 0;
    const diagonal = (sum ^ rises) | same | falls;
    const carry = (seen | (rises & ~sum)) >>> 31;
    const diagonal2 = (((same2 & rises2) + rises2 + carry) ^ rises2) | same2 | falls2;
    score += (~diagonal2 >>> corner) & 1;
    const plus = falls | ~(diagonal | rises);
    const plus2 = falls2 | ~(diagonal2 | rises2);
    const next = (diagonal >>> 1) | (diagonal2 << 31);
    const next2 = diagonal2 >>> 1;
    rises = (diagonal & rises) | ~(next | plus);
    falls = next & plus;
    rises2 = (diagonal2 & rises2) | ~(next2 | plus2);
    falls2 = next2 & plus2;
  }
  clock = now + 32;
  return score <= most ? score : most + 1;
}

// What has moved down from the upper word, as far as it is no more than 64 moments old. Without a branch, like
// `rowsOf`.
function lowerRowsOf(unit: number, now: number): number {
  const upper = places[unit << 1];
  const age = now - places[(unit << 1) + 1];
  const close = (age - 32) >> 31;
  return ((((lower[unit] >>> age) | ((upper << 1) << ~age)) & close) | ((upper >>> age) & ~close)) & ((age - 64) >> 31);
}

function enterWide(unit: number, now: number): void {
  lower[unit] = lowerRowsOf(unit, now);
  enter(unit, now);
}

/**
 * As `band`, for strings that fit the word whole: up to 32 units. The rows stay where they are, so there is nothing to
 * shift, and a unit has places only when its moment is this call's.
 */
export function small(a: string, b: string, start: number, n: number, m: number, most: number, swaps: boolean): number {
  const goal = n - m;
  // As in `band`: no path of `most` edits needs a row further down than this before the first column.
  const top = Math.min(((most + goal) >> 1) + 1, n);
  const now = begin();
  let row = 0;
  for (; row < top; row++) enterRow(a.charCodeAt(start + row), row, now);
  let rises = -1;
  let falls = 0;
  let across = 0;
  let before = 0;
  let score = goal;
  for (let j = 0; j < m && score <= most; j++) {
    if (row < n) enterRow(a.charCodeAt(start + row), row++, now);
    const at = b.charCodeAt(start + j) << 1;
    const same = places[at + 1] === now ? places[at] : 0;
    let diagonal = (((same & rises) + rises) ^ rises) | same | falls;
    if (swaps) {
      diagonal |= ((~across & same) << 1) & before;
      across = diagonal;
      before = same;
    }
    score += (~diagonal >>> (goal + j)) & 1;
    const plus = falls | ~(diagonal | rises);
    const right = (plus << 1) | 1;
    rises = ((diagonal & rises) << 1) | ~(diagonal | right);
    falls = right & diagonal;
  }
  clock = now + 32;
  return score <= most ? score : most + 1;
}

function enterRow(unit: number, row: number, now: number): void {
  const at = unit << 1;
  places[at] = (places[at + 1] === now ? places[at] : 0) | (1 << row);
  places[at + 1] = now;
}
