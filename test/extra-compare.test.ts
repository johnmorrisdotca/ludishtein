import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as extra from "../src/extra.js";
import { compare, type Measure } from "../src/extra.js";
import * as main from "../src/index.js";
import { pairs } from "./slow-extra.js";

const longer = (first: string, second: string) => Math.max(first.length, second.length);
const RATIOS = [
  "ratio",
  "quickRatio",
  "partialRatio",
  "tokenRatio",
  "tokenSortRatio",
  "tokenSetRatio",
  "partialTokenRatio",
  "partialTokenSortRatio",
  "partialTokenSetRatio",
  "weightedRatio",
] as const;
const SAME = [
  "jaro",
  "similarity",
  "ratcliffObershelp",
  "dice",
  "jaccard",
  "cosine",
  "overlap",
  "tversky",
  "mongeElkan",
  "lengthSimilarity",
] as const;
const DISTANCES = ["distance", "osaDistance", "damerauDistance", "hammingDistance", "bagDistance", "sift4"] as const;
const LENGTHS = [
  "lcsLength",
  "commonPrefixLength",
  "commonSuffixLength",
  "smithWaterman",
  "needlemanWunsch",
  "gotoh",
] as const;
const functions = { ...main, ...extra } as unknown as Record<
  string,
  (first: string, second: string, ...rest: unknown[]) => number
>;

describe("compare", () => {
  test("gives each measure as a likeness from 0 to 1", () => {
    for (const [first, second] of pairs(150)) {
      const most = longer(first, second);
      const check = (name: Measure, want: number) => {
        const got = compare(first, second, name);
        assert.ok(
          Math.abs(got - want) < 1e-12 && got >= 0 && got <= 1,
          `${name} of ${first} / ${second}: ${got}, not ${want}`,
        );
      };
      for (const name of RATIOS) check(name, functions[name](first, second) / 100);
      for (const name of SAME) check(name, functions[name](first, second));
      for (const name of DISTANCES) check(name, most === 0 ? 1 : 1 - functions[name](first, second) / most);
      for (const name of LENGTHS) check(name, most === 0 ? 1 : Math.max(0, functions[name](first, second) / most));
      check("jaroWinkler", main.jaroWinkler(first, second));
      check("indelDistance", most === 0 ? 1 : 1 - main.indelDistance(first, second) / (first.length + second.length));
      check("commonSubstring", most === 0 ? 1 : extra.commonSubstring(first, second).length / most);
      check("matchRating", extra.matchRating(first, second).rating / 6);
    }
  });

  test("hands the options on", () => {
    assert.equal(compare("night", "nacht", "dice", { size: 2 }), 0.25);
    assert.equal(compare("night", "nacht", "bagDistance", { size: 2 }), 0.25);
    assert.equal(compare("ab", "abcd", "tversky", { alpha: 1, beta: 0 }), 1);
    assert.equal(compare("ab", "abcd", "tversky", { alpha: 1, beta: 0, size: 3 }), 0);
    assert.equal(compare("martha", "marhta", "jaroWinkler", { prefixWeight: 0 }), main.jaro("martha", "marhta"));
    assert.equal(compare("abc", "xabc", "sift4", { maxOffset: 1 }), 0);
    assert.equal(compare("a b", "b", "mongeElkan", { symmetric: true }), 0.75);
    assert.equal(compare("abcd", "abxd", "needlemanWunsch", { match: 2, mismatch: -2 }), 0.5);
  });

  test("gives strings shorter than the group size 1 when they are equal, and 0 when they are not", () => {
    for (const name of ["bagDistance", "dice", "jaccard", "cosine", "overlap"] as const) {
      assert.equal(compare("a", "b", name, { size: 5 }), 0, name);
      assert.equal(compare("abc", "xyz", name, { size: 5 }), 0, name);
      assert.equal(compare("abc", "abc", name, { size: 5 }), 1, name);
      assert.equal(compare("abc", "abcde", name, { size: 5 }), 0, name);
    }
  });

  test("never gives an alignment more than 1, and gives the same text 1, whatever the costs", () => {
    for (const name of ["smithWaterman", "needlemanWunsch", "gotoh"] as const) {
      for (const [match, gap] of [
        [0.1, -0.05],
        [0.7, -0.3],
        [1 / 3, 0],
        [1e-9, -1],
        [3, -0.1],
      ]) {
        for (let n = 1; n < 60; n++) {
          const text = "Saskatchewan ".repeat(5).slice(0, n);
          assert.equal(
            compare(text, text, name, { match, gap, gapOpen: gap, gapExtend: gap }),
            1,
            `${name}, ${n} letters, ${match}`,
          );
          const got = compare(text, `${text.slice(1)}x`, name, { match, gap, gapOpen: gap, gapExtend: gap });
          assert.ok(got >= 0 && got <= 1, `${name}, ${n} letters, ${match}: ${got}`);
        }
      }
    }
  });

  test("throws for what is not a measure, and for what is not a text", () => {
    for (const name of ["levenshtein", "toString", "constructor", ""])
      assert.throws(() => compare("a", "b", name as Measure), /no measure named/);
    assert.throws(() => compare("a", 1 as unknown as string, "dice"), TypeError);
  });
});

test("every measure of the entry throws for what is not a string", () => {
  const not = [undefined, null, 1, ["a"]] as unknown as string[];
  const { compare: _, recordRanker: __, ...measures } = extra;
  for (const [name, measure] of Object.entries(measures)) {
    for (const wrong of not) {
      assert.throws(() => measure("a", wrong), new RegExp(`${name} takes two strings`));
      assert.throws(() => measure(wrong, "a"), TypeError);
    }
  }
});
