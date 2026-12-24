import { ALL, BITS } from "./column.js";
import { alongPattern, backSteps, goOn, lookAt, setUp, startAt, startBack, steps, work } from "./pattern.js";
import type { Units } from "./units.js";
import { everyPart } from "./windows.js";

/** The score of two texts that have `common` units in common and `total` between them, 0 to 100. */
export function percent(common: number, total: number): number {
  return total === 0 ? 100 : (1 - (total - 2 * common) / total) * 100;
}

// The best part so far: its score, and where in the longer text it starts and stops.
let best = 0;
let start = 0;
let stop = 0;
// Whether that is the first of two texts as long as each other.
let inFirst = false;

// The most units a full part of `n` can have in common without being better than the best one.
const enough = (n: number): number => Math.floor((best * n) / 100 + 1e-9);

// A part is as long as the shorter text, or shorter where it is cut off by an end of the longer one. Going through a
// stretch of the longer text once gives the longest common subsequence with all of it, and no part inside the stretch
// can have a longer one. So the stretch is made longer until it has more than the best part, and the parts it has gone
// past are done.
//
// The pattern sits against the top of its words of 31 bits, so that the bit each unit carries out says whether the
// subsequence got one longer.
const places = new Int32Array(0x10000);

function oneWord(a: Uint16Array, n: number, b: Uint16Array, m: number): void {
  const low = BITS - n;
  for (let i = 0; i < n; i++) places[a[i]] |= 1 << (low + i);
  let rest = ALL;
  let got = 0;
  let j = 0;
  // The parts that begin where the longer text begins.
  for (; j < n; j++) {
    const same = places[b[j]] & rest;
    const sum = (rest + same) | 0;
    rest = (sum | (rest - same)) & ALL;
    if (sum >= 0) continue;
    got++;
    const score = percent(got, n + j + 1);
    if (score > best) {
      best = score;
      start = 0;
      stop = j + 1;
    }
  }
  let limit = enough(n);
  while (limit < n) {
    for (; j < m && got <= limit; j++) {
      const same = places[b[j]] & rest;
      const sum = (rest + same) | 0;
      rest = (sum | (rest - same)) & ALL;
      got += sum >>> BITS;
    }
    if (got <= limit) break;
    // Only a part that ends here can be better.
    const from = j - n;
    rest = ALL;
    got = 0;
    for (j = from; j < from + n; j++) {
      const same = places[b[j]] & rest;
      const sum = (rest + same) | 0;
      rest = (sum | (rest - same)) & ALL;
      got += sum >>> BITS;
    }
    if (got > limit) {
      best = percent(got, n * 2);
      start = from;
      stop = j;
      limit = got;
    }
  }
  for (let i = 0; i < n; i++) places[a[i]] = 0;
  // The parts that end where the longer text ends, by going through both texts from the back.
  if (percent(got, n + got) <= best) return;
  for (let i = 0; i < n; i++) places[a[i]] |= 1 << (BITS - 1 - i);
  rest = ALL;
  got = 0;
  for (let size = 1, found = false; size < n; size++) {
    const same = places[b[m - size]] & rest;
    const sum = (rest + same) | 0;
    rest = (sum | (rest - same)) & ALL;
    if (sum >= 0) continue;
    got++;
    const score = percent(got, n + size);
    if (score > best || (found && score === best)) {
      best = score;
      start = m - size;
      stop = m;
      found = true;
    }
  }
  for (let i = 0; i < n; i++) places[a[i]] = 0;
}

// Whether `common` units of `total` can score `best` or more. Rounding is left to `percent`.
const near = (common: number, total: number): boolean => common * 200 >= best * total - 1e-6;

// Of the parts that start or stop at one end of a text, from the longest down, the size of the best one if it is better
// than the best so far, otherwise 0. `gains` has where the `got` units in common came in. Of two as good as each other
// it takes the longer, or with `least` the shorter.
function atEnd(gains: Uint8Array, common: number, n: number, least: boolean): number {
  let got = common;
  let size = 0;
  for (let i = n; i > 0 && near(i, n + i); got -= gains[--i]) {
    if (!near(got, n + i)) continue;
    const score = percent(got, n + i);
    if (score > best || (least && size > 0 && score === best)) {
      best = score;
      size = i;
    }
  }
  return size;
}

