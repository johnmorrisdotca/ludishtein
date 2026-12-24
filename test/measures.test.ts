import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";
import { ones } from "../src/bits.js";
import { placesApart } from "../src/hamming.js";
import {
  damerauDistance,
  distance,
  editOperations,
  hammingDistance,
  indelDistance,
  jaro,
  jaroWinkler,
  lcsLength,
  osaDistance,
  partialRatio,
  similarity,
  tokenSortRatio,
} from "../src/index.js";
import { room } from "../src/room.js";
import { emptyUnits, read } from "../src/units.js";
import { everyPart } from "../src/windows.js";
import { onlyStrings, sameAsRapidFuzz, sameAsSlow } from "./rapidfuzz.js";
import { ALPHABETS, seeded } from "./slow.js";
import {
  corners,
  slowCommon,
  slowDamerau,
  slowHamming,
  slowIndel,
  slowJaro,
  slowSimilarity,
  slowWinkler,
} from "./slow-measures.js";

const near = (got: number, expected: number, places: number) =>
  assert.equal(got.toFixed(places), expected.toFixed(places));

describe("damerauDistance: answers known by hand", () => {
  for (const [first, second, edits] of [
    ["", "", 0],
    ["", "abc", 3],
    ["ab", "ba", 1],
    ["ca", "abc", 2],
    ["a cat", "an abct", 3],
    ["abcdef", "badcfe", 3],
    ["kitten", "sitting", 3],
    ["quebec", "qeubec", 1],
    ["abcd", "dcba", 3],
    ["acbd", "abd", 1],
    ["東京都", "京東都", 1],
  ] as const) {
    test(`${JSON.stringify(first)} to ${JSON.stringify(second)} is ${edits}`, () => {
      assert.equal(damerauDistance(first, second), edits);
      assert.equal(damerauDistance(second, first), edits);
    });
  }
});

describe("lcsLength: answers known by hand", () => {
  for (const [first, second, length] of [
    ["", "", 0],
    ["abc", "", 0],
    ["ABCBDAB", "BDCABA", 4],
    ["XMJYAUZ", "MZJAWXU", 4],
    ["AGGTAB", "GXTXAYB", 4],
    ["thisisatest", "testing123testing", 7],
    ["abc", "acb", 2],
    ["東京都", "京都府", 2],
  ] as const) {
    test(`${JSON.stringify(first)} and ${JSON.stringify(second)} have ${length} in common`, () => {
      assert.equal(lcsLength(first, second), length);
      assert.equal(lcsLength(second, first), length);
      assert.equal(indelDistance(first, second), first.length + second.length - 2 * length);
    });
  }
});

describe("hammingDistance: answers known by hand", () => {
  for (const [first, second, places] of [
    ["", "", 0],
    ["", "abc", 3],
    ["karolin", "kathrin", 3],
    ["karolin", "kerstin", 3],
    ["1011101", "1001001", 2],
    ["2173896", "2233796", 3],
    ["commit", "commits", 1],
    ["abc", "xabc", 4],
  ] as const) {
    test(`${JSON.stringify(first)} and ${JSON.stringify(second)} differ in ${places}`, () => {
      assert.equal(hammingDistance(first, second), places);
      assert.equal(hammingDistance(second, first), places);
    });
  }
});

// The names and three decimals of the tables in Winkler's papers.
describe("jaro and jaroWinkler: the names in Winkler's tables", () => {
  for (const [first, second, plain, raised] of [
    ["SHACKLEFORD", "SHACKELFORD", 0.97, 0.982],
    ["DUNNINGHAM", "CUNNIGHAM", 0.896, 0.896],
    ["NICHLESON", "NICHULSON", 0.926, 0.956],
    ["JONES", "JOHNSON", 0.79, 0.832],
    ["MASSEY", "MASSIE", 0.889, 0.933],
    ["ABROMS", "ABRAMS", 0.889, 0.922],
    ["MARTHA", "MARHTA", 0.944, 0.961],
    ["DWAYNE", "DUANE", 0.822, 0.84],
    ["DIXON", "DICKSONX", 0.767, 0.813],
  ] as const) {
    test(`${first} and ${second}`, () => {
      near(jaro(first, second), plain, 3);
      near(jaro(second, first), plain, 3);
      near(jaroWinkler(first, second), raised, 3);
      near(jaroWinkler(second, first), raised, 3);
    });
  }
});

