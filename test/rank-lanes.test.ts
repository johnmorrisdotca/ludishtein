import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test, vi } from "vitest";
import { quickRatio, ranker, ratio, type Scorer, similarity } from "../src/index.js";
import { rankLanes } from "../src/rank-lanes.js";
import { seeded } from "./slow.js";

// `ranker` scores all the words of a list at once where it can. Its answers are those of scoring one word at a time.
const byHand = (words: readonly string[], query: string, score: Scorer, minimum: number) =>
  words
    .map((word, index) => ({ word, index, score: score(query, word) }))
    .filter((found) => found.score >= minimum)
    .sort((one, other) => other.score - one.score || one.index - other.index);

const ALPHABETS = {
  letters: "abcde ",
  kana: "あいうえおアイウ東京大阪",
  emoji: "ab😀😂é",
};

describe("ranker: all words at once", () => {
  for (const [name, alphabet] of Object.entries(ALPHABETS)) {
    for (const score of [similarity, ratio, quickRatio]) {
      test(`${score.name}, ${name}`, () => {
        const { text, next } = seeded(name.length + score.name.length);
        const length = () => [0, 63, 64, 65, 200][Math.floor(next() * 12)] ?? Math.floor(next() * 40);
        const words = Array.from({ length: 300 }, () => text(length(), alphabet));
        words.push(words[1], words[2], "", "");
        const lookup = ranker(words, { score });
        for (let i = 0; i < 60; i++) {
          const query = i % 5 === 0 ? words[Math.floor(next() * words.length)] : text(length(), alphabet);
          for (const minimum of [Number.NEGATIVE_INFINITY, score === similarity ? 0.4 : 40]) {
            const want = byHand(words, query, score, minimum);
            assert.deepEqual(lookup(query, minimum), want[0], query);
            for (const count of [3, 50, Number.POSITIVE_INFINITY])
              assert.deepEqual(lookup.search(query, count, minimum), want.slice(0, count), query);
          }
        }
      });
    }
  }

  test("words added after the list was first asked", () => {
    const { text } = seeded(5);
    const words = Array.from({ length: 200 }, () => text(9, "abcd"));
    const lookup = ranker(words, { score: ratio });
    for (let round = 0; round < 4; round++) {
      for (let i = 0; i < 12; i++) {
        const query = text(8, "abcd");
        assert.deepEqual(lookup.search(query, 5), byHand(words, query, ratio, 0).slice(0, 5));
      }
      const more = Array.from({ length: 70 * (round + 1) }, () => text(11, "abcde"));
      words.push(...more);
      lookup.add(more);
    }
  });

  test("is left alone for more kinds of character than a table has rows", () => {
    const characters = Array.from({ length: 257 }, (_, i) => String.fromCharCode(0x4e00 + i));
    assert.ok(rankLanes(characters.slice(1)));
    assert.equal(rankLanes(characters), null);
    // Nor for tables of more than 16 MiB: 70,000 short words with 256 kinds are 4,375 groups of 4,128 bytes.
    assert.equal(rankLanes(Array.from({ length: 70_000 }, (_, i) => characters[i % 256])), null);
  });

  test("answers the same where there is no WebAssembly", async () => {
    vi.resetModules();
    vi.stubGlobal("WebAssembly", undefined);
    try {
      const without = await import("../src/index.js");
      const words = Array.from({ length: 100 }, (_, i) => `word ${i * 7}`);
      const lookup = without.ranker(words, { score: without.ratio });
      for (let i = 0; i < 20; i++) assert.deepEqual(lookup(`wrd ${i}`), byHand(words, `wrd ${i}`, without.ratio, 0)[0]);
      const fresh = await import("../src/rank-lanes.js");
      assert.equal(fresh.rankLanes(["a"]), null);
      assert.equal(fresh.rankLanes(["a"]), null);
    } finally {
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  });

  test("rank-wasm.ts and rank.wat are what their sources give", async () => {
    const read = (name: string) => readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8");
    // @ts-expect-error: the scripts have no types.
    const { codeFrom } = await import("../scripts/wasm.mjs");
    // @ts-expect-error: the scripts have no types.
    const { rankSource } = await import("../scripts/lanes-wat.mjs");
    assert.equal(rankSource, read("rank.wat"));
    assert.equal(read("rank-wasm.ts"), await codeFrom(read("rank.wat"), "rank"));
  });
});
