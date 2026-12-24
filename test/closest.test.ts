import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { matcher, closest as once } from "../src/index.js";
import { seeded, slowClosest } from "./slow.js";

describe("closest: one lookup in a list that is not prepared", () => {
  test("answers the examples a prepared list answers", () => {
    assert.deepEqual(once("comit", ["add", "commit", "push"]), { word: "commit", index: 1, distance: 1 });
    assert.deepEqual(once("push", ["add", "commit", "push"]), { word: "push", index: 2, distance: 0 });
    assert.equal(once("xyzzy", ["add", "commit", "push"], 2), undefined);
    assert.equal(once("kitten", ["sitting", "kitchen", "mittens"])?.word, "kitchen");
    assert.equal(once("anything", []), undefined);
  });

  test("gives the first of two equally close words, and the first copy of a word", () => {
    assert.equal(once("cat", ["cart", "ca", "bat"])?.index, 0);
    assert.equal(once("cat", ["bat", "cart", "ca"])?.index, 0);
    assert.equal(once("pear", ["apple", "pear", "pear"])?.index, 1);
    assert.equal(once("pera", ["apple", "pear", "pear"])?.index, 1);
  });

  for (const size of [1, 7, 60, 400]) {
    for (const limit of [0, 1, 2, 4, Number.POSITIVE_INFINITY]) {
      test(`agrees with a prepared list and a slow search: ${size} words, limit ${limit}`, () => {
        const { next, text, edit } = seeded(size * 17 + (Number.isFinite(limit) ? limit : 77));
        const words = Array.from({ length: size }, () => text(1 + Math.floor(next() * 40), "abcde"));
        const prepared = matcher(words);
        for (let round = 0; round < 100; round++) {
          const typed =
            round % 3 === 0
              ? text(Math.floor(next() * 45), "abcde")
              : edit(words[Math.floor(next() * size)], 1 + (round % 4), "abcde");
          const want = slowClosest(words, typed, limit);
          assert.deepEqual(once(typed, words, limit), want, `${typed} in ${words}`);
          assert.deepEqual(prepared(typed, limit), want);
        }
      });
    }
  }

  for (const [name, bad] of [
    ["undefined", undefined],
    ["a number", 5],
    ["a set", new Set(["a"])],
  ] as const) {
    test(`refuses ${name} as the list or the typed word with a TypeError, and still works afterwards`, () => {
      assert.throws(() => once("a", bad as unknown as string[]), TypeError);
      assert.throws(() => once(bad as unknown as string, ["a"]), TypeError);
      assert.throws(() => once("a", ["ok", bad as unknown as string]), { name: "TypeError", message: /words\[1\]/ });
      assert.equal(once("alpa", ["alpha", "beta"])?.word, "alpha");
    });
  }
});
