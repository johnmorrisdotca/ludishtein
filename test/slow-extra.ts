import type { CommonSubstring, GramOptions, MatchRating } from "../src/extra.js";
import { ALPHABETS, reference, seeded } from "./slow.js";

// The textbook forms of the measures of the second entry: plain strings, arrays and whole tables, straight from the
// papers. They share nothing with the code under test.

/** The longest common stretch by trying every pair of starts. */
export function slowSubstring(first: string, second: string): CommonSubstring {
  let best: CommonSubstring = { length: 0, firstStart: 0, secondStart: 0 };
  for (let firstStart = 0; firstStart < first.length; firstStart++) {
    for (let secondStart = 0; secondStart < second.length; secondStart++) {
      let length = 0;
      while (firstStart + length < first.length && first[firstStart + length] === second[secondStart + length])
        length++;
      if (length > best.length) best = { length, firstStart, secondStart };
    }
  }
  return best;
}

/**
 * Ratcliff and Metzener (1988): the letters in the longest common stretch, and in the same to its left and its right.
 */
export function slowGestalt(first: string, second: string): number {
  const taken = (a: string, b: string): number => {
    const { length, firstStart, secondStart } = slowSubstring(a, b);
    return length === 0
      ? 0
      : length +
          taken(a.slice(0, firstStart), b.slice(0, secondStart)) +
          taken(a.slice(firstStart + length), b.slice(secondStart + length));
  };
  return first.length + second.length === 0 ? 1 : (2 * taken(first, second)) / (first.length + second.length);
}

/**
 * Smith and Waterman (1981) as they gave it, with a cost for a gap of every length and so a loop over all of them.
 * Without `local` it is Needleman and Wunsch (1970) for any gap cost, which Gotoh (1982) answers in fewer steps.
 */
export function slowAlignment(
  first: string,
  second: string,
  local: boolean,
  match: number,
  mismatch: number,
  gap: (length: number) => number,
): number {
  const table: number[][] = [];
  let best = 0;
  for (let i = 0; i <= first.length; i++) {
    table.push([]);
    for (let j = 0; j <= second.length; j++) {
      const ways = i === 0 && j === 0 ? [0] : [];
      if (i > 0 && j > 0) ways.push(table[i - 1][j - 1] + (first[i - 1] === second[j - 1] ? match : mismatch));
      for (let k = 1; k <= i; k++) ways.push(table[i - k][j] + gap(k));
      for (let k = 1; k <= j; k++) ways.push(table[i][j - k] + gap(k));
      if (local) ways.push(0);
      table[i].push(Math.max(...ways));
      best = Math.max(best, table[i][j]);
    }
  }
  return local ? best : table[first.length][second.length];
}

/** Every group of `size` letters, one after another. */
export function slowGroups(text: string, { size = 1 }: GramOptions = {}): string[] {
  const groups: string[] = [];
  for (let i = 0; i + size <= text.length; i++) groups.push(text.slice(i, i + size));
  return groups;
}

/** How many groups two lists share, by crossing out one of the second for each of the first. */
export function slowShared(first: readonly string[], second: readonly string[]): number {
  const left = [...second];
  return first.filter((group) => {
    const at = left.indexOf(group);
    if (at !== -1) left.splice(at, 1);
    return at !== -1;
  }).length;
}

/** The dot product of two lists of counts over the product of their lengths. */
export function slowCosine(first: readonly string[], second: readonly string[]): number {
  const all = [...new Set([...first, ...second])];
  const times = (groups: readonly string[]) => all.map((group) => groups.filter((one) => one === group).length);
  const [a, b] = [times(first), times(second)];
  const product = (x: number[], y: number[]) => x.reduce((sum, value, i) => sum + value * y[i], 0);
  return product(a, b) / Math.sqrt(product(a, a) * product(b, b));
}

/**
 * Monge and Elkan (1996): the mean, over the words of the first text, of the best score with any word of the second.
 */
export function slowMongeElkan(first: string, second: string, score = slowSimilarity): number {
  const [a, b] = [first, second].map((text) => text.split(/\s+/).filter(Boolean));
  if (a.length === 0 || b.length === 0) return a.length === b.length ? 1 : 0;
  return a.reduce((sum, one) => sum + Math.max(...b.map((other) => score(one, other))), 0) / a.length;
}

export function slowSimilarity(first: string, second: string): number {
  return first === second ? 1 : 1 - reference(first, second) / Math.max(first.length, second.length);
}

