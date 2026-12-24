// The index behind `matcher` and `nearDuplicates`: that it misses nothing whatever the list looks like, and that it is
// used.
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import { distance, matcher, nearDuplicates, osaDistance } from "../src/index.js";
import { type Pieces, prepare, search, searchAcrossCuts } from "../src/pieces.js";
import { LONGEST, lettersOf, numberOf, read } from "../src/typed.js";
import { LATIN, reference, referenceSwaps, seeded, slowClosest, slowPairs, slowSeveral } from "./slow.js";

const KANA = Array.from({ length: 80 }, (_, i) => String.fromCharCode(0x3042 + i)).join("");
const KANJI = Array.from({ length: 2000 }, (_, i) => String.fromCharCode(0x4e00 + i * 7)).join("");

// Every question both ways, against going through the whole list with the textbook's table.
function agrees(words: readonly string[], asked: readonly string[], limits: readonly number[]) {
  for (const swaps of [false, true]) {
    const measure = swaps ? referenceSwaps : reference;
    const lookup = matcher(words, { swaps });
    for (const typed of asked) {
      for (const limit of limits) {
        const right = slowSeveral(words, typed, words.length, limit, measure);
        assert.deepEqual(lookup(typed, limit), right[0], `${typed} within ${limit}, swaps ${swaps}`);
        assert.deepEqual(lookup.search(typed, 1000, limit), right, `${typed} within ${limit}, swaps ${swaps}`);
        assert.deepEqual(lookup.search(typed, 2, limit), right.slice(0, 2), `${typed} within ${limit}, swaps ${swaps}`);
      }
    }
  }
}

describe("words of one to four letters", () => {
  for (const [name, alphabet] of [
    ["kana", KANA],
    ["kanji", KANJI],
    ["small letters", LATIN],
    ["three letters", "abc"],
  ]) {
    test(`${name}: every answer, with and without swaps`, () => {
      const { text, edit, next } = seeded(41);
      const words = Array.from({ length: 400 }, () => text(1 + Math.floor(next() * 4), alphabet));
      const asked = Array.from({ length: 40 }, (_, i) =>
        i % 4 === 3 ? text(1 + (i % 5), alphabet) : edit(words[i * 9], 1 + (i % 3), alphabet),
      );
      for (const word of words.slice(0, 20)) if (word.length > 1) asked.push(word[1] + word[0] + word.slice(2));
      agrees(words, asked, [0, 1, 2, 3]);
    });

    test(`${name}: every close pair`, () => {
      const { text, next } = seeded(42);
      const words = Array.from({ length: 250 }, () => text(1 + Math.floor(next() * 4), alphabet));
      for (const limit of [0, 1, 2, 3]) {
        assert.deepEqual(nearDuplicates(words, limit), slowPairs(words, limit));
        const pairs = nearDuplicates(words, limit, { swaps: true });
        let count = 0;
        for (let i = 0; i < words.length; i++)
          for (let j = i + 1; j < words.length; j++) if (referenceSwaps(words[i], words[j]) <= limit) count++;
        assert.equal(pairs.length, count);
        for (const { first, second, distance: edits } of pairs)
          assert.equal(edits, referenceSwaps(words[first], words[second]));
      }
    });
  }
});

test("short words that are orders of the same letters: every close pair, up to four edits", () => {
  const orders = [""];
  for (let from = 0, length = 1; length <= 5; length++) {
    const to = orders.length;
    for (; from < to; from++)
      for (const letter of "abcde") if (!orders[from].includes(letter)) orders.push(orders[from] + letter);
  }
  const words = orders.filter((word) => word.length >= 4);
  for (const swaps of [false, true]) {
    const measure = swaps ? referenceSwaps : reference;
    const apart = words.flatMap((word, i) => words.slice(i + 1).map((other) => measure(word, other)));
    for (const limit of [1, 2, 3, 4])
      assert.equal(
        nearDuplicates(words, limit, { swaps }).length,
        apart.filter((edits) => edits <= limit).length,
        `within ${limit}, swaps ${swaps}`,
      );
  }
});

