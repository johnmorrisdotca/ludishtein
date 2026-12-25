import assert from "node:assert/strict";
import { beforeEach, describe, test, vi } from "vitest";
import { type Ranker, ranker, ratio, similarity } from "../src/index.js";
import { seeded } from "./slow.js";

// Which lookups of `ranker` compare all words at once, and which go word by word. The answers are the same either way:
// these are the rules that choose the quicker of the two.
const calls = vi.hoisted(() => ({ made: 0, together: 0 }));
vi.mock("../src/rank-lanes.js", async (original) => {
  const lanes = await original<typeof import("../src/rank-lanes.js")>();
  return {
    ...lanes,
    rankLanes: (words: readonly string[]) => {
      const together = lanes.rankLanes(words);
      if (together === null) return null;
      calls.made++;
      return (...given: Parameters<typeof together>) => {
        calls.together++;
        together(...given);
      };
    },
  };
});

declare const WebAssembly: { Module: unknown; Instance: new (module: object) => object };

const words = (count: number, length: number) => {
  const { text } = seeded(count + length);
  return Array.from({ length: count }, () => text(length, "abcdefgh"));
};
// How many of 40 lookups went all at once.
const atOnce = (lookup: Ranker, query: string, count = 1, minimum?: number) => {
  calls.together = 0;
  for (let i = 0; i < 40; i++) lookup.search(query, count, minimum);
  return calls.together;
};
const AFTER = 31;

describe("ranker: which lookups compare all words at once", () => {
  beforeEach(() => {
    calls.made = 0;
  });

  test("from the 32nd time, with tables made once", () => {
    const lookup = ranker(words(64, 8), { score: similarity });
    assert.equal(atOnce(lookup, "abcdabcd"), 40 - AFTER);
    assert.equal(atOnce(lookup, "hgfehgfe"), 40);
    assert.equal(calls.made, 1);
  });

  test.each([
    ["a list of fewer than 64 words", words(63, 8), "abcdabcd", 1, undefined, 0],
    ["short words, up to 1,000 of them", words(1000, 32), "a".repeat(8), 1, 0.9, 40 - AFTER],
    ["one word of more than 1,000", words(1001, 8), "abcdabcd", 1, undefined, 0],
    ["several of more than 1,000", words(1001, 8), "abcdabcd", 5, undefined, 40 - AFTER],
    ["several with a minimum", words(1001, 8), "abcdabcd", 5, 0.5, 0],
    ["one of longer words", words(200, 40), "a".repeat(40), 1, undefined, 0],
    ["several of longer words", words(200, 40), "a".repeat(10), 5, undefined, 40 - AFTER],
    ["a query under a quarter of their length", words(200, 40), "a".repeat(9), 5, undefined, 0],
    ["a query of more than 64 letters", words(200, 8), "a".repeat(65), 5, undefined, 0],
    ["an empty query", words(200, 8), "", 5, undefined, 0],
  ])("%s", (_, list, query, count, minimum, expected) => {
    assert.equal(atOnce(ranker(list, { score: similarity }), query, count, minimum), expected);
  });

  test("many lists used in turns, the later ones sharing one instance", () => {
    const Instance = WebAssembly.Instance;
    let instances = 0;
    vi.stubGlobal("WebAssembly", {
      Module: WebAssembly.Module,
      Instance: class extends Instance {
        constructor(module: object) {
          super(module);
          instances++;
        }
      },
    });
    try {
      const lists = Array.from({ length: 80 }, (_, i) => words(64 + i, 8));
      const lookups = lists.map((list) => ranker(list, { score: ratio }));
      const { text } = seeded(3);
      for (let round = 0; round < 40; round++) for (const lookup of lookups) lookup.search(text(8, "abcdefgh"), 3);
      for (let i = 0; i < 160; i++) {
        const query = text(8, "abcdefgh");
        const best = lists[i % 80]
          .map((word, index) => ({ word, index, score: ratio(query, word) }))
          .sort((one, other) => other.score - one.score || one.index - other.index);
        assert.deepEqual(lookups[i % 80].search(query, 3), best.slice(0, 3), query);
      }
      assert.equal(calls.made, 80);
      // Up to 64 with one of their own and one shared, however many lists the tests before made ready.
      assert.ok(instances <= 65, `${instances} instances`);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test("two lists used in turns", () => {
    const lists = [words(300, 8), words(700, 12)];
    const lookups = lists.map((list) => ranker(list, { score: ratio }));
    const { text } = seeded(9);
    for (let i = 0; i < 100; i++) {
      const query = text(10, "abcdefgh");
      const best = lists[i % 2]
        .map((word, index) => ({ word, index, score: ratio(query, word) }))
        .sort((one, other) => other.score - one.score || one.index - other.index);
      assert.deepEqual(lookups[i % 2].search(query, 3), best.slice(0, 3), query);
    }
    assert.equal(calls.made, 2);
  });
});
