import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { distance } from "../src/index.js";
import { ALPHABETS, LATIN, reference, seeded } from "./slow.js";

describe("distance: answers known by hand", () => {
  for (const [first, second, edits] of [
    ["", "", 0],
    ["", "a", 1],
    ["a", "", 1],
    ["", "tokyo", 5],
    ["a", "a", 0],
    ["a", "b", 1],
    ["ab", "ba", 2],
    ["abc", "abc", 0],
    ["abc", "abd", 1],
    ["abc", "ab", 1],
    ["abc", "abcd", 1],
    ["abc", "xbc", 1],
    ["abc", "cba", 2],
    ["abc", "xyz", 3],
    ["kitten", "sitting", 3],
    ["saturday", "sunday", 3],
    ["flaw", "lawn", 2],
    ["gumbo", "gambol", 2],
    ["intention", "execution", 5],
    ["horse", "ros", 3],
    ["book", "back", 2],
    ["rosettacode", "raisethysword", 8],
    ["california", "calfornia", 1],
    ["ontario", "ontaro", 1],
    ["new york", "new yrok", 2],
    ["quebec", "québec", 1],
    ["tokyo", "kyoto", 4],
    ["東京都", "京都府", 2],
    ["かな", "カナ", 2],
    ["aaaa", "aa", 2],
    ["aaaa", "bbbb", 4],
    ["abab", "baba", 2],
    ["the quick brown fox", "the quick brown fox", 0],
    ["the quick brown fox", "the quack brown fix", 2],
  ] as const) {
    test(`${JSON.stringify(first)} to ${JSON.stringify(second)} is ${edits}`, () => {
      assert.equal(distance(first, second), edits);
      assert.equal(distance(second, first), edits);
      assert.equal(reference(first, second), edits);
    });
  }
});

describe("distance: against the textbook table", () => {
  test("agrees for every pair of lengths from 0 to 9 over a small alphabet", () => {
    const { text } = seeded(11);
    for (let one = 0; one <= 9; one++) {
      for (let other = 0; other <= 9; other++) {
        for (let round = 0; round < 6; round++) {
          const first = text(one, "abc");
          const second = text(other, "abc");
          assert.equal(distance(first, second), reference(first, second), `${first} / ${second}`);
        }
      }
    }
  });

  for (const [name, alphabet] of Object.entries(ALPHABETS)) {
    test(`agrees on 1,500 unrelated pairs over the ${name} alphabet`, () => {
      const { next, text } = seeded(name.length * 7919);
      for (let round = 0; round < 1500; round++) {
        const first = text(Math.floor(next() * 70), alphabet);
        const second = text(Math.floor(next() * 70), alphabet);
        assert.equal(distance(first, second), reference(first, second), `${first} / ${second}`);
      }
    });

    test(`agrees on 1,500 pairs a few edits apart over the ${name} alphabet`, () => {
      const { next, text, edit } = seeded(name.length * 104729);
      for (let round = 0; round < 1500; round++) {
        const first = text(Math.floor(next() * 70), alphabet);
        const second = edit(first, Math.floor(next() * 8), alphabet);
        assert.equal(distance(first, second), reference(first, second), `${first} / ${second}`);
      }
    });
  }

  // 32 units fit one word; the lengths on each side of every multiple of 32 are where a block ends.
  for (const length of [31, 32, 33, 63, 64, 65, 95, 96, 97, 127, 128, 129]) {
    test(`agrees at ${length} units, against the same length and its neighbours`, () => {
      const { text, edit } = seeded(length);
      for (let round = 0; round < 12; round++) {
        const first = text(length, ALPHABETS.latin);
        for (const second of [
          text(length, ALPHABETS.latin),
          text(length - 1, ALPHABETS.latin),
          text(length + 1, ALPHABETS.latin),
          edit(first, 3, LATIN),
          text(5, LATIN),
        ]) {
          assert.equal(distance(first, second), reference(first, second), `${first} / ${second}`);
          assert.equal(distance(second, first), reference(first, second));
        }
      }
    });
  }

  test("agrees on long text: 300 to 1,200 units", () => {
    const { next, text, edit } = seeded(77);
    for (let round = 0; round < 12; round++) {
      const first = text(300 + Math.floor(next() * 900), ALPHABETS.latin);
      const second = round % 2 === 0 ? text(300 + Math.floor(next() * 900), ALPHABETS.latin) : edit(first, 40, LATIN);
      assert.equal(distance(first, second), reference(first, second));
    }
  });

  test("agrees for a short word against long text, both ways round", () => {
    const { next, text } = seeded(5);
    for (let round = 0; round < 60; round++) {
      const short = text(1 + Math.floor(next() * 32), ALPHABETS.four);
      const long = text(33 + Math.floor(next() * 400), ALPHABETS.four);
      assert.equal(distance(short, long), reference(short, long));
      assert.equal(distance(long, short), reference(short, long));
    }
  });
});

describe("distance: the short cuts for what is left between a shared start and end", () => {
  test("agrees for every pair of strings of up to five letters from a, b and c", () => {
    const all = [""];
    for (let from = 0, length = 1; length <= 5; length++) {
      const to = all.length;
      for (; from < to; from++) for (const letter of "abc") all.push(all[from] + letter);
    }
    assert.equal(all.length, 364);
    for (const first of all) {
      for (const second of all) assert.equal(distance(first, second), reference(first, second), `${first} / ${second}`);
    }
  });

  test("keeps a single letter only when the longer string has it in between", () => {
    assert.equal(distance("abc", "b"), 2);
    assert.equal(distance("abc", "x"), 3);
    assert.equal(distance("--abcde--", "--c--"), 4);
    assert.equal(distance("--abcde--", "--x--"), 5);
    assert.equal(distance(`a${"x".repeat(60)}mz`, "m"), 62);
  });
});

