import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "vitest";
import type { Pair } from "./slow-measures.js";

type Measure = (first: string, second: string) => number;

interface Answers {
  seed: number;
  count: number;
  block: number;
  pairs: number[];
  hashes: Record<string, number[]>;
  rows: [string, string, Record<string, number>][];
}

// What RapidFuzz itself answered. data/make-answers.py made the file and says how.
const answers: Answers = JSON.parse(readFileSync(new URL("./data/answers.json", import.meta.url), "utf8"));

const ALPHABETS = [
  "ab",
  "abcd",
  "abcdefgh",
  "abcdefghijklmnopqrstuvwxyz",
  "ab ",
  "abcde  ",
  "abcdefghijklmnopqrstuvwxyz    ",
  "東京都大阪府éèîôαβγ ",
];
const LENGTHS = [12, 12, 12, 40, 40, 70, 140, 300];

/** The same pairs that data/make-answers.py makes, step for step. */
function madePairs(seed: number, count: number): Pair[] {
  let state = seed;
  const below = (most: number): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * most);
  };
  const text = (length: number, letters: string): string => {
    let out = "";
    for (let i = 0; i < length; i++) out += letters[below(letters.length)];
    return out;
  };
  const edit = (word: string, edits: number, letters: string): string => {
    let out = word;
    for (let i = 0; i < edits; i++) {
      const at = below(out.length + 1);
      const kind = below(4);
      if (kind === 0) out = out.slice(0, at) + out.slice(at + 1);
      else if (kind === 1) out = out.slice(0, at) + text(1, letters) + out.slice(at);
      else if (kind === 2) out = out.slice(0, at) + text(1, letters) + out.slice(at + 1);
      else out = out.slice(0, at) + out.slice(at + 1, at + 2) + out.slice(at, at + 1) + out.slice(at + 2);
    }
    return out;
  };
  return Array.from({ length: count }, (): Pair => {
    const letters = ALPHABETS[below(8)];
    const most = LENGTHS[below(8)];
    const kind = below(10);
    const first = text(below(most), letters);
    let second: string;
    if (kind < 4) second = text(below(most), letters);
    else if (kind < 7) second = edit(first, below(8), letters);
    else if (kind < 8) {
      const at = below(first.length + 1);
      second = `${first.slice(at)} ${first.slice(0, at)}`;
    } else if (kind < 9) {
      second = text(below(20), letters);
      second += edit(first, below(4), letters);
      second += text(below(most), letters);
    } else second = text(below(8 * most), letters);
    return below(2) === 0 ? [first, second] : [second, first];
  });
}

const pairs = madePairs(answers.seed, answers.count);

/** One hash for each block of pairs, from the whole numbers that `numbersOf` gives for a pair. */
function hashes(numbersOf: (first: string, second: string) => readonly number[]): number[] {
  const out: number[] = [];
  for (let start = 0; start < pairs.length; start += answers.block) {
    let hash = 0x811c9dc5;
    for (const [first, second] of pairs.slice(start, start + answers.block)) {
      for (const number of numbersOf(first, second)) {
        hash = Math.imul(hash ^ number, 0x01000193) >>> 0;
        hash = (hash ^ (hash >>> 15)) >>> 0;
      }
    }
    out.push(hash);
  }
  return out;
}

/** Tests that `numbersOf` gives what RapidFuzz gave for every made-up pair. */
export function sameForAllPairs(name: string, numbersOf: (first: string, second: string) => readonly number[]): void {
  test(`${name} answers as RapidFuzz does for ${pairs.length} pairs`, () => {
    assert.deepEqual(hashes(numbersOf), answers.hashes[name]);
  });
}

/** Tests every measure against RapidFuzz, on the pairs picked by hand and on the made-up ones. */
export function sameAsRapidFuzz(measures: Record<string, Measure>): void {
  describe("the same answers as RapidFuzz", () => {
    test("the made-up pairs are the ones RapidFuzz was asked about", () => {
      const units = (text: string) => Array.from({ length: text.length }, (_, i) => text.charCodeAt(i));
      assert.deepEqual(
        hashes((first, second) => [...units(first), 0, ...units(second)]),
        answers.pairs,
      );
    });
    for (const [first, second, scores] of answers.rows) {
      test(`${JSON.stringify(first)} and ${JSON.stringify(second)}`, () => {
        for (const [name, measure] of Object.entries(measures)) {
          assert.ok(
            Math.abs(measure(first, second) - scores[name]) < 1e-9,
            `${name}: ${measure(first, second)}, not ${scores[name]}`,
          );
        }
      });
    }
    // Rounded as in the script that made the answers.
    for (const [name, measure] of Object.entries(measures))
      sameForAllPairs(name, (first, second) => [Math.floor(measure(first, second) * 1e6 + 0.3217)]);
  });
}

/** Tests every measure against its slow form for each corner, with the two texts in either order. */
export function sameAsSlow(corners: Record<string, Pair[]>, measures: Record<string, [Measure, Measure]>): void {
  for (const [name, [measure, slow]] of Object.entries(measures)) {
    describe(`${name} against its textbook form`, () => {
      for (const [corner, texts] of Object.entries(corners)) {
        test(corner, () => {
          for (const [first, second] of texts) {
            const expected = slow(first, second);
            for (const got of [measure(first, second), measure(second, first)]) {
              assert.ok(
                Math.abs(got - expected) < 1e-9,
                `${JSON.stringify(first)} and ${JSON.stringify(second)}: ${got}, not ${expected}`,
              );
            }
          }
        });
      }
    });
  }
}

/** Tests that each function refuses what is not a string, and says its own name. */
export function onlyStrings(functions: Record<string, (first: string, second: string) => unknown>): void {
  for (const [name, call] of Object.entries(functions)) {
    test(`${name} takes two strings and nothing else`, () => {
      for (const [first, second] of [
        [undefined, "a"],
        ["a", undefined],
        [null, "a"],
        ["a", 1],
        [["a"], "a"],
        [new String("a"), "a"],
      ]) {
        assert.throws(() => call(first as string, second as string), {
          name: "TypeError",
          message: new RegExp(`^${name} takes`),
        });
      }
    });
  }
}