/** The Match Rating Approach (Moore and others, 1977), step by step on strings. For names in plain letters. */
export function slowRating(first: string, second: string): MatchRating {
  const codeOf = (name: string): string => {
    const letters = name.toUpperCase().replace(/[^A-Z]/g, "");
    const code = letters.slice(0, 1) + letters.slice(1).replace(/[AEIOU]/g, "");
    const single = code.replace(/(.)\1+/g, "$1");
    return single.length > 6 ? single.slice(0, 3) + single.slice(-3) : single;
  };
  const codes: [string, string] = [codeOf(first), codeOf(second)];
  const sum = codes[0].length + codes[1].length;
  const minimum = sum <= 4 ? 5 : sum <= 7 ? 4 : sum <= 11 ? 3 : 2;
  if (codes.includes("")) return { codes, rating: first === second ? 6 : 0, minimum, match: first === second };
  if (Math.abs(codes[0].length - codes[1].length) >= 3) return { codes, rating: 0, minimum, match: false };
  let [a, b] = codes.map((code) => [...code]);
  for (let pass = 0; pass < 2; pass++) {
    const [one, other] = [a, b];
    a = one.filter((letter, i) => letter !== other[i]).reverse();
    b = other.filter((letter, i) => letter !== one[i]).reverse();
  }
  const rating = 6 - Math.max(a.length, b.length);
  return { codes, rating, minimum, match: rating >= minimum };
}

/** Sift4 in its simplest published form (Zackwehdex, 2014). */
export function slowSift4(first: string, second: string, maxOffset: number): number {
  let [c1, c2, common] = [0, 0, 0];
  while (c1 < first.length && c2 < second.length) {
    if (first.charAt(c1) === second.charAt(c2)) common++;
    else {
      c1 = c2 = Math.max(c1, c2);
      for (let i = 0; i < maxOffset; i++) {
        if (c1 + i < first.length && first.charAt(c1 + i) === second.charAt(c2)) {
          c1 += i;
          common++;
          break;
        }
        if (c2 + i < second.length && first.charAt(c1) === second.charAt(c2 + i)) {
          c2 += i;
          common++;
          break;
        }
      }
    }
    c1++;
    c2++;
  }
  return Math.max(first.length, second.length) - common;
}

/** Pairs that go wrong most easily, by hand. */
export const HARD: [string, string][] = [
  ["", ""],
  ["", "a"],
  ["a", "a"],
  ["a", "b"],
  ["ab", "ba"],
  ["abc", "xyz"],
  ["aaaa", "aaaaaaa"],
  ["abababab", "babababa"],
  ["a".repeat(31), "a".repeat(32)],
  ["a".repeat(33), "a".repeat(32)],
  ["ab".repeat(33), "ba".repeat(32)],
  [`${"x".repeat(40)}maple${"y".repeat(40)}`, `${"q".repeat(33)}maple`],
  ["Québec", "Quebec"],
  ["Montréal, Québec, le 24 juin, à la Saint-Jean-Baptiste", "Montreal, Quebec, le 24 juin, a la Saint-Jean-Baptiste"],
  ["東京都港区", "東京都渋谷区"],
  ["さくら さくら 弥生の空は 見渡す限り", "さくら 弥生の 空は見渡すかぎり"],
  ["🍁🍁🏒", "🍁🏒🏒"],
  ["the the cat the cat", "cat the cat the"],
  ["GATTACA", "GCATGCU"],
  ["\u0000\u0000a", "\uffff\u0000a"],
  [`${"\uffff".repeat(3)}${"a".repeat(70)}`, `${"\u0000".repeat(4)}${"a".repeat(70)}`],
  [`${"x".repeat(35)}ab`, `${"x".repeat(35)}\u0000q`],
  [`${"x".repeat(35)}\u0000q`, `${"x".repeat(35)}ab`],
];

/**
 * The pairs above, and `count` more: some unrelated, some a few edits apart, of every kind of letter and all lengths.
 */
export function pairs(count: number, longest = 70): [string, string][] {
  const { next, text, edit } = seeded(20261223 + longest);
  const alphabets = Object.values(ALPHABETS);
  const some = (i: number): [string, string] => {
    const alphabet = alphabets[i % alphabets.length];
    const near = [31, 32, 33, 63, 64, 65];
    const length =
      next() < 0.2
        ? Math.min(longest, near[Math.floor(next() * near.length)])
        : Math.floor(next() * (next() < 0.5 ? 10 : longest));
    const first = text(length, alphabet);
    return [
      first,
      next() < 0.5 ? edit(first, Math.floor(next() * 6), alphabet) : text(Math.floor(next() * longest), alphabet),
    ];
  };
  return [...HARD, ...Array.from({ length: count }, (_, i) => some(i))];
}
