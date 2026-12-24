import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { closest, matcher, nearDuplicates } from "../src/index.js";
import { ALPHABETS, LATIN, seeded, slowClosest, slowPairs } from "./slow.js";

// From 24 words of one length on, they are found by their pieces and not one by one, so these lists are long enough for
// that.
const SHAPES = [
  { name: "one length only", from: 8, to: 8, alphabet: "abcdef" },
  { name: "short words, two letters", from: 1, to: 9, alphabet: "ab" },
  { name: "words of 4 to 12", from: 4, to: 12, alphabet: "abcdefgh" },
  { name: "words around 32", from: 30, to: 35, alphabet: "abc" },
  { name: "words of 40 to 44", from: 40, to: 44, alphabet: "abcd" },
  { name: "mixed scripts", from: 3, to: 9, alphabet: ALPHABETS.mixed },
];

function listOf({ from, to, alphabet }: (typeof SHAPES)[number], size: number, seed: number) {
  const { next, text, edit } = seeded(seed);
  const words: string[] = [];
  while (words.length < size) {
    const near = words.length > 20 && next() < 0.4;
    words.push(
      near
        ? edit(words[Math.floor(next() * words.length)], 1 + Math.floor(next() * 3), alphabet)
        : text(from + Math.floor(next() * (to - from + 1)), alphabet),
    );
  }
  return { words, next, text, edit };
}

describe("matcher: long lists, found by pieces", () => {
  for (const shape of SHAPES) {
    for (const limit of [1, 2, 3, Number.POSITIVE_INFINITY]) {
      test(`agrees with a slow search: ${shape.name}, limit ${limit}`, () => {
        const { words, next, edit } = listOf(shape, 700, shape.from * 101 + (Number.isFinite(limit) ? limit : 9));
        const lookup = matcher(words);
        for (let round = 0; round < 60; round++) {
          const typed = edit(words[Math.floor(next() * words.length)], round % 5, shape.alphabet);
          assert.deepEqual(lookup(typed, limit), slowClosest(words, typed, limit), typed);
        }
      });
    }
  }

  test("finds a word after one edit at every place in it, and after two at every pair of places", () => {
    const { text } = seeded(61);
    const words = Array.from({ length: 300 }, () => text(9, LATIN));
    const lookup = matcher(words);
    const word = words[150];
    const edits = (from: string, at: number) => [
      from.slice(0, at) + from.slice(at + 1),
      `${from.slice(0, at)}#${from.slice(at)}`,
      `${from.slice(0, at)}#${from.slice(at + 1)}`,
    ];
    for (let one = 0; one < word.length; one++) {
      for (const once of edits(word, one)) {
        assert.deepEqual(lookup(once, 1), slowClosest(words, once, 1), once);
        for (let two = 0; two < once.length; two++)
          for (const twice of edits(once, two)) assert.equal(lookup(twice, 2)?.word, word, twice);
      }
    }
  });

  test("gives the first of many equally close words, whichever piece finds it", () => {
    const { text } = seeded(62);
    const words = Array.from({ length: 400 }, () => text(8, LATIN));
    const near = ["Xtraordi", "extraorX", "extrXordi", "extraordX", "extraordi"];
    for (let first = 0; first < near.length; first++) {
      const list = words.slice();
      near.forEach((word, i) => {
        list[50 + ((i - first + near.length) % near.length) * 60] = word;
      });
      assert.deepEqual(matcher(list)("extraordin", 2), slowClosest(list, "extraordin", 2));
      assert.deepEqual(matcher(list)("extraord", 2), slowClosest(list, "extraord", 2));
    }
  });

  test("handles a list of one word many times over, and one letter many times over", () => {
    const same = matcher(Array.from({ length: 500 }, () => "banana"));
    assert.deepEqual(same("banan", 1), { word: "banana", index: 0, distance: 1 });
    const letters = Array.from({ length: 200 }, (_, i) => "a".repeat(8 + (i % 3)));
    assert.deepEqual(matcher(letters)("aaaaaaa", 2), slowClosest(letters, "aaaaaaa", 2));
    assert.deepEqual(matcher(letters)("a".repeat(12), 2), slowClosest(letters, "a".repeat(12), 2));
    assert.equal(matcher(letters)("a".repeat(13), 2), undefined);
  });

  test("agrees with asking the list unprepared, on 3,000 words", () => {
    const { words, next, edit } = listOf({ name: "", from: 3, to: 14, alphabet: LATIN }, 3000, 63);
    const lookup = matcher(words);
    for (let round = 0; round < 400; round++) {
      const typed = edit(words[Math.floor(next() * words.length)], round % 6, LATIN);
      for (const limit of [1, 2, 4, Number.POSITIVE_INFINITY])
        assert.deepEqual(lookup(typed, limit), closest(typed, words, limit), typed);
    }
  });

  test("two long lists keep their lookups apart", () => {
    const one = listOf(SHAPES[2], 600, 64);
    const other = listOf(SHAPES[2], 600, 65);
    const first = matcher(one.words);
    const second = matcher(other.words);
    for (let round = 0; round < 60; round++) {
      const typed = one.edit(one.words[round], 2, "abcdefgh");
      assert.deepEqual(first(typed, 2), slowClosest(one.words, typed, 2));
      assert.deepEqual(second(typed, 2), slowClosest(other.words, typed, 2));
    }
  });
});

describe("nearDuplicates: long lists, found by pieces", () => {
  for (const shape of SHAPES) {
    for (const limit of [0, 1, 2, 3, 6]) {
      test(`agrees with comparing every pair: ${shape.name}, limit ${limit}`, () => {
        const { words } = listOf(shape, shape.from > 20 ? 260 : 420, shape.from * 7 + limit);
        assert.deepEqual(nearDuplicates(words, limit), slowPairs(words, limit));
      });
    }
  }

  test("gives each pair once, however many pieces the two share", () => {
    const words = Array.from({ length: 120 }, (_, i) =>
      `international${String.fromCharCode(97 + (i % 26))}${i}`.padEnd(18, "z"),
    );
    const pairs = nearDuplicates(words, 3);
    assert.equal(new Set(pairs.map(({ first, second }) => `${first},${second}`)).size, pairs.length);
    assert.deepEqual(pairs, slowPairs(words, 3));
  });
});
