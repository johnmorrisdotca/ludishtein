import { percent } from "./partial.js";
import { isSpace } from "./words.js";

// What can be known about the score of two texts without comparing them: with `common` letters in common at most,
// whatever their order, no subsequence of both is longer than that.

/**
 * The lengths of a typed text and of a word in a list, and what is left of each at the least once white space is single
 * and words that come twice are out.
 */
export interface Sizes {
  typed: number;
  typedWords: number;
  length: number;
  lengthWords: number;
}

/** Bounds are worked out with the same divisions as scores, and this is far more than the rounding of those. */
export const SLACK = 1e-9;

/** The highest score there can be for two texts that share no word. It never falls as `common` rises. */
export type Bound = (common: number, sizes: Sizes) => number;

const whole = (common: number, n: number, m: number): number => percent(Math.min(common, n, m), n + m);

// Of the lengths from `least` to `most`, the one that scores highest is the nearest to what is in common.
const nearest = (common: number, least: number, most: number): number => Math.max(least, Math.min(most, common));

// A part of the longer text has at least the units it has in common with the shorter one.
function part(common: number, n: number, m: number): number {
  const shorter = Math.min(n, m);
  const most = Math.min(common, shorter);
  return percent(most, shorter + most);
}

function jaroMost(common: number, n: number, m: number): number {
  if (n + m === 0) return 1;
  return common === 0 ? 0 : (Math.min(1, common / n) + Math.min(1, common / m) + 1) / 3;
}

export const ratioBound: Bound = (common, { typed, length }) => whole(common, typed, length);
export const wordsBound: Bound = (common, { typed, typedWords, length, lengthWords }) =>
  whole(common, nearest(common, typedWords, typed), nearest(common, lengthWords, length));
export const partBound: Bound = (common, { typed, length }) => part(common, typed, length);
export const partWordsBound: Bound = (common, { typedWords, lengthWords }) => part(common, typedWords, lengthWords);
export const jaroBound: Bound = (common, { typed, length }) => jaroMost(common, typed, length);
export const similarityBound: Bound = (common, { typed, length }) =>
  typed + length === 0 ? 1 : Math.min(common, typed, length) / Math.max(typed, length);

export const winklerBound: Bound = (common, { typed, length }) => {
  const most = jaroMost(common, typed, length);
  return most + 0.4 * (1 - most);
};

export const weightedBound: Bound = (common, sizes) => {
  const shorter = Math.min(sizes.typed, sizes.length);
  const longer = Math.max(sizes.typed, sizes.length);
  const plain = ratioBound(common, sizes);
  if (longer < shorter * 1.5) return Math.max(plain, wordsBound(common, sizes) * 0.95);
  const scale = longer <= shorter * 8 ? 0.9 : 0.6;
  return Math.max(plain, partBound(common, sizes) * scale, partWordsBound(common, sizes) * 0.95 * scale);
};

/**
 * The highest `tokenSetRatio` of two texts that share words `both` units long in all, when the words that only one of
 * them has are `one` and `other` units long.
 */
export function sharedWordsBound(both: number, one: number, other: number, common: number): number {
  if (one === 0 || other === 0) return 100;
  const rest = Math.min(common, one, other);
  return Math.max(
    percent(both + 1 + rest, 2 * (both + 1) + one + other),
    percent(both, 2 * both + 1 + Math.min(one, other)),
  );
}

/** How many numbers `lettersInto` writes. */
export const LEVELS = 4;

const counts = new Uint8Array(32);

/**
 * Writes down the letters of a text for `commonMost`: a bit for each kind of letter it has, for each it has twice and
 * for each it has three times, and how many more there are.
 */
export function lettersInto(text: string, into: Int32Array, at: number): void {
  counts.fill(0);
  into[at] = 0;
  into[at + 1] = 0;
  into[at + 2] = 0;
  into[at + 3] = 0;
  for (let i = 0; i < text.length; i++) {
    const unit = text.charCodeAt(i);
    // All white space is one letter, because sorted words have a space for any of it.
    const letter = isSpace(unit) ? 0 : unit & 31;
    const times = counts[letter];
    if (times === 3) into[at + 3]++;
    else {
      into[at + times] |= 1 << letter;
      counts[letter]++;
    }
  }
}

/**
 * For each text of a list, how many letters it has in common with the typed one at the most. Kinds of letter that share
 * a bit only make the number larger.
 */
export function commonMost(typed: Int32Array, letters: Int32Array, total: number, into: Int32Array): void {
  const [once, twice, thrice, more] = typed;
  for (let i = 0, at = 0; i < total; i++, at += LEVELS) {
    let one = once & letters[at];
    let two = twice & letters[at + 1];
    let three = thrice & letters[at + 2];
    const beyond = letters[at + 3];
    // The bits set in all three, counted together.
    one -= (one >>> 1) & 0x55555555;
    two -= (two >>> 1) & 0x55555555;
    three -= (three >>> 1) & 0x55555555;
    const fours =
      (one & 0x33333333) +
      ((one >>> 2) & 0x33333333) +
      (two & 0x33333333) +
      ((two >>> 2) & 0x33333333) +
      (three & 0x33333333) +
      ((three >>> 2) & 0x33333333);
    into[i] =
      (Math.imul((fours & 0x0f0f0f0f) + ((fours >>> 4) & 0x0f0f0f0f), 0x01010101) >>> 24) + Math.min(beyond, more);
  }
}
