import { checkTexts } from "./checks.js";
import { room } from "./room.js";
import { left, read, right } from "./units.js";

/** The longest stretch of letters that two texts share.
 *
 * @example
 * ```ts
 * import { commonSubstring, type CommonSubstring } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * const shared: CommonSubstring = commonSubstring("Vancouver Island", "Prince Edward Island");
 * console.log(shared);
 * // { length: 7, firstStart: 9, secondStart: 13 }
 * ```
 */
export interface CommonSubstring {
  /** How many letters it has. 0 when the texts have none in common. */
  length: number;
  /** Where it starts in the first text. */
  firstStart: number;
  /** Where it starts in the second. */
  secondStart: number;
}

// For each unit, 1 + its first place in the second text, and for each place, 1 + the next place with the same unit.
const firsts = new Int32Array(0x10000);
let nexts = new Int32Array(256);
// Whether `firsts` is filled. When a call finds it so, the one before it broke off at the end of the stack. With `try`
// and `finally` in place of that, `ratcliffObershelp` takes 3% longer.
let filled = false;

function index(b: Uint16Array, m: number): void {
  if (nexts.length < m) {
    const size = room(m, () => {
      nexts = new Int32Array(256);
    });
    nexts = new Int32Array(size);
  }
  if (filled) firsts.fill(0);
  filled = true;
  for (let j = m - 1; j >= 0; j--) {
    const unit = b[j];
    nexts[j] = firsts[unit];
    firsts[unit] = j + 1;
  }
}

function clear(b: Uint16Array, m: number): void {
  for (let j = 0; j < m; j++) firsts[b[j]] = 0;
  filled = false;
}

let found = 0;
let foundA = 0;
let foundB = 0;

/**
 * The longest stretch in both `a` from `aFrom` to `aTo` and `b` from `bFrom` to `bTo`, which is known to be no longer
 * than `limit`. Of stretches of one length, the first in `a`, then the first in `b`.
 *
 * With a stretch of `found` units in hand, a longer one covers one of any `found + 1` places in a row, so only every so
 * many places of `a` are looked up.
 */
function longest(
  a: Uint16Array,
  aFrom: number,
  aTo: number,
  b: Uint16Array,
  bFrom: number,
  bTo: number,
  limit: number,
): void {
  const most = Math.min(limit, aTo - aFrom, bTo - bFrom);
  found = 0;
  foundA = aFrom;
  foundB = bFrom;
  for (let i = aFrom; i < aTo && found < most; i += found + 1) {
    for (let next = firsts[a[i]]; next !== 0 && next <= bTo; next = nexts[next - 1]) {
      if (next <= bFrom) continue;
      let from = i;
      let at = next - 1;
      while (from > aFrom && at > bFrom && a[from - 1] === b[at - 1]) {
        from--;
        at--;
      }
      let to = i + 1;
      for (let j = next; to < aTo && j < bTo && a[to] === b[j]; j++) to++;
      const length = to - from;
      if (length > found || (length === found && (from < foundA || (from === foundA && at < foundB)))) {
        found = length;
        foundA = from;
        foundB = at;
      }
    }
  }
}

// Every unit that is in a shared stretch: the longest one, and then the same again before it and after it.
function shared(
  a: Uint16Array,
  aStart: number,
  aTo: number,
  b: Uint16Array,
  bStart: number,
  bTo: number,
  limit: number,
): number {
  let aFrom = aStart;
  let bFrom = bStart;
  let most = limit;
  let total = 0;
  while (aFrom < aTo && bFrom < bTo) {
    longest(a, aFrom, aTo, b, bFrom, bTo, most);
    if (found === 0) break;
    const at = foundA;
    const other = foundB;
    most = found;
    total += most;
    // An equally long stretch before this one would have been taken first.
    if (most > 1 && at > aFrom && other > bFrom) total += shared(a, aFrom, at, b, bFrom, other, most - 1);
    aFrom = at + most;
    bFrom = other + most;
  }
  return total;
}

/**
 * The longest stretch of letters, one after another, that two texts share.
 *
 * @param first One text.
 * @param second The other.
 * @returns Its length and where it starts in each text. Of stretches of one length, the one that starts first in
 * `first`, then in `second`. For a likeness from 0 to 1, use `compare` with "commonSubstring".
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { commonSubstring } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * const { length, firstStart } = commonSubstring("Newfoundland", "the lost and found");
 * console.log("Newfoundland".slice(firstStart, firstStart + length));
 * // found
 * ```
 */
export function commonSubstring(first: string, second: string): CommonSubstring {
  checkTexts(first, second, "commonSubstring");
  const length = lettersShared(first, second);
  return { length, firstStart: length === 0 ? 0 : foundA, secondStart: length === 0 ? 0 : foundB };
}

/** How many letters the longest shared stretch has. */
export function lettersShared(first: string, second: string): number {
  const a = read(first, left);
  const b = read(second, right);
  const n = first.length;
  const m = second.length;
  index(b, m);
  longest(a, 0, n, b, 0, m, n);
  clear(b, m);
  return found;
}

/**
 * The Ratcliff-Obershelp likeness, or "gestalt pattern matching". It takes the longest stretch that both texts share,
 * then the longest on each side of it, and so on, and counts the letters it took.
 *
 * @param first One text.
 * @param second The other. The order can make a small difference when several stretches are equally long.
 * @returns Twice the letters taken over the letters of both texts: 1 for the same text, 0 for nothing in common. Two
 * empty texts give 1.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { ratcliffObershelp } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * console.log(ratcliffObershelp("WIKIMEDIA", "WIKIMANIA").toFixed(3));
 * // 0.778
 * ```
 */
export function ratcliffObershelp(first: string, second: string): number {
  checkTexts(first, second, "ratcliffObershelp");
  const n = first.length;
  const m = second.length;
  if (n + m === 0) return 1;
  const a = read(first, left);
  const b = read(second, right);
  index(b, m);
  const total = shared(a, 0, n, b, 0, m, n);
  clear(b, m);
  return (2 * total) / (n + m);
}