describe("distance: the rules any distance keeps", () => {
  const { next, text, edit } = seeded(2026);
  const samples = Array.from({ length: 300 }, (): [string, string, string] => {
    const first = text(Math.floor(next() * 50), ALPHABETS.four);
    return [first, edit(first, Math.floor(next() * 6), "abcd"), text(Math.floor(next() * 50), ALPHABETS.four)];
  });

  test("is zero for a string and itself, and only then", () => {
    for (const [first, second] of samples) {
      assert.equal(distance(first, first), 0);
      assert.equal(distance(first, second) === 0, first === second);
    }
  });

  test("is the same both ways round", () => {
    for (const [first, second, third] of samples) {
      assert.equal(distance(first, second), distance(second, first));
      assert.equal(distance(first, third), distance(third, first));
    }
  });

  test("is at least the difference in length and at most the longer length", () => {
    for (const [first, , third] of samples) {
      const edits = distance(first, third);
      assert.ok(edits >= Math.abs(first.length - third.length));
      assert.ok(edits <= Math.max(first.length, third.length));
    }
  });

  test("never beats going by way of a third string", () => {
    for (const [first, second, third] of samples) {
      assert.ok(distance(first, third) <= distance(first, second) + distance(second, third));
    }
  });

  test("is the length of the other string when one is empty", () => {
    for (const [first] of samples) {
      assert.equal(distance("", first), first.length);
      assert.equal(distance(first, ""), first.length);
    }
  });

  test("ignores a shared start and a shared end", () => {
    for (const [first, second, third] of samples) {
      assert.equal(distance(third + first + third, third + second + third), distance(first, second));
    }
  });

  test("is one for a single insertion, deletion or replacement anywhere", () => {
    const word = "international";
    for (let at = 0; at <= word.length; at++) {
      assert.equal(distance(word, `${word.slice(0, at)}#${word.slice(at)}`), 1);
      if (at < word.length) {
        assert.equal(distance(word, word.slice(0, at) + word.slice(at + 1)), 1);
        assert.equal(distance(word, `${word.slice(0, at)}#${word.slice(at + 1)}`), 1);
      }
    }
  });
});

describe("distance: characters and sizes that catch tables out", () => {
  test("counts UTF-16 code units, so a character outside the basic plane counts as two", () => {
    assert.equal(distance("a😀b", "ab"), 2);
    assert.equal(distance("😀", "😃"), 1);
    assert.equal(distance("😀", "🎉"), 2);
    assert.equal(distance("😀", ""), 2);
  });

  test("takes unpaired surrogates as they come", () => {
    assert.equal(distance("\ud83d", "\ude00"), 1);
    assert.equal(distance("a\ud83db", "ab"), 1);
  });

  test("tells every code unit apart, from the first to the last", () => {
    assert.equal(distance("\u0000", "\uffff"), 1);
    assert.equal(distance("\u0000\uffff", "\uffff\u0000"), 2);
    assert.equal(distance("a\u0000b", "ab"), 1);
  });

  test("handles a string of 256 code units spread over the whole range", () => {
    let spread = "";
    for (let code = 0; code < 0x10000; code += 257) spread += String.fromCharCode(code);
    const reversed = Array.from({ length: spread.length }, (_, i) => spread[spread.length - 1 - i]).join("");
    assert.equal(distance(spread, reversed), reference(spread, reversed));
    assert.equal(distance(spread, spread.slice(3)), 3);
  });

  test("handles a string holding every one of the 65,536 code units", () => {
    let every = "";
    for (let code = 0; code < 0x10000; code++) every += String.fromCharCode(code);
    const first = `${every}\uffff`;
    const second = `z${first.slice(1, -1)}\u0000`;
    assert.equal(distance(first, second), 2);
    assert.equal(distance(second, first), 2);
    assert.equal(distance(every, every.slice(1)), 1);
    assert.equal(distance("kitten", "sitting"), 3);
  });

  test("handles one letter repeated, where every position matches", () => {
    assert.equal(distance("a".repeat(100), "a".repeat(60)), 40);
    assert.equal(distance("a".repeat(100), "b".repeat(100)), 100);
    assert.equal(distance("a".repeat(33), `${"a".repeat(16)}b${"a".repeat(16)}`), 1);
  });

  test("is right for text far longer than the tables start out, and for short text afterwards", () => {
    const first = `${"x".repeat(5000)}the quick brown fox`;
    const second = `the quick brown fox${"y".repeat(5000)}`;
    assert.equal(distance(first, second), reference(first, second));
    assert.equal(distance("kitten", "sitting"), 3);
    assert.equal(distance("a".repeat(70000), "b".repeat(70000)), 70000);
    assert.equal(distance("flaw", "lawn"), 2);
  });

  test("leaves its tables clean: the same question has the same answer after any other", () => {
    const { next, text } = seeded(3);
    const first = text(40, ALPHABETS.mixed);
    const second = text(45, ALPHABETS.mixed);
    const want = reference(first, second);
    for (let round = 0; round < 200; round++) {
      distance(text(Math.floor(next() * 90), ALPHABETS.mixed), text(Math.floor(next() * 90), ALPHABETS.latin));
      assert.equal(distance(first, second), want);
    }
  });

  for (const [name, bad] of [
    ["undefined", undefined],
    ["null", null],
    ["a number", 5],
    ["an array", ["a"]],
    ["an object", { length: 1 }],
  ] as const) {
    test(`refuses ${name} with a TypeError, in either place`, () => {
      assert.throws(() => distance(bad as string, "a"), TypeError);
      assert.throws(() => distance("a", bad as string), TypeError);
      assert.equal(distance("kitten", "sitting"), 3);
    });
  }
});
