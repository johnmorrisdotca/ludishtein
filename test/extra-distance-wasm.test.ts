import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as extra from "../src/extra.js";
import { similarity } from "../src/index.js";
import { seeded } from "./slow.js";

// Against @nlptools/distance-wasm, where both follow the same definition. It is installed for the benchmarks, with
// `npm install --prefix compare`, and Node 22 cannot load it: without it these tests are left out.
type Measure = (first: string, second: string) => number;
interface DistanceWasm {
  [name: string]: unknown;
  Algorithm: { Levenshtein: number };
  MultiKeyFuzzySearch: new (
    texts: string[],
    keys: number,
    weights: Float64Array,
    algorithm: number,
    threshold: number,
    caseSensitive: boolean,
  ) => { search(typed: string, limit: number): { index: number; score: number }[] };
}
const place: string = new URL("../compare/node_modules/@nlptools/distance-wasm/distance_wasm.js", import.meta.url).href;
const wasm = (await import(/* @vite-ignore */ place).catch(() => undefined)) as DistanceWasm | undefined;

const { compare } = extra;
const SAME: Record<string, Measure> = {
  lcs_str: (a, b) => extra.commonSubstring(a, b).length,
  lcs_str_normalized: (a, b) => compare(a, b, "commonSubstring"),
  ratcliff_obershelp: extra.ratcliffObershelp,
  smith_waterman: extra.smithWaterman,
  smith_waterman_normalized: (a, b) => compare(a, b, "smithWaterman"),
  needleman_wunsch: extra.needlemanWunsch,
  gotoh: extra.gotoh,
  monge_elkan: extra.mongeElkan,
  monge_elkan_symmetric: (a, b) => extra.mongeElkan(a, b, { symmetric: true }),
  bag_distance: extra.bagDistance,
  bag_distance_normalized: (a, b) => compare(a, b, "bagDistance"),
  jaccard: extra.jaccard,
  sorensen: extra.dice,
  tversky: extra.tversky,
  overlap: extra.overlap,
  prefix: (a, b) => compare(a, b, "commonPrefixLength"),
  suffix: (a, b) => compare(a, b, "commonSuffixLength"),
  length: extra.lengthSimilarity,
  sift4_simple: extra.sift4,
  sift4_simple_normalized: (a, b) => compare(a, b, "sift4"),
};

describe.skipIf(wasm === undefined)("against distance-wasm, over ASCII texts", () => {
  const { next, text, edit } = seeded(8);
  const texts = Array.from({ length: 1500 }, (_, i): [string, string] => {
    const alphabet = i % 2 ? "abcd " : "abcdefghijklmnopqrstuvwxyz ";
    const first = text(Math.floor(next() * 60), alphabet);
    return [first, next() < 0.5 ? edit(first, 3, alphabet) : text(Math.floor(next() * 60), alphabet)];
  });

  for (const [name, ours] of Object.entries(SAME)) {
    test(`${name} is the same`, () => {
      const theirs = wasm?.[name] as Measure;
      for (const [first, second] of texts)
        assert.ok(
          Math.abs(ours(first, second) - theirs(first, second)) < 1e-9,
          `${first} / ${second}: ${ours(first, second)}, not ${theirs(first, second)}`,
        );
    });
  }

  test("jaccard_bigram is the same for texts of two letters or more", () => {
    const theirs = wasm?.jaccard_bigram as Measure;
    for (const [first, second] of texts)
      if (first.length > 1 && second.length > 1)
        assert.ok(
          Math.abs(extra.jaccard(first, second, { size: 2 }) - theirs(first, second)) < 1e-9,
          `${first} / ${second}`,
        );
  });

  test("the best record has the same score", () => {
    const { Algorithm, MultiKeyFuzzySearch } = wasm as DistanceWasm;
    const records = texts.map(([title, author]) => ({ title, author }));
    const theirs = new MultiKeyFuzzySearch(
      texts.flat(),
      2,
      new Float64Array([0.7, 0.3]),
      Algorithm.Levenshtein,
      0,
      true,
    );
    const ours = extra.recordRanker(
      records,
      [
        { get: ({ title }) => title, weight: 0.7 },
        { get: ({ author }) => author, weight: 0.3 },
      ],
      { score: similarity },
    );
    for (const [typed] of texts.slice(0, 50))
      if (typed !== "") assert.ok(Math.abs((ours(typed)?.score ?? 0) - theirs.search(typed, 1)[0].score) < 1e-9, typed);
  });
});
