import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import * as main from "../src/index.js";
import * as small from "../src/small.js";
import { ALPHABETS, reference, referenceSwaps, seeded, slowClosest } from "./slow.js";

// Around one and two words of 32 bits, and where long strings are first compared as if they were alike.
const LENGTHS = [0, 1, 2, 3, 4, 5, 8, 12, 31, 32, 33, 34, 63, 64, 65, 66, 95, 96, 97, 127, 128, 129, 200, 400];
const LIMITS = [undefined, 0, 1, 2, 3, 7.9, 0.5, 31, 32, 33, 64, 1000, 1e300, Number.POSITIVE_INFINITY];

function pairs(seed: number) {
  const { next, text, edit } = seeded(seed);
  const pick = <T>(from: readonly T[]): T => from[Math.floor(next() * from.length)];
  const alphabet = () => pick(Object.values(ALPHABETS));
  const one = () =>
    next() < 0.6 ? pick(LENGTHS.slice(0, 16)) : next() < 0.9 ? pick(LENGTHS) : Math.floor(next() * 90);
  const pair = (): [string, string] => {
    const letters = alphabet();
    const first = text(one(), letters);
    const kind = next();
    if (kind < 0.45) return [first, edit(first, Math.floor(next() * 12), letters)];
    if (kind < 0.55) return [first, edit(edit(first, 3, letters), Math.floor(next() * 90), letters)];
    return [first, text(one(), letters)];
  };
  return { next, text, edit, pick, pair };
}

/** Swaps some neighbours, so that the two ways of counting a swap differ. */
const swapped = (word: string, next: () => number) => {
  const units = word.split("");
  for (let i = 1; i < units.length; i++) if (next() < 0.1) [units[i - 1], units[i]] = [units[i], units[i - 1]];
  return units.join("");
};

const thrownBy = (call: () => unknown): [string, string] => {
  try {
    call();
  } catch (error) {
    return [(error as Error).name, (error as Error).message];
  }
  return ["nothing", ""];
};

describe("the small import: distance", () => {
  test("is the distance of the main import and of the textbook, one call after another", () => {
    const { pick, pair } = pairs(1);
    for (let round = 0; round < 12_000; round++) {
      const [first, second] = pair();
      const limit = pick(LIMITS);
      const got = small.distance(first, second, limit);
      const edits = reference(first, second);
      const want = limit === undefined ? edits : Math.min(edits, Math.floor(limit) + 1);
      if (got !== want || got !== main.distance(first, second, limit))
        assert.fail(`${JSON.stringify([first, second, limit])}: ${got}, not ${want}`);
    }
  });

  test("for long strings, alike and not, at every kind of limit", () => {
    const { next, text, edit, pick } = pairs(2);
    for (let round = 0; round < 250; round++) {
      const letters = pick(Object.values(ALPHABETS));
      const first = text(120 + Math.floor(next() * 500), letters);
      const second =
        round % 3 === 0
          ? text(120 + Math.floor(next() * 500), letters)
          : edit(first, Math.floor(next() ** 2 * 300), letters);
      const edits = reference(first, second);
      for (const limit of [undefined, 0, 1, 40, edits - 1, edits, edits + 1, Math.floor(next() * 600)]) {
        if (limit !== undefined && limit < 0) continue;
        const want = limit === undefined ? edits : Math.min(edits, limit + 1);
        const got = small.distance(first, second, limit);
        if (got !== want) assert.fail(`${JSON.stringify([first, second, limit])}: ${got}, not ${want}`);
      }
    }
  });

  test("for long strings that begin alike, where one is much longer than the other", () => {
    const { text } = seeded(6);
    for (let round = 0; round < 20; round++) {
      // 32 units a block: at these lengths the last one is full.
      const first = `a${text(127 + round * 32, "abcd")}`;
      const second = `b${first}${text(100 + round * 11, "abcd")}c`;
      assert.equal(small.distance(first, second), reference(first, second));
    }
  });

  test("throws what the main import throws", () => {
    for (const given of [
      [1, "a"],
      ["a", null],
      [undefined, undefined],
      [new String("a"), "a"],
      ["a", "b", "2"],
      ["a", "b", null],
      ["a", "b", -1],
      ["a", "b", Number.NaN],
      ["a", 2, -1],
    ] as unknown as [string, string, number][]) {
      const want = thrownBy(() => main.distance(...given));
      assert.notEqual(want[0], "nothing");
      assert.deepEqual(
        thrownBy(() => small.distance(...given)),
        want,
      );
    }
  });
});