test("a typed word without some of the letters that every word has, or with some that none has", () => {
  const words = Array.from({ length: 200 }, (_, i) => `ORD-${String(1000 + i * 7)}`);
  const asked = [
    "XRD-1007",
    "XYD-1007",
    "XYZ-1007",
    "XYZ_1007",
    "RD-1007",
    "D-1007",
    "1007",
    "ORD-1007XY",
    "ORD-1007XYZ",
    "zzzzzzzz",
    "",
  ];
  agrees(words, asked, [1, 2, 3]);
  assert.equal(matcher(words)("XYD-1007", 2)?.word, "ORD-1007");
  assert.equal(matcher([])("abc", 2), undefined);
});

test("strings of up to four letters: every way in which their letters can be the same", () => {
  const all = [""];
  for (let from = 0, length = 1; length <= 4; length++) {
    const to = all.length;
    for (; from < to; from++) for (const letter of "abcd") all.push(all[from] + letter);
  }
  // The second string can also have letters that are nowhere in the first, all of which are alike to a comparison.
  for (const first of all) {
    for (const word of all) {
      const second = word.replaceAll("d", "x");
      for (const other of [word, second])
        assert.equal(distance(first, other), reference(first, other), `${first} / ${other}`);
    }
  }
});

describe("lists whose entries share a start or an end", () => {
  const digits = (i: number) => String((i * 7919) % 1_000_000).padStart(6, "0");
  for (const [name, entry] of [
    ["order numbers", (i: number) => `INV-2026-${digits(i)}`],
    ["two series of them", (i: number) => `${i % 3 ? "INV" : "ORD"}-2026-${digits(i)}`],
    ["addresses", (i: number) => `${digits(i)}@example.org`],
    ["numbers in the middle", (i: number) => `scan-${digits(i)}.png`],
  ] as const) {
    test(`${name}: every answer`, () => {
      const { edit, next } = seeded(43);
      const words = Array.from({ length: 300 }, (_, i) => entry(i));
      const asked = Array.from({ length: 30 }, (_, i) =>
        edit(words[Math.floor(next() * 300)], 1 + (i % 3), "0123456789-a"),
      );
      asked.push(words[5].slice(0, -2) + words[5].slice(-1) + words[5].slice(-2, -1));
      agrees(words, asked, [1, 2]);
      for (const limit of [1, 2]) assert.deepEqual(nearDuplicates(words, limit), slowPairs(words, limit));
    });
  }

  // So few digits differ that every piece has many words, and the start that all share decides which of them are of
  // use.
  test("mistakes and swaps in the start that all share, and after it", () => {
    const { edit, next } = seeded(151);
    const words = Array.from({ length: 700 }, (_, i) => `ORD-2026-${String(i * 7 + 100_003).padStart(7, "0")}`);
    const swapped = (word: string) => {
      const at = Math.floor(next() * (word.length - 1));
      return word.slice(0, at) + word[at + 1] + word[at] + word.slice(at + 2);
    };
    const asked = Array.from({ length: 160 }, (_, i) => {
      const word = words[Math.floor(next() * words.length)];
      const cut = 9 + (i % 3);
      const changed =
        i % 2 === 0
          ? edit(word, 1 + (i % 4), "ORD-0123456789")
          : edit(word.slice(0, cut), 1 + (i % 3), "ORD-0123456789") + word.slice(cut);
      return i % 5 === 0 ? swapped(swapped(changed)) : i % 5 === 1 ? swapped(changed) : changed;
    });
    for (const [swaps, table] of [
      [false, reference],
      [true, referenceSwaps],
    ] as const) {
      const lookup = matcher(words, { swaps });
      for (const typed of asked) {
        const all = slowSeveral(words, typed, words.length, Number.POSITIVE_INFINITY, table);
        for (const limit of [1, 2, 3, 4, 5, Number.POSITIVE_INFINITY]) {
          const want = all.filter((found) => found.distance <= limit).slice(0, 5);
          assert.deepEqual(lookup(typed, limit), want[0], `${typed} within ${limit}`);
          assert.deepEqual(lookup.search(typed, 5, limit), want, `the 5 closest to ${typed} within ${limit}`);
        }
      }
    }
  });

  test("two swaps, where one kind of cut is even and the other is not", () => {
    const { next } = seeded(44);
    // How many letters there are to choose from at each place.
    const variety = [7, 3, 3, 1, 1, 1, 1, 6, 1];
    const words = Array.from({ length: 200 }, () =>
      variety.map((size, i) => String.fromCharCode(97 + i * 2 + Math.floor(next() * size))).join(""),
    );
    // The cut into two has to be after both of the cuts into three, or this shows nothing.
    const [two, three] = prepare(
      words,
      [
        [1, 2],
        [2, 3],
      ],
      false,
    ).pieces.map(({ cuts }) => cuts[9]);
    assert.ok(two && three && two[1] > three[2], `${two} / ${three}`);
    const swapped = (word: string, at: number) => word.slice(0, at) + word[at + 1] + word[at] + word.slice(at + 2);
    const asked: string[] = [];
    for (const word of words.slice(0, 6))
      for (let i = 0; i < 8; i++) for (let j = i + 2; j < 8; j++) asked.push(swapped(swapped(word, i), j));
    const lookup = matcher(words, { swaps: true });
    for (const typed of asked)
      assert.deepEqual(lookup.search(typed, 1000, 2), slowSeveral(words, typed, 1000, 2, referenceSwaps), typed);
  });
});

