import { ones } from "./bits.js";
import { ALL, BITS, run } from "./column.js";
import { room } from "./room.js";

// A pattern of more than 31 units and the text it goes along, for one comparison at a time. Each kind of unit in the
// pattern has a number from 1, and the text is turned into those numbers, 0 for a unit the pattern does not have.
const numbers = new Int32Array(0x10000);
let text = new Uint16Array(512);
let forward = new Int32Array(1024);
let backward = new Int32Array(1024);
let column = new Int32Array(16);
let aside = new Int32Array(16);
let length = 0;
// The pattern sits against the top of its words, from bit `low` of the first one.
let low = 0;
// How many words of 31 bits the pattern takes.
let words = 0;
/**
 * How long this comparison has taken so far, in words of a table. A word takes longer when it is changed from a list.
 */
export let work = 0;
const CHANGED = 16;
const SKIPPED = 3;
// A table with a row for each kind of letter is quickest, but with thousands of kinds it would take far more room than
// the texts. Past this many numbers, or two for each unit of both texts if that is more, each kind has a list of its
// places instead: `numbers` has the first one, by the unit itself, and `next` the one after each. Places count from 1.
const WIDEST = 1 << 18;
let listed = false;
let pattern: Uint16Array = new Uint16Array(0);
let next = new Int32Array(0);
// Whether `numbers` has something in it: the lists, or what a call left that did not get to its end.
let filled = false;

/** For each unit gone through last, 1 when the subsequence got one longer with it. */
export let steps = new Uint8Array(512);
/** Room for as many more. */
export let backSteps = new Uint8Array(512);

function growRows(cells: number): void {
  const size = room(cells, () => {
    forward = new Int32Array(1024);
    backward = new Int32Array(1024);
  });
  backward = new Int32Array(size);
  forward = new Int32Array(size);
}

function growText(m: number): void {
  const size = room(m, () => {
    text = new Uint16Array(512);
    steps = new Uint8Array(512);
    backSteps = new Uint8Array(512);
  });
  steps = new Uint8Array(size);
  backSteps = new Uint8Array(size);
  text = new Uint16Array(size);
}

function growNext(places: number): void {
  const size = room(places, () => {
    pattern = new Uint16Array(0);
    next = new Int32Array(0);
  });
  next = new Int32Array(size);
}

function listPlaces(way: 1 | -1): void {
  numbers.fill(0);
  for (let i = length - 1; i >= 0; i--) {
    const unit = pattern[way === 1 ? i : length - 1 - i];
    next[low + i + 1] = numbers[unit];
    numbers[unit] = low + i + 1;
  }
}

/** Gets the first `n` units of `a` ready to go along the first `m` of `b`. */
export function setUp(a: Uint16Array, n: number, b: Uint16Array, m: number): void {
  if (filled) numbers.fill(0);
  filled = true;
  length = n;
  words = Math.ceil(n / BITS);
  low = words * BITS - n;
  let kinds = 0;
  for (let i = 0; i < n; i++) if (numbers[a[i]] === 0) numbers[a[i]] = ++kinds;
  const cells = (kinds + 1) * words;
  if (column.length < words) {
    aside = new Int32Array(words * 2);
    column = new Int32Array(words * 2);
  }
  if (text.length < m) growText(m);
  listed = cells > WIDEST && cells > 2 * (n + m);
  work = 0;
  if (listed) {
    pattern = a;
    if (next.length <= words * BITS) growNext(words * BITS + 1);
    text.set(b.subarray(0, m));
    listPlaces(1);
    return;
  }
  if (forward.length < cells) growRows(cells);
  for (let j = 0; j < m; j++) text[j] = numbers[b[j]];
  forward.fill(0, 0, cells);
  backward.fill(0, 0, cells);
  for (let i = 0, word = 0, bit = low; i < n; i++, bit++) {
    if (bit === BITS) {
      word++;
      bit = 0;
    }
    forward[numbers[a[i]] * words + word] |= 1 << bit;
    backward[numbers[a[n - 1 - i]] * words + word] |= 1 << bit;
  }
  for (let i = 0; i < n; i++) numbers[a[i]] = 0;
  filled = false;
}

// Only the words of the column that have a place of the unit change, and those that something is carried into. A word
// with no 0 in it does not change with what is carried in, and carries it on.
function runListed(at: number, way: 1 | -1, count: number): void {
  for (let j = 0, i = at; j < count; j++, i += way) {
    let place = numbers[text[i]];
    let word = 0;
    let over = 0;
    while (word < words && (place > 0 || over > 0)) {
      const following = place === 0 ? words : Math.floor((place - 1) / BITS);
      if (over === 0) word = following;
      else {
        const first = word;
        while (word < following && column[word] === ALL) word++;
        work += SKIPPED * (word - first);
        if (word === words) break;
      }
      work += CHANGED;
      const from = word * BITS + 1;
      let same = 0;
      for (; place > 0 && place < from + BITS; place = next[place]) same |= 1 << (place - from);
      const rest = column[word];
      same &= rest;
      const sum = (rest + same + over) | 0;
      column[word++] = (sum | (rest - same)) & ALL;
      over = sum >>> BITS;
    }
    steps[j] = over;
  }
}

function runAll(rows: Int32Array, at: number, way: 1 | -1, count: number): void {
  if (listed) {
    runListed(at, way, count);
    return;
  }
  work += words * count;
  steps.fill(0, 0, count);
  for (let word = 0; word < words; word += 4)
    run(rows, words, word, Math.min(4, words - word), text, at, way, count, steps, column);
}

function inColumn(): number {
  let got = 0;
  for (let word = 0; word < words; word++) got += ones(column[word] ^ ALL);
  return got;
}

/** Goes on along `count` more units of the text, from `at`. */
export const goOn = (at: number, count: number): void => runAll(forward, at, 1, count);

/**
 * Starts afresh with the part of the text that starts at `at` and is as long as the pattern: how much they have in
 * common.
 */
export function startAt(at: number): number {
  column.fill(ALL, 0, words);
  runAll(forward, at, 1, length);
  return inColumn();
}

/** The same with the part that ends before `at`, and both texts gone through from the back. */
export function startBack(at: number): number {
  if (listed) listPlaces(-1);
  column.fill(ALL, 0, words);
  runAll(backward, at - 1, -1, length);
  if (listed) listPlaces(1);
  return inColumn();
}

/** What `startAt` gives, without losing the place it is at. */
export function lookAt(at: number): number {
  const kept = column;
  column = aside;
  aside = kept;
  const common = startAt(at);
  aside = column;
  column = kept;
  return common;
}

/** Where the subsequence gets longer along the pattern, after the units gone through so far. */
export function alongPattern(into: Uint8Array): void {
  for (let i = 0, word = 0, bit = low; i < length; i++, bit++) {
    if (bit === BITS) {
      word++;
      bit = 0;
    }
    into[i] = (~column[word] >>> bit) & 1;
  }
}
