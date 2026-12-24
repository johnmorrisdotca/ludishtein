import { room } from "./room.js";
import { left, read, right } from "./units.js";

// Alignment scores. With 1 for a match, 0 for a mismatch and -1 for a gap, a cell of the table is never more than 2
// above or 1 below the cell beside it. A step down a column is then two bits, and 32 cells are worked out at once (the
// idea of Myers, 1999, taken to general scores by Loving, Hernandez and Benson, 2014).
//
// `high` and `low` are the two bits of a step plus one: 0 is one down, 1 is level, 2 is one up and 3 is two up. A cell
// is one above the cell before it on the diagonal, or level with it: `gains` has the ones that are above. That is so
// where the units match, where the step from the left was two up, and where the step from above was, which runs down
// the column as the carry of a sum does.

const places = new Int32Array(0x10000);
let steps = new Uint8Array(256);
// The steps down the last column, for each 32 units.
let highs = new Int32Array(8);
let lows = new Int32Array(8);

function dropSteps(): void {
  steps = new Uint8Array(256);
  highs = new Int32Array(8);
  lows = new Int32Array(8);
}

/** The score with 1, 0 and -1: of the best parts of two texts when `local`, otherwise of the whole texts. */
export function lines(first: string, second: string, local: boolean): number {
  let a = first;
  let b = second;
  if (a.length > b.length) {
    a = second;
    b = first;
  }
  let n = a.length;
  let m = b.length;
  let start = 0;
  if (!local) {
    // Letters that both texts start or end with are always worth lining up.
    while (start < n && a.charCodeAt(start) === b.charCodeAt(start)) start++;
    while (n > start && a.charCodeAt(n - 1) === b.charCodeAt(m - 1)) {
      n--;
      m--;
    }
  }
  const same = a.length - (n - start);
  if (n === start) return local ? 0 : same - (m - start);
  if (n - start <= 32) return same + oneWord(a, b, start, n, m, local);
  return same + manyWords(read(a, left), read(b, right), start, n, m, local);
}

function oneWord(a: string, b: string, start: number, n: number, m: number, local: boolean): number {
  const size = n - start;
  const top = size - 1;
  for (let i = 0; i < size; i++) places[a.charCodeAt(start + i)] |= 1 << i;
  // Every step down the first column is one down, or level when a part may start anywhere.
  const enters = local ? 1 : 0;
  let high = 0;
  let low = -enters;
  let score = local ? 0 : -size;
  let best = 0;
  for (let j = start; j < m; j++) {
    const same = places[b.charCodeAt(j)];
    const falls = ~(high | low);
    const starts = same & falls;
    const runs = (starts + falls) ^ falls ^ starts;
    const gains = same | (high & low) | runs;
    let up = ~high & (gains | ~low);
    let odd = gains ^ low;
    score += (((up >>> top) & 1) << 1) + ((odd >>> top) & 1) - 1;
    if (score > best) best = score;
    up <<= 1;
    odd = (odd << 1) | enters;
    high = ~up & (gains | ~odd);
    low = gains ^ odd;
  }
  for (let i = 0; i < size; i++) places[a.charCodeAt(start + i)] = 0;
  if (!local) return score;
  // No step along a diagonal goes down, so the best cell is in the last line or the last column.
  for (let i = top; i > best; i--) {
    score -= (((high >>> i) & 1) << 1) + ((low >>> i) & 1) - 1;
    if (score > best) best = score;
  }
  return best;
}

// The same, 32 units of `a` at a time. The step along the bottom of each block is handed to the block below.
function manyWords(a: Uint16Array, b: Uint16Array, start: number, n: number, m: number, local: boolean): number {
  if (steps.length < m) steps = new Uint8Array(room(m, dropSteps));
  const blocks = ((n - start + 31) / 32) | 0;
  if (highs.length < blocks) {
    const size = room(blocks, dropSteps);
    lows = new Int32Array(size);
    highs = new Int32Array(size);
  }
  const carry = steps;
  const enters = local ? 1 : 0;
  carry.fill(enters, start, m);
  let score = 0;
  let best = 0;
  for (let block = 0; block < blocks; block++) {
    const from = start + block * 32;
    const size = Math.min(32, n - from);
    const top = size - 1;
    for (let i = 0; i < size; i++) places[a[from + i]] |= 1 << i;
    let high = 0;
    let low = -enters;
    for (let j = start; j < m; j++) {
      const same = places[b[j]];
      const enter = carry[j];
      const falls = ~(high | low);
      const starts = same & falls;
      const runs = ((starts + falls + ((enter + 1) >> 2)) | 0) ^ falls ^ starts;
      const gains = same | (high & low) | runs;
      const up = ~high & (gains | ~low);
      const odd = gains ^ low;
      carry[j] = (((up >>> top) & 1) << 1) | ((odd >>> top) & 1);
      const upIn = (up << 1) | (enter >> 1);
      const oddIn = (odd << 1) | (enter & 1);
      high = ~upIn & (gains | ~oddIn);
      low = gains ^ oddIn;
    }
    highs[block] = high;
    lows[block] = low;
    for (let i = 0; i < size; i++) places[a[from + i]] = 0;
  }
  score = local ? 0 : -(n - start);
  for (let j = start; j < m; j++) {
    score += carry[j] - 1;
    if (score > best) best = score;
  }
  if (!local) return score;
  for (let i = n - 1; i > best; i--) {
    score -= (((highs[i >> 5] >>> (i & 31)) & 1) << 1) + ((lows[i >> 5] >>> (i & 31)) & 1) - 1;
    if (score > best) best = score;
  }
  return best;
}

let line = new Float64Array(256);

/** The local score with any numbers, one line of the table at a time. */
export function linesLocal(first: string, second: string, match: number, mismatch: number, gap: number): number {
  const a = read(first, left);
  const b = read(second, right);
  const n = first.length;
  const m = second.length;
  if (line.length < m) {
    const size = room(m, () => {
      line = new Float64Array(256);
    });
    line = new Float64Array(size);
  }
  const row = line;
  row.fill(0, 0, m);
  let best = 0;
  for (let i = 0; i < n; i++) {
    const unit = a[i];
    let across = 0;
    let before = 0;
    for (let j = 0; j < m; j++) {
      const above = row[j];
      const side = Math.max(above, before) + gap;
      let cell = across + (unit === b[j] ? match : mismatch);
      if (side > cell) cell = side;
      if (cell < 0) cell = 0;
      if (cell > best) best = cell;
      across = above;
      before = cell;
      row[j] = cell;
    }
  }
  return best;
}
