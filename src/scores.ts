import { checkTexts } from "./checks.js";
import { common } from "./lcs.js";
import { partial, percent } from "./partial.js";
import { left, read, right, type Units } from "./units.js";
import { compareWords, emptyWords, isSpace, onlyFirst, onlySecond, wordsOf } from "./words.js";

// What the ratios of two texts are worked out from. The texts are in `left` and `right`, their words in these two.
export const firstWords = emptyWords();
export const secondWords = emptyWords();

export function readBoth(first: string, second: string, name: string): void {
  checkTexts(first, second, name);
  read(first, left);
  read(second, right);
}

export function readWords(first: string, second: string, name: string): void {
  readBoth(first, second, name);
  wordsOf(left, firstWords);
  wordsOf(right, secondWords);
}

export const ratioOf = (a: Units, b: Units): number =>
  percent(common(a.units, 0, a.length, b.units, 0, b.length), a.length + b.length);

// The words of both texts, `both` units long, count as one text that each of the two has more to add to.
export function setScore(both: number): number {
  const one = onlyFirst.length;
  const other = onlySecond.length;
  if (one === 0 || other === 0) return both === 0 ? 0 : 100;
  const alike = common(onlyFirst.units, 0, one, onlySecond.units, 0, other);
  if (both === 0) return percent(alike, one + other);
  return Math.max(
    percent(both + 1 + alike, 2 * (both + 1) + one + other),
    percent(both, 2 * both + 1 + Math.min(one, other)),
  );
}

export function anyOrderScore(): number {
  const both = compareWords(firstWords, secondWords);
  const inOrder = ratioOf(firstWords, secondWords);
  // With no word in common and none twice, the two are the same comparison.
  if (both === 0 && onlyFirst.length === firstWords.length && onlySecond.length === secondWords.length) return inOrder;
  return Math.max(inOrder, setScore(both));
}

export function partSetScore(both: number): number {
  if (both > 0) return 100;
  return onlyFirst.length === 0 || onlySecond.length === 0 ? 0 : partial(onlyFirst, onlySecond);
}

export function anyPartScore(above: number): number {
  if (compareWords(firstWords, secondWords) > 0) return 100;
  const inOrder = partial(firstWords, secondWords, above);
  if (onlyFirst.length === firstWords.length && onlySecond.length === secondWords.length) return inOrder;
  return partial(onlyFirst, onlySecond, inOrder);
}

function isWord({ units, length }: Units): boolean {
  for (let i = 0; i < length; i++) if (isSpace(units[i])) return false;
  return true;
}

// A little under a score that is already sure of its place, so that rounding never puts a worse one above it.
const under = (score: number, weight: number): number => score / weight - 1e-9;

export function weightedScore(): number {
  const shorter = Math.min(left.length, right.length);
  const longer = Math.max(left.length, right.length);
  if (shorter === 0) return 0;
  // Two single words are the same comparison in any order.
  const single = isWord(left) && isWord(right);
  if (longer < shorter * 1.5) {
    const plain = ratioOf(left, right);
    if (plain >= 95 || single) return plain;
    wordsOf(left, firstWords);
    wordsOf(right, secondWords);
    return Math.max(plain, anyOrderScore() * 0.95);
  }
  const scale = longer <= shorter * 8 ? 0.9 : 0.6;
  let best = 0;
  if (!single) {
    wordsOf(left, firstWords);
    wordsOf(right, secondWords);
    // Texts that share a word have most of their score at once, and the rest is then soon ruled out.
    if (compareWords(firstWords, secondWords) > 0) best = 100 * 0.95 * scale;
  }
  best = Math.max(best, partial(left, right, under(best, scale)) * scale);
  if (!single && best < 95 * scale) best = Math.max(best, anyPartScore(under(best, 0.95 * scale)) * 0.95 * scale);
  // The whole texts differ so much in length that they seldom score higher than a part.
  return percent(shorter, shorter + longer) > best ? Math.max(best, ratioOf(left, right)) : best;
}