// The words of a slot share it by their hash and need have nothing else in common, neither length nor start. The hash
// is another one each time the library is loaded.
describe("lists that mix lengths, starts, ends and random words", () => {
  for (const order of ["random words first", "random words last", "all mixed up"]) {
    test(order, async () => {
      const { text, edit, next } = seeded(order.length * 7);
      const pick = (from: readonly string[]) => from[Math.floor(next() * from.length)];
      const starts = ["INV-2026-", "INV-2025-", "scan-2026-07-"];
      // From 12 letters on, all words of one length start alike, but not like those of the next. The others are
      // shorter.
      const alike = Array.from(
        { length: 800 },
        () => pick(starts) + text(3, "0123456789AB") + pick(["", "", "0", ".png"]),
      );
      const others = Array.from({ length: 1200 }, () => text(Math.floor(next() * 12), LATIN));
      // Words shorter than what the others start with, and duplicates.
      for (let i = 0; i < 60; i++)
        others.push(pick(starts).slice(0, Math.floor(next() * 9)), pick(alike), pick(others));
      const words = order === "random words last" ? [...alike, ...others] : [...others, ...alike];
      if (order === "all mixed up")
        for (let i = words.length - 1; i > 0; i--) words.push(...words.splice(Math.floor(next() * (i + 1)), 1));
      const asked = Array.from({ length: 40 }, (_, i) => {
        const word = pick(i % 8 === 7 ? others : alike);
        const cut = i % 2 === 0 ? word.length : 9;
        return edit(word.slice(0, cut), 1 + (i % 4), "0123456789AB-") + word.slice(cut);
      });
      const all = [reference, referenceSwaps].map((table) =>
        asked.map((typed) => slowSeveral(words, typed, words.length, Number.POSITIVE_INFINITY, table)),
      );
      const few = [...words.slice(0, 150), ...words.slice(-250)];
      const pairs = [reference, referenceSwaps].map((table) => slowPairs(few, 3, table));
      for (let load = 0; load < 4; load++) {
        vi.resetModules();
        const fresh = await import("../src/index.js");
        for (const [which, swaps] of [false, true].entries()) {
          const lookup = fresh.matcher(words, { swaps });
          for (const limit of [1, 2, 3, 4, 5, Number.POSITIVE_INFINITY]) {
            for (const [i, typed] of asked.entries()) {
              const want = all[which][i].filter((found) => found.distance <= limit);
              assert.deepEqual(lookup(typed, limit), want[0], `${typed} within ${limit}, swaps ${swaps}`);
              assert.deepEqual(
                lookup.search(typed, 20, limit),
                want.slice(0, 20),
                `the closest to ${typed} within ${limit}, swaps ${swaps}`,
              );
            }
            if (limit > 3) continue;
            assert.deepEqual(
              fresh.nearDuplicates(few, limit, { swaps }),
              pairs[which].filter((pair) => pair.distance <= limit),
              `pairs within ${limit}, swaps ${swaps}`,
            );
          }
        }
      }
    });
  }
});

