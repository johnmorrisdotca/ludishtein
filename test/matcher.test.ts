import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { matcher, closest as once } from "../src/index.js";
import { ALPHABETS, LATIN, reference, seeded, slowClosest, slowSeveral } from "./slow.js";

describe("matcher: the closest word", () => {
  const commands = ["add", "commit", "push", "pull", "fetch", "merge", "rebase", "checkout", "status", "stash"];
  const closest = matcher(commands);

  for (const [typed, word, edits] of [
    ["comit", "commit", 1],
    ["psuh", "push", 2],
    ["statsu", "status", 2],
    ["chekout", "checkout", 1],
    ["rebsae", "rebase", 2],
    ["fech", "fetch", 1],
    ["ad", "add", 1],
    ["mergee", "merge", 1],
    ["pul", "pull", 1],
    ["stassh", "stash", 1],
  ] as const) {
    test(`${typed} is ${word}, ${edits} away`, () => {
      assert.deepEqual(closest(typed), { word, index: commands.indexOf(word), distance: edits });
      assert.deepEqual(closest(typed, 2), { word, index: commands.indexOf(word), distance: edits });
    });
  }

  test("gives a word spelt right back at distance 0", () => {
    for (const [index, word] of commands.entries()) {
      assert.deepEqual(closest(word), { word, index, distance: 0 });
      assert.deepEqual(closest(word, 0), { word, index, distance: 0 });
    }
  });

  test("gives nothing when no word is within the limit", () => {
    assert.equal(closest("xyzzy", 2), undefined);
    assert.equal(closest("comit", 0), undefined);
    assert.equal(closest("zzzzzzzzzzzzzzzzzzzz", 3), undefined);
  });

  test("with no limit always gives a word, however far", () => {
    assert.equal(closest("zzzzzzzzzzzzzzzzzzzz")?.distance, 20);
    assert.deepEqual(closest(""), { word: "add", index: 0, distance: 3 });
  });

  test("takes a word exactly at the limit and not one past it", () => {
    assert.equal(closest("psuh", 2)?.word, "push");
    assert.equal(closest("psuh", 1), undefined);
  });

  test("rounds a limit with a fraction down", () => {
    assert.equal(closest("psuh", 2.9)?.word, "push");
    assert.equal(closest("psuh", 1.9), undefined);
  });

  test("treats an infinite limit as no limit", () => {
    assert.deepEqual(closest("comit", Number.POSITIVE_INFINITY), closest("comit"));
  });

  test("tells upper case from lower case: folding case is the caller's choice", () => {
    assert.deepEqual(closest("PUSH", 3), undefined);
    assert.equal(closest("Push", 1)?.word, "push");
  });
});

describe("matcher: a limit of 0", () => {
  test("finds the words that are in the list and no others, whatever their length", () => {
    const { text, edit } = seeded(149);
    for (const [name, alphabet] of Object.entries(ALPHABETS)) {
      const words = Array.from({ length: 1200 }, (_, at) => text(at % 41, alphabet));
      for (const swaps of [false, true]) {
        const find = matcher(words, { swaps });
        for (let at = 0; at < words.length; at++) {
          const index = words.indexOf(words[at]);
          assert.deepEqual(find(words[at], 0), { word: words[at], index, distance: 0 }, `${name}: ${words[at]}`);
          const typed = edit(words[at], 1, alphabet);
          const place = words.indexOf(typed);
          assert.deepEqual(
            find(typed, 0),
            place === -1 ? undefined : { word: typed, index: place, distance: 0 },
            `${name}: ${typed}`,
          );
          // A lookup after it has to read its word again.
          assert.equal(find(words[at], 1)?.index, index);
        }
      }
    }
  });

  test("a word too long for the index, and a typed text longer than any word", () => {
    const long = "ab".repeat(33_000);
    const find = matcher(["ab", long, `${long}c`, long]);
    assert.equal(find(long, 0)?.index, 1);
    assert.equal(find(`${long}c`, 0)?.index, 2);
    assert.equal(find(`${long}d`, 0), undefined);
    assert.equal(find(`${long}cc`, 0), undefined);
    assert.equal(matcher(["ab"])("abc", 0), undefined);
    assert.equal(matcher([])("", 0), undefined);
  });
});

