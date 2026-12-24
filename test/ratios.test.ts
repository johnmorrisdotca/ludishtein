import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import {
  indelDistance,
  lcsLength,
  partialMatch,
  partialRatio,
  partialTokenRatio,
  partialTokenSetRatio,
  partialTokenSortRatio,
  quickRatio,
  ratio,
  sortWords,
  tokenRatio,
  tokenSetRatio,
  tokenSortRatio,
  weightedRatio,
} from "../src/index.js";
import { percent } from "../src/partial.js";
import { emptyUnits, read } from "../src/units.js";
import { everyPart } from "../src/windows.js";
import { compareWords, emptyWords, isSpace, onlyFirst, onlySecond, wordsOf } from "../src/words.js";
import { onlyStrings, sameAsRapidFuzz, sameAsSlow } from "./rapidfuzz.js";
import { seeded } from "./slow.js";
import {
  corners,
  slowCommon,
  slowPart,
  slowPartial,
  slowPartialToken,
  slowPartialTokenSet,
  slowPartialTokenSort,
  slowQuick,
  slowRatio,
  slowTokenRatio,
  slowTokenSet,
  slowTokenSort,
  slowWeighted,
  slowWords,
  WHITE,
} from "./slow-measures.js";

const ratios = {
  ratio,
  quickRatio,
  partialRatio,
  tokenSortRatio,
  tokenSetRatio,
  tokenRatio,
  partialTokenSortRatio,
  partialTokenSetRatio,
  partialTokenRatio,
  weightedRatio,
};

describe("answers known by hand", () => {
  for (const [name, first, second, score] of [
    ["ratio", "this is a test", "this is a test!", "96.6"],
    ["ratio", "abcd", "abxd", "75.0"],
    ["ratio", "", "abc", "0.0"],
    ["quickRatio", "this is a test", "this is a test!", "96.6"],
    ["partialRatio", "this is a test", "this is a test!", "100.0"],
    ["partialRatio", "yankees", "new york yankees", "100.0"],
    ["partialRatio", "abcd", "xxabyd", "75.0"],
    ["tokenSortRatio", "fuzzy wuzzy was a bear", "wuzzy fuzzy was a bear", "100.0"],
    ["tokenSortRatio", "fuzzy was a bear", "fuzzy fuzzy was a bear", "84.2"],
    ["tokenSetRatio", "fuzzy was a bear", "fuzzy fuzzy was a bear", "100.0"],
    ["tokenSetRatio", "toronto blue jays", "blue jays", "100.0"],
    ["tokenSetRatio", "a b", "c d", "33.3"],
    ["tokenRatio", "fuzzy was a bear", "fuzzy fuzzy was a bear", "100.0"],
    ["partialTokenSortRatio", "b a", "xx ab", "80.0"],
    ["partialTokenSetRatio", "maple leaf", "leaf blower", "100.0"],
    ["partialTokenRatio", "maple leaf", "leaf blower", "100.0"],
    ["weightedRatio", "this is a test", "this is a new test!!!", "85.5"],
    ["weightedRatio", "blue jays", "toronto blue jays", "90.0"],
    ["weightedRatio", "jays", "jays ".repeat(9), "60.0"],
  ] as const) {
    test(`${name} of ${JSON.stringify(first)} and ${JSON.stringify(second)} is ${score}`, () => {
      assert.equal(ratios[name](first, second).toFixed(1), score);
      assert.equal(ratios[name](second, first).toFixed(1), score);
    });
  }
});

sameAsSlow(corners(), {
  ratio: [ratio, slowRatio],
  quickRatio: [quickRatio, slowQuick],
  partialRatio: [partialRatio, slowPartial],
  tokenSortRatio: [tokenSortRatio, slowTokenSort],
  tokenSetRatio: [tokenSetRatio, slowTokenSet],
  tokenRatio: [tokenRatio, slowTokenRatio],
  partialTokenSortRatio: [partialTokenSortRatio, slowPartialTokenSort],
  partialTokenSetRatio: [partialTokenSetRatio, slowPartialTokenSet],
  partialTokenRatio: [partialTokenRatio, slowPartialToken],
  weightedRatio: [weightedRatio, slowWeighted],
});