test("longer words than a block, near and far", () => {
  const { text, edit, next } = seeded(45);
  const words = Array.from({ length: 60 }, () => text(30 + Math.floor(next() * 40), "abcdef"));
  words.push("", "a", text(LONGEST + 3, "ab"));
  const asked = Array.from({ length: 12 }, (_, i) => edit(words[i * 4], 1 + (i % 6), "abcdef"));
  for (const swaps of [false, true]) {
    const measure = swaps ? referenceSwaps : reference;
    const lookup = matcher(words, { swaps });
    const near = words.slice(0, -1);
    for (const typed of asked)
      for (const limit of [1, 3, 8])
        assert.deepEqual(lookup.search(typed, 5, limit), slowSeveral(near, typed, 5, limit, measure));
  }
  const last = words[words.length - 1];
  const lookup = matcher(words);
  assert.deepEqual(lookup(last), { word: last, index: 62, distance: 0 });
  assert.deepEqual(lookup(`${last.slice(1)}c`, 3), { word: last, index: 62, distance: 2 });
  assert.deepEqual(nearDuplicates([last, "a", `${last}c`, "ab"], 1), [
    { first: 0, second: 2, distance: 1 },
    { first: 1, second: 3, distance: 1 },
  ]);
});

test("a typed text just over the longest that is indexed, and enough words just under it", () => {
  const { text } = seeded(50);
  const words = Array.from({ length: 52 }, (_, i) => text(LONGEST - (i % 2), "abcdefgh"));
  for (const swaps of [false, true]) {
    const lookup = matcher(words, { swaps });
    lookup("something else");
    assert.deepEqual(lookup(`${words[4]}x`, 1), { word: words[4], index: 4, distance: 1 });
    assert.deepEqual(lookup(`${words[5]}xy`, 2), { word: words[5], index: 5, distance: 2 });
    assert.deepEqual(lookup.search(`${words[6]}x`, 3, 2), [{ word: words[6], index: 6, distance: 1 }]);
  }
});

test("words chosen to share one number do not share it", () => {
  // They do with the well-known multiplier 0x01000193, and so does every word put together from the two of them.
  const numbers = ["nxtipbbhs", "cmnmaxdyi"].map((word) => {
    read(word);
    return numberOf(0, word.length);
  });
  assert.notEqual(numbers[0], numbers[1]);
});

test("the first of the closest words, whatever its length and wherever its piece is", () => {
  const { text, edit, next } = seeded(46);
  for (const alphabet of ["ab", "abcde", LATIN]) {
    const words = Array.from({ length: 1500 }, () => text(3 + Math.floor(next() * 7), alphabet));
    const lookup = matcher(words);
    for (let i = 0; i < 150; i++) {
      const typed = edit(words[i * 10], i % 4, alphabet);
      for (const limit of [1, 2, 4, undefined])
        assert.deepEqual(lookup(typed, limit), slowClosest(words, typed, limit), `${typed} within ${limit}`);
    }
  }
});

test("no edit changes more than one of the kinds of letter that a word is known by, either way", () => {
  const { text, edit } = seeded(157);
  const count = (bits: number) => bits.toString(2).replaceAll("0", "").length;
  for (const alphabet of ["ab", "0123456789-", LATIN, KANA]) {
    for (let round = 0; round < 2000; round++) {
      const word = text(1 + (round % 24), alphabet);
      const other = edit(word, 1 + (round % 5), alphabet);
      const [mine, theirs] = [read(word) >>> 0, read(other) >>> 0];
      const edits = referenceSwaps(word, other);
      assert.ok(count((mine & ~theirs) >>> 0) <= edits && count((theirs & ~mine) >>> 0) <= edits, `${word} / ${other}`);
      assert.equal(lettersOf(word) >>> 0, mine);
    }
  }
});

