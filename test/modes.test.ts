import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { closest, distance, fold, matcher, nearDuplicates, osaDistance, sortWords } from "../src/index.js";
import { ALPHABETS, LATIN, referenceSwaps, seeded, slowSeveral } from "./slow.js";

describe("osaDistance", () => {
  for (const [first, second, edits] of [
    ["", "", 0],
    ["ab", "ba", 1],
    ["abc", "acb", 1],
    ["abcd", "badc", 2],
    ["ca", "abc", 3],
    ["psuh", "push", 1],
    ["teh", "the", 1],
    ["recieve", "receive", 1],
    ["kitten", "sitting", 3],
    ["a", "b", 1],
    ["ab", "cd", 2],
    ["aab", "aba", 1],
    ["東京", "京東", 1],
  ] as const) {
    test(`${JSON.stringify(first)} to ${JSON.stringify(second)} is ${edits}`, () => {
      assert.equal(osaDistance(first, second), edits);
      assert.equal(osaDistance(second, first), edits);
      assert.equal(referenceSwaps(first, second), edits);
    });
  }

  test("agrees with the textbook table for every pair of strings of up to four letters from a, b and c", () => {
    const all = [""];
    for (let from = 0, length = 1; length <= 4; length++) {
      const to = all.length;
      for (; from < to; from++) for (const letter of "abc") all.push(all[from] + letter);
    }
    for (const first of all)
      for (const second of all)
        assert.equal(osaDistance(first, second), referenceSwaps(first, second), `${first} / ${second}`);
  });

  for (const [name, alphabet] of Object.entries(ALPHABETS)) {
    test(`agrees with the textbook table over the ${name} alphabet, up to 140 letters`, () => {
      const { next, text, edit } = seeded(name.length * 6007);
      for (let round = 0; round < 500; round++) {
        const first = text(Math.floor(next() * 140), alphabet);
        let second =
          round % 2 === 0 ? text(Math.floor(next() * 140), alphabet) : edit(first, Math.floor(next() * 5), alphabet);
        for (let swaps = round % 6; swaps > 0; swaps--) {
          const at = 1 + Math.floor(next() * Math.max(1, second.length - 1));
          second = second.slice(0, at - 1) + (second[at] ?? "") + (second[at - 1] ?? "") + second.slice(at + 1);
        }
        assert.equal(osaDistance(first, second), referenceSwaps(first, second), `${first} / ${second}`);
      }
    });
  }

  test("sees a swap at every place of a long string, also where two blocks of 32 meet", () => {
    const { text } = seeded(71);
    const word = text(130, LATIN);
    for (let at = 1; at < word.length; at++) {
      const swapped = `#${word.slice(0, at - 1)}${word[at]}${word[at - 1]}${word.slice(at + 1)}#`;
      assert.equal(osaDistance(`${word}?`, swapped), referenceSwaps(`${word}?`, swapped), String(at));
    }
  });

  test("is never more than distance, and refuses what is not a string", () => {
    const { next, text } = seeded(72);
    for (let round = 0; round < 500; round++) {
      const first = text(Math.floor(next() * 50), "abc");
      const second = text(Math.floor(next() * 50), "abc");
      assert.ok(osaDistance(first, second) <= distance(first, second));
    }
    assert.throws(() => osaDistance(5 as unknown as string, "a"), { name: "TypeError", message: /osaDistance/ });
  });
});

