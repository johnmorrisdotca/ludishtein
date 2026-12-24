import { firstBytes, secondBytes, toBytes } from "./bytes.js";
import { room } from "./room.js";
import { emptyUnits, left, read, resize, right, type Units } from "./units.js";

// Counts what two texts have in common, by letter or by group of letters. Repeats count.

/** How many groups the first text has, the second, and both together. */
export let firstTotal = 0;
export let secondTotal = 0;
export let shared = 0;
/** The same as two lists of how often each group comes: the product of the lists, and of each with itself. */
export let product = 0;
export let firstSquare = 0;
export let secondSquare = 0;

type Groups = Uint16Array | Int32Array;

// How often each group comes in the first text and, in the next place, in the second. All zeros between calls.
const letters = new Int32Array(0x20000);
const ascii = new Int32Array(0x100);

function sharedLetters(first: string, second: string, n: number, m: number): number {
  let same = 0;
  if (toBytes(first, second)) {
    const a = firstBytes;
    const b = secondBytes;
    for (let i = 0; i < n; i++) ascii[a[i]]++;
    for (let j = 0; j < m; j++) {
      const unit = b[j];
      const count = ascii[unit];
      const has = -count >>> 31;
      ascii[unit] = count - has;
      same += has;
    }
    ascii.fill(0);
    return same;
  }
  for (let i = 0; i < n; i++) letters[first.charCodeAt(i)]++;
  for (let j = 0; j < m; j++) {
    const unit = second.charCodeAt(j);
    const count = letters[unit];
    const has = -count >>> 31;
    letters[unit] = count - has;
    same += has;
  }
  for (let i = 0; i < n; i++) letters[first.charCodeAt(i)] = 0;
  return same;
}

function squareLetters(n: number, m: number): void {
  const a = firstBytes;
  const b = secondBytes;
  let firstRepeats = 0;
  let secondRepeats = 0;
  let times = 0;
  for (let i = 0; i < n; i++) firstRepeats += ascii[a[i] << 1]++;
  for (let j = 0; j < m; j++) {
    const at = b[j] << 1;
    times += ascii[at];
    secondRepeats += ascii[at | 1]++;
  }
  ascii.fill(0);
  firstSquare = n + 2 * firstRepeats;
  secondSquare = m + 2 * secondRepeats;
  product = times;
}

function sharedGroups(a: Groups, n: number, b: Groups, m: number, counts: Int32Array): void {
  let same = 0;
  for (let i = 0; i < n; i++) counts[a[i]]++;
  for (let j = 0; j < m; j++) {
    const group = b[j];
    const count = counts[group];
    const has = -count >>> 31;
    counts[group] = count - has;
    same += has;
  }
  for (let i = 0; i < n; i++) counts[a[i]] = 0;
  shared = same;
}

function squareGroups(a: Groups, n: number, b: Groups, m: number, counts: Int32Array): void {
  let firstRepeats = 0;
  let secondRepeats = 0;
  let times = 0;
  for (let i = 0; i < n; i++) firstRepeats += counts[a[i] << 1]++;
  for (let j = 0; j < m; j++) {
    const at = b[j] << 1;
    times += counts[at];
    secondRepeats += counts[at | 1]++;
  }
  for (let i = 0; i < n; i++) counts[a[i] << 1] = 0;
  for (let j = 0; j < m; j++) counts[(b[j] << 1) | 1] = 0;
  firstSquare = n + 2 * firstRepeats;
  secondSquare = m + 2 * secondRepeats;
  product = times;
}

const firstPairs = emptyUnits();
const secondPairs = emptyUnits();

// Two letters of one byte each make a number that is no larger than a unit, so they are counted as one. False when the
// text has a letter that does not fit.
function pairsOf(units: Uint16Array, length: number, into: Units): boolean {
  const pairs = resize(into, length);
  let before = units[0];
  let all = before;
  for (let i = 1; i < length; i++) {
    const unit = units[i];
    all |= unit;
    pairs[i - 1] = (before << 8) | unit;
    before = unit;
  }
  return all < 0x100;
}

// For groups of any other kind: both texts in one line, and for each group the first place where the same group starts.
let joined = new Uint16Array(256);
let firstPlaces = new Int32Array(256);
let secondPlaces = new Int32Array(256);
let groupCounts = new Int32Array(512);
let table = new Int32Array(512);

function placeOf(at: number, size: number, mask: number): number {
  let hash = 0;
  for (let i = 0; i < size; i++) hash = Math.imul(hash ^ joined[at + i], 0x9e3779b1);
  for (let slot = (hash ^ (hash >>> 15)) & mask; ; slot = (slot + 1) & mask) {
    const place = table[slot] - 1;
    if (place === -1) {
      table[slot] = at + 1;
      return at;
    }
    let i = 0;
    while (i < size && joined[place + i] === joined[at + i]) i++;
    if (i === size) return place;
  }
}

function findPlaces(a: Uint16Array, n: number, b: Uint16Array, m: number, size: number): void {
  const all = n + m;
  if (joined.length < all) {
    const size = room(all, () => {
      joined = new Uint16Array(256);
      firstPlaces = new Int32Array(256);
      secondPlaces = new Int32Array(256);
    });
    firstPlaces = new Int32Array(size);
    secondPlaces = new Int32Array(size);
    joined = new Uint16Array(size);
  }
  // Twice as long as the others, so it can be let go of when they are not.
  if (groupCounts.length < all * 2) {
    const size = room(all * 2, () => {
      groupCounts = new Int32Array(512);
    });
    groupCounts = new Int32Array(size);
  }
  // Never more than half full.
  const cells = 2 << (32 - Math.clz32(all));
  if (table.length < cells) {
    const size = room(cells, () => {
      table = new Int32Array(512);
    });
    table = new Int32Array(size);
  } else table.fill(0, 0, cells);
  for (let i = 0; i < n; i++) joined[i] = a[i];
  for (let j = 0; j < m; j++) joined[n + j] = b[j];
  for (let i = 0; i < firstTotal; i++) firstPlaces[i] = placeOf(i, size, cells - 1);
  for (let j = 0; j < secondTotal; j++) secondPlaces[j] = placeOf(n + j, size, cells - 1);
}

/**
 * Counts both texts in groups of `size` letters: `shared`, or the squares and the product. Returns false, with nothing
 * shared, when either is too short for one group.
 */
export function count(first: string, second: string, size: number, squares: boolean): boolean {
  const n = first.length;
  const m = second.length;
  firstTotal = Math.max(0, n - size + 1);
  secondTotal = Math.max(0, m - size + 1);
  shared = 0;
  if (firstTotal === 0 || secondTotal === 0) return false;
  if (size === 1 && !squares) {
    shared = sharedLetters(first, second, n, m);
    return true;
  }
  if (size === 1 && toBytes(first, second)) {
    squareLetters(n, m);
    return true;
  }
  const a = read(first, left);
  const b = read(second, right);
  const tally = squares ? squareGroups : sharedGroups;
  if (size === 1) tally(a, n, b, m, letters);
  else if (size === 2 && pairsOf(a, n, firstPairs) && pairsOf(b, m, secondPairs))
    tally(firstPairs.units, n - 1, secondPairs.units, m - 1, letters);
  else {
    findPlaces(a, n, b, m, size);
    tally(firstPlaces, firstTotal, secondPlaces, secondTotal, groupCounts);
  }
  return true;
}