// The answers would be the same without an index, so these count how many words are looked at.
describe("the index is used", () => {
  const { text } = seeded(47);
  const lists = {
    "random words": Array.from({ length: 5000 }, (_, i) => text(6 + (i % 5), LATIN)),
    "order numbers": Array.from(
      { length: 5000 },
      (_, i) => `INV-2026-${String((i * 7919) % 1_000_000).padStart(6, "0")}`,
    ),
    "numbers at the start": Array.from(
      { length: 5000 },
      (_, i) => `${String((i * 7919) % 1_000_000).padStart(6, "0")}-invoice-2026`,
    ),
    kana: Array.from({ length: 5000 }, (_, i) => text(3 + (i % 3), KANA)),
  };
  const looks = (list: ReturnType<typeof prepare>, pieces: Pieces, typed: string, swaps: boolean) => {
    let looked = 0;
    const visit = () => {
      looked++;
      return list.words.length;
    };
    const letters = read(typed);
    for (let length = typed.length - pieces.most; length <= typed.length + pieces.most; length++) {
      if (length < 1 || length > list.longest) continue;
      search(list, pieces, length, typed.length, letters, pieces.most, list.words.length, visit);
      if (swaps)
        searchAcrossCuts(list, pieces.most, length, typed.length, letters, pieces.most, list.words.length, visit);
    }
    return looked;
  };

  for (const [name, words] of Object.entries(lists)) {
    for (const [most, swaps, share] of [
      [1, false, 0.01],
      [1, true, 0.01],
      [2, false, 0.1],
      [2, true, 0.1],
      [3, false, 0.5],
    ] as const) {
      test(`${name}, within ${most}${swaps ? " with swaps" : ""}: under ${share * 100}% of the words`, () => {
        const list = prepare(
          words,
          [
            [1, 2],
            [2, 3],
            [3, 4],
          ],
          false,
        );
        let looked = 0;
        for (let i = 0; i < 100; i++) looked += looks(list, list.pieces[most - 1], words[i * 40], swaps);
        assert.ok(looked >= 100, "it finds the word itself");
        assert.ok(looked / 100 < words.length * share, `${looked / 100} of ${words.length} words looked at`);
      });
    }
  }

  test("random words, within 3 to 5: a few of them at most", () => {
    const words = lists["random words"];
    const list = prepare(
      words,
      [
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
        [5, 6],
      ],
      false,
    );
    for (const [most, swaps, share] of [
      [3, false, 0.05],
      [3, true, 0.3],
      [4, false, 0.2],
      [5, false, 0.5],
    ] as const) {
      let looked = 0;
      for (let i = 0; i < 100; i++) looked += looks(list, list.pieces[most - 1], words[i * 40], swaps);
      assert.ok(
        looked / 100 < words.length * share,
        `within ${most}: ${looked / 100} of ${words.length} words looked at`,
      );
    }
  });

  test("a word that is cut into single letters, and typed with swaps and more letters", () => {
    const { next, text } = seeded(51);
    const words = ["abab", ...Array.from({ length: 200 }, () => text(4, `ab${LATIN}`))];
    const list = prepare(words, [[3, 7]], false);
    assert.equal(list.pieces[0].cuts[4]?.length, 5);
    for (const typed of [
      "baabba",
      "baabxa",
      "baaxba",
      "bxabba",
      ...Array.from({ length: 60 }, () => words[Math.floor(next() * 20)].split("").reverse().join("") + text(2, "ab")),
    ]) {
      const met = new Set<number>();
      search(list, list.pieces[0], 4, typed.length, read(typed), 3, words.length, (place) => {
        met.add(place);
        return words.length;
      });
      for (const [place, word] of words.entries())
        if (referenceSwaps(word, typed) <= 3) assert.ok(met.has(place), `${word} / ${typed}`);
    }
  });

  test("a place that is no longer of interest ends the search", () => {
    const words = Array.from({ length: 1000 }, (_, i) => `same${String(i).padStart(4, "0")}`);
    const list = prepare(words, [[1, 2]], false);
    const letters = read(words[600]);
    const seen: number[] = [];
    search(list, list.pieces[0], 8, 8, letters, 1, 500, (place) => {
      seen.push(place);
      return place;
    });
    assert.ok(
      seen.length > 0 && seen.length < 5 && seen.every((place, i) => place < (seen[i - 1] ?? 500)),
      String(seen),
    );
  });
});