describe("swaps: true", () => {
  for (const [name, size, from, to, alphabet] of [
    ["a short list", 40, 2, 9, "abcde"],
    ["a long list of short words", 900, 3, 9, "abcdef"],
    ["a long list of words of 8", 700, 8, 8, "abcd"],
    ["long words", 400, 30, 36, "abc"],
    ["mixed scripts", 500, 4, 9, ALPHABETS.mixed],
  ] as const) {
    for (const limit of [1, 2, 3, Number.POSITIVE_INFINITY]) {
      test(`agrees with a slow search: ${name}, limit ${limit}`, () => {
        const { next, text, edit } = seeded(size + from + (Number.isFinite(limit) ? limit : 9));
        const words = Array.from({ length: size }, () => text(from + Math.floor(next() * (to - from + 1)), alphabet));
        const lookup = matcher(words, { swaps: true });
        for (let round = 0; round < 40; round++) {
          let typed = edit(words[Math.floor(next() * size)], round % 3, alphabet);
          for (let swaps = round % 4; swaps > 0; swaps--) {
            const at = 1 + Math.floor(next() * Math.max(1, typed.length - 1));
            typed = typed.slice(0, at - 1) + (typed[at] ?? "") + (typed[at - 1] ?? "") + typed.slice(at + 1);
          }
          const want = slowSeveral(words, typed, 1, limit, referenceSwaps)[0];
          assert.deepEqual(lookup(typed, limit), want, typed);
          assert.deepEqual(closest(typed, words, limit, { swaps: true }), want, typed);
        }
      });
    }
  }

  test("finds a word after two swaps at every two places in it, and after a swap and any other edit", () => {
    const { text } = seeded(73);
    for (const length of [6, 7, 8, 9, 10, 13]) {
      const words = Array.from({ length: 200 }, () => text(length, LATIN));
      const lookup = matcher(words, { swaps: true });
      const word = words[120];
      const swap = (from: string, at: number) => from.slice(0, at - 1) + from[at] + from[at - 1] + from.slice(at + 1);
      for (let one = 1; one < length; one++) {
        assert.equal(lookup(swap(word, one), 1)?.word, word);
        for (let two = one + 2; two < length; two++)
          assert.equal(lookup(swap(swap(word, one), two), 2)?.word, word, `${one}, ${two}`);
        for (let at = 0; at <= length; at++) {
          if (at === one) continue;
          const swapped = swap(word, one);
          for (const typed of [
            `${swapped.slice(0, at)}#${swapped.slice(at)}`,
            `${swapped.slice(0, at)}#${swapped.slice(at + 1)}`,
            swapped.slice(0, at) + swapped.slice(at + 1),
          ]) {
            assert.equal(lookup(typed, 2)?.word, slowSeveral(words, typed, 1, 2, referenceSwaps)[0]?.word, typed);
          }
        }
      }
    }
  });

  for (const limit of [0, 1, 2, 4]) {
    test(`nearDuplicates agrees with comparing every pair, limit ${limit}`, () => {
      const { next, text, edit } = seeded(74 + limit);
      const words = Array.from({ length: 250 }, () => text(9 + Math.floor(next() * 5), "abcd"));
      for (let i = 0; i < 150; i++) {
        const near = edit(words[Math.floor(next() * 250)], i % 2, "abcd");
        const at = 1 + Math.floor(next() * (near.length - 1));
        words.push(near.slice(0, at - 1) + near[at] + near[at - 1] + near.slice(at + 1));
      }
      const want = [];
      for (let first = 0; first < words.length; first++) {
        for (let second = first + 1; second < words.length; second++) {
          const edits = referenceSwaps(words[first], words[second]);
          if (edits <= limit) want.push({ first, second, distance: edits });
        }
      }
      assert.deepEqual(nearDuplicates(words, limit, { swaps: true }), want);
    });
  }
});

describe("several", () => {
  test("gives the closest words, closest first and then in list order", () => {
    const didYouMean = matcher(["comet", "commit", "comment", "push", "commits"]);
    assert.deepEqual(didYouMean.search("comit", 3), [
      { word: "comet", index: 0, distance: 1 },
      { word: "commit", index: 1, distance: 1 },
      { word: "commits", index: 4, distance: 2 },
    ]);
    assert.deepEqual(didYouMean.search("commit", 1), [{ word: "commit", index: 1, distance: 0 }]);
    assert.deepEqual(didYouMean.search("xyzzy", 3, 1), []);
    assert.equal(didYouMean.search("comit", 100).length, 5);
    assert.equal(didYouMean.search("comit", Number.POSITIVE_INFINITY, 1).length, 2);
  });

  for (const size of [0, 1, 50, 900]) {
    for (const count of [1, 2, 5, 40, Number.POSITIVE_INFINITY]) {
      test(`agrees with a slow search: ${size} words, ${count} wanted`, () => {
        const { next, text, edit } = seeded(size + (Number.isFinite(count) ? count : 99));
        const words = Array.from({ length: size }, () => text(4 + Math.floor(next() * 7), "abcdef"));
        const lookup = matcher(words);
        for (let round = 0; round < 12; round++) {
          const typed = size === 0 ? "abc" : edit(words[Math.floor(next() * size)], round % 4, "abcdef");
          for (const limit of [0, 1, 2, 4, Number.POSITIVE_INFINITY])
            assert.deepEqual(
              lookup.search(typed, count, limit),
              slowSeveral(words, typed, count, limit),
              `${typed}, ${limit}`,
            );
        }
      });
    }
  }

  test("gives every copy of a word that is in the list more than once", () => {
    const lookup = matcher(["pear", "plum", "pear", "peer"]);
    assert.deepEqual(
      lookup.search("pear", 2).map(({ index }) => index),
      [0, 2],
    );
  });

  test("with swaps, agrees with a slow search", () => {
    const { next, text, edit } = seeded(75);
    const words = Array.from({ length: 600 }, () => text(6 + Math.floor(next() * 4), "abcdef"));
    const lookup = matcher(words, { swaps: true });
    for (let round = 0; round < 30; round++) {
      const typed = edit(words[round], round % 3, "abcdef");
      assert.deepEqual(lookup.search(typed, 6), slowSeveral(words, typed, 6, undefined, referenceSwaps));
    }
  });

  test("rounds a count with a fraction down", () => {
    const lookup = matcher(["alpha", "alpine", "beta"]);
    assert.deepEqual(lookup.search("alpa", 1.5), lookup.search("alpa", 1));
    assert.equal(lookup.search("alpa", 2.9).length, 2);
  });

  test("refuses a count or a limit that makes no sense, and still works afterwards", () => {
    const lookup = matcher(["alpha", "beta"]);
    for (const bad of [0, 0.5, -1, Number.NaN]) assert.throws(() => lookup.search("alpa", bad), RangeError);
    for (const bad of ["3", undefined]) assert.throws(() => lookup.search("alpa", bad as unknown as number), TypeError);
    assert.throws(() => lookup.search("alpa", 1, -1), RangeError);
    assert.throws(() => lookup.search(5 as unknown as string, 1), TypeError);
    assert.equal(lookup.search("alpa", 1)[0]?.word, "alpha");
  });
});

