import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { bagDistance, cosine, dice, type GramOptions, jaccard, overlap, tversky } from "../src/extra.js";
import { distance } from "../src/index.js";
import { pairs, slowCosine, slowGroups, slowShared } from "./slow-extra.js";

const close = (got: number, want: number, what: string) =>
  assert.ok(Math.abs(got - want) < 1e-12, `${what}: ${got}, not ${want}`);

describe("likeness by shared letters", () => {
  for (const options of [undefined, { size: 1 }, { size: 2 }, { size: 3 }, { size: 7 }] as (
    | GramOptions
    | undefined
  )[]) {
    test(`is what crossing them out one by one gives, ${options === undefined ? "for letters" : `size ${options.size}`}`, () => {
      for (const [first, second] of pairs(800)) {
        const [a, b] = [slowGroups(first, options), slowGroups(second, options)];
        const what = `${first} / ${second}`;
        const both = slowShared(a, b);
        assert.equal(bagDistance(first, second, options), Math.max(a.length, b.length) - both, what);
        if (a.length === 0 || b.length === 0) {
          for (const measure of [dice, jaccard, cosine, overlap])
            assert.equal(measure(first, second, options), first === second ? 1 : 0, what);
          assert.equal(tversky(first, second, 0.3, 0.7, options), first === second ? 1 : 0, what);
          continue;
        }
        close(dice(first, second, options), (2 * both) / (a.length + b.length), what);
        close(jaccard(first, second, options), both / (a.length + b.length - both), what);
        close(cosine(first, second, options), slowCosine(a, b), what);
        close(overlap(first, second, options), both / Math.min(a.length, b.length), what);
        close(
          tversky(first, second, 0.3, 0.7, options),
          both / (both + 0.3 * (a.length - both) + 0.7 * (b.length - both)),
          what,
        );
      }
    });
  }

  test("counts repeats", () => {
    assert.equal(dice("aab", "abb"), 4 / 6);
    assert.equal(bagDistance("aaaa", "a"), 3);
    assert.equal(cosine("hello", "hallo"), 6 / 7);
    assert.equal(jaccard("aa", "aaa", { size: 2 }), 1 / 2);
  });

  test("gives the well-known answers for night and nacht", () => {
    assert.equal(dice("night", "nacht", { size: 2 }), 0.25);
    assert.equal(jaccard("night", "nacht", { size: 2 }), 1 / 7);
    assert.equal(cosine("night", "nacht", { size: 2 }), 0.25);
  });

  test("tversky is jaccard with 1 and 1, dice with a half and a half, and looks one way with 1 and 0", () => {
    for (const [first, second] of pairs(200)) {
      assert.equal(tversky(first, second), jaccard(first, second));
      close(tversky(first, second, 0.5, 0.5), dice(first, second), `${first} / ${second}`);
    }
    assert.equal(tversky("ab", "abcd", 1, 0), 1);
    assert.equal(tversky("abcd", "ab", 1, 0), 0.5);
    assert.equal(tversky("ab", "cd", 0, 0), 0);
  });

  test("the bag distance is never more than the edit distance", () => {
    for (const [first, second] of pairs(300)) assert.ok(bagDistance(first, second) <= distance(first, second));
  });

  test("does not mix up groups of letters above one byte, or with a zero in them", () => {
    assert.equal(dice("\u0101\u0002", "\u0001\u0102", { size: 2 }), 0);
    assert.equal(dice("\u0000a", "a", { size: 2 }), 0);
    assert.equal(dice("ア亜", "亜ア", { size: 2 }), 0);
  });

  test("still counts right after a long text", () => {
    const long = "maple syrup and butter tarts ".repeat(2000);
    assert.equal(dice(long, long), 1);
    assert.equal(dice(long, `${long}é`, { size: 3 }), (2 * (long.length - 2)) / (2 * long.length - 3));
    assert.equal(dice("maple", "apple"), 0.8);
    assert.equal(jaccard("maple", "apple", { size: 3 }), 1 / 5);
  });

  test("needs a size and weights in range", () => {
    for (const size of [0, 1.5, -1, Number.NaN])
      for (const measure of [dice, jaccard, cosine, overlap, bagDistance])
        assert.throws(() => measure("a", "b", { size }), RangeError);
    for (const weight of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.throws(() => tversky("a", "b", weight, 1), RangeError);
      assert.throws(() => tversky("a", "b", 1, weight), RangeError);
    }
    const two = "2" as unknown as number;
    for (const wrong of [
      () => dice("a", "b", { size: two }),
      () => tversky("a", "b", two),
      () => tversky("a", "b", 1, two),
    ])
      assert.throws(wrong, TypeError);
  });
});
