import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { commonMost, LEVELS, lettersInto } from "../src/bounds.js";
import {
  damerauDistance,
  distance,
  fold,
  hammingDistance,
  indelDistance,
  jaro,
  jaroWinkler,
  osaDistance,
  partialRatio,
  partialTokenRatio,
  partialTokenSetRatio,
  partialTokenSortRatio,
  quickRatio,
  ranker,
  ratio,
  type Scorer,
  similarity,
  tokenRatio,
  tokenSetRatio,
  tokenSortRatio,
  weightedRatio,
} from "../src/index.js";
import { seeded } from "./slow.js";
import { slowCommon, slowRank } from "./slow-measures.js";

const scorers: Record<string, Scorer> = {
  weightedRatio,
  ratio,
  quickRatio,
  partialRatio,
  tokenSortRatio,
  tokenSetRatio,
  tokenRatio,
  partialTokenSortRatio,
  partialTokenSetRatio,
  partialTokenRatio,
  similarity,
  jaro,
  jaroWinkler,
  "a scorer of one's own": (first, second) => -damerauDistance(first, second),
};

const { text, edit, next } = seeded(1867);
const FIRST = ["john", "mary", "margaret", "jean", "marie", "alice", "réjean", "yann", "gabrielle", "li"];
const LAST = ["smith", "smythe", "tremblay", "atwood", "roy", "munro", "ducharme", "martel", "macdonald", "ng"];
const pick = (from: readonly string[]) => from[Math.floor(next() * from.length)];
const person = () => `${pick(FIRST)} ${next() < 0.4 ? `${text(1, "abcdefgh")}. ` : ""}${pick(LAST)}`;
const people = Array.from({ length: 400 }, person);
// What a list can also have: empty texts, white space, words twice, long texts, other scripts, and the same word again.
const odd = [
  "",
  " ",
  "a",
  "a a",
  "smith smith",
  "smith  john",
  "SMITH",
  "東京都",
  "東京 都",
  people[3],
  people[3],
  "x".repeat(33),
  people.slice(0, 5).join(" "),
  people.slice(0, 40).join(" "),
];
const list = [...people, ...odd, ...Array.from({ length: 150 }, () => text(Math.floor(next() * 14), "ab c"))];
const typed = [
  ...Array.from({ length: 25 }, () => edit(person(), 1 + Math.floor(next() * 3), "abcdefghijklmnopqrstuvwxyz")),
  ...[
    "",
    " ",
    "a",
    "a b",
    "b a a",
    "smith",
    "smith smith",
    people[3],
    people[9].split(" ").reverse().join("  "),
    "東京",
    "zzzz",
    "x".repeat(32),
    "x".repeat(33),
  ],
  `${people[1]} and ${people[2]} of nowhere in particular`,
];

describe("ranker gives what scoring every word gives", () => {
  for (const [name, score] of Object.entries(scorers)) {
    const rank = ranker(list, { score });

    test(`the best word by ${name}`, () => {
      for (const one of typed) assert.deepEqual(rank(one), slowRank(list, score, one, 1)[0], JSON.stringify(one));
    });

    test(`the best few words by ${name}`, () => {
      for (const one of typed)
        for (const count of [1, 5, 32, 33, 200, Number.POSITIVE_INFINITY])
          assert.deepEqual(rank.search(one, count), slowRank(list, score, one, count), JSON.stringify(one));
    });

    test(`only words of the minimum and above by ${name}`, () => {
      for (const one of typed) {
        const all = slowRank(list, score, one, Number.POSITIVE_INFINITY);
        for (const minimum of [all[0].score, all[5].score, all[0].score + 0.001, 0, 85.5, 100, 101]) {
          const enough = all.filter((found) => found.score >= minimum);
          assert.deepEqual(rank(one, minimum), enough[0], `${JSON.stringify(one)} ${minimum}`);
          assert.deepEqual(rank.search(one, 5, minimum), enough.slice(0, 5), `${JSON.stringify(one)} ${minimum}`);
        }
      }
    });
  }
});

// These four look at every word of a list of up to 1,000, and pass over some in a longer one.
describe("ranker: a list of over a thousand words", () => {
  const long = [...list, ...Array.from({ length: 500 }, () => edit(person(), 1, "abcdefghijklmnopqrstuvwxyz "))];
  for (const [name, score] of Object.entries({ ratio, quickRatio, partialRatio, similarity })) {
    test(`gives what scoring every word gives, by ${name}`, () => {
      const whole = ranker(long, { score });
      // One part of over a thousand words, and one of fewer.
      const inParts = ranker(long.slice(0, 1010), { score });
      inParts.add(long.slice(1010));
      for (const one of typed) {
        const all = slowRank(long, score, one, Number.POSITIVE_INFINITY);
        for (const rank of [whole, inParts]) {
          assert.deepEqual(rank(one), all[0], JSON.stringify(one));
          for (const count of [5, 33])
            assert.deepEqual(rank.search(one, count), all.slice(0, count), JSON.stringify(one));
          assert.deepEqual(
            rank.search(one, 200, all[20].score),
            all.filter((found) => found.score >= all[20].score).slice(0, 200),
            JSON.stringify(one),
          );
        }
      }
    });
  }
});