describe("normalize", () => {
  test("fold ignores capitals, accents and width, and gives the word back as it is in the list", () => {
    assert.equal(fold("Île-du-Prince-Édouard"), "ile-du-prince-edouard");
    assert.equal(fold("ＡＢＣ　１２"), "abc 12");
    assert.equal(fold("ﾄｳｷｮｳ"), "トウキョウ");
    assert.deepEqual(matcher(["Montréal", "Québec"], { normalize: fold })("quebec"), {
      word: "Québec",
      index: 1,
      distance: 0,
    });
    assert.deepEqual(closest("QUEBCE", ["Montréal", "Québec"], 2, { normalize: fold }), {
      word: "Québec",
      index: 1,
      distance: 2,
    });
  });

  test("fold keeps Japanese letters that differ by a mark apart", () => {
    assert.equal(fold("がぎぐ パピプ"), "がぎぐ パピプ");
    assert.notEqual(fold("か"), fold("が"));
  });

  test("fold writes letters that Unicode does not take apart as plain ones", () => {
    const cases = JSON.parse(readFileSync(new URL("data/fold.json", import.meta.url), "utf8")) as [string, string][];
    for (const [text, folded] of cases) assert.equal(fold(text), folded, text);
    assert.deepEqual(nearDuplicates(["Strauß", "Strauss"], 0, { normalize: fold }), [
      { first: 0, second: 1, distance: 0 },
    ]);
  });

  test("sortWords ignores the order of words", () => {
    assert.equal(sortWords("  Smith   John "), "John Smith");
    assert.equal(sortWords(""), "");
    assert.equal(matcher(["Ann Lee", "John Smith"], { normalize: sortWords })("Smith Jon", 1)?.word, "John Smith");
  });

  test("works in nearDuplicates, and two of them together", () => {
    const names = ["José García", "Garcia Jose", "Ann Lee"];
    assert.deepEqual(nearDuplicates(names, 0, { normalize: (text) => sortWords(fold(text)) }), [
      { first: 0, second: 1, distance: 0 },
    ]);
    assert.deepEqual(names, ["José García", "Garcia Jose", "Ann Lee"]);
  });

  test("a normalize that does not return a string is refused, and one that throws leaves nothing behind", () => {
    assert.throws(() => matcher(["a"], { normalize: () => 5 as unknown as string }), {
      name: "TypeError",
      message: /normalize/,
    });
    let broken = false;
    const lookup = matcher(["alpha", "beta"], {
      normalize: (text) => {
        if (broken) throw new Error("no");
        return text;
      },
    });
    broken = true;
    assert.throws(() => lookup("alpa"), /no/);
    broken = false;
    assert.equal(lookup("alpa")?.word, "alpha");
  });

  test("fold and sortWords refuse what is not a string", () => {
    for (const [name, change] of Object.entries({ fold, sortWords })) {
      for (const wrong of [undefined, null, 5, ["a"]])
        assert.throws(() => change(wrong as unknown as string), {
          name: "TypeError",
          message: `${name} takes a string`,
        });
    }
  });
});
