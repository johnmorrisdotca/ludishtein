import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { commonSubstring, compare, gotoh, needlemanWunsch, ratcliffObershelp, smithWaterman } from "../src/extra.js";
import { seeded } from "./slow.js";
import { HARD, pairs, slowAlignment, slowGestalt, slowSubstring } from "./slow-extra.js";

const close = (got: number, want: number, what: string) =>
  assert.ok(Math.abs(got - want) < 1e-9, `${what}: ${got}, not ${want}`);
const linear = (gap: number) => (length: number) => gap * length;
const affine = (open: number, extend: number) => (length: number) => open + (length - 1) * extend;

describe("the longest common substring", () => {
  test("is the one that trying every pair of starts finds first", () => {
    for (const [first, second] of pairs(1500))
      assert.deepEqual(commonSubstring(first, second), slowSubstring(first, second), `${first} / ${second}`);
  });

  test("starts first in the first text, then in the second, when several are as long", () => {
    assert.deepEqual(commonSubstring("abXcd", "cdYab"), { length: 2, firstStart: 0, secondStart: 3 });
    assert.deepEqual(commonSubstring("ab", "abYab"), { length: 2, firstStart: 0, secondStart: 0 });
    assert.deepEqual(commonSubstring("xaby", "ab"), { length: 2, firstStart: 1, secondStart: 0 });
    assert.deepEqual(commonSubstring("abc", "xyz"), { length: 0, firstStart: 0, secondStart: 0 });
  });
});

describe("Ratcliff-Obershelp", () => {
  test("gives what taking the longest stretch again and again gives", () => {
    for (const [first, second] of pairs(1500))
      assert.equal(ratcliffObershelp(first, second), slowGestalt(first, second), `${first} / ${second}`);
  });

  test("gives the likeness of the example of 1988", () => {
    assert.equal(ratcliffObershelp("PENNSYLVANIA", "PENCILVANEYA"), 16 / 24);
  });

  test("gets through a long text with many short stretches", () => {
    const first = Array.from({ length: 3000 }, (_, i) => String.fromCharCode(0x4e00 + i, 0x30)).join("");
    const second = Array.from({ length: 3000 }, (_, i) => String.fromCharCode(0x4e00 + i, 0x31)).join("");
    assert.equal(ratcliffObershelp(first, second), 0.5);
  });
});

describe("Smith-Waterman", () => {
  test("gives the score of the whole table", () => {
    for (const [first, second] of pairs(500, 100))
      assert.equal(
        smithWaterman(first, second),
        slowAlignment(first, second, true, 1, 0, linear(-1)),
        `${first} / ${second}`,
      );
  });

  for (const [match, mismatch, gap] of [
    [1, -1, -1],
    [2, -1, -2],
    [5, -4, -7],
    [1, -1 / 3, -4 / 3],
    [3, 0, -3],
    [1, 0.5, 0],
  ]) {
    test(`gives it with ${match}, ${mismatch} and ${gap}`, () => {
      for (const [first, second] of pairs(120, 40)) {
        close(
          smithWaterman(first, second, { match, mismatch, gap }),
          slowAlignment(first, second, true, match, mismatch, linear(gap)),
          `${first} / ${second}`,
        );
      }
    });
  }

  test("gives the score of the example of 1981", () => {
    // The paper's gaps cost 1 + k/3. The best parts, GCCAUUG and GCC-UCG, have one gap of one letter: 5 - 1/3 - 4/3.
    close(
      slowAlignment("CAGCCUCGCUUAG", "AAUGCCAUUGACGG", true, 1, -1 / 3, affine(-4 / 3, -1 / 3)),
      10 / 3,
      "the paper's",
    );
    close(
      smithWaterman("CAGCCUCGCUUAG", "AAUGCCAUUGACGG", { match: 1, mismatch: -1 / 3, gap: -4 / 3 }),
      10 / 3,
      "ours",
    );
  });
});

describe("Needleman-Wunsch", () => {
  test("gives the score of the whole table", () => {
    for (const [first, second] of pairs(500, 100))
      assert.equal(
        needlemanWunsch(first, second),
        slowAlignment(first, second, false, 1, 0, linear(-1)),
        `${first} / ${second}`,
      );
  });

  test("gives it with other scores", () => {
    for (const [match, mismatch, gap] of [
      [1, -1, -1],
      [1, 0, 0],
      [2, -1, -0.5],
      [2, 0, -2],
      [1, -3, -1],
    ]) {
      for (const [first, second] of pairs(120, 40)) {
        close(
          needlemanWunsch(first, second, { match, mismatch, gap }),
          slowAlignment(first, second, false, match, mismatch, linear(gap)),
          `${first} / ${second}`,
        );
      }
    }
  });

  test("gives the well-known scores", () => {
    assert.equal(needlemanWunsch("GATTACA", "GCATGCU", { match: 1, mismatch: -1, gap: -1 }), 0);
    // The example of 1970 counts matches alone, and gaps are free: 8.
    assert.equal(needlemanWunsch("AJCJNRCKCRBP", "ABCNJROCLCRPM", { match: 1, mismatch: 0, gap: 0 }), 8);
  });
});

