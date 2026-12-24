import { SLACK } from "./bounds.js";
import { checkNumber, countFrom, keyFrom } from "./checks.js";
import { highestOf } from "./fields.js";
import { type RankOptions, ranker } from "./ranker.js";
import { weightedRatio } from "./ratios.js";
import { scoreFrom } from "./score.js";
import { Best } from "./search.js";

/** One field of a record to look in.
 *
 * @example
 * ```ts
 * import type { RecordKey } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * interface Book { title: string; author?: string }
 * const keys: RecordKey<Book>[] = [
 *   { get: (book) => book.title, weight: 2 },
 *   { get: (book) => book.author ?? "" },
 * ];
 * console.log(keys.map(({ get }) => get({ title: "Obasan", author: "Joy Kogawa" })));
 * // [ 'Obasan', 'Joy Kogawa' ]
 * ```
 */
export interface RecordKey<T> {
  /** Gives the text of the field. */
  get: (record: T) => string;
  /** How much the field counts next to the others. 1 when left out. */
  weight?: number;
}

/** A record that was found.
 *
 * @example
 * ```ts
 * import { type RankedRecord, recordRanker } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * const cities = [{ name: "Regina" }, { name: "Halifax" }];
 * const found: RankedRecord<{ name: string }> | undefined = recordRanker(cities, [{ get: ({ name }) => name }])("Halifax");
 * console.log(found);
 * // { record: { name: 'Halifax' }, index: 1, score: 100, scores: [ 100 ] }
 * ```
 */
export interface RankedRecord<T> {
  /** The record, as it is in the list. */
  record: T;
  /** Its place in the list. */
  index: number;
  /** The mean of the scores of its fields, by their weights. */
  score: number;
  /** The score of each field, in the order of the keys. */
  scores: number[];
}

/** What `recordRanker` returns. Call it to get the record with the highest score, or `undefined` when none reaches the
 * minimum.
 *
 * @example
 * ```ts
 * import { recordRanker, type RecordRanker } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * const byName: RecordRanker<{ name: string }> = recordRanker([{ name: "Banff" }, { name: "Jasper" }], [{ get: ({ name }) => name }]);
 * console.log(byName("Jaspar")?.record.name, byName.search("Jaspar", 5, 50).length);
 * // Jasper 1
 * ```
 */
export interface RecordRanker<T> {
  /** The record with the highest score of at least `minimum`, or with any score when that is left out. */
  (query: string, minimum?: number): RankedRecord<T> | undefined;
  /**
   * The `count` records with the highest scores, highest first and then in list order. For every record that reaches a
   * score, give `Infinity` as the count.
   */
  search(query: string, count: number, minimum?: number): RankedRecord<T>[];
}

// How many records to ask of each field at first.
const FIRST = 16;

/**
 * Prepares a list of records, and returns a function that finds the ones most similar to a query by several fields at
 * once, such as the title and the author of a book.
 *
 * Each field gets a score of its own, and the score of the record is their mean, by weight. It gives the answer that
 * scoring every field of every record would give, and most often without doing so.
 *
 * @param records The records to choose from. The list is copied and the fields are read once, so later changes are not
 * seen.
 * @param keys The fields, and how much each one counts.
 * @param options The scorer, and how to change the texts before they are scored, as for `ranker`.
 * @returns The lookup. Of two records with the same score, it gives the first in the list.
 * @throws {TypeError} When `records` or `keys` is not an array, there are no keys, a field or the query is not a
 * string, `score` is not a function, is one of the package's distances or gives something that is not a number, or a
 * weight, `minimum` or `count` is not a number.
 * @throws {RangeError} When a weight is below 0 or infinite, all weights are 0, `minimum` is `NaN` or `count` is below
 * 1.
 *
 * @example
 * ```ts
 * import { recordRanker } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * const books = [
 *   { title: "The Stone Angel", author: "Margaret Laurence" },
 *   { title: "The Blind Assassin", author: "Margaret Atwood" },
 *   { title: "Life of Pi", author: "Yann Martel" },
 * ];
 * const find = recordRanker(books, [{ get: ({ title }) => title, weight: 0.7 }, { get: ({ author }) => author, weight: 0.3 }]);
 * console.log(find("blind asassin")?.record.author);
 * // Margaret Atwood
 * console.log(find.search("margaret", 2).map(({ index }) => index));
 * // [ 0, 1 ]
 * ```
 */
