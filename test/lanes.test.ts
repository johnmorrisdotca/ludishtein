import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, test, vi } from "vitest";
import { distance, osaDistance } from "../src/index.js";
import { distanceTable } from "../src/parallel.js";
import { ALPHABETS, seeded } from "./slow.js";

const { next, text, edit } = seeded(47);
const pick = <T>(from: readonly T[]): T => from[Math.floor(next() * from.length)];
// The last length of each width of lane, and the ones on both sides of it.
const BORDERS = [0, 1, 7, 8, 9, 15, 16, 17, 31, 32, 33, 63, 64, 65];

// How many of the pairs of a table differ from what distance gives for them.
async function wrong(queries: string[], choices: string[], swaps: boolean, limit?: number): Promise<number> {
  const { distances } = await distanceTable(queries, choices, { swaps, limit, threads: 1 });
  const measure = swaps ? osaDistance : distance;
  let count = 0;
  for (let row = 0; row < queries.length; row++)
    for (let column = 0; column < choices.length; column++)
      if (distances[row * choices.length + column] !== measure(queries[row], choices[column], limit)) count++;
  return count;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("many words at once", () => {
  test("gives what one at a time gives, for 100,000 random pairs of every length and script", async () => {
    let pairs = 0;
    for (let round = 0; pairs < 100_000; round++) {
      const letters = pick(Object.values(ALPHABETS));
      const longest = pick([3, 8, 16, 32, 64, 70, 200]);
      const one = () => text(Math.floor(next() * (longest + 1)), letters);
      // Large enough for the words to be made ready, and of every remainder of the lanes.
      const choices = Array.from({ length: 400 + Math.floor(next() * 90) }, one);
      const queries = Array.from({ length: 10 + Math.floor(next() * 12) }, () =>
        next() < 0.6 ? edit(pick(choices), Math.floor(next() * 4), letters) : one(),
      );
      const limit = pick([undefined, undefined, 0, 1, 2, 5, 40]);
      // The list that is longer is the one whose words are side by side: turned over, it is the rows.
      const [rows, columns] = round % 3 === 0 ? [choices, queries] : [queries, choices];
      assert.equal(await wrong(rows, columns, round % 2 === 1, limit), 0, `round ${round}`);
      pairs += rows.length * columns.length;
    }
  }, 60_000);

  test("is right at the borders of the lanes", async () => {
    for (const letters of Object.values(ALPHABETS)) {
      for (const length of BORDERS) {
        // Not a multiple of any number of lanes.
        const choices = Array.from({ length: 299 }, () => text(length, letters));
        const queries = BORDERS.map((other) => text(other, letters)).concat(choices.slice(0, 3));
        for (const swaps of [false, true]) assert.equal(await wrong(queries, choices, swaps), 0, `${length}`);
      }
    }
    const mixed = BORDERS.flatMap((length) => Array.from({ length: 6 }, () => text(length, "ab")));
    for (const swaps of [false, true]) assert.equal(await wrong(mixed, mixed, swaps), 0);
  }, 60_000);

  test("leaves words with many kinds of characters to be compared one at a time", async () => {
    const { lanes } = await import("../src/lanes.js");
    const characters = Array.from({ length: 257 }, (_, at) => String.fromCharCode(0x4e00 + at));
    assert.ok(lanes(characters.slice(1)));
    assert.equal(lanes(characters), null);
    const letter = () => String.fromCharCode(0x4e00 + Math.floor(next() * 6000));
    const choices = Array.from({ length: 6000 }, () =>
      Array.from({ length: 1 + Math.floor(next() * 8) }, letter).join(""),
    );
    const queries = [choices[1], choices[4000].slice(1), choices[5999], ""];
    assert.equal(await wrong(queries, choices, false), 0);
  }, 60_000);

  test("is right where the tables are too large to be made all at once", async () => {
    const letter = () => String.fromCharCode(0x4e00 + Math.floor(next() * 256));
    const choices = Array.from({ length: 40_000 }, () =>
      Array.from({ length: 17 + Math.floor(next() * 16) }, letter).join(""),
    );
    const queries = [choices[1], choices[20_000].slice(1), choices[39_999], ""];
    assert.equal(await wrong(queries, choices, false), 0);
  }, 60_000);

  test("gives the same without the vectors of WebAssembly", async () => {
    vi.stubGlobal("WebAssembly", {
      Module: class {
        constructor() {
          throw new Error("no vectors here");
        }
      },
    });
    vi.resetModules();
    const { lanes } = await import("../src/lanes.js");
    const { distanceTable: without } = await import("../src/parallel.js");
    assert.equal(lanes(["a"]), null);
    assert.equal(lanes(["a"]), null);
    const words = Array.from({ length: 20 }, () => text(Math.floor(next() * 12), "abc"));
    const { distances } = await without(words, words, { threads: 1 });
    assert.deepEqual(
      Array.from(distances),
      words.flatMap((one) => words.map((other) => distance(one, other))),
    );
  });

  test("lanes-wasm.ts and lanes.wat are what their sources give", async () => {
    const read = (name: string) => readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8");
    // @ts-expect-error: the scripts have no types.
    const { codeFrom } = await import("../scripts/wasm.mjs");
    // @ts-expect-error: the scripts have no types.
    const { source } = await import("../scripts/lanes-wat.mjs");
    assert.equal(source, read("lanes.wat"));
    assert.equal(read("lanes-wasm.ts"), await codeFrom(read("lanes.wat"), "lanes"));
  });
});
