import { ones } from "./bits.js";
import { checkTexts } from "./checks.js";
import { distance } from "./distance.js";
import { room } from "./room.js";
import { checkScorer, type Scorer, scoreFrom } from "./score.js";
import { left, read, right } from "./units.js";
import { isSpace } from "./words.js";

/** How `mongeElkan` compares two texts.
 *
 * @example
 * ```ts
 * import { jaroWinkler } from "@johnmorrisdotca/ludishtein-match";
 * import { mongeElkan, type WordOptions } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * const byName: WordOptions = { score: jaroWinkler, symmetric: true };
 * console.log(mongeElkan("Gordie Howe", "Howe, Gordy", byName).toFixed(3));
 * // 0.927
 * ```
 */
export interface WordOptions {
  /** How alike two words are, from 0 to 1. `similarity` when left out. */
  score?: Scorer;
  /** Ask in both directions and take the mean, so that the order of the texts makes no difference. */
  symmetric?: boolean;
}

// Where each word of a text starts, its length, which letters it has (bit 1 for a or A, bit 2 for b or B and so on) and
// how many different ones.
interface Bounds {
  count: number;
  starts: Int32Array;
  lengths: Int32Array;
  letters: Int32Array;
  kinds: Int32Array;
}
const emptyBounds = (size: number): Bounds => ({
  count: 0,
  starts: new Int32Array(size),
  lengths: new Int32Array(size),
  letters: new Int32Array(size),
  kinds: new Int32Array(size),
});
let firstWords = emptyBounds(32);
let secondWords = emptyBounds(32);

function dropWords(): void {
  firstWords = emptyBounds(32);
  secondWords = emptyBounds(32);
}

function wordsIn(units: Uint16Array, length: number, before: Bounds): Bounds {
  // There is a space between two words, so there are never more than this.
  const most = (length + 1) >> 1;
  const into = before.starts.length < most ? emptyBounds(room(most, dropWords)) : before;
  let count = 0;
  for (let i = 0; i < length; i++) {
    if (isSpace(units[i])) continue;
    const start = i;
    let letters = 0;
    do letters |= 1 << units[i++];
    while (i < length && !isSpace(units[i]));
    into.starts[count] = start;
    into.lengths[count] = i - start;
    into.letters[count] = letters;
    into.kinds[count++] = ones(letters);
  }
  into.count = count;
  return into;
}

const places = new Int32Array(0x10000);

// The Levenshtein distance from the word of `n` units that `places` holds to the units of `b` (see distance.ts).
function heldDistance(n: number, b: Uint16Array, from: number, to: number): number {
  const top = n - 1;
  let rises = -1;
  let falls = 0;
  let score = n;
  for (let j = from; j < to; j++) {
    let same = places[b[j]];
    const across = same | falls;
    same |= ((same & rises) + rises) ^ rises;
    falls |= ~(same | rises);
    rises &= same;
    score += ((falls >>> top) & 1) - ((rises >>> top) & 1);
    falls = (falls << 1) | 1;
    rises = (rises << 1) | ~(across | falls);
    falls &= across;
  }
  return score;
}

// For each word of the second text, the best any word of the first has scored with it.
let bests = new Float64Array(32);

function bySimilarity(first: string, second: string, symmetric: boolean): number {
  const a = left.units;
  const b = right.units;
  const { count } = firstWords;
  const { count: others, starts, lengths, letters, kinds } = secondWords;
  if (bests.length < others) {
    const size = room(others, () => {
      bests = new Float64Array(32);
    });
    bests = new Float64Array(size);
  }
  bests.fill(0, 0, others);
  let total = 0;
  for (let i = 0; i < count; i++) {
    const start = firstWords.starts[i];
    const n = firstWords.lengths[i];
    const mine = firstWords.letters[i];
    const kindsOfMine = firstWords.kinds[i];
    if (n <= 32) for (let k = 0; k < n; k++) places[a[start + k]] |= 1 << k;
    let best = 0;
    // From the word in the same place on, and then around: that is where the same word most often is.
    let j = i < others ? i : 0;
    for (let turn = 0; turn < others; turn++, j = j + 1 === others ? 0 : j + 1) {
      const m = lengths[j];
      const longer = Math.max(n, m);
      const goal = symmetric && bests[j] < best ? bests[j] : best;
      // Each letter that one word lacks is an edit, and so is each unit that one is longer by.
      const lacks = Math.max(kindsOfMine, kinds[j]) - ones(mine & letters[j]);
      const gap = longer - Math.min(n, m);
      if (longer - Math.max(lacks, gap) <= goal * longer) continue;
      const from = starts[j];
      const edits =
        n <= 32
          ? heldDistance(n, b, from, from + m)
          : distance(first.slice(start, start + n), second.slice(from, from + m));
      const alike = 1 - edits / longer;
      if (alike > best) best = alike;
      if (alike > bests[j]) bests[j] = alike;
      if (edits === 0 && !symmetric) break;
    }
    if (n <= 32) for (let k = 0; k < n; k++) places[a[start + k]] = 0;
    total += best;
  }
  if (!symmetric) return total / count;
  let back = 0;
  for (let j = 0; j < others; j++) back += bests[j];
  return (total / count + back / others) / 2;
}

function oneWay(from: readonly string[], to: readonly string[], score: Scorer): number {
  let total = 0;
  for (const one of from) {
    let best = 0;
    for (const other of to) best = Math.max(best, scoreFrom(score(one, other)));
    total += best;
  }
  return total / from.length;
}

const cut = (text: string, { count, starts, lengths }: Bounds): string[] =>
  Array.from({ length: count }, (_, i) => text.slice(starts[i], starts[i] + lengths[i]));

/**
 * The Monge-Elkan likeness of two names or phrases. For each word of the first it takes the word of the second that is
 * most like it, and gives the mean. Words may be in any order, and what only the second text has costs nothing.
 *
 * @param first The words to look for. Words are what white space separates.
 * @param second The words to look among. The order of the texts matters, unless `symmetric` is set.
 * @param options How to compare two words, and whether to ask in both directions.
 * @returns From 0 to 1. A text with no words is like nothing but another one with none.
 * @throws {TypeError} When either is not a string, or `score` is not a function, is one of the package's distances or
 * gives something that is not a number.
 *
 * @example
 * ```ts
 * import { mongeElkan } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * console.log(mongeElkan("Munro Alice", "Alice Ann Munro"), mongeElkan("Alice Ann Munro", "Munro Alice").toFixed(3));
 * // 1 0.733
 * ```
 */
export function mongeElkan(first: string, second: string, options?: WordOptions): number {
  checkTexts(first, second, "mongeElkan");
  const score = options?.score;
  if (score !== undefined) checkScorer(score);
  firstWords = wordsIn(read(first, left), first.length, firstWords);
  secondWords = wordsIn(read(second, right), second.length, secondWords);
  if (firstWords.count === 0 || secondWords.count === 0) return firstWords.count === secondWords.count ? 1 : 0;
  const symmetric = options?.symmetric === true;
  if (score === undefined) return bySimilarity(first, second, symmetric);
  const [mine, theirs] = [cut(first, firstWords), cut(second, secondWords)];
  const there = oneWay(mine, theirs, score);
  return symmetric ? (there + oneWay(theirs, mine, score)) / 2 : there;
}
