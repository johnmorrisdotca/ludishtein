import { firstBytes, secondBytes, toBytes } from "./bytes.js";

// The way for strings a few edits apart, however long (see limited.ts).

// So many equal units are looked for one by one, and more by comparing slices, of this many units at the least.
const NEAR = 24;
const SLICE = 32;
// From this many units on, a look at a piece from further in costs next to nothing.
const LOOK = 256;

/**
 * How many units from `i` in `a` and from `j` in `b` are the same, up to `most`. The slices double as long as they are
 * equal and halve after that, so a long run takes few steps, and the engine compares each slice many units at a time.
 */
export function alike(a: string, i: number, b: string, j: number, most: number): number {
  let same = 0;
  let size = SLICE;
  while (size <= most - same && a.slice(i + same, i + same + size) === b.slice(j + same, j + same + size)) {
    same += size;
    size *= 2;
  }
  for (; size >= SLICE; size >>= 1) {
    if (size <= most - same && a.slice(i + same, i + same + size) === b.slice(j + same, j + same + size)) same += size;
  }
  while (same < most && a.charCodeAt(i + same) === b.charCodeAt(j + same)) same++;
  return same;
}

/** The same from the end: how many units just before `n` in `a` and before `m` in `b` are the same, up to `most`. */
export function alikeEnd(a: string, n: number, b: string, m: number, most: number): number {
  let same = 0;
  let size = SLICE;
  while (size <= most - same && a.slice(n - same - size, n - same) === b.slice(m - same - size, m - same)) {
    same += size;
    size *= 2;
  }
  for (; size >= SLICE; size >>= 1) {
    if (size <= most - same && a.slice(n - same - size, n - same) === b.slice(m - same - size, m - same)) same += size;
  }
  while (same < most && a.charCodeAt(n - same - 1) === b.charCodeAt(m - same - 1)) same++;
  return same;
}

// For each diagonal, how far some path of the edits so far gets along `b`: from the start, and from the end backwards.
let ahead = new Int32Array(128);
let back = new Int32Array(128);
// The furthest of all in the last round, and in the one before it, which was on the other side.
let furthest = 0;
let before = 0;
/** How many edits it looked like when `walk` stopped. 0 when it had no idea yet. */
export let forecast = 0;
// How often `walk` has looked further in, and when it asks again.
let looks = 0;
let next = 0;

/**
 * With 1 edit, then 2, and so on: how far along each diagonal that many can get (Ukkonen, 1985), in turn from the start
 * and from the end (Myers, 1986), until the two meet. Half the edits from each side reach half as many diagonals.
 *
 * They meet at the right number and not before. A shortest path of `edits` has a place with half of them on each side,
 * and both walks get there or past it. And where they have met on a diagonal, the way on from the one costs no more
 * than the way from the other, because the table never falls along a diagonal.
 *
 * Gives `most + 1` when it takes more than `most`, and -1 as soon as it had better be done another way. It takes the
 * same strings as `within`, with at least one unit in `b`.
 */
