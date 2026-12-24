import { checkNumber, checkTexts } from "./checks.js";
import { room } from "./room.js";
import { left, resize, right } from "./units.js";

const places = new Int32Array(0x10000);

const heads = new Int32Array(0x10000);
let next = new Int32Array(256);
const TAKEN = -1;

// Half of the units that are out of order is rounded down, as in Winkler's own program.
function score(pairs: number, moved: number, n: number, m: number): number {
  return pairs === 0 ? 0 : (pairs / n + pairs / m + (pairs - (moved >> 1)) / pairs) / 3;
}

// Bit i of `open` is 1 while place i of the shorter text has no partner, and `reach` has the places near enough to the
// unit at hand. Each unit takes the first open place that holds the same unit.
function oneWord(shorter: string, longer: string, n: number, m: number, range: number): number {
  const units = resize(left, n);
  const partners = resize(right, n + 1);
  for (let i = 0; i < n; i++) {
    const unit = shorter.charCodeAt(i);
    units[i] = unit;
    places[unit] |= 1 << i;
  }
  const last = Math.min(m, n + range);
  let open = -1;
  let reach = range > 30 ? -1 : (2 << range) - 1;
  let pairs = 0;
  for (let j = 0; j < last; j++) {
    const unit = longer.charCodeAt(j);
    const can = places[unit] & open & reach;
    open ^= can & -can;
    partners[pairs] = unit;
    pairs += (can | -can) >>> 31;
    reach = j < range ? (reach << 1) | 1 : reach << 1;
  }
  let moved = 0;
  for (let i = 0, k = 0; i < n; i++) {
    const unit = units[i];
    places[unit] = 0;
    const has = (~open >>> i) & 1;
    moved += (unit === partners[k] ? 0 : 1) & has;
    k += has;
  }
  return score(pairs, moved, n, m);
}

// For longer texts, the places of each unit in the shorter one are a list from first to last. What is too far back for
// one unit of the longer text is too far back for all that follow, so no list is gone through twice and the time grows
// with the length and not with its square.
function byLists(shorter: string, longer: string, n: number, m: number, range: number): number {
  const units = resize(left, n);
  const partners = resize(right, n + 1);
  if (next.length <= n) {
    const size = room(n + 1, () => {
      next = new Int32Array(256);
    });
    next = new Int32Array(size);
  }
  for (let i = n; i > 0; i--) {
    const unit = shorter.charCodeAt(i - 1);
    units[i - 1] = unit;
    next[i] = heads[unit];
    heads[unit] = i;
  }
  const last = Math.min(m, n + range);
  let pairs = 0;
  for (let j = 1; j <= last; j++) {
    const unit = longer.charCodeAt(j - 1);
    let at = heads[unit];
    if (at === 0) continue;
    while (at !== 0 && at < j - range) at = next[at];
    heads[unit] = at;
    if (at !== 0 && at <= j + range) {
      partners[pairs++] = unit;
      heads[unit] = next[at];
      next[at] = TAKEN;
    }
  }
  let moved = 0;
  for (let i = 0, k = 0; i < n; i++) {
    const unit = units[i];
    heads[unit] = 0;
    if (next[i + 1] === TAKEN && unit !== partners[k++]) moved++;
  }
  return score(pairs, moved, n, m);
}

function jaroOf(first: string, second: string): number {
  if (first === second) return 1;
  const shorter = first.length <= second.length ? first : second;
  const longer = first.length <= second.length ? second : first;
  const n = shorter.length;
  const m = longer.length;
  if (n === 0) return 0;
  const range = m > 3 ? (m >> 1) - 1 : 0;
  return n <= 32 ? oneWord(shorter, longer, n, m, range) : byLists(shorter, longer, n, m, range);
}

/**
 * The Jaro similarity, made for matching the names of people. It counts the letters that both have at about the same
 * place, and takes some off for those in another order.
 *
 * @param first One string.
 * @param second The other. The order makes no difference.
 * @returns From 0, nothing in common, to 1, the same text. Two empty strings give 1.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { jaro } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(jaro("Martha", "Marhta").toFixed(3), jaro("Dwayne", "Duane").toFixed(3));
 * // 0.944 0.822
 * ```
 */
export function jaro(first: string, second: string): number {
  checkTexts(first, second, "jaro");
  return jaroOf(first, second);
}

/**
 * The Jaro-Winkler similarity: `jaro`, raised for two strings that start with the same letters, up to four of them.
 * Names are seldom wrong at the start. Pairs with a Jaro similarity of 0.7 or less stay as they are.
 *
 * @param first One string.
 * @param second The other. The order makes no difference.
 * @param prefixWeight How much each shared letter at the start counts, 0 to 1. Above 0.25 the answer stops at 1.
 * @returns From 0, nothing in common, to 1.
 * @throws {TypeError} When either is not a string, or `prefixWeight` is not a number.
 * @throws {RangeError} When `prefixWeight` is not from 0 to 1.
 *
 * @example
 * ```ts
 * import { jaro, jaroWinkler } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(jaro("Tremblay", "Trembley").toFixed(3), jaroWinkler("Tremblay", "Trembley").toFixed(3));
 * // 0.917 0.950
 * ```
 */
export function jaroWinkler(first: string, second: string, prefixWeight = 0.1): number {
  checkTexts(first, second, "jaroWinkler");
  checkNumber(prefixWeight, "prefixWeight");
  if (!(prefixWeight >= 0 && prefixWeight <= 1)) throw new RangeError("prefixWeight must be from 0 to 1");
  const alike = jaroOf(first, second);
  if (alike <= 0.7) return alike;
  const most = Math.min(4, first.length, second.length);
  let shared = 0;
  while (shared < most && first.charCodeAt(shared) === second.charCodeAt(shared)) shared++;
  return Math.min(1, alike + shared * prefixWeight * (1 - alike));
}