describe("Gotoh", () => {
  test("gives the score of the whole table with a loop over every gap", () => {
    for (const [first, second] of pairs(500, 100))
      assert.equal(
        gotoh(first, second),
        slowAlignment(first, second, false, 1, 0, affine(-1, -0.5)),
        `${first} / ${second}`,
      );
  });

  test("gives it for sentences with nothing to do with each other", () => {
    const { next } = seeded(1982);
    const words = "maple river the of ontario summer kitchen because winter bridge people station yellow orange".split(
      " ",
    );
    const sentence = () =>
      Array.from({ length: 6 + Math.floor(next() * 7) }, () => words[Math.floor(next() * words.length)]).join(" ");
    for (let i = 0; i < 150; i++) {
      const [first, second] = [sentence(), sentence()];
      assert.equal(
        gotoh(first, second),
        slowAlignment(first, second, false, 1, 0, affine(-1, -0.5)),
        `${first} / ${second}`,
      );
    }
  });

  test("gives it when one text is many times as long", () => {
    const long = "maple syrup ".repeat(50);
    assert.equal(gotoh("leaf", long), slowAlignment("leaf", long, false, 1, 0, affine(-1, -0.5)));
  });

  test("gives it with other scores", () => {
    for (const [match, mismatch, gapOpen, gapExtend] of [
      [1, -1, -2, -0.5],
      [5, -4, -10, -1],
      [1, 0, -3, 0],
      [1, 0.5, -0.25, 0],
      [2, 0, -1, -1],
    ]) {
      for (const [first, second] of pairs(120, 40)) {
        close(
          gotoh(first, second, { match, mismatch, gapOpen, gapExtend }),
          slowAlignment(first, second, false, match, mismatch, affine(gapOpen, gapExtend)),
          `${first} / ${second}`,
        );
      }
    }
  });

  test("is Needleman-Wunsch when every letter of a gap costs the same", () => {
    for (const [first, second] of HARD)
      assert.equal(gotoh(first, second, { gapOpen: -1, gapExtend: -1 }), needlemanWunsch(first, second));
  });
});

describe("alignment scores", () => {
  test("of texts of very different lengths", () => {
    for (const length of [1, 31, 32, 33, 100, 1000]) {
      const long = "maple syrup ".repeat(length);
      assert.equal(smithWaterman(long, "maple"), 5);
      assert.equal(needlemanWunsch("maple", long), 5 - (long.length - 5));
      assert.equal(gotoh(long, "maple"), 5 - (long.length - 5 + 1) / 2);
      assert.equal(gotoh("maple", long), 5 - (long.length - 5 + 1) / 2);
      assert.equal(gotoh("maple", `a${long}`, { match: 2, gapOpen: -2 }), 10 - 2 - 2 - (long.length - 5 - 1) / 2);
      assert.equal(smithWaterman("maple", long, { match: 2 }), 10);
      if (length > 1) assert.equal(smithWaterman(long, long.slice(5)), long.length - 5);
    }
  });

  test("need numbers in range", () => {
    for (const align of [smithWaterman, needlemanWunsch]) {
      assert.throws(() => align("a", "b", { match: 0 }), RangeError);
      assert.throws(() => align("a", "b", { mismatch: 2 }), RangeError);
      assert.throws(() => align("a", "b", { gap: 1 }), RangeError);
      assert.throws(() => align("a", "b", { gap: Number.NaN }), RangeError);
      for (const name of ["match", "mismatch", "gap"])
        assert.throws(() => align("a", "b", { [name]: "0" }), { name: "TypeError", message: /must be a number/ });
    }
    assert.throws(() => gotoh("a", "b", { gapOpen: 1 }), RangeError);
    assert.throws(() => gotoh("a", "b", { gapExtend: 1 }), RangeError);
    assert.throws(() => gotoh("a", "b", { gapOpen: -0.4 }), /no higher than gapExtend/);
    assert.throws(() => gotoh("a", "b", { match: Number.POSITIVE_INFINITY }), RangeError);
  });

  test("become a likeness from 0 to 1 with compare", () => {
    assert.equal(compare("maple", "maple leaf", "smithWaterman"), 0.5);
    assert.equal(compare("maple", "maple leaf", "smithWaterman", { match: 2, gap: -1 }), 0.5);
    assert.equal(compare("a", "maple", "needlemanWunsch"), 0);
    assert.equal(compare("maple", "maple leaf", "gotoh"), 0.2);
  });
});