export function walk(a: string, b: string, start: number, n: number, m: number, most: number, swaps: boolean): number {
  const goal = n - m;
  forecast = 0;
  // The work grows with the square of the edits, and that of the other ways with the length: at so many they are level.
  const level = Math.max(5, Math.sqrt(m) * 2.8 - 17);
  const turns = Math.min(most, (level * 2) | 0);
  if (goal > turns) return -1;
  // Strings that are unlike should lose no time here. One edit at an end, and the next units are the same again.
  looks = 0;
  next = 2;
  if (!near(a, b, start, start, 1) && !near(a, b, start + n - 1, start + m - 1, -1)) {
    if (m < LOOK || unlike(a, b, start, m, turns, level)) return -1;
    next = 4;
  }
  const zero = (turns >> 1) + goal + 3;
  if (ahead.length <= zero * 2) {
    back = new Int32Array(zero * 4);
    ahead = new Int32Array(zero * 4);
  }
  // Both strings differ at their first unit and at their last, so without an edit there is no way to go.
  for (let d = 1; d <= goal + 1; d++) ahead[zero - d] = ahead[zero + d] = back[zero - d] = back[zero + d] = -1;
  ahead[zero] = back[zero] = 0;
  furthest = 0;
  let tried = false;
  for (let edits = 1; edits <= turns; edits++) {
    // Bytes are quicker to read, but have to be copied. That costs by the length and saves by the edit, so the longer
    // the strings, the later. Not by the megabyte, and not when it looks like far more than the limit: then little is
    // read.
    if (!tried && edits > 2 && (forecast <= turns * 2 || turns < most) && n <= Math.min(edits * 700, 0x4000)) {
      tried = true;
      const one = a.slice(start, start + n);
      const other = b.slice(start, start + m);
      if (toBytes(one, other)) return walkBytes(one, other, edits, turns, most, level, zero, swaps);
    }
    if (step(a, b, start, n, m, edits, most, zero, swaps)) return edits;
    if (edits >= next && hopeless(a, b, start, m, edits, turns, most, level)) return -1;
  }
  return turns === most ? most + 1 : -1;
}

/** Whether one edit at `i` and `j` brings two units together that are the same. */
export const near = (a: string, b: string, i: number, j: number, way: number): boolean =>
  a.charCodeAt(i + way) === b.charCodeAt(j + way) ||
  a.charCodeAt(i + way) === b.charCodeAt(j) ||
  a.charCodeAt(i) === b.charCodeAt(j + way);

// Whether what is still to come would cost more here than all of it the other way, which stops too when it gets above
// `most`.
function hopeless(
  a: string,
  b: string,
  start: number,
  m: number,
  edits: number,
  turns: number,
  most: number,
  level: number,
): boolean {
  forecast = (edits * m) / (before + furthest + 1);
  const last = Math.min(forecast, most);
  if ((last * last - edits * edits) * forecast <= level * level * last) return false;
  next = edits * 2;
  return m < LOOK || unlike(a, b, start, m, turns, level);
}

// Many edits may have come together at the ends. In a long string, a look for a piece from further in tells.
function unlike(a: string, b: string, start: number, m: number, turns: number, level: number): boolean {
  const at = start + ((m * ((looks++ % 3) + 1)) >> 2);
  const piece = Math.ceil((m / level) * 2);
  return !a.slice(Math.max(start, at - turns), at + piece + turns).includes(b.slice(at, at + piece));
}

// One edit more: from the start when `edits` is odd, and otherwise from the end. Says whether the two sides have met.
function step(
  a: string,
  b: string,
  start: number,
  n: number,
  m: number,
  edits: number,
  most: number,
  zero: number,
  swaps: boolean,
): boolean {
  const way = edits & 1 ? 1 : -1;
  const reach = edits & 1 ? ahead : back;
  const facing = edits & 1 ? back : ahead;
  const i = edits & 1 ? start : start + n - 1;
  const j = edits & 1 ? start : start + m - 1;
  const goal = n - m;
  const mine = (edits + 1) >> 1;
  // A diagonal from which the edits left cannot bring the path home is of no use.
  const low = Math.max(-mine, goal - most + mine, -m);
  const high = Math.min(mine, goal + most - mine);
  const edge = mine + goal + 1;
  reach[zero - edge] = reach[zero + edge] = -1;
  let below = reach[zero + low - 1];
  let here = reach[zero + low];
  let top = 0;
  for (let d = low; d <= high; d++) {
    const above = reach[zero + d + 1];
    let at = Math.max(Math.max(here, above) + 1, below);
    const stop = d > goal ? n - d : m;
    if (at < stop) {
      // A swap from an earlier place would get no further than a replacement from the furthest.
      if (
        swaps &&
        at === here + 1 &&
        here >= 0 &&
        a.charCodeAt(i + way * (here + d)) === b.charCodeAt(j + way * at) &&
        a.charCodeAt(i + way * (at + d)) === b.charCodeAt(j + way * here)
      )
        at++;
      let x = i + way * (at + d);
      let y = j + way * at;
      if (at < stop && a.charCodeAt(x) === b.charCodeAt(y)) {
        const soon = Math.min(at + NEAR, stop);
        do {
          at++;
          x += way;
          y += way;
        } while (at < soon && a.charCodeAt(x) === b.charCodeAt(y));
        if (at === soon && at < stop)
          at += way > 0 ? alike(a, x, b, y, stop - at) : alikeEnd(a, x + 1, b, y + 1, stop - at);
      }
    } else at = stop;
    // The same diagonal seen from the other side: together they have all of it.
    if (at + facing[zero + goal - d] >= m) return true;
    if (at > top) top = at;
    reach[zero + d] = at;
    below = here;
    here = above;
  }
  before = furthest;
  furthest = top;
  return false;
}

