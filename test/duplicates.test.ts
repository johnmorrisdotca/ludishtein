import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nearDuplicates } from "../src/index.js";
import { ALPHABETS, reference, seeded, slowPairs } from "./slow.js";

describe("nearDuplicates: every close pair in one list", () => {
  test("finds the likely duplicates in a list of names, in list order", () => {
    const names = ["Jon Smith", "Mary Jones", "John Smith", "Marie Jones", "Bob Lee", "John Smith"];
    assert.deepEqual(nearDuplicates(names, 1), [
      { first: 0, second: 2, distance: 1 },
      { first: 0, second: 5, distance: 1 },
      { first: 2, second: 5, distance: 0 },
    ]);
    assert.deepEqual(nearDuplicates(names, 2).at(2), { first: 1, second: 3, distance: 2 });
    assert.deepEqual(nearDuplicates(names, 0), [{ first: 2, second: 5, distance: 0 }]);
  });

  test("gives nothing for a list of none or one", () => {
    assert.deepEqual(nearDuplicates([], 2), []);
    assert.deepEqual(nearDuplicates(["alone"], 2), []);
  });

  test("pairs empty entries with each other and with short ones", () => {
    assert.deepEqual(nearDuplicates(["", "ab", "", "a"], 1), slowPairs(["", "ab", "", "a"], 1));
  });

  for (const [name, longest, alphabet] of [
    ["short", 9, "abcd"],
    ["around 32 letters", 40, "abcdefgh"],
    ["mixed scripts", 12, ALPHABETS.mixed],
  ] as const) {
    for (const limit of [0, 1, 2, 4, Number.POSITIVE_INFINITY]) {
      test(`agrees with comparing every pair: ${name}, limit ${limit}`, () => {
        const { next, text, edit } = seeded(longest * 13 + (Number.isFinite(limit) ? limit : 50));
        const words = Array.from({ length: 60 }, () => text(Math.floor(next() * longest), alphabet));
        for (let i = 0; i < 30; i++) words.push(edit(words[Math.floor(next() * 60)], i % 4, alphabet));
        assert.deepEqual(nearDuplicates(words, limit), slowPairs(words, limit));
      });
    }
  }

  test("rounds a limit with a fraction down", () => {
    const names = Array.from({ length: 60 }, (_, i) => `name ${i * 37}`);
    for (const swaps of [false, true]) {
      for (const limit of [0.5, 1.9, 2.2, 3.7])
        assert.deepEqual(nearDuplicates(names, limit, { swaps }), nearDuplicates(names, Math.floor(limit), { swaps }));
    }
  });

  test("leaves the list as it was", () => {
    const words = ["ccc", "a", "bb"];
    nearDuplicates(words, 3);
    assert.deepEqual(words, ["ccc", "a", "bb"]);
  });

  test("refuses a bad list or limit, and still works afterwards", () => {
    assert.throws(() => nearDuplicates("words" as unknown as string[], 1), TypeError);
    assert.throws(() => nearDuplicates(["ok", 5 as unknown as string], 1), {
      name: "TypeError",
      message: /words\[1\]/,
    });
    for (const bad of [undefined, null, "2"])
      assert.throws(() => nearDuplicates(["a", "b"], bad as unknown as number), TypeError);
    for (const bad of [-1, Number.NaN]) assert.throws(() => nearDuplicates(["a", "b"], bad), RangeError);
    assert.equal(nearDuplicates(["alpha", "alpa"], 1).length, 1);
  });

  test("one huge entry and no limit cost no more than the pairs themselves", () => {
    const { text } = seeded(37);
    const words = Array.from({ length: 2000 }, () => text(9, "abcdefgh"));
    const pairs = nearDuplicates([...words, "a".repeat(50_000)], Number.POSITIVE_INFINITY);
    assert.equal(pairs.length, (2000 * 2001) / 2);
    assert.deepEqual(
      pairs.slice(0, 1999),
      words.slice(1).map((word, i) => ({ first: 0, second: i + 1, distance: reference(words[0], word) })),
    );
  });
});