describe("ranker: a few lists by hand", () => {
  const teams = ["Toronto Maple Leafs", "Montreal Canadiens", "Toronto Raptors", "Ottawa Senators"];

  test("words in another order are found", () => {
    assert.deepEqual(ranker(teams)("Maple Leafs Toronto"), { word: "Toronto Maple Leafs", index: 0, score: 95 });
    assert.equal(ranker(teams)("canadiens de montreal")?.index, 1);
  });

  test("of two words with the same score the first in the list is given", () => {
    assert.deepEqual(ranker(["ab", "ba", "ab"])("ab"), { word: "ab", index: 0, score: 100 });
    assert.deepEqual(
      ranker(["cd", "ab", "xx", "ab"], { score: ratio })
        .search("ab", 4)
        .map(({ index }) => index),
      [1, 3, 0, 2],
    );
  });

  test("without a minimum the best word is given, however bad", () =>
    assert.deepEqual(ranker(["abc", "xyz"])("東京"), { word: "abc", index: 0, score: 0 }));

  test("nothing is found in an empty list", () => {
    for (const score of [weightedRatio, similarity, scorers["a scorer of one's own"]]) {
      assert.equal(ranker([], { score })("abc"), undefined);
      assert.deepEqual(ranker([], { score }).search("abc", 3), []);
    }
  });

  test("a count is rounded down", () => assert.equal(ranker(teams).search("toronto", 2.9).length, 2));

  test("normalize changes the words and the typed text, and the answer has the word as it was", () => {
    const authors = ["Gabrielle Roy", "Réjean Ducharme", "Émile Nelligan"];
    const rank = ranker(authors, { score: tokenSortRatio, normalize: fold });
    assert.deepEqual(rank("DUCHARME REJEAN"), { word: "Réjean Ducharme", index: 1, score: 100 });
    assert.deepEqual(ranker(authors, { normalize: fold })("emile nelligan"), {
      word: "Émile Nelligan",
      index: 2,
      score: 100,
    });
  });

  test("later changes to the caller's list are not seen", () => {
    const words = ["Regina", "Halifax"];
    const rank = ranker(words);
    words[0] = "Saskatoon";
    words.push("Iqaluit");
    assert.equal(rank("Regina")?.word, "Regina");
    assert.equal(rank.size, 2);
  });
});

describe("ranker: a list that changes", () => {
  for (const [name, score] of Object.entries(scorers)) {
    test(`words added a few at a time are ranked as in one list, by ${name}`, () => {
      const rank = ranker(list.slice(0, 200), { score });
      for (let have = 200, step = 1; have < list.length; step = (step * 3) % 47) {
        rank.add(list.slice(have, have + step));
        have = Math.min(list.length, have + step);
        const one = typed[have % typed.length];
        assert.equal(rank.size, have);
        assert.deepEqual(rank(one), slowRank(list.slice(0, have), score, one, 1)[0]);
        assert.deepEqual(rank.search(one, 7), slowRank(list.slice(0, have), score, one, 7));
      }
    });
  }

  test("one word at a time from an empty list", () => {
    const rank = ranker([]);
    for (const word of people.slice(0, 130)) rank.add([word]);
    for (const one of typed)
      assert.deepEqual(rank.search(one, 10), slowRank(people.slice(0, 130), weightedRatio, one, 10));
  });

  test("a word that is added again does not take the place of the first", () => {
    const rank = ranker(["Regina", "Halifax"]);
    rank.add(["Regina", "Iqaluit", "Iqaluit"]);
    assert.deepEqual(rank("Regina"), { word: "Regina", index: 0, score: 100 });
    assert.deepEqual(rank("Iqaluit"), { word: "Iqaluit", index: 3, score: 100 });
  });

  test("clear takes every word out, and others can follow", () => {
    const rank = ranker(people);
    rank.clear();
    assert.equal(rank.size, 0);
    assert.equal(rank(people[0]), undefined);
    rank.add(["Whitehorse", "Yellowknife"]);
    assert.deepEqual(rank("yellowknive"), slowRank(["Whitehorse", "Yellowknife"], weightedRatio, "yellowknive", 1)[0]);
    assert.equal(rank.size, 2);
  });

  test("added words go through normalize", () => {
    const rank = ranker(["Québec"], { normalize: fold });
    rank.add(["Montréal"]);
    assert.deepEqual(rank("MONTREAL"), { word: "Montréal", index: 1, score: 100 });
    rank.clear();
    rank.add(["Trois-Rivières"]);
    assert.deepEqual(rank("trois-rivieres"), { word: "Trois-Rivières", index: 0, score: 100 });
  });

  test("a wrong word among those added changes nothing", () => {
    const rank = ranker(["Regina"]);
    assert.throws(() => rank.add(["Halifax", 3 as unknown as string]), {
      name: "TypeError",
      message: "words[1] is not a string",
    });
    assert.equal(rank.size, 1);
    rank.add([]);
    assert.throws(() => rank.add("Halifax" as unknown as string[]), {
      name: "TypeError",
      message: "add takes an array of strings",
    });
    assert.equal(rank.size, 1);
  });

  test("answers given before do not change", () => {
    const rank = ranker(["Regina", "Halifax"]);
    const found = rank.search("Halifax", 2);
    const copy = structuredClone(found);
    rank.add(["Halifax West"]);
    rank.search("Halifax", 1);
    rank.clear();
    assert.deepEqual(found, copy);
  });
});