describe("matcher: two words equally close", () => {
  test("gives the first in the list, whatever their lengths", () => {
    assert.equal(matcher(["sitting", "kitchen", "mittens"])("kitten")?.word, "kitchen");
    assert.equal(matcher(["mittens", "kitchen", "sitting"])("kitten")?.word, "mittens");
    assert.equal(matcher(["cart", "ca", "bat"])("cat")?.word, "cart");
    assert.equal(matcher(["ca", "cart", "bat"])("cat")?.word, "ca");
    assert.equal(matcher(["bat", "cart", "ca"])("cat")?.word, "bat");
  });

  test("gives the first of two copies of a word", () => {
    const closest = matcher(["pear", "apple", "pear"]);
    assert.equal(closest("pear")?.index, 0);
    assert.equal(closest("peer")?.index, 0);
    assert.equal(matcher(["apple", "pear", "pear"])("pera")?.index, 1);
  });

  test("prefers a closer word later in the list to a farther one earlier", () => {
    assert.deepEqual(matcher(["xxtten", "kittens", "kitten!"])("kitten"), { word: "kittens", index: 1, distance: 1 });
  });
});

describe("matcher: against a slow search of the whole list", () => {
  for (const size of [1, 2, 7, 60, 400]) {
    for (const limit of [0, 1, 2, 3, 5, Number.POSITIVE_INFINITY]) {
      test(`agrees on a list of ${size} with a limit of ${limit}`, () => {
        const { next, text, edit } = seeded(size * 31 + (Number.isFinite(limit) ? limit : 99));
        const words = Array.from({ length: size }, () => text(1 + Math.floor(next() * 12), "abcde"));
        const closest = matcher(words);
        for (let round = 0; round < 120; round++) {
          const typed =
            round % 3 === 0
              ? text(Math.floor(next() * 14), "abcde")
              : edit(words[Math.floor(next() * size)], 1 + (round % 4), "abcde");
          assert.deepEqual(closest(typed, limit), slowClosest(words, typed, limit), `${typed} in ${words}`);
        }
      });
    }
  }

  test("agrees when the words are long and the typed word short, and the other way round", () => {
    const { next, text, edit } = seeded(404);
    const words = Array.from({ length: 80 }, () => text(20 + Math.floor(next() * 60), ALPHABETS.four));
    const closest = matcher(words);
    for (let round = 0; round < 60; round++) {
      const typed = round % 2 === 0 ? text(1 + Math.floor(next() * 10), "abcd") : edit(words[round], 3, "abcd");
      for (const limit of [3, 10, Number.POSITIVE_INFINITY]) {
        assert.deepEqual(closest(typed, limit), slowClosest(words, typed, limit));
      }
    }
  });

  test("agrees for typed words at 31, 32, 33 and 64 units", () => {
    const { text, edit } = seeded(32);
    const words = [31, 32, 33, 64, 30, 34, 65, 5].map((length) => text(length, ALPHABETS.latin));
    const closest = matcher(words);
    for (const word of words) {
      for (let round = 0; round < 10; round++) {
        const typed = edit(word, 2, LATIN);
        assert.deepEqual(closest(typed), slowClosest(words, typed));
        assert.deepEqual(closest(typed, 2), slowClosest(words, typed, 2));
      }
    }
  });

  test("agrees for Japanese, accented and emoji words", () => {
    const words = [
      "東京都",
      "京都府",
      "大阪府",
      "北海道",
      "québec",
      "quebec",
      "île-du-prince-édouard",
      "😀🎉",
      "かな",
      "カナ",
    ];
    const closest = matcher(words);
    for (const typed of ["東京", "京都", "大坂府", "北海", "quebéc", "ile-du-prince-edouard", "😀", "かナ", "", "都"]) {
      for (const limit of [1, 2, 4, Number.POSITIVE_INFINITY]) {
        assert.deepEqual(closest(typed, limit), slowClosest(words, typed, limit), typed);
      }
    }
  });
});

