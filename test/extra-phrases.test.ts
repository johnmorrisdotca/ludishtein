import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  commonPrefixLength,
  commonSuffixLength,
  lengthSimilarity,
  matchRating,
  mongeElkan,
  sift4,
} from "../src/extra.js";
import { distance, jaro, type Scorer } from "../src/index.js";
import { seeded } from "./slow.js";
import { pairs, slowMongeElkan, slowRating, slowSift4 } from "./slow-extra.js";

const close = (got: number, want: number, what: string) =>
  assert.ok(Math.abs(got - want) < 1e-12, `${what}: ${got}, not ${want}`);

describe("Monge-Elkan", () => {
  // Words of few letters, so that many are alike, and now and then one longer than 32.
  const phrases = (count: number): [string, string][] => {
    const { next, text, edit } = seeded(1996);
    const phrase = () =>
      Array.from({ length: Math.floor(next() * 7) }, () =>
        text(next() < 0.1 ? 30 + Math.floor(next() * 8) : 1 + Math.floor(next() * 7), "abcdeé京"),
      ).join(next() < 0.8 ? " " : "\t ");
    return Array.from({ length: count }, () => {
      const first = phrase();
      return [first, next() < 0.5 ? edit(first, 3, "abc ") : phrase()];
    });
  };

  test("is the mean of the best score of each word", () => {
    for (const [first, second] of [...pairs(400), ...phrases(1500)]) {
      const there = slowMongeElkan(first, second);
      close(mongeElkan(first, second), there, `${first} / ${second}`);
      close(
        mongeElkan(first, second, { symmetric: true }),
        (there + slowMongeElkan(second, first)) / 2,
        `${first} / ${second}, both ways`,
      );
    }
  });

  test("takes another score for the words", () => {
    for (const [first, second] of phrases(300)) {
      close(mongeElkan(first, second, { score: jaro }), slowMongeElkan(first, second, jaro), `${first} / ${second}`);
      close(
        mongeElkan(first, second, { score: jaro, symmetric: true }),
        (slowMongeElkan(first, second, jaro) + slowMongeElkan(second, first, jaro)) / 2,
        `${first} / ${second}`,
      );
    }
    // The paper's own example: a word matches one that it is short for.
    const short = (one: string, other: string) =>
      other.startsWith(one.replace(".", "")) || one.startsWith(other.replace(".", "")) ? 1 : 0;
    assert.equal(
      mongeElkan("Comput. Sci. and Eng. Dept.", "Department of Computer Science and Engineering", { score: short }),
      0.8,
    );
  });

  test("refuses a scorer that is no function, a distance, and one that gives no number", () => {
    for (const wrong of [null, "jaro", 5])
      assert.throws(() => mongeElkan("", "a", { score: wrong as unknown as Scorer }), {
        name: "TypeError",
        message: "score must be a function",
      });
    assert.throws(() => mongeElkan("a", "b", { score: distance }), {
      name: "TypeError",
      message: /a distance is lower/,
    });
    for (const wrong of [undefined, Number.NaN])
      assert.throws(() => mongeElkan("a", "b", { score: () => wrong as number }), {
        name: "TypeError",
        message: `the score must be a number, not ${wrong}`,
      });
  });

  test("knows texts without words", () => {
    assert.equal(mongeElkan("", " \n"), 1);
    assert.equal(mongeElkan("", "a"), 0);
    assert.equal(mongeElkan("a", " "), 0);
  });

  test("has room for more words than before", () => {
    assert.equal(mongeElkan("a b ".repeat(20), "b ".repeat(35)), 0.5);
    const words = Array.from({ length: 500 }, (_, i) => `w${i}`);
    assert.equal(mongeElkan(words.join(" "), words.reverse().join(" "), { symmetric: true }), 1);
  });
});

describe("the Match Rating Approach", () => {
  test("gives the codes and ratings of the published examples", () => {
    assert.deepEqual(matchRating("Byrne", "Boern"), { codes: ["BYRN", "BRN"], rating: 5, minimum: 4, match: true });
    assert.deepEqual(matchRating("Smith", "Smyth"), { codes: ["SMTH", "SMYTH"], rating: 5, minimum: 3, match: true });
    assert.deepEqual(matchRating("Catherine", "Kathryn"), {
      codes: ["CTHRN", "KTHRYN"],
      rating: 4,
      minimum: 3,
      match: true,
    });
  });

  test("gives what the steps on strings give", () => {
    const { next, text, edit } = seeded(1977);
    for (let i = 0; i < 4000; i++) {
      const first = text(Math.floor(next() * 14), "abeikmnrsty'AN");
      const second = next() < 0.6 ? edit(first, 2, "aeinrst ") : text(Math.floor(next() * 14), "abeikmnrsty");
      assert.deepEqual(matchRating(first, second), slowRating(first, second), `${first} / ${second}`);
    }
  });

  test("leaves out accents and what is not a letter", () => {
    assert.deepEqual(matchRating("Éric Tremblay-Côté", "eric tremblay cote").codes, ["ERCYCT", "ERCYCT"]);
    assert.deepEqual(matchRating("123", "456"), { codes: ["", ""], rating: 0, minimum: 5, match: false });
    assert.deepEqual(matchRating("東京", "東京").match, true);
  });
});

describe("starts, ends and lengths", () => {
  test("are counted letter by letter", () => {
    for (const [first, second] of pairs(500)) {
      let start = 0;
      while (start < first.length && first[start] === second[start]) start++;
      const [a, b] = [first, second].map((text) => text.split("").reverse());
      let end = 0;
      while (end < a.length && a[end] === b[end]) end++;
      assert.equal(commonPrefixLength(first, second), start, `${first} / ${second}`);
      assert.equal(commonSuffixLength(first, second), end, `${first} / ${second}`);
      assert.equal(
        lengthSimilarity(first, second),
        first.length === second.length
          ? 1
          : Math.min(first.length, second.length) / Math.max(first.length, second.length),
      );
    }
  });
});

describe("Sift4", () => {
  test("gives what its published form gives, for every offset", () => {
    for (const maxOffset of [0, 1, 3, 5, 10]) {
      for (const [first, second] of pairs(600, 120))
        assert.equal(
          sift4(first, second, maxOffset),
          slowSift4(first, second, maxOffset),
          `${first} / ${second}, ${maxOffset}`,
        );
    }
    for (const [first, second] of pairs(300)) assert.equal(sift4(first, second), slowSift4(first, second, 5));
  });

  test("needs a whole offset", () => {
    for (const maxOffset of [-1, 0.5, Number.NaN]) assert.throws(() => sift4("a", "b", maxOffset), RangeError);
    assert.throws(() => sift4("a", "b", "5" as unknown as number), TypeError);
  });
});
