import type { EditOperation } from "./edits.js";
import { room } from "./room.js";
import { left, read, right } from "./units.js";

// Each kind of unit in `from` has a number from 1, and `grid` has its places in words of 32 bits.
const numbers = new Int32Array(0x10000);
// Whether they are filled. When a call finds them so, the one before it broke off: there was no room for its table, or
// the stack was at its end. With `try` and `finally` in place of that, long texts take 6% longer.
let filled = false;
let grid = new Int32Array(256);

// A long text with thousands of kinds of unit, as in Chinese, has few places for each. Past this size the grid has no
// more than one row, which is filled for each column from a list of the places.
const WIDEST = 1 << 18;
const NONE = new Int32Array(0);

// The table of distances, column by column: where each column rises by one, and then where it falls by one.
const small = new Int32Array(8192);

// No more cells than this are kept at once. A larger table is worked out twice: once to keep a column here and there,
// and then a stretch of columns at a time, from the last to the first. The two take the least room together when a
// stretch has as many columns as there are stretches, so for very long texts it is that many and not fewer.
const MOST = 1 << 21;

// Works out the column at `at` from the column at `before`, for the unit that has its places at `row` of the grid. The
// method is that of `stripes` in long.ts, a column and not a block at a time.
function fill(table: Int32Array, before: number, at: number, row: number, words: number): void {
  let up = 1;
  let down = 0;
  for (let word = 0; word < words; word++) {
    const rises = table[before + word];
    const falls = table[before + words + word];
    const same = grid[row + word];
    const across = same | falls;
    const seen = same | down;
    const level = (((seen & rises) + rises) ^ rises) | seen;
    const plus = falls | ~(level | rises);
    const minus = rises & level;
    const shifted = (plus << 1) | up;
    table[at + word] = (minus << 1) | down | ~(across | shifted);
    table[at + words + word] = shifted & across;
    up = plus >>> 31;
    down = minus >>> 31;
  }
}

// For a grid of one row: the places of the unit, of which `last` is the last, are put in it first, and taken out again.
function fillListed(
  table: Int32Array,
  from: number,
  at: number,
  last: number,
  before: Int32Array,
  words: number,
): void {
  for (let i = last; i > 0; i = before[i]) grid[(i - 1) >>> 5] |= 1 << ((i - 1) & 31);
  fill(table, from, at, 0, words);
  for (let i = last; i > 0; i = before[i]) grid[(i - 1) >>> 5] = 0;
}

/** The edits from one text to another, the last first. All in one function: in two, it takes 15% longer. */
export function editsBack(from: string, to: string, most = MOST, widest = WIDEST): EditOperation[] {
  const a = read(from, left);
  const b = read(to, right);
  let row = from.length;
  let column = to.length;
  let start = 0;
  while (start < row && start < column && a[start] === b[start]) start++;
  while (row > start && column > start && a[row - 1] === b[column - 1]) {
    row--;
    column--;
  }
  row -= start;
  column -= start;
  const edits: EditOperation[] = [];
  if (row > 0 && column > 0) {
    const n = row;
    const words = (n + 31) >>> 5;
    const size = words * 2;
    if (filled) numbers.fill(0);
    filled = true;
    let kinds = 0;
    for (let i = start; i < start + n; i++) if (numbers[a[i]] === 0) numbers[a[i]] = ++kinds;
    const listed = (kinds + 1) * words > widest;
    const cells = listed ? words : (kinds + 1) * words;
    if (grid.length < cells) {
      const enough = room(cells, () => {
        grid = new Int32Array(256);
      });
      grid = new Int32Array(enough);
    }
    grid.fill(0, 0, cells);
    // The last place of each kind, and for each place the one before it with the same kind. Places count from 1.
    const last = listed ? new Int32Array(kinds + 1) : NONE;
    const before = listed ? new Int32Array(n + 1) : NONE;
    if (listed) {
      for (let i = 1; i <= n; i++) {
        const kind = numbers[a[start + i - 1]];
        before[i] = last[kind];
        last[kind] = i;
      }
    } else for (let i = 0; i < n; i++) grid[numbers[a[start + i]] * words + (i >>> 5)] |= 1 << (i & 31);

    const span = Math.min(column, Math.max(Math.floor(most / size), Math.ceil(Math.sqrt(column))));
    const table = (span + 1) * size <= small.length ? small : new Int32Array((span + 1) * size);
    const lastStretch = Math.ceil(column / span) - 1;
    table.fill(-1, 0, words);
    table.fill(0, words, size);
    // The first column of each stretch.
    const firsts = lastStretch === 0 ? table : new Int32Array((lastStretch + 1) * size);
    if (lastStretch > 0) {
      firsts.set(table.subarray(0, size));
      for (let j = 0; j < lastStretch * span; j++) {
        const at = ((j + 1) & 1) * size;
        const kind = numbers[b[start + j]];
        if (listed) fillListed(table, (j & 1) * size, at, last[kind], before, words);
        else fill(table, (j & 1) * size, at, kind * words, words);
        if ((j + 1) % span === 0) firsts.set(table.subarray(at, at + size), ((j + 1) / span) * size);
      }
    }
    for (let stretch = lastStretch; stretch >= 0 && row > 0; stretch--) {
      const first = stretch * span;
      if (lastStretch > 0) table.set(firsts.subarray(stretch * size, (stretch + 1) * size));
      for (let j = first, at = 0; j < column; j++, at += size) {
        const kind = numbers[b[start + j]];
        if (listed) fillListed(table, at, at + size, last[kind], before, words);
        else fill(table, at, at + size, kind * words, words);
      }
      // Of several shortest lists this gives the one that RapidFuzz does: a deletion where one fits, then an insertion
      // where that is shorter than pairing the two units.
      while (row > 0 && column > first) {
        const word = (row - 1) >>> 5;
        const bit = (row - 1) & 31;
        const at = (column - first) * size + word;
        if ((table[at] >>> bit) & 1) {
          row--;
          edits.push({ kind: "delete", fromIndex: start + row, toIndex: start + column });
        } else if ((table[at - size + words] >>> bit) & 1) {
          column--;
          edits.push({ kind: "insert", fromIndex: start + row, toIndex: start + column });
        } else {
          row--;
          column--;
          if (a[start + row] !== b[start + column])
            edits.push({ kind: "replace", fromIndex: start + row, toIndex: start + column });
        }
      }
    }
    for (let i = start; i < start + n; i++) numbers[a[i]] = 0;
    filled = false;
  }
  while (row > 0) edits.push({ kind: "delete", fromIndex: start + --row, toIndex: start + column });
  while (column > 0) edits.push({ kind: "insert", fromIndex: start, toIndex: start + --column });
  return edits;
}