describe("matcher: the list and its edges", () => {
  test("gives nothing for an empty list", () => {
    const closest = matcher([]);
    assert.equal(closest("anything"), undefined);
    assert.equal(closest("", 5), undefined);
    assert.equal(closest(""), undefined);
  });

  test("finds an empty word in the list, and matches an empty typed word", () => {
    const closest = matcher(["", "a", "abc"]);
    assert.deepEqual(closest(""), { word: "", index: 0, distance: 0 });
    assert.deepEqual(closest("b"), { word: "", index: 0, distance: 1 });
    assert.deepEqual(matcher(["abc", "a"])(""), { word: "a", index: 1, distance: 1 });
    assert.equal(matcher(["abc"])("", 2), undefined);
  });

  test("keeps its own copy of the list", () => {
    const words = ["alpha", "beta", "gamma"];
    const closest = matcher(words);
    words[0] = "zzzzz";
    words.push("alphx");
    words.length = 1;
    assert.deepEqual(closest("alphx"), { word: "alpha", index: 0, distance: 1 });
    assert.deepEqual(closest("gama"), { word: "gamma", index: 2, distance: 1 });
  });

  test("keeps two prepared lists apart when their lookups are mixed", () => {
    const fruit = matcher(["apple", "pear", "plum"]);
    const colour = matcher(["purple", "pink", "amber"]);
    for (let round = 0; round < 50; round++) {
      assert.equal(fruit("aple")?.word, "apple");
      assert.equal(colour("purpel")?.word, "purple");
      assert.equal(fruit("plun")?.word, "plum");
      assert.equal(colour("pnik")?.word, "pink");
    }
  });

  test("gives the same answer however many lookups came before", () => {
    const { next, text } = seeded(9);
    const words = Array.from({ length: 200 }, () => text(3 + Math.floor(next() * 9), LATIN));
    const closest = matcher(words);
    const typed = `${words[77].slice(1)}q`;
    const want = slowClosest(words, typed, 3);
    for (let round = 0; round < 300; round++) {
      closest(text(Math.floor(next() * 40), ALPHABETS.mixed), round % 5);
      assert.deepEqual(closest(typed, 3), want);
    }
  });

  test("handles a list of 20,000 words", () => {
    const { next, text } = seeded(20000);
    const words = Array.from({ length: 20000 }, () => text(4 + Math.floor(next() * 8), LATIN));
    const closest = matcher(words);
    for (const index of [0, 1, 9999, 19999]) {
      const typed = `${words[index]}!`;
      assert.deepEqual(closest(typed, 1), slowClosest(words, typed, 1));
    }
  });

  for (const [name, bad] of [
    ["undefined", undefined],
    ["null", null],
    ["a string", "words"],
    ["an object", { 0: "a", length: 1 }],
    ["a set", new Set(["a"])],
  ] as const) {
    test(`refuses ${name} as the list with a TypeError`, () => {
      assert.throws(() => matcher(bad as unknown as string[]), TypeError);
    });
  }

  for (const [name, bad] of [
    ["undefined", undefined],
    ["null", null],
    ["a number", 5],
    ["an object", { toString: () => "a" }],
  ] as const) {
    test(`refuses a list holding ${name} with a TypeError that says where`, () => {
      assert.throws(() => matcher(["ok", bad as string]), { name: "TypeError", message: /words\[1\]/ });
    });

    test(`refuses ${name} as the typed word with a TypeError, and still works afterwards`, () => {
      const closest = matcher(["alpha", "beta"]);
      assert.throws(() => closest(bad as string), TypeError);
      assert.equal(closest("alpa")?.word, "alpha");
    });
  }

  for (const [name, bad, kind] of [
    ["a negative number", -1, RangeError],
    ["NaN", Number.NaN, RangeError],
    ["minus infinity", Number.NEGATIVE_INFINITY, RangeError],
    ["a string", "two", TypeError],
    ["a number written as a string", "2", TypeError],
    ["null", null, TypeError],
  ] as const) {
    test(`refuses ${name} as the limit with a ${kind.name}, and still works afterwards`, () => {
      const closest = matcher(["alpha", "beta"]);
      assert.throws(() => closest("alpa", bad as number), kind);
      assert.throws(() => closest("alpha", bad as number), kind);
      assert.throws(() => once("alpa", ["alpha", "beta"], bad as number), kind);
      assert.equal(closest("alpa")?.word, "alpha");
    });
  }

  test("answers at once for a limit far larger than any distance", () => {
    assert.equal(matcher([])("a", 1e15), undefined);
    assert.equal(matcher(["alpha"])("zzz", 1e15)?.distance, 5);
    assert.equal(matcher(["alpha"])("zzz", Number.MAX_VALUE)?.distance, 5);
    assert.equal(once("zzz", ["alpha"], 1e15)?.distance, 5);
    assert.equal(once("a", [], 1e15), undefined);
  });
});

// The start that all words of one length share is compared once for the query, not once for each word.
describe("a list whose words all start alike", () => {
  test.each([7, 8, 20, 30])("gives the same answers as going through it, with %i letters shared", (shared) => {
    const { text, edit, next } = seeded(shared);
    const start = "ORD-2026-".repeat(4).slice(0, shared);
    const words = Array.from({ length: 300 }, (_, i) => `${start}${String(i * 7).padStart(5, "0")}`);
    const lookup = matcher(words);
    // Too long to be compared a bit for each letter.
    const long = `${words[5]}${"z".repeat(40)}`;
    assert.deepEqual(lookup.search(long, 4, 60), slowSeveral(words, long, 4, 60, reference));
    for (let i = 0; i < 120; i++) {
      const word = words[Math.floor(next() * words.length)];
      const typed = i % 3 === 0 ? edit(word, 1 + (i % 4), "0123456789xy") : `${text(3, "xy0")}${word.slice(3)}`;
      for (const limit of [2, 3, 5, Number.POSITIVE_INFINITY]) {
        const want = slowSeveral(words, typed, 4, limit, reference);
        assert.deepEqual(lookup(typed, limit), want[0], `${typed} within ${limit}`);
        assert.deepEqual(lookup.search(typed, 4, limit), want, `${typed} within ${limit}`);
      }
    }
  });
});