sameAsRapidFuzz(ratios);

describe("texts without a letter or a word", () => {
  test("two empty texts are the same text for some ratios, and nothing at all for the others", () => {
    const scores = Object.fromEntries(Object.entries(ratios).map(([name, measure]) => [name, measure("", "")]));
    assert.deepEqual(scores, {
      ratio: 100,
      quickRatio: 0,
      partialRatio: 100,
      tokenSortRatio: 100,
      tokenSetRatio: 0,
      tokenRatio: 100,
      partialTokenSortRatio: 100,
      partialTokenSetRatio: 0,
      partialTokenRatio: 100,
      weightedRatio: 0,
    });
  });

  test("texts of white space only have no words, but are texts", () => {
    assert.equal(ratio("  ", "   ").toFixed(1), "80.0");
    assert.equal(tokenSortRatio("  ", "\t"), 100);
    assert.equal(tokenSetRatio("  ", "\t"), 0);
    assert.equal(tokenSortRatio("  ", "a"), 0);
    assert.equal(partialTokenSetRatio(" ", "a"), 0);
  });

  test("an empty text is like no other", () => {
    for (const [name, measure] of Object.entries(ratios)) assert.equal(measure("", "Halifax"), 0, name);
  });
});

describe("every ratio", () => {
  const texts = Object.values(corners()).flat();

  test("is from 0 to 100, and 100 for a text with words and itself", () => {
    for (const [first, second] of texts) {
      for (const [name, measure] of Object.entries(ratios)) {
        const score = measure(first, second);
        assert.ok(score >= 0 && score <= 100, `${name}: ${score}`);
        if (slowWords(first).length > 0) assert.equal(measure(first, first), 100, name);
      }
    }
  });

  test("makes no difference between the two orders", () => {
    for (const [first, second] of texts)
      for (const [name, measure] of Object.entries(ratios))
        assert.equal(measure(first, second), measure(second, first), name);
  });

  test("the ratio is the Indel distance over the letters of both", () => {
    for (const [first, second] of texts) {
      if (first !== "" || second !== "")
        assert.ok(
          Math.abs(ratio(first, second) - 100 * (1 - indelDistance(first, second) / (first.length + second.length))) <
            1e-9,
        );
    }
  });

  test("those that go by words do not change when the words do change places", () => {
    for (const [first, second] of corners().phrases) {
      const turned = first.split(" ").reverse().join("  ");
      for (const [name, measure] of Object.entries(ratios)) {
        if (/^(partialT|t)oken/.test(name)) assert.equal(measure(turned, second), measure(first, second), name);
      }
    }
  });
});