// The full parts of `b` from `at` on, all of them together. Returns whether one has more than `most` units in common.
function allAtOnce(a: Uint16Array, n: number, b: Uint16Array, at: number, end: number, most: number): boolean {
  let limit = most;
  everyPart(a, n, b, at, end, (common, place) => {
    if (common <= limit) return;
    best = percent(common, n * 2);
    start = place;
    stop = place + n;
    limit = common;
  });
  return limit > most;
}

function manyWords(a: Uint16Array, n: number, b: Uint16Array, m: number, exact: boolean): void {
  setUp(a, n, b, m);
  // The last full part and the shorter ones at the end come first, because with a good score at hand most parts in
  // between need no look.
  let got = startBack(m);
  const last = atEnd(steps, got, n, false);
  if (last > 0) {
    start = m - last;
    stop = m;
  }
  // Two texts of one length: the column has the parts of the first text that all of the second is compared with.
  if (n === m) alongPattern(backSteps);
  // Of two parts as good as each other the first counts, so when the place matters, one that is just as good still
  // wins.
  const backBest = best;
  if (exact && last > 0) best -= 1e-6;

  got = startAt(0);
  const first = atEnd(steps, got, n, true);
  if (first > 0) {
    start = 0;
    stop = first;
  }
  let found = first > 0;
  let limit = enough(n);
  let better = -1;
  // The full parts between the first and the last.
  for (let j = n; j < m - 1 && limit < n; ) {
    const count = Math.min(m - 1 - j, 2 * (limit - got) + 2);
    goOn(j, count);
    let passed = 0;
    for (; passed < count && got <= limit; passed++) got += steps[passed];
    j += passed;
    if (got <= limit) continue;
    // Starting afresh at nearly every place, as with a text of one letter in one of two, would take a step for each
    // word of the pattern as many times as the longer text has cells. What is left is then done in a step for each
    // cell.
    if (work > 5 * n * m) {
      if (allAtOnce(a, n, b, j - n, m - 1, limit)) found = true;
      break;
    }
    got = startAt(j - n);
    if (got > limit) {
      best = percent(got, n * 2);
      start = j - n;
      stop = j;
      found = true;
      limit = got;
      // Better twice in a row, so this may be the way into a part that is nearly the same, with one a little better at
      // every place. A look at where that part would end saves starting afresh at each of them.
      const from = j - got;
      if (better !== j - 1) better = j;
      else if (got < n && from + n < m - 1) {
        const common = lookAt(from);
        // When the place matters, an earlier part may be just as good.
        if (exact) limit = Math.max(limit, common - 1);
        else if (common > limit) {
          best = percent(common, n * 2);
          start = from;
          stop = from + n;
          limit = common;
        }
      }
    }
  }
  if (!found) best = backBest;
  if (n !== m) return;
  alongPattern(steps);
  const firstOfPattern = atEnd(steps, got, n, true);
  const lastOfPattern = atEnd(backSteps, got, n, false);
  if (firstOfPattern + lastOfPattern === 0) return;
  inFirst = true;
  start = lastOfPattern > 0 ? n - lastOfPattern : 0;
  stop = lastOfPattern > 0 ? n : firstOfPattern;
}

/** Where `partial` found the best part in the longer text. */
export const partStart = (): number => start;
export const partStop = (): number => stop;

/** Whether, of two texts as long as each other, the first one has it. */
export const partInFirst = (): boolean => inFirst;

/**
 * The best score of the shorter text with any part of the longer, or `above` when none is better than that. For two
 * texts of one length, a part of either one counts, and one of the second goes first. Only with `exact` is the place
 * that of the first of several parts as good as each other.
 */
export function partial(first: Units, second: Units, above = 0, exact = false): number {
  best = above;
  start = 0;
  stop = 0;
  inFirst = false;
  const n = first.length;
  const m = second.length;
  if (n === 0 || m === 0) return n === m ? 100 : above;
  const shorter = n <= m ? first : second;
  const longer = n <= m ? second : first;
  if (shorter.length > BITS) manyWords(shorter.units, shorter.length, longer.units, longer.length, exact);
  else {
    oneWord(shorter.units, shorter.length, longer.units, longer.length);
    if (n === m && best < 100) {
      const before = best;
      oneWord(second.units, m, first.units, n);
      inFirst = best > before;
    }
  }
  return best;
}
