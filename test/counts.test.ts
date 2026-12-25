import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { closest, matcher } from "../src/index.js";
import * as small from "../src/small.js";
import { ALPHABETS, reference, referenceSwaps, seeded } from "./slow.js";

// The closest words by the textbook: the distance first, then the larger count, then the place in the list.
function slow(query: string, words: readonly string[], counts: readonly number[], limit: number, swaps: boolean) {
  const measure = swaps ? referenceSwaps : reference;
  return words
    .map((word, index) => ({ word, index, distance: measure(query.toLowerCase(), word.toLowerCase()) }))
    .filter((match) => match.distance <= limit)
    .sort(
      (one, other) =>
        one.distance - other.distance ||
        (counts[one.index] === counts[other.index] ? 0 : counts[other.index] > counts[one.index] ? 1 : -1) ||
        one.index - other.index,
    );
}

const normalize = (word: string) => word.toLowerCase();

describe("counts", () => {
  test("decide between words equally close, in matcher, its search, closest and the small closest", () => {
    const { next, text, edit } = seeded(11);
    const pick = <T>(from: readonly T[]): T => from[Math.floor(next() * from.length)];
    for (let list = 0; list < 150; list++) {
      const letters = pick(Object.values(ALPHABETS));
      // Short words from few letters give many ties.
      const longest = pick([3, 4, 6, 12, 40, 90]);
      const one = () => text(Math.floor(next() * (longest + 1)), letters);
      const first = one();
      const words = Array.from({ length: Math.floor(next() * 60) }, () =>
        next() < 0.5 ? edit(first, Math.floor(next() * 4), letters) : one(),
      );
      const counts = words.map(() => pick([0, 1, 2, 2, 3, 1000, 0.5, Number.POSITIVE_INFINITY]));
      const swaps = next() < 0.4;
      const options = { counts, swaps, normalize };
      const lookup = matcher(words, options);
      for (let round = 0; round < 12; round++) {
        const query = next() < 0.5 ? edit(pick([first, ...words]), Math.floor(next() * 4), letters) : one();
        const limit = pick([undefined, 0, 1, 2, 3, 7, 100]);
        const want = slow(query, words, counts, limit ?? Number.POSITIVE_INFINITY, swaps);
        const about = JSON.stringify([query, words, counts, limit, swaps]);
        assert.deepEqual(lookup(query, limit), want[0], about);
        assert.deepEqual(closest(query, words, limit, options), want[0], about);
        assert.deepEqual(small.closest(query, words, limit, options), want[0], about);
        const count = 1 + Math.floor(next() * 5);
        assert.deepEqual(lookup.search(query, count, limit), want.slice(0, count), about);
      }
    }
  });

  test("are copied by matcher", () => {
    const counts = [1, 2];
    const lookup = matcher(["cat", "car"], { counts });
    counts[0] = 3;
    assert.equal(lookup("ca")?.word, "car");
  });

  test("must be one number of 0 or more for each word", () => {
    const wrong: [unknown, string, string][] = [
      [null, "TypeError", "counts takes an array of numbers, one for each word"],
      [[1], "TypeError", "counts takes an array of numbers, one for each word"],
      [[1, "2"], "TypeError", "counts[1] is not a number"],
      [[-1, 1], "RangeError", "counts[0] must be zero or more"],
      [[1, Number.NaN], "RangeError", "counts[1] must be zero or more"],
    ];
    for (const [counts, name, message] of wrong) {
      const options = { counts: counts as number[] };
      const words = ["cat", "car"];
      for (const call of [
        () => matcher(words, options),
        () => closest("ca", words, 2, options),
        () => small.closest("ca", words, 2, options),
      ])
        assert.throws(call, { name, message });
    }
  });
});