describe("partialMatch", () => {
  const same = (first: string, second: string) => {
    const [got, expected] = [partialMatch(first, second), slowPart(first, second)];
    const message = `${JSON.stringify(first)} in ${JSON.stringify(second)}: ${JSON.stringify(got)}, not ${JSON.stringify(expected)}`;
    assert.ok(
      Math.abs(got.score - expected.score) < 1e-9 &&
        got.within === expected.within &&
        got.start === expected.start &&
        got.end === expected.end,
      message,
    );
    assert.equal(got.score, partialRatio(first, second));
  };

  for (const [corner, texts] of Object.entries(corners())) {
    test(`finds the first of the best parts: ${corner}`, () => {
      for (const [first, second] of texts) {
        same(first, second);
        same(second, first);
      }
    });
  }

  test("finds a text with a typing mistake inside a long one", () => {
    const title = "The Hockey Sweater, by Roch Carrier";
    const { start, end } = partialMatch("hockey sweatr", title);
    assert.ok(title.slice(start, end).includes("ockey Sweat"));
  });

  test("finds a long text at each place of a longer one", () => {
    const { text } = seeded(31);
    const wanted = text(70, "abcdefghijklmnop");
    for (let place = 0; place <= 130; place += 13) {
      const whole = `${text(place, "qrstuvwxyz")}${wanted}${text(130 - place, "qrstuvwxyz")}`;
      assert.deepEqual(partialMatch(wanted, whole), { score: 100, within: "second", start: place, end: place + 70 });
      assert.deepEqual(partialMatch(whole, wanted), { score: 100, within: "first", start: place, end: place + 70 });
    }
  });

  test("finds a text of hundreds of letters with typing mistakes", () => {
    const { text, edit } = seeded(32);
    const wanted = text(700, "abcdefghijklmnop");
    const whole = `${text(90, "qrstuvwxyz")}${wanted}${text(80, "qrstuvwxyz")}`;
    assert.deepEqual(partialMatch(wanted, whole), { score: 100, within: "second", start: 90, end: 790 });
    assert.ok(partialRatio(edit(wanted, 14, "qrstuvwxyz"), whole) >= 98);
  });

  test("finds the first of the best parts where a longer text has it almost whole, once or more", () => {
    const { text, edit, next } = seeded(33);
    const some = (most: number, letters: string) => text(Math.floor(next() * most), letters);
    for (let round = 0; round < 150; round++) {
      const letters = ["ab", "abcd", "abcdefghijklmnop"][round % 3];
      const wanted = text(32 + Math.floor(next() * 60), letters);
      const nearly = edit(wanted, round % 7, letters);
      const again = [nearly, wanted, edit(wanted, round % 5, letters), nearly.slice(9)][round % 4];
      same(wanted, some(60, letters) + nearly + some(round % 2 === 0 ? 4 : 60, letters) + again + some(40, letters));
    }
  });

  test("finds a long text with hundreds of kinds of letter", () => {
    const wanted = Array.from({ length: 600 }, (_, i) => String.fromCharCode(0x4e00 + i)).join("");
    assert.deepEqual(partialMatch(`abc${wanted}xyz`, wanted), { score: 100, within: "first", start: 3, end: 603 });
  });

  test("a long text of one letter, in one where every second letter is that one", () => {
    same("a".repeat(220), "ab".repeat(400));
    const find = (n: number, plain: string, place: number) => {
      const first = "a".repeat(n);
      const second = `${plain.slice(0, place)}aaa${plain.slice(place)}`;
      // What they have in common is then as many letters as the part has of that one.
      let best = { common: 0, start: 0 };
      for (let start = 0; start + n <= second.length; start++) {
        const common = second.slice(start, start + n).split("a").length - 1;
        if (common > best.common) best = { common, start };
      }
      const { score, start, end } = partialMatch(first, second);
      assert.equal(score.toFixed(9), ((best.common * 100) / n).toFixed(9));
      assert.deepEqual([start, end], [best.start, best.start + n], `${n} letters, ${place}`);
    };
    for (const place of [0, 1500, 1700, 2200, 2997]) find(600, "ab".repeat(1500), place);
    // With place 1294 or so, the first of the best parts is the one at which all that are left begin to be done at
    // once.
    for (let place = 1200; place < 1400; place++) find(601, "ab".repeat(700), place);
  });

  test("texts with thousands of kinds of letter", () => {
    const { next } = seeded(34);
    const some = (length: number, kinds: number) =>
      String.fromCharCode(...Array.from({ length }, () => 0x3000 + Math.floor(next() * kinds)));
    // Enough of them that each kind has a list of its places, and not a row of a table.
    const wanted = some(4000, 6000);
    const every = wanted.replace(/./gu, (letter) => letter + String.fromCharCode(0xa000 + Math.floor(next() * 5000)));
    for (const whole of [
      some(9000, 6000),
      some(900, 6000) + wanted.slice(0, 1400) + some(20, 6000) + wanted.slice(1420) + some(700, 6000),
      wanted.slice(1700) + some(4000, 6000) + wanted.slice(0, 2500),
      wanted.slice(1500) + some(4000, 6000) + wanted.slice(0, 2300),
      // Nearly every part is a little better than the one before.
      some(300, 6000) + every,
    ]) {
      const { score, start, end } = partialMatch(wanted, whole);
      let best = 0;
      const [one, other] = [emptyUnits(), emptyUnits()];
      read(wanted, one);
      read(whole, other);
      everyPart(one.units, 4000, other.units, 0, whole.length, (common) => {
        best = Math.max(best, percent(common, 8000));
      });
      // The parts that an end of the longer text cuts off.
      for (let size = 100; size < 4000; size += 100) {
        for (const part of [whole.slice(0, size), whole.slice(-size)])
          best = Math.max(best, percent(lcsLength(wanted, part), 4000 + size));
      }
      assert.ok(score >= best - 1e-9, `${score}, not ${best}`);
      assert.equal(ratio(wanted, whole.slice(start, end)).toFixed(9), score.toFixed(9));
      assert.equal(partialRatio(wanted, whole).toFixed(9), score.toFixed(9));
    }
  });

  test("20,000 different letters take no table much larger than the texts", () => {
    const letters = Array.from({ length: 20_000 }, (_, i) => String.fromCharCode(i + 1)).join("");
    const plain = Int32Array;
    let largest = 0;
    vi.stubGlobal(
      "Int32Array",
      class extends plain {
        constructor(...given: [number]) {
          super(...given);
          largest = Math.max(largest, this.length);
        }
      },
    );
    const found = partialMatch(letters, `${letters.slice(12_000)}${letters}abc`);
    vi.unstubAllGlobals();
    assert.deepEqual(found, { score: 100, within: "second", start: 8000, end: 28_000 });
    assert.ok(largest > 0 && largest <= 65_536, String(largest));
    // And what a small text gets after it.
    assert.deepEqual(partialMatch(letters.slice(64, 164), letters.slice(0, 300)), {
      score: 100,
      within: "second",
      start: 64,
      end: 164,
    });
  });

  test("can be a part that an end of the longer text cuts off", () => {
    assert.deepEqual(partialMatch("xxabc", "abcqqqqq"), { score: 75, within: "second", start: 0, end: 3 });
    assert.deepEqual(partialMatch("abcxx", "qqqqqabc"), { score: 75, within: "second", start: 5, end: 8 });
  });

  test("of the same part twice gives the first", () => {
    assert.deepEqual(partialMatch("ab", "xxabxxab"), { score: 100, within: "second", start: 2, end: 4 });
  });

  test("of two texts as long as each other gives a part of the second, unless the first has a better one", () => {
    const { score, within, start, end } = partialMatch("abxx", "qqab");
    assert.equal(score.toFixed(1), "66.7");
    assert.deepEqual([within, start, end], ["second", 2, 4]);
    same("xxab", "abqq");
    assert.deepEqual([partialMatch("aaaa", "abaa").within, partialMatch("abaa", "aaaa").within], ["first", "second"]);
  });

  test("is empty when the texts have no letter in common, and when both are empty", () => {
    assert.deepEqual(partialMatch("abc", "xyz"), { score: 0, within: "second", start: 0, end: 0 });
    assert.deepEqual(partialMatch("", "xyz"), { score: 0, within: "second", start: 0, end: 0 });
    assert.deepEqual(partialMatch("", ""), { score: 100, within: "second", start: 0, end: 0 });
  });
});