describe("jaroWinkler: the weight of the letters at the start", () => {
  test("0 leaves the Jaro similarity as it is", () => {
    for (const [first, second] of corners().phrases) assert.equal(jaroWinkler(first, second, 0), jaro(first, second));
  });

  test("every weight from 0 to 1 agrees with the slow form", () => {
    for (const weight of [0, 0.05, 0.1, 0.25, 0.4, 1]) {
      for (const [first, second] of corners()["short random texts"]) {
        assert.ok(Math.abs(jaroWinkler(first, second, weight) - slowWinkler(first, second, weight)) < 1e-12);
      }
    }
  });

  test("the answer never passes 1", () => {
    assert.equal(jaroWinkler("Tremblay", "Trembley", 1), 1);
    assert.equal(jaroWinkler("Tremblay", "Trembley", 0.25), 1);
  });

  test("no more than four letters count", () => {
    assert.equal(
      jaroWinkler("abcdefgh", "abcdefgx").toFixed(6),
      (jaro("abcdefgh", "abcdefgx") + 0.4 * (1 - jaro("abcdefgh", "abcdefgx"))).toFixed(6),
    );
  });

  test("a pair with a similarity of 0.7 or less gets nothing for its start", () => {
    const [first, second] = ["abcxyz", "abuvwqrs"];
    assert.ok(jaro(first, second) <= 0.7);
    assert.equal(jaroWinkler(first, second), jaro(first, second));
  });

  for (const weight of [-0.1, 1.1, Number.NaN, Number.POSITIVE_INFINITY, "0.1", null]) {
    test(`${JSON.stringify(weight)} (${typeof weight}) is refused`, () => {
      const error =
        typeof weight === "number"
          ? { name: "RangeError", message: "prefixWeight must be from 0 to 1" }
          : { name: "TypeError", message: "prefixWeight must be a number" };
      assert.throws(() => jaroWinkler("a", "b", weight as number), error);
    });
  }
});

describe("similarity", () => {
  test("is 1 for the same text, two empty ones included, and 0 when every letter must go", () => {
    assert.equal(similarity("", ""), 1);
    assert.equal(similarity("Yellowknife", "Yellowknife"), 1);
    assert.equal(similarity("abc", ""), 0);
    assert.equal(similarity("abc", "xyz"), 0);
  });

  test("is the distance over the longer length, taken from 1", () => {
    near(similarity("kitten", "sitting"), 1 - 3 / 7, 12);
    near(similarity("東京都", "京都府"), 1 / 3, 12);
  });
});

sameAsSlow(corners(), {
  damerauDistance: [damerauDistance, slowDamerau],
  indelDistance: [indelDistance, slowIndel],
  lcsLength: [lcsLength, slowCommon],
  hammingDistance: [hammingDistance, slowHamming],
  similarity: [similarity, slowSimilarity],
  jaro: [jaro, slowJaro],
  jaroWinkler: [jaroWinkler, slowWinkler],
});

sameAsRapidFuzz({
  distance,
  osaDistance,
  damerauDistance,
  indelDistance,
  lcsLength,
  hammingDistance,
  similarity,
  jaro,
  jaroWinkler,
});

describe("what holds for every pair", () => {
  const { text, next } = seeded(77);
  const texts = Array.from({ length: 400 }, (_, round) =>
    text(Math.floor(next() * 50), Object.values(ALPHABETS)[round % 4]),
  );

  test("no distance is shorter than the one that has one more kind of edit", () => {
    for (let i = 1; i < texts.length; i++) {
      const [first, second] = [texts[i - 1], texts[i]];
      const [wide, near, plain, apart] = [
        damerauDistance(first, second),
        osaDistance(first, second),
        distance(first, second),
        indelDistance(first, second),
      ];
      assert.ok(
        wide <= near && near <= plain && plain <= apart && plain <= hammingDistance(first, second),
        `${first} / ${second}`,
      );
    }
  });

  test("going through a third text is never shorter", () => {
    for (let i = 2; i < texts.length; i++) {
      for (const measure of [damerauDistance, indelDistance, hammingDistance]) {
        assert.ok(
          measure(texts[i - 2], texts[i]) <= measure(texts[i - 2], texts[i - 1]) + measure(texts[i - 1], texts[i]),
        );
      }
    }
  });

  test("an answer does not depend on what was asked before", () => {
    const [first, second] = [
      "the quick brown fox jumps over the lazy dog",
      "the quack brown fix jumped over a lazy dog",
    ];
    const measures = [damerauDistance, indelDistance, lcsLength, hammingDistance, similarity, jaro, jaroWinkler];
    const before = measures.map((measure) => measure(first, second));
    for (const [one, other] of Object.values(corners()).flat().slice(0, 600))
      for (const measure of measures) measure(one, other);
    assert.deepEqual(
      measures.map((measure) => measure(first, second)),
      before,
    );
  });
});

describe("texts of thousands of letters", () => {
  const { text, edit } = seeded(5);
  const letters = "abcdefghijklmnopqrstuvwxyz ";
  for (const [size, edits] of [
    [1500, 20],
    [1500, 900],
    [2500, 5],
  ]) {
    const first = text(size, letters);
    const second = edit(first, edits, letters);

    test(`${size} letters with ${edits} edits between them`, () => {
      assert.equal(lcsLength(first, second), slowCommon(first, second));
      assert.equal(hammingDistance(first, second), slowHamming(first, second));
      near(jaro(first, second), slowJaro(first, second), 9);
      assert.ok(damerauDistance(first, second) <= edits);
      assert.equal(damerauDistance(`x${first}`, `${second}y`), damerauDistance(`${second}y`, `x${first}`));
    });
  }

  test("two unlike texts of 700 letters, by the slow table of the true Damerau distance", () => {
    const [first, second] = [text(700, "abcd"), text(640, "abcd")];
    assert.equal(damerauDistance(first, second), slowDamerau(first, second));
  });
});

