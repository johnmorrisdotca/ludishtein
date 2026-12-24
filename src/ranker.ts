import { checkNumber, checkWords, countFrom, keyFrom } from "./checks.js";
import { weightedRatio } from "./ratios.js";
import { checkScorer, type Scorer, scoreFrom } from "./score.js";
import { KNOWN } from "./scorers.js";
import { Best, type Part, partOf, search } from "./search.js";

/** A word that was found, and its score.
 *
 * @example
 * ```ts
 * import { ranker, type Ranked } from "@johnmorrisdotca/ludishtein-match";
 *
 * const found: Ranked | undefined = ranker(["Ontario", "Quebec"])("Quebec City");
 * console.log(found);
 * // { word: 'Quebec', index: 1, score: 90 }
 * ```
 */
export interface Ranked {
  /** The word, as it is in the list. */
  word: string;
  /** Its place in the list. */
  index: number;
  /** What the scorer gives it. */
  score: number;
}

/** How words are scored.
 *
 * @example
 * ```ts
 * import { fold, ranker, tokenSortRatio, type RankOptions } from "@johnmorrisdotca/ludishtein-match";
 *
 * const names: RankOptions = { score: tokenSortRatio, normalize: fold };
 * console.log(ranker(["Gabrielle Roy", "Réjean Ducharme"], names)("DUCHARME REJEAN"));
 * // { word: 'Réjean Ducharme', index: 1, score: 100 }
 * ```
 */
export interface RankOptions {
  /**
   * The scorer, `weightedRatio` when left out. Any of the package's similarities and ratios, or a function of your own
   * that always gives a number. Not one of its distances, which are lower for more similar texts.
   */
  score?: Scorer;
  /**
   * Changes every text before it is scored, in the list and in the query, such as `fold`. The answer still has the word
   * as it is in the list.
   */
  normalize?: (text: string) => string;
}

/** What `ranker` returns. Call it to get the word with the highest score, or `undefined` when none reaches the minimum.
 *
 * @example
 * ```ts
 * import { ranker, type Ranker } from "@johnmorrisdotca/ludishtein-match";
 *
 * const teams: Ranker = ranker(["Toronto Maple Leafs", "Montreal Canadiens", "Toronto Raptors"]);
 * console.log(teams("maple leafs toronto")?.word);
 * // Toronto Maple Leafs
 * console.log(teams.search("toronto", 2, 50).map(({ word }) => word));
 * // [ 'Toronto Maple Leafs', 'Toronto Raptors' ]
 * teams.add(["Toronto Blue Jays"]);
 * console.log(teams("blue jays")?.word, teams.size);
 * // Toronto Blue Jays 4
 * ```
 */
export interface Ranker {
  /** The word with the highest score of at least `minimum`, or with any score when that is left out. */
  (query: string, minimum?: number): Ranked | undefined;
  /**
   * The `count` words with the highest scores, highest first and then in list order. For every word that reaches a
   * score, give `Infinity` as the count.
   */
  search(query: string, count: number, minimum?: number): Ranked[];
  /** Puts words at the end of the list, without preparing the whole list again. */
  add(words: readonly string[]): void;
  /** Takes every word out of the list. */
  clear(): void;
  /** How many words the list has. */
  readonly size: number;
}

/**
 * Prepares a list of words, and returns a function that finds the one with the highest score for a query.
 *
 * It gives the answer that scoring every word would give, in a fraction of the time: what is known of each word
 * beforehand rules most of them out. Use it when texts are longer than a word, or may have more or other words than the
 * list. For typing mistakes in single words, `matcher` is faster still.
 *
 * @param words The words to choose from. The list is copied, so later changes to it are not seen; `add` and `clear`
 * change the copy.
 * @param options The scorer, and how to change the words before they are scored.
 * @returns The lookup. Of two words with the same score, it gives the first in the list.
 * @throws {TypeError} When `words` is not an array of strings, the query is not a string, `score` is not a function, is
 * one of the package's distances or gives something that is not a number, or `minimum` or `count` is not a number.
 * @throws {RangeError} When `minimum` is `NaN` or `count` is below 1.
 *
 * @example
 * ```ts
 * import { ranker } from "@johnmorrisdotca/ludishtein-match";
 *
 * const cities = ranker(["Saint John, New Brunswick", "St. John's, Newfoundland", "Victoria, British Columbia"]);
 * console.log(cities("st johns newfoundland"));
 * // { word: "St. John's, Newfoundland", index: 1, score: 80 }
 * console.log(cities("Tokyo", 60));
 * // undefined
 * ```
 */
export function ranker(words: readonly string[], { score = weightedRatio, normalize }: RankOptions = {}): Ranker {
  checkWords(words, "ranker");
  checkScorer(score);
  const known = KNOWN.get(score);
  // The words as they were given, and as they are scored.
  const originals: string[] = [];
  const texts: string[] = normalize === undefined ? originals : [];
  // Each later part is less than half as long as the one before it, so there are never many.
  const parts: Part[] = [];
  const exact = new Map<string, number>();

  function append(more: readonly string[]): void {
    const keys = normalize === undefined ? more : more.map((word) => keyFrom(word, "a word", normalize));
    let from = originals.length;
    for (let i = 0; i < more.length; i++) {
      if (known?.onlyItself && !exact.has(keys[i])) exact.set(keys[i], from + i);
      originals.push(more[i]);
      if (texts !== originals) texts.push(keys[i]);
    }
    if (known === undefined || more.length === 0) return;
    for (
      let last = parts.at(-1);
      last !== undefined && from - last.from <= 2 * (texts.length - from);
      last = parts.at(-1)
    ) {
      from = last.from;
      parts.pop();
    }
    parts.push(partOf(from === 0 ? texts : texts.slice(from), from, known));
  }

  function find(query: string, count: number, minimum: number): Ranked[] {
    const key = keyFrom(query, "the query", normalize);
    checkNumber(minimum, "minimum");
    if (Number.isNaN(minimum)) throw new RangeError("minimum must not be NaN");
    const same = count === 1 && key.length > 0 && minimum <= 100 ? exact.get(key) : undefined;
    if (same !== undefined) return [{ word: originals[same], index: same, score: 100 }];
    const best = new Best(count, minimum);
    if (known !== undefined) search(parts, key, score, known, best);
    else for (let at = 0; at < texts.length; at++) best.take(at, scoreFrom(score(key, texts[at])));
    return best.sorted().map(({ index, score: value }) => ({ word: originals[index], index, score: value }));
  }

  function rank(query: string, minimum = Number.NEGATIVE_INFINITY): Ranked | undefined {
    return find(query, 1, minimum)[0];
  }

  function bestFew(query: string, count: number, minimum = Number.NEGATIVE_INFINITY): Ranked[] {
    return find(query, countFrom(count), minimum);
  }

  function add(more: readonly string[]): void {
    checkWords(more, "add");
    append(more);
  }

  function clear(): void {
    originals.length = 0;
    texts.length = 0;
    parts.length = 0;
    exact.clear();
  }

  append(words);
  return Object.defineProperty(Object.assign(rank, { search: bestFew, add, clear }), "size", {
    get: () => originals.length,
  }) as Ranker;
}