describe("the small import: closest", () => {
  test("is the closest of the main import, with every option", () => {
    const { next, text, edit, pick } = pairs(3);
    const upper = (word: string) => word.toUpperCase();
    for (let round = 0; round < 3000; round++) {
      const letters = pick(Object.values(ALPHABETS));
      const query = text(pick(round % 10 === 0 ? LENGTHS : LENGTHS.slice(0, 16)), letters);
      const words = Array.from({ length: Math.floor(next() * 12) }, () =>
        next() < 0.7
          ? swapped(edit(query, Math.floor(next() * 6), letters), next)
          : text(pick(LENGTHS.slice(0, 16)), letters),
      );
      const limit = pick(LIMITS);
      for (const options of [undefined, {}, { swaps: true }, { normalize: upper }, { swaps: true, normalize: upper }]) {
        const got = small.closest(query, words, limit, options);
        assert.deepEqual(
          got,
          main.closest(query, words, limit, options),
          JSON.stringify([query, words, limit, options]),
        );
      }
      assert.deepEqual(small.closest(query, words, limit), slowClosest(words, query, limit));
    }
  });

  test("counts a swap as one edit as the textbook does, in long strings too", () => {
    const { next, text, edit, pick, pair } = pairs(4);
    for (let round = 0; round < 3000; round++) {
      let [first, second] = pair();
      if (round % 20 === 0) {
        first = text(130 + Math.floor(next() * 300), "abcd");
        second = round % 100 === 0 ? text(300, "abcdefgh") : edit(first, Math.floor(next() * 80), "abcd");
      }
      second = swapped(second, next);
      const limit = pick([undefined, 0, 1, 3, 40, 1000]);
      const edits = referenceSwaps(first, second);
      const want = limit === undefined || edits <= limit ? edits : undefined;
      const got = small.closest(first, [second], limit, { swaps: true })?.distance;
      if (got !== want) assert.fail(`${JSON.stringify([first, second, limit])}: ${got}, not ${want}`);
    }
  });

  test("gives up early on long strings that are far apart, with a swap as one edit", () => {
    const { text } = seeded(7);
    const [first, second] = [text(300, "abcdefgh"), text(310, "abcdefgh")];
    assert.equal(small.closest(first, [second], 3, { swaps: true }), undefined);
    assert.equal(small.distance(first, second, 3), 4);
  });

  test("throws what the main import throws", () => {
    for (const given of [
      [1, ["a"]],
      ["a", "a"],
      [1, "a"],
      ["a", ["a", 1]],
      ["a", new Array(2)],
      ["a", ["a"], "2"],
      ["a", ["a"], null],
      ["a", ["a"], -1],
      ["a", ["a"], Number.NaN],
      ["a", [2], -1],
      ["a", ["a"], 1, null],
      ["a", ["a"], 1, { normalize: () => 1 }],
      ["a", ["a"], 1, { normalize: 1 }],
      ["a", ["a"], -1, { normalize: (word: string) => (word === "a" ? word : 1) }],
      ["a", ["b"], 1, { normalize: (word: string) => (word === "a" ? word : 1) }],
    ] as unknown as Parameters<typeof main.closest>[]) {
      const want = thrownBy(() => main.closest(...given));
      assert.notEqual(want[0], "nothing");
      assert.deepEqual(
        thrownBy(() => small.closest(...given)),
        want,
      );
    }
  });

  test("is right after a call that a stack overflow broke off", () => {
    const { text } = seeded(5);
    const words = [text(9, "abcdefgh"), text(40, "abcdefgh"), text(200, "abcdefgh"), "hgfedcba"];
    const long = [text(150, "abcdefgh"), text(160, "abcdefgh")] as const;
    const answers = () => [
      small.distance("abcdefgh", "hgfedcba"),
      small.distance(...long),
      small.closest("abcdefg", words),
      small.closest("abcdefg", words, undefined, { swaps: true }),
    ];
    const right = answers();
    const unitAt = String.prototype.charCodeAt;
    for (let after = 0; after < 600; after += 3) {
      for (const call of [
        () => small.closest("hgfedcbahg", words),
        () => small.distance(long[1], long[0]),
        () => small.distance("hgfedcbahgfedcba", "abcdefghabcdefgh"),
      ]) {
        let left = after;
        const spy = vi.spyOn(String.prototype, "charCodeAt").mockImplementation(function (this: string, at) {
          if (left-- === 0) throw new RangeError("Maximum call stack size exceeded");
          return unitAt.call(this, at);
        });
        try {
          call();
        } catch (error) {
          assert.ok(error instanceof RangeError);
        } finally {
          spy.mockRestore();
        }
        assert.deepEqual(answers(), right, `broken off after ${after} letters`);
      }
    }
  });
});
