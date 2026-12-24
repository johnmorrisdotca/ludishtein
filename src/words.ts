import { room } from "./room.js";
import { emptyUnits, resize, type Units } from "./units.js";

const FIRST = 64;

/** The words of a text in alphabetical order, one space between them in `units`. */
export interface Words extends Units {
  count: number;
  /** Where each word starts and stops in `units`. */
  starts: Int32Array;
  stops: Int32Array;
}

export const emptyWords = (): Words => ({
  ...emptyUnits(),
  count: 0,
  starts: new Int32Array(FIRST),
  stops: new Int32Array(FIRST),
});

/** Whether a unit is white space: what Unicode calls so, and the four separators U+001C to U+001F. */
export function isSpace(unit: number): boolean {
  if (unit > 0x20 && unit < 0x85) return false;
  if (unit <= 0x20) return unit === 0x20 || (unit >= 0x09 && unit <= 0x0d) || unit >= 0x1c;
  if (unit < 0x1680) return unit === 0x85 || unit === 0xa0;
  return (
    unit === 0x1680 ||
    (unit >= 0x2000 && unit <= 0x200a) ||
    unit === 0x2028 ||
    unit === 0x2029 ||
    unit === 0x202f ||
    unit === 0x205f ||
    unit === 0x3000
  );
}

/** Below 0, 0 or above 0 as one stretch of units comes before the other, is the same or comes after it. */
export function order(a: Uint16Array, aFrom: number, aTo: number, b: Uint16Array, bFrom: number, bTo: number): number {
  const both = Math.min(aTo - aFrom, bTo - bFrom);
  for (let i = 0; i < both; i++) {
    const apart = a[aFrom + i] - b[bFrom + i];
    if (apart !== 0) return apart;
  }
  return aTo - aFrom - (bTo - bFrom);
}

// Where each word starts and stops in the text as it was.
let froms = new Int32Array(FIRST);
let tos = new Int32Array(FIRST);

// A word's first two units and then its place, as one number: most comparisons need no more than that, and only that is
// moved.
let keys = new Float64Array(FIRST);
let spare = new Float64Array(FIRST);

// A key has room for this many places. With more words than that, it holds the top half of the second unit only.
const PLACES = 2 ** 21;
const MORE = 8;

// Up to this many words are put in order by moving them one at a time, and more by merging such stretches.
const STRETCH = 16;

function growWords(count: number): void {
  const [oldFroms, oldTos] = [froms, tos];
  const size = room(count, () => {
    froms = new Int32Array(FIRST);
    tos = new Int32Array(FIRST);
    keys = new Float64Array(FIRST);
    spare = new Float64Array(FIRST);
  });
  tos = new Int32Array(size);
  keys = new Float64Array(size);
  spare = new Float64Array(size);
  froms = new Int32Array(size);
  froms.set(oldFroms);
  tos.set(oldTos);
}

// Whether the word of one key comes after the word of the other.
function after(units: Uint16Array, one: number, other: number, places: number): boolean {
  if (one - other >= places) return true;
  if (other - one >= places) return false;
  const i = (one | 0) & (places - 1);
  const j = (other | 0) & (places - 1);
  return order(units, froms[i], tos[i], units, froms[j], tos[j]) > 0;
}

function merge(units: Uint16Array, from: number, middle: number, to: number, places: number): void {
  for (let i = from; i < middle; i++) spare[i] = keys[i];
  let i = from;
  let j = middle;
  let at = from;
  while (i < middle && j < to) keys[at++] = after(units, spare[i], keys[j], places) ? keys[j++] : spare[i++];
  while (i < middle) keys[at++] = spare[i++];
}

function sortKeys(units: Uint16Array, count: number, places: number): void {
  // As plain numbers first. That leaves only words with the same start to be put in order.
  if (count > STRETCH) keys.subarray(0, count).sort();
  for (let from = 0; from < count; from += STRETCH) {
    const to = Math.min(from + STRETCH, count);
    for (let i = from + 1; i < to; i++) {
      const key = keys[i];
      let at = i;
      for (; at > from && after(units, keys[at - 1], key, places); at--) keys[at] = keys[at - 1];
      keys[at] = key;
    }
  }
  for (let size = STRETCH; size < count; size *= 2) {
    for (let middle = size; middle < count; middle += size * 2) {
      if (after(units, keys[middle - 1], keys[middle], places))
        merge(units, middle - size, middle, Math.min(middle + size, count), places);
    }
  }
}

function growPlaces(into: Words, count: number): void {
  const size = room(count, () => {
    into.starts = new Int32Array(FIRST);
    into.stops = new Int32Array(FIRST);
  });
  into.stops = new Int32Array(size);
  into.starts = new Int32Array(size);
}

/** Puts the words of a text in order. */
export function wordsOf({ units, length }: Units, into: Words): void {
  let count = 0;
  for (let i = 0; i < length; ) {
    if (isSpace(units[i])) {
      i++;
      continue;
    }
    if (count === froms.length) growWords(count * 2);
    froms[count] = i;
    while (i < length && !isSpace(units[i])) i++;
    tos[count++] = i;
  }
  const more = count > PLACES ? MORE : 0;
  const places = PLACES << more;
  for (let word = 0; word < count; word++) {
    const from = froms[word];
    const start = ((units[from] << 16) | (tos[word] - from > 1 ? units[from + 1] : 0)) >>> more;
    keys[word] = start * places + word;
  }
  sortKeys(units, count, places);
  if (into.starts.length < count) growPlaces(into, count);
  into.count = count;
  const out = resize(into, length + 1);
  let at = 0;
  for (let word = 0; word < count; word++) {
    const place = (keys[word] | 0) & (places - 1);
    if (word > 0) out[at++] = 0x20;
    into.starts[word] = at;
    for (let i = froms[place]; i < tos[place]; i++) out[at++] = units[i];
    into.stops[word] = at;
  }
  into.length = at;
}

/** The words that only one of two texts has, each once and in order. */
export const onlyFirst = emptyUnits();
export const onlySecond = emptyUnits();

function add(into: Units, { units, starts, stops }: Words, word: number): void {
  let at = into.length;
  if (at > 0) into.units[at++] = 0x20;
  for (let i = starts[word]; i < stops[word]; i++) into.units[at++] = units[i];
  into.length = at;
}

// The place of the next word that is not the same as this one.
function skip(words: Words, word: number): number {
  const { units, starts, stops, count } = words;
  let next = word + 1;
  while (next < count && order(units, starts[word], stops[word], units, starts[next], stops[next]) === 0) next++;
  return next;
}

/**
 * Fills `onlyFirst` and `onlySecond`, and returns how long the words that both texts have are, with a space between
 * them. 0 when they have none in common.
 */
export function compareWords(first: Words, second: Words): number {
  resize(onlyFirst, first.length + 1);
  resize(onlySecond, second.length + 1);
  onlyFirst.length = 0;
  onlySecond.length = 0;
  let both = 0;
  let i = 0;
  let j = 0;
  while (i < first.count && j < second.count) {
    const which = order(first.units, first.starts[i], first.stops[i], second.units, second.starts[j], second.stops[j]);
    if (which < 0) add(onlyFirst, first, i);
    else if (which > 0) add(onlySecond, second, j);
    else both += first.stops[i] - first.starts[i] + (both > 0 ? 1 : 0);
    if (which <= 0) i = skip(first, i);
    if (which >= 0) j = skip(second, j);
  }
  for (; i < first.count; i = skip(first, i)) add(onlyFirst, first, i);
  for (; j < second.count; j = skip(second, j)) add(onlySecond, second, j);
  return both;
}