export function recordRanker<T>(
  records: readonly T[],
  keys: readonly RecordKey<T>[],
  { score = weightedRatio, normalize }: RankOptions = {},
): RecordRanker<T> {
  if (!Array.isArray(records)) throw new TypeError("recordRanker takes an array of records");
  if (!Array.isArray(keys) || keys.length === 0)
    throw new TypeError("recordRanker takes an array of keys, one or more");
  const originals: T[] = records.slice();
  const total = originals.length;
  const weights = keys.map(({ weight = 1 }) => {
    checkNumber(weight, "a weight");
    if (!(weight >= 0 && weight < Number.POSITIVE_INFINITY)) throw new RangeError("a weight must be 0 or more");
    return weight;
  });
  const whole = weights.reduce((sum, weight) => sum + weight, 0);
  if (whole === 0) throw new RangeError("at least one weight must be above 0");
  const fields = keys.map(({ get }, key) =>
    originals.map((record, i) => keyFrom(get(record), `field ${key} of records[${i}]`, normalize)),
  );
  const mean = (scores: readonly number[]): number => {
    let sum = 0;
    for (let key = 0; key < weights.length; key++) sum += scores[key] * weights[key];
    return sum / whole;
  };
  const highest = highestOf(fields, score, mean);
  const rankers = highest === undefined ? fields.map((texts) => ranker(texts, { score })) : [];

  function find(query: string, wanted: number, minimum: number): RankedRecord<T>[] {
    const text = keyFrom(query, "the query", normalize);
    checkNumber(minimum, "minimum");
    if (Number.isNaN(minimum)) throw new RangeError("minimum must not be NaN");
    const best = new Best(wanted, minimum);
    const scoresOf = new Map<number, number[]>();
    const looked = new Uint8Array(total);
    const look = (index: number): void => {
      if (looked[index] === 1) return;
      looked[index] = 1;
      const scores: number[] = [];
      for (const texts of fields) scores.push(scoreFrom(score(text, texts[index])));
      const value = mean(scores);
      if (value >= best.needed) scoresOf.set(index, scores);
      best.take(index, value);
    };

    if (highest !== undefined) highest(text, look, () => best.needed);
    else if (!lookByFields(text, Math.max(FIRST, wanted), look, () => best.needed))
      for (let index = 0; index < total; index++) look(index);
    return best.sorted().map(({ index, score: value }) => ({
      record: originals[index],
      index,
      score: value,
      scores: scoresOf.get(index) as number[],
    }));
  }

  // Looks at the best few of every field, and returns whether no other record can be among those wanted.
  function lookByFields(text: string, depth: number, look: (index: number) => void, needed: () => number): boolean {
    if (depth * 4 * keys.length > total) return false;
    const lists = rankers.map((rank) => rank.search(text, depth));
    for (const list of lists) for (const { index } of list) look(index);
    // A record in none of these lists scores no higher in any field than the last one of each (Fagin, Lotem and Naor,
    // 2001).
    if (mean(lists.map((list) => list[depth - 1].score)) < needed()) return true;
    // The least a record needs in one field, when it has the best score there is in all the others. The field where
    // that is nearest to the best has the fewest records to look at.
    const tops = lists.map((list) => list[0].score);
    if (!Number.isFinite(mean(tops) - needed())) return false;
    const least = tops.map((top, key) =>
      weights[key] === 0 ? Number.NEGATIVE_INFINITY : top - ((mean(tops) - needed()) * whole) / weights[key] - SLACK,
    );
    const gaps = least.map((score, key) => (tops[key] - score) / (tops[key] || 1));
    const key = gaps.indexOf(Math.min(...gaps));
    const most = total >> 4;
    const list = rankers[key].search(text, most, least[key]);
    for (const { index } of list) look(index);
    return list.length < most;
  }

  function rank(query: string, minimum = Number.NEGATIVE_INFINITY): RankedRecord<T> | undefined {
    return find(query, 1, minimum)[0];
  }

  function bestFew(query: string, count: number, minimum = Number.NEGATIVE_INFINITY): RankedRecord<T>[] {
    return find(query, countFrom(count), minimum);
  }

  return Object.assign(rank, { search: bestFew });
}
