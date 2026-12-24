import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { type RecordKey, recordRanker } from "../src/extra.js";
import {
  distance,
  fold,
  jaro,
  jaroWinkler,
  partialRatio,
  quickRatio,
  ratio,
  type Scorer,
  similarity,
  tokenSetRatio,
  weightedRatio,
} from "../src/index.js";
import { seeded } from "./slow.js";

interface Book {
  title: string;
  author: string;
}
const keys: RecordKey<Book>[] = [
  { get: ({ title }) => title, weight: 0.7 },
  { get: ({ author }) => author, weight: 0.3 },
];

function library(count: number, seed: number) {
  const { next, text, edit } = seeded(seed);
  const words = Array.from({ length: 60 }, () => text(2 + Math.floor(next() * 7), "abcdefghé"));
  const phrase = (most: number) =>
    Array.from({ length: Math.floor(next() * (most + 1)) }, () => words[Math.floor(next() * words.length)]).join(" ");
  const books: Book[] = Array.from({ length: count }, () => ({ title: phrase(4), author: phrase(2) }));
  const typed = Array.from({ length: 12 }, (_, i) =>
    i === 0 ? "" : edit(i % 2 ? books[i].title : books[i].author, i % 4, "abc "),
  );
  return { books, typed };
}

function slow(
  books: readonly Book[],
  typed: string,
  weights: readonly number[],
  score: Scorer,
  count: number,
  minimum: number,
) {
  return books
    .map((record, index) => {
      const scores = [score(typed, record.title), score(typed, record.author)];
      return {
        record,
        index,
        score: (scores[0] * weights[0] + scores[1] * weights[1]) / (weights[0] + weights[1]),
        scores,
      };
    })
    .filter(({ score: value }) => value >= minimum)
    .sort((one, other) => other.score - one.score || one.index - other.index)
    .slice(0, count);
}

describe("recordRanker", () => {
  const own: Scorer = (first, second) => 0 - Math.abs(first.length - second.length);
  for (const [name, score, half] of [
    ["weightedRatio", weightedRatio, 50],
    ["tokenSetRatio", tokenSetRatio, 50],
    ["partialRatio", partialRatio, 50],
    ["ratio", ratio, 50],
    ["quickRatio", quickRatio, 50],
    ["similarity", similarity, 0.5],
    ["jaro", jaro, 0.5],
    ["jaroWinkler", jaroWinkler, 0.5],
    ["a scorer of one's own", own, -3],
  ] as const) {
    test(`gives what scoring every field gives, with ${name}`, () => {
      for (const size of [0, 1, 40, 700]) {
        const { books, typed } = library(Math.max(size, 20), size);
        const list = books.slice(0, size);
        const find = recordRanker(list, keys, { score });
        for (const text of typed) {
          assert.deepEqual(find(text), slow(list, text, [0.7, 0.3], score, 1, Number.NEGATIVE_INFINITY)[0], text);
          for (const count of [1, 3, 20, Number.POSITIVE_INFINITY]) {
            for (const minimum of [Number.NEGATIVE_INFINITY, half])
              assert.deepEqual(
                find.search(text, count, minimum),
                slow(list, text, [0.7, 0.3], score, count, minimum),
                text,
              );
          }
        }
      }
    });
  }

  test("takes a field with no weight, and weights that are left out", () => {
    const { books, typed } = library(600, 5);
    const one = recordRanker(books, [keys[0], { ...keys[1], weight: 0 }]);
    const even = recordRanker(
      books,
      keys.map(({ get }) => ({ get })),
    );
    for (const text of typed) {
      assert.deepEqual(one.search(text, 5), slow(books, text, [0.7, 0], weightedRatio, 5, 0));
      assert.deepEqual(even.search(text, 5), slow(books, text, [1, 1], weightedRatio, 5, 0));
    }
  });

  test("changes the texts before scoring them, and gives the record as it was", () => {
    const find = recordRanker([{ name: "Montréal" }, { name: "Québec" }], [{ get: ({ name }) => name }], {
      normalize: fold,
    });
    assert.deepEqual(find("QUEBEC"), { record: { name: "Québec" }, index: 1, score: 100, scores: [100] });
    assert.equal(find("QUEBEC", 101), undefined);
  });

  test("works with a scorer that gives infinite scores", () => {
    const { books } = library(200, 5);
    for (const value of [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY]) {
      const found = recordRanker(books, keys, { score: () => value }).search("abc", 3);
      assert.deepEqual(
        found.map(({ index }) => index),
        [0, 1, 2],
        String(value),
      );
    }
  });

  test("every record of a long list, the best last, takes no longer than putting them in order", () => {
    const records = Array.from({ length: 200_000 }, (_, i) => i);
    const found = recordRanker(records, [{ get: String }], { score: (_, text) => Number(text) }).search(
      "",
      Number.POSITIVE_INFINITY,
    );
    assert.deepEqual(
      found.map(({ record }) => record),
      records.reverse(),
    );
    assert.deepEqual(found[1], { record: 199_998, index: 199_998, score: 199_998, scores: [199_998] });
  });

  test("throws for a scorer that gives no number, and for a distance", () => {
    const { books } = library(200, 5);
    for (const wrong of [undefined, Number.NaN]) {
      const find = recordRanker(books, keys, { score: (_, text) => (text.length > 20 ? (wrong as number) : 1) });
      assert.throws(() => find("abc"), { name: "TypeError", message: `the score must be a number, not ${wrong}` });
    }
    assert.throws(() => recordRanker(books, keys, { score: "ratio" as unknown as Scorer }), {
      name: "TypeError",
      message: "score must be a function",
    });
    assert.throws(() => recordRanker(books, keys, { score: distance }), /a distance is lower for more similar strings/);
  });

  test("throws for what it cannot use", () => {
    const get = (record: unknown) => record as string;
    assert.throws(() => recordRanker("abc" as unknown as string[], [{ get }]), /array of records/);
    assert.throws(() => recordRanker(["a"], []), /one or more/);
    assert.throws(() => recordRanker(["a", 1], [{ get }]), /field 0 of records\[1\] must be a string/);
    assert.throws(() => recordRanker(["a"], [{ get, weight: -1 }]), RangeError);
    assert.throws(() => recordRanker(["a"], [{ get, weight: 0 }]), RangeError);
    assert.throws(() => recordRanker(["a"], [{ get, weight: "1" as unknown as number }]), {
      name: "TypeError",
      message: "a weight must be a number",
    });
    assert.throws(
      () => recordRanker(["a"], [{ get }], { normalize: () => 1 as unknown as string }),
      /normalize must return/,
    );
    const find = recordRanker(["a"], [{ get }]);
    assert.throws(() => find(1 as unknown as string), TypeError);
    assert.throws(() => find("a", Number.NaN), RangeError);
    assert.throws(() => find.search("a", 0), RangeError);
    assert.throws(() => find("a", "1" as unknown as number), TypeError);
    assert.throws(() => find.search("a", "1" as unknown as number), TypeError);
  });
});