describe("everyPart", () => {
  test("gives what the slow table gives for each place", () => {
    const { text, next } = seeded(2008);
    const unitsOf = (whole: string) => Uint16Array.from(whole, (letter) => letter.charCodeAt(0));
    for (let round = 0; round < 300; round++) {
      const letters = ["ab", "abc", "abcdefgh"][round % 3];
      const first = text(1 + Math.floor(next() * 12), letters);
      const second = text(first.length + Math.floor(next() * 20), letters);
      const at = Math.floor(next() * (second.length - first.length + 1));
      const [got, expected]: [number, number][][] = [[], []];
      everyPart(unitsOf(first), first.length, unitsOf(second), at, second.length, (common, place) =>
        got.push([place, common]),
      );
      for (let place = at; place + first.length <= second.length; place++)
        expected.push([place, slowCommon(first, second.slice(place, place + first.length))]);
      assert.deepEqual(got, expected, `${first} in ${second} from ${at}`);
    }
  });
});

describe("the words of a text", () => {
  const split = (text: string) => {
    const into = emptyWords();
    const whole = emptyUnits();
    read(text, whole);
    wordsOf(whole, into);
    return into;
  };
  const shown = ({ units, length }: { units: Uint16Array; length: number }) =>
    String.fromCharCode(...units.subarray(0, length));
  const wordsIn = (text: string): string[] => {
    const into = split(text);
    const joined = shown(into);
    const words = Array.from({ length: into.count }, (_, i) => joined.slice(into.starts[i], into.stops[i]));
    assert.equal(joined, words.join(" "));
    return words;
  };

  test("white space is what RapidFuzz takes for it", () => {
    for (let unit = 0; unit < 0x10000; unit++)
      assert.equal(isSpace(unit), WHITE.includes(String.fromCharCode(unit)), unit.toString(16));
  });

  test("words come in the order of their letters' codes", () => {
    assert.deepEqual(wordsIn("b a ab B é 東 aa a"), ["B", "a", "a", "aa", "ab", "b", "é", "東"]);
    assert.deepEqual(wordsIn("  toronto\ttorontos toront  "), ["toront", "toronto", "torontos"]);
  });

  for (const count of [0, 1, 2, 15, 16, 17, 31, 32, 33, 47, 63, 64, 65, 66, 200]) {
    test(`${count} words are sorted as the slow way sorts them`, () => {
      const { text, next } = seeded(count);
      for (let round = 0; round < 20; round++) {
        const whole = Array.from({ length: count }, () => text(1 + Math.floor(next() * 4), "abAB東")).join("  ");
        assert.deepEqual(wordsIn(whole), slowWords(whole));
      }
    });
  }

  test("tokenSortRatio sorts more than 64 words as well as fewer", () => {
    const { text, next } = seeded(9);
    const words = Array.from({ length: 150 }, () => text(1 + Math.floor(next() * 6), "abcdefghij"));
    assert.equal(tokenSortRatio(words.join(" "), words.toReversed().join(" ")), 100);
    assert.equal(tokenSortRatio(words.join(" "), sortWords(words.join(" "))), 100);
  });

  test("words that all start with the same two letters", () => {
    const { text, next } = seeded(10);
    for (const count of [17, 40, 500]) {
      const whole = Array.from({ length: count }, () => `th${text(Math.floor(next() * 6), "abc")}`).join(" ");
      assert.deepEqual(wordsIn(whole), slowWords(whole));
    }
  });

  test("more than two million words", () => {
    const { next } = seeded(11);
    // The first unit is one of two, and the second one of 1,024.
    const numbers = Uint32Array.from(
      { length: 2 ** 21 + 5000 },
      () => ((0x4e00 + Math.floor(next() * 2)) << 16) | (0x5000 + Math.floor(next() * 1024)),
    );
    const units = new Uint16Array(numbers.length * 3);
    for (let i = 0; i < numbers.length; i++) units.set([numbers[i] >>> 16, numbers[i] & 0xffff, 0x20], i * 3);
    const into = emptyWords();
    wordsOf({ units, length: units.length }, into);
    assert.equal(into.count, numbers.length);
    numbers.sort();
    assert.ok(
      numbers.every((number, i) => into.units[i * 3] === number >>> 16 && into.units[i * 3 + 1] === (number & 0xffff)),
    );
  });

  test("comparing words gives those of one text only, each once, and the length of those in both", () => {
    assert.equal(compareWords(split("b b a c c d"), split("e b e c")), "b c".length);
    assert.equal(shown(onlyFirst), "a d");
    assert.equal(shown(onlySecond), "e");
  });
});

describe("weightedRatio: how long the longer text may be", () => {
  const { text } = seeded(3);

  for (const [size, other] of [
    [10, 14],
    [10, 15],
    [10, 16],
    [10, 80],
    [10, 81],
    [33, 49],
    [33, 50],
    [40, 320],
    [40, 321],
  ]) {
    test(`${size} and ${other} letters`, () => {
      for (let round = 0; round < 40; round++) {
        const [first, second] = [text(size, "abcdefg h"), text(other, "abcdefg h")];
        assert.ok(Math.abs(weightedRatio(first, second) - slowWeighted(first, second)) < 1e-9, `${first} / ${second}`);
      }
    });
  }
});

describe("wrong arguments", () => {
  onlyStrings({ ...ratios, partialMatch });
});