describe("a limit for one comparison", () => {
  test("every limit, for strings of every length", () => {
    const { text, edit, next } = seeded(48);
    for (let round = 0; round < 700; round++) {
      const alphabet = ["ab", LATIN, KANA, "abcd"][round % 4];
      const first = text(Math.floor(next() * [6, 34, 70, 140][round % 4]), alphabet);
      const second = round % 3 ? edit(first, round % 11, alphabet) : text(Math.floor(next() * 70), alphabet);
      for (const [measure, right] of [
        [distance, reference],
        [osaDistance, referenceSwaps],
      ]) {
        const edits = right(first, second);
        for (const limit of [0, 1, 2, 3, 5, 28, 29, 30, edits - 1, edits, edits + 1]) {
          if (limit >= 0)
            assert.equal(
              (measure as typeof distance)(first, second, limit),
              Math.min(edits, limit + 1),
              `${first} / ${second} within ${limit}`,
            );
        }
      }
    }
  });

  test("a long start or end that both share, up to the last letter", () => {
    const { text } = seeded(49);
    for (const length of [15, 16, 17, 31, 32, 33, 47, 48, 49, 100, 200]) {
      const shared = text(length, "ab");
      for (const [first, second, edits] of [
        [shared, shared, 0],
        [shared, `${shared}c`, 1],
        [shared, `c${shared}`, 1],
        [shared, `c${shared}c`, 2],
        [`${shared}c`, `${shared}d`, 1],
        [`c${shared}`, `d${shared}`, 1],
        [`${shared}cd${shared}`, `${shared}dc${shared}`, 2],
        [`${shared}cde${shared}`, `${shared}e${shared}`, 2],
        [shared, "", length],
        // Here the start and the end that they share overlap in the shorter one.
        [`${"a".repeat(length)}b${"a".repeat(length * 2)}`, "a".repeat(length * 2), length + 1],
      ] as const) {
        for (const limit of [undefined, 0, 1, 2, 3, length]) {
          assert.equal(
            distance(first, second, limit),
            limit === undefined ? edits : Math.min(edits, limit + 1),
            `${first} / ${second} within ${limit}`,
          );
        }
      }
      assert.equal(osaDistance(`${shared}cd${shared}`, `${shared}dc${shared}`), 1);
    }
  });

  test("a fraction is rounded down, and no limit is too large", () => {
    assert.equal(distance("kitten", "sitting", 1.9), 2);
    assert.equal(distance("kitten", "sitting", 2.9), 3);
    assert.equal(distance("kitten", "sitting", 3.9), 3);
    for (const limit of [Number.POSITIVE_INFINITY, Number.MAX_VALUE, 1e10, 7])
      assert.equal(distance("kitten", "sitting", limit), 3);
    assert.equal(osaDistance("psuh", "push", 0.5), 1);
    assert.equal(osaDistance("psuh", "push", Number.POSITIVE_INFINITY), 1);
  });

  test("refuses what is no limit", () => {
    for (const measure of [distance, osaDistance]) {
      for (const bad of [null, "2", {}, true])
        assert.throws(() => measure("a", "b", bad as unknown as number), {
          name: "TypeError",
          message: "limit must be a number",
        });
      for (const bad of [-1, Number.NaN, Number.NEGATIVE_INFINITY])
        assert.throws(() => measure("a", "b", bad), { name: "RangeError", message: "limit must be zero or more" });
      assert.throws(() => measure("a", 5 as unknown as string, 2), TypeError);
      assert.equal(measure("a", "b", undefined), 1);
    }
  });
});