// `walk` from `edits` on, for strings that bytes.ts holds as bytes. It is `step` again, written out for either side and
// without a call for each edit, which makes it half as quick again.
function walkBytes(
  a: string,
  b: string,
  edits: number,
  turns: number,
  most: number,
  level: number,
  zero: number,
  swaps: boolean,
): number {
  const n = a.length;
  const m = b.length;
  const goal = n - m;
  const one = firstBytes;
  const other = secondBytes;
  for (; edits <= turns; edits++) {
    const mine = (edits + 1) >> 1;
    const low = Math.max(-mine, goal - most + mine, -m);
    const high = Math.min(mine, goal + most - mine);
    const edge = mine + goal + 1;
    let top = 0;
    if (edits & 1) {
      ahead[zero - edge] = ahead[zero + edge] = -1;
      let below = ahead[zero + low - 1];
      let here = ahead[zero + low];
      for (let d = low; d <= high; d++) {
        const above = ahead[zero + d + 1];
        let at = Math.max(Math.max(here, above) + 1, below);
        const stop = d > goal ? n - d : m;
        if (at < stop) {
          if (swaps && at === here + 1 && here >= 0 && one[d + here] === other[at] && one[d + at] === other[here]) at++;
          if (at < stop && one[d + at] === other[at]) {
            const soon = Math.min(at + NEAR * 2, stop);
            do at++;
            while (at < soon && one[d + at] === other[at]);
            if (at === soon && at < stop) at += alike(a, d + at, b, at, stop - at);
          }
        } else at = stop;
        if (at + back[zero + goal - d] >= m) return edits;
        if (at > top) top = at;
        ahead[zero + d] = at;
        below = here;
        here = above;
      }
    } else {
      back[zero - edge] = back[zero + edge] = -1;
      let below = back[zero + low - 1];
      let here = back[zero + low];
      for (let d = low; d <= high; d++) {
        const above = back[zero + d + 1];
        let at = Math.max(Math.max(here, above) + 1, below);
        const stop = d > goal ? n - d : m;
        if (at < stop) {
          if (
            swaps &&
            at === here + 1 &&
            here >= 0 &&
            one[n - 1 - d - here] === other[m - 1 - at] &&
            one[n - 1 - d - at] === other[m - 1 - here]
          )
            at++;
          if (at < stop && one[n - 1 - d - at] === other[m - 1 - at]) {
            const soon = Math.min(at + NEAR * 2, stop);
            do at++;
            while (at < soon && one[n - 1 - d - at] === other[m - 1 - at]);
            if (at === soon && at < stop) at += alikeEnd(a, n - d - at, b, m - at, stop - at);
          }
        } else at = stop;
        if (at + ahead[zero + goal - d] >= m) return edits;
        if (at > top) top = at;
        back[zero + d] = at;
        below = here;
        here = above;
      }
    }
    before = furthest;
    furthest = top;
    if (edits >= next && hopeless(a, b, 0, m, edits, turns, most, level)) return -1;
  }
  return turns === most ? most + 1 : -1;
}