describe("ranker: wrong arguments", () => {
  for (const words of [undefined, null, "abc", 3, { length: 1 }, new Set(["a"])]) {
    test(`${Object.prototype.toString.call(words)} is not a list`, () => {
      assert.throws(() => ranker(words as unknown as string[]), {
        name: "TypeError",
        message: "ranker takes an array of strings",
      });
    });
  }

  test("the place of a word that is no string is named", () => {
    assert.throws(() => ranker(["a", "b", 3 as unknown as string]), {
      name: "TypeError",
      message: "words[2] is not a string",
    });
  });

  test("a scorer must be a function", () => {
    assert.throws(() => ranker(["a"], { score: "ratio" as unknown as Scorer }), {
      name: "TypeError",
      message: "score must be a function",
    });
  });

  test("a scorer must give a number", () => {
    for (const [wrong, what] of [
      [undefined, "undefined"],
      [null, "null"],
      [Number.NaN, "NaN"],
      ["5", "a string"],
      [true, "true"],
      [{}, "[object Object]"],
    ]) {
      const rank = ranker(["a", "b"], { score: ((_, word) => (word === "b" ? wrong : 1)) as Scorer });
      const error = { name: "TypeError", message: `the score must be a number, not ${what}` };
      assert.throws(() => rank("a"), error);
      assert.throws(() => rank.search("a", 2), error);
    }
  });

  test("a distance is no scorer", () => {
    for (const score of [distance, osaDistance, damerauDistance, indelDistance, hammingDistance]) {
      assert.throws(() => ranker(["a"], { score }), {
        name: "TypeError",
        message: "a distance is lower for more similar strings: use similarity, or matcher",
      });
    }
  });

  test("normalize must give a string", () => {
    assert.throws(() => ranker(["a"], { normalize: () => 3 as unknown as string }), {
      name: "TypeError",
      message: "normalize must return a string",
    });
  });

  test("the query must be a string", () => {
    for (const wrong of [undefined, null, 3, ["a"]]) {
      assert.throws(() => ranker(["a"])(wrong as unknown as string), {
        name: "TypeError",
        message: "the query must be a string",
      });
    }
  });

  test("the minimum must be a number", () => {
    for (const wrong of ["50", null])
      assert.throws(() => ranker(["a"])("a", wrong as unknown as number), {
        name: "TypeError",
        message: "minimum must be a number",
      });
    assert.throws(() => ranker(["a"])("a", Number.NaN), { name: "RangeError", message: "minimum must not be NaN" });
  });

  test("the count must be one or more", () => {
    for (const wrong of [0, 0.5, -1, Number.NaN])
      assert.throws(() => ranker(["a"]).search("a", wrong), {
        name: "RangeError",
        message: "count must be one or more",
      });
    for (const wrong of [undefined, "3", null])
      assert.throws(() => ranker(["a"]).search("a", wrong as unknown as number), {
        name: "TypeError",
        message: "count must be a number",
      });
  });
});

describe("what is known of the letters of a text", () => {
  test("two texts never have more in common than commonMost says", () => {
    const texts = Array.from({ length: 300 }, (_, round) =>
      text(Math.floor(next() * 40), ["ab", "abcde ", "aA!東a", "abcdefghijklmnopqrstuvwxyz \t"][round % 4]),
    );
    const letters = new Int32Array(texts.length * LEVELS);
    for (const [i, one] of texts.entries()) lettersInto(one, letters, i * LEVELS);
    const most = new Int32Array(texts.length);
    for (const one of texts) {
      commonMost(
        Int32Array.from({ length: LEVELS }, (_, at) => letters[texts.indexOf(one) * LEVELS + at]),
        letters,
        texts.length,
        most,
      );
      for (const [i, other] of texts.entries()) assert.ok(most[i] >= slowCommon(one, other), `${one} / ${other}`);
    }
  });
});