describe("reading texts", () => {
  test("a long text is read the same with ASCII letters only, with one other at any place, and with halves of an emoji", () => {
    const plain = "abcdefghij".repeat(30);
    for (const whole of [
      plain,
      `é${plain}`,
      `${plain}é`,
      `${plain}東${plain}`,
      `${plain}\ud83d`,
      `\ude00${plain}`,
      plain.repeat(10),
    ]) {
      const into = { units: new Uint16Array(4), length: 0 };
      const units = read(whole, into);
      assert.equal(into.length, whole.length);
      for (let i = 0; i < whole.length; i++) assert.equal(units[i], whole.charCodeAt(i));
    }
  });

  test("placesApart counts the places of texts of any length, ASCII or not", () => {
    const { text, edit } = seeded(12);
    for (const letters of ["\u0000\u007fabc", "\u0080\uffffabc"]) {
      for (let size = 1; size < 130; size++) {
        const first = text(size, letters);
        const second = edit(first, 6, letters);
        const both = Math.min(first.length, second.length);
        assert.equal(
          placesApart(first, second, both),
          slowHamming(first.slice(0, both), second.slice(0, both)),
          `${first} / ${second}`,
        );
      }
    }
    for (const size of [1020, 1021, 5000]) {
      assert.equal(placesApart("a".repeat(size), "a".repeat(size), size), 0);
      assert.equal(placesApart("a".repeat(size), "b".repeat(size), size), size);
    }
    assert.equal(placesApart("é".repeat(50), "a".repeat(50), 50), 50);
    assert.equal(placesApart("a".repeat(50), "é".repeat(50), 50), 50);
  });

  test("ones counts the bits of any word", () => {
    for (const [bits, count] of [
      [0, 0],
      [1, 1],
      [-1, 32],
      [0x80000000 | 0, 1],
      [0x55555555, 16],
      [0x7fffffff, 31],
    ])
      assert.equal(ones(bits), count);
  });
});

describe("room for long texts", () => {
  test("up to 65,536 numbers there is some to spare, and it is kept", async () => {
    let dropped = false;
    const drop = () => {
      dropped = true;
    };
    assert.equal(room(300, drop), 600);
    assert.equal(room(40_000, drop), 65_536);
    assert.equal(room(65_536, drop), 65_536);
    await null;
    assert.equal(dropped, false);
    assert.equal(room(65_537, drop), 65_537);
    assert.equal(dropped, false);
    await null;
    assert.equal(dropped, true);
  });

  test("a text of 100,000 letters is let go once the code that read it is done", async () => {
    const into = emptyUnits();
    read("a".repeat(100_000), into);
    assert.equal(into.units.length, 100_000);
    await null;
    assert.equal(into.units.length, 256);
  });

  test("every measure gives the same answer before and after the room for long texts is gone", async () => {
    const { text } = seeded(70);
    const [short, long] = [text(40, "abcdef "), text(70_000, "abcdef ")];
    const kinds = Array.from({ length: 1500 }, (_, i) => String.fromCharCode(0x4e00 + i)).join("");
    const answers = () => {
      const parts: number[] = [];
      everyPart(Uint16Array.from([97, 98]), 2, read(long, emptyUnits()), 0, long.length, (common) =>
        parts.push(common),
      );
      return [
        lcsLength(short, long),
        damerauDistance(short, long),
        partialRatio(short, long),
        partialRatio(kinds, `x${kinds}`),
        jaro(long, `x${long}`),
        tokenSortRatio("b a ".repeat(40_000), "a b ".repeat(40_000)),
        editOperations(kinds, `x${kinds.slice(1)}y`).length,
        parts.reduce((sum, common) => sum + common, 0),
      ];
    };
    const first = answers();
    assert.deepEqual(answers(), first);
    await null;
    assert.deepEqual(answers(), first);
    assert.deepEqual(first.slice(3, 4).concat(first[5], first[6]), [100, 100, 2]);
  });
});

describe("where there is no TextEncoder", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  test("every measure of long texts is the same", async () => {
    vi.stubGlobal("TextEncoder", undefined);
    vi.resetModules();
    const without = await import("../src/index.js");
    for (const [first, second] of corners()["62 to 65 letters"]) {
      assert.equal(without.hammingDistance(first, second), hammingDistance(first, second));
      assert.equal(without.lcsLength(first, second), lcsLength(first, second));
      assert.equal(without.damerauDistance(first, second), damerauDistance(first, second));
      assert.equal(without.jaro(first, second), jaro(first, second));
    }
  });
});

describe("wrong arguments", () => {
  onlyStrings({ damerauDistance, indelDistance, lcsLength, hammingDistance, similarity, jaro, jaroWinkler });
});
