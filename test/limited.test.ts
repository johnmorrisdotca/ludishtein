import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { band, wide } from "../src/band.js";
import { distance, osaDistance } from "../src/index.js";
import { few, within } from "../src/limited.js";
import { alike, alikeEnd, walk } from "../src/walk.js";
import { ALPHABETS, LATIN, reference, referenceSwaps, seeded } from "./slow.js";

const WAYS = [
  { name: "distance", measure: distance, table: reference },
  { name: "osaDistance", measure: osaDistance, table: referenceSwaps },
];

/**
 * Every limit at which something changes: the smallest, those around one word of 32 bits, and those around the answer.
 */
const limitsFor = (edits: number, length: number) =>
  new Set(
    [0, 1, 2, 3, 4, 5, 10, 28, 29, 30, 31, 50, edits - 1, edits, edits + 1, length].filter((limit) => limit >= 0),
  );

/** Holds both functions to the textbook at every limit that matters, in both orders. */
function check(first: string, second: string): void {
  for (const { name, measure, table } of WAYS) {
    const edits = table(first, second);
    for (const limit of limitsFor(edits, Math.max(first.length, second.length)))
      checkOne(name, measure, first, second, edits, limit);
  }
}

function checkOne(
  name: string,
  measure: typeof distance,
  first: string,
  second: string,
  edits: number,
  limit: number,
): void {
  const want = Math.min(edits, limit + 1);
  const say = () =>
    `${name} at limit ${limit}: ${JSON.stringify(first.slice(0, 200))} / ${JSON.stringify(second.slice(0, 200))}`;
  if (measure(first, second, limit) !== want) assert.equal(measure(first, second, limit), want, say());
  if (measure(second, first, limit) !== want)
    assert.equal(measure(second, first, limit), want, `${say()}, turned round`);
}

describe("a limit: against the textbook table", () => {
  test("agrees for every two strings of up to 4 letters out of 3, at every limit", () => {
    const all = [""];
    for (let i = 0; i < all.length && all[i].length < 4; i++) for (const letter of "abc") all.push(all[i] + letter);
    assert.equal(all.length, 121);
    for (const first of all) {
      for (const second of all) {
        for (const { name, measure, table } of WAYS) {
          const edits = table(first, second);
          for (let limit = 0; limit <= 5; limit++) checkOne(name, measure, first, second, edits, limit);
        }
      }
    }
  });

  for (const [name, alphabet] of Object.entries(ALPHABETS)) {
    test(`agrees around the lengths where the method changes, ${name}`, () => {
      const { next, text, edit } = seeded(name.length * 101);
      for (const length of [5, 16, 24, 31, 32, 33, 34, 48, 63, 64, 65, 66, 67, 95, 96, 100, 116, 127, 128, 129]) {
        for (let round = 0; round < 12; round++) {
          const first = text(length, alphabet);
          check(first, edit(first, 1 + Math.floor(next() * 8), alphabet));
          check(first, text(length - Math.floor(next() * 4), alphabet));
        }
      }
    });

    test(`agrees for long strings, few edits and many, ${name}`, () => {
      const { text, edit } = seeded(name.length * 103);
      for (const [length, edits] of [
        [260, 4],
        [260, 18],
        [260, 40],
        [700, 12],
        [700, 36],
        [700, 90],
      ]) {
        const first = text(length, alphabet);
        check(first, edit(first, edits, alphabet));
      }
      check(text(300, alphabet), text(290, alphabet));
    });
  }
});

describe("a limit: every one from 0 to 70", () => {
  // The lengths are those at the edges of a word of 32 bits, of one of 31 and of one of 64.
  for (const [name, alphabet] of Object.entries({ ...ALPHABETS, kana: "あいうえおかきくけこさしすせそたちつてと" })) {
    test(name, () => {
      const { next, text, edit } = seeded(name.length * 127);
      for (const length of [31, 32, 33, 62, 63, 64, 65, 127, 128, 129]) {
        for (const most of [3, 12, 35, 70]) {
          const first = text(length, alphabet);
          const second =
            most === 70
              ? text(length - Math.floor(next() * 5), alphabet)
              : edit(first, 1 + Math.floor(next() * most), alphabet);
          for (const { name: way, measure, table } of WAYS) {
            const edits = table(first, second);
            for (let limit = 0; limit <= 70; limit++) checkOne(way, measure, first, second, edits, limit);
          }
        }
      }
    });
  }
});

describe("a limit: a start and an end that both share", () => {
  // From 80 letters on they are compared as bytes, four at a time, when all letters are ASCII.
  for (const [name, alphabet, odd] of [
    ["ASCII", LATIN, "#"],
    ["kana", "あいうえおかきくけこ", "ん"],
    ["one letter that is not ASCII", LATIN, "é"],
  ]) {
    test(name, () => {
      const { text, next } = seeded(name.length * 131);
      for (const length of [33, 48, 49, 79, 80, 81, 82, 83, 129, 400, 1019, 1020, 1021, 1100]) {
        for (let round = 0; round < 40; round++) {
          const word = text(length, alphabet);
          // Now and then one end is shorter than the few letters that are looked at one by one.
          const start = Math.floor(next() * (round % 4 === 0 ? 14 : length - 12));
          const stop =
            round % 4 === 1 ? length - Math.floor(next() * 14) : start + 1 + Math.floor(next() * (length - start));
          const [one, other] = [odd.repeat(round % 5), "?".repeat(1 + (round % 3))];
          const first = word.slice(0, start) + one + word.slice(start, stop) + one + word.slice(stop);
          const second = word.slice(0, start) + other + word.slice(start, stop) + other + word.slice(stop);
          const edits =
            stop === start ? Math.max(one.length, other.length) * 2 : 2 * Math.max(one.length, other.length);
          const table = length <= 130 ? reference(first, second) : edits;
          if (length <= 130) assert.ok(table <= edits);
          assert.equal(distance(first, second), table, `${first} / ${second}`);
          for (const limit of [0, table - 1, table, table + 1, 30])
            checkOne("distance", distance, first, second, table, limit);
          for (const limit of [0, table - 1, table, table + 1])
            checkOne(
              "osaDistance",
              osaDistance,
              first,
              second,
              length <= 130 ? referenceSwaps(first, second) : table,
              limit,
            );
        }
      }
    });
  }

  test("one string that is the start or the end of the other, or the same", () => {
    const { text } = seeded(137);
    for (const length of [49, 80, 90, 200, 1020, 1021]) {
      const word = text(length, LATIN);
      assert.equal(distance(word, `${word} `.slice(0, -1)), 0);
      for (const more of [1, 2, 3, 4, 5, 9]) {
        for (const other of [word + "#".repeat(more), "#".repeat(more) + word]) {
          for (const limit of [0, more - 1, more, more + 1, Number.POSITIVE_INFINITY])
            checkOne("distance", distance, word, other, more, limit);
        }
      }
    }
  });
});

describe("a limit: swaps", () => {
  test("a swap of neighbours is one edit wherever it is, and two swaps are two", () => {
    const { text } = seeded(7);
    const swapAt = (word: string, at: number) => word.slice(0, at) + word[at + 1] + word[at] + word.slice(at + 2);
    for (const length of [4, 30, 32, 33, 40, 64, 65, 90, 200]) {
      const word = text(length, LATIN);
      for (let at = 0; at < length - 1; at++) {
        const once = swapAt(word, at);
        const edits = once === word ? 0 : 1;
        for (const limit of [1, 2, 3, 29, 30])
          assert.equal(osaDistance(word, once, limit), edits, `${word} at ${at}, limit ${limit}`);
        assert.equal(distance(word, once, 1), edits * 2, `${word} at ${at}`);
        const other = ((at + length / 2) % (length - 1)) | 0;
        if (Math.abs(other - at) > 2) check(word, swapAt(once, other));
      }
    }
  });
});

describe("a limit: more edits than it looks like at first", () => {
  // Both ends have an edit here and there and the middle has nothing in common, so a guess from the ends is far too
  // low.
  test("does not take a number above its guess for the answer", () => {
    const { text, edit } = seeded(113);
    for (const length of [160, 200, 240, 400]) {
      for (let round = 0; round < 12; round++) {
        const [start, end] = [text(length * 0.3, LATIN), text(length * 0.3, LATIN)];
        const middle = Math.floor(length * 0.4);
        const first = `x${start}${text(middle, LATIN)}${end}x`;
        const second = `y${edit(start, 1 + (round % 5), LATIN)}${text(middle, LATIN)}${edit(end, 1 + (round % 4), LATIN)}y`;
        for (const { name, measure, table } of WAYS) {
          const edits = table(first, second);
          for (const limit of [30, 40, edits - 1, edits, edits + 5, edits * 2])
            checkOne(name, measure, first, second, edits, limit);
        }
      }
    }
  });
});

// The letters of one string are all different, so there are few ways to go.
const unlike = (length: number, from: number) =>
  Array.from({ length }, (_, i) => String.fromCharCode(from + i)).join("");

describe("a limit: the longest way round", () => {
  // `side` letters go at the front and as many come at the end, so everything between lies as far aside as the limit
  // lets it.
  for (const between of [12, 28, 40, 58, 70, 200]) {
    test(`finds what is as far aside as the limit lets it, ${between} letters`, () => {
      const middle = unlike(between, 0x4e00);
      const swapped = middle.slice(0, 5) + middle[6] + middle[5] + middle.slice(7);
      const early = middle[1] + middle[0] + middle.slice(2);
      const late = middle.slice(0, -2) + middle[between - 1] + middle[between - 2];
      for (let side = 1; side < Math.min(between >> 1, 18); side++) {
        for (const more of [0, 1, 2]) {
          const first = unlike(side, 0x3041) + middle;
          for (const other of [middle, swapped, early, late]) {
            const second = other + unlike(side + more, 0x30a1);
            for (const { name, measure, table } of WAYS) {
              const edits = table(first, second);
              if (other === middle && side * 2 + more < between) assert.equal(edits, side * 2 + more);
              for (const limit of [edits - 1, edits, edits + 1, edits + 2])
                checkOne(name, measure, first, second, edits, limit);
            }
          }
        }
      }
    });
  }
});

describe("a limit: long strings with a known answer", () => {
  // A letter that is nowhere in the other string takes an edit each.
  for (const [name, alphabet] of [
    ["ASCII", LATIN],
    ["kana", unlike(80, 0x3041)],
  ]) {
    test(`edits all along, and edits that are all in one place, ${name}`, () => {
      const { text, next } = seeded(31);
      for (const length of [1000, 5000, 70_000]) {
        const word = text(length, alphabet);
        for (const edits of [1, 2, 3, 7, 25, 40, 60, 130]) {
          const letters = word.split("");
          const step = Math.floor(length / edits);
          for (let i = 0; i < edits; i++) letters[i * step + Math.floor(next() * step)] = "#";
          const at = Math.floor(next() * length);
          const block = word.slice(0, at) + "#".repeat(edits) + word.slice(at);
          for (const other of [letters.join(""), block]) {
            for (const limit of [edits - 1, edits, edits * 2, 29, 100]) {
              checkOne("distance", distance, word, other, edits, limit);
              checkOne("osaDistance", osaDistance, word, other, edits, limit);
            }
          }
        }
      }
    });
  }

  test("says at once that strings with nothing in common are above the limit", () => {
    for (const length of [40, 100, 1000, 20_000]) {
      for (const limit of [1, 2, 3, 10, 29, 30, 39]) {
        assert.equal(distance("a".repeat(length), "b".repeat(length), limit), limit + 1);
        assert.equal(osaDistance("a".repeat(length), "b".repeat(length), limit), limit + 1);
      }
    }
  });
});

describe("a limit: one call after another", () => {
  // What is left of a call lies above the first row of the next, where only a path that starts with letters to add
  // comes by. So the first string ends with the letters that the second begins with, and any left over would make those
  // cost nothing.
  const pair = (length: number, moved: number) => {
    const shared = unlike(length, 0x4e00);
    return [shared + "z".repeat(moved), "z".repeat(moved) + shared] as const;
  };

  test("a call sees nothing of the letters of the call before", () => {
    for (const [length, moved] of [
      [12, 3],
      [20, 5],
      [28, 4],
      [29, 4],
      [40, 5],
      [45, 14],
      [58, 6],
    ]) {
      const [first, second] = pair(length, moved);
      for (let limit = moved * 2 - 1; limit <= 29; limit++) {
        for (const { name, measure } of WAYS) {
          for (let again = 0; again < 3; again++) checkOne(name, measure, first, second, moved * 2, limit);
        }
      }
    }
  });

  test("still answers well after so many calls that the counting has started again", () => {
    let wrong = 0;
    for (const [length, moved] of [
      [14, 4],
      [36, 7],
      [40, 9],
      [45, 14],
      [47, 12],
    ]) {
      const [first, second] = pair(length, moved);
      for (let round = 0; round < 500_000; round++) if (distance(first, second, moved * 2 + 1) !== moved * 2) wrong++;
    }
    assert.equal(wrong, 0);
  });
});

describe("walk", () => {
  // It may say -1, "do it another way", but a number that it gives has to be right. Plain letters go by bytes, kana do
  // not.
  for (const [name, alphabet] of [
    ["ASCII", LATIN],
    ["two letters", "ab"],
    ["kana", unlike(40, 0x3041)],
  ]) {
    test(`gives the distance, or above the limit, or nothing, ${name}`, () => {
      const { text, next, edit } = seeded(name.length * 107);
      const some = (below: number) => Math.floor(next() * below);
      let found = 0;
      for (let round = 0; round < 260; round++) {
        const word = text(70 + some(230), alphabet);
        let other = edit(word, some(5), alphabet);
        // Swaps, most of them near an end, and now and then a piece that is all different or that only one of them has.
        for (let swaps = some(6); swaps > 0; swaps--) {
          const at = some(3) ? some(other.length - 1) : some(2) ? some(20) : other.length - 2 - some(20);
          other = other.slice(0, at) + other[at + 1] + other[at] + other.slice(at + 2);
        }
        if (some(3) === 0) {
          const at = some(4) ? some(other.length) : some(2) * other.length;
          other = other.slice(0, at) + text(some(60), alphabet) + other.slice(at + (some(2) ? some(60) : 0));
        }
        const [longer, shorter] = [`x${word}x`, `y${other}y`].sort((one, two) => two.length - one.length);
        for (const { table } of WAYS) {
          const edits = table(longer, shorter);
          for (const most of [edits - 1, edits, edits + 1, edits * 2, longer.length]) {
            const got = walk(longer, shorter, 0, longer.length, shorter.length, most, table === referenceSwaps);
            if (got === edits) found++;
            if (got !== -1) assert.equal(got, Math.min(edits, most + 1), `${longer} / ${shorter} at ${most}`);
          }
        }
      }
      assert.ok(found > 400, `${found} found`);
    });
  }
});

describe("no limit: around the lengths where the method changes", () => {
  // The strings differ at both ends, so all their letters count, and go from a few edits to nothing in common.
  for (const [name, alphabet] of Object.entries(ALPHABETS)) {
    test(`agrees with the textbook table, ${name}`, () => {
      const { text, edit } = seeded(name.length * 109);
      for (const length of [64, 65, 95, 96, 116, 127, 128, 129]) {
        for (const edits of [0, 1, 2, 4, 8, 14, 22, 30, 40, 70]) {
          const word = text(length - 2, alphabet);
          const [first, second] = [
            `x${word}x`,
            `y${edits === 70 ? text(length - 2, alphabet) : edit(word, edits, alphabet)}y`,
          ];
          for (const { name: way, measure, table } of WAYS) {
            const want = table(first, second);
            assert.equal(measure(first, second), want, `${way}: ${first} / ${second}`);
            assert.equal(measure(second, first), want, `${way}: ${second} / ${first}`);
          }
        }
      }
    });
  }
});

describe("band and wide", () => {
  test("give the distance up to the most edits they have room for, and one more than the limit above it", () => {
    for (const [name, alphabet] of Object.entries(ALPHABETS)) {
      const { text, edit, next } = seeded(name.length * 139);
      for (const length of [31, 32, 33, 62, 63, 64, 65, 127, 128, 129, 200]) {
        for (let round = 0; round < 12; round++) {
          const word = text(length, alphabet);
          // Now and then a piece has moved from the start to the end, which takes a path as far aside as it can go.
          const moved = round % 3 === 0 ? Math.floor(next() * 30) : 0;
          const other = edit(word.slice(moved) + word.slice(0, moved), Math.floor(next() * 30), alphabet);
          const [longer, shorter] = [`x${word}x`, `y${other}y`].sort((one, two) => two.length - one.length);
          const [n, m] = [longer.length, shorter.length];
          const edits = reference(longer, shorter);
          for (let most = Math.max(2, n - m); most <= 61; most++) {
            const want = Math.min(edits, most + 1);
            if (most <= 29)
              assert.equal(
                band(`..${longer}`, `..${shorter}`, 2, n, m, most),
                want,
                `band: ${longer} / ${shorter} at ${most}`,
              );
            assert.equal(
              wide(`..${longer}`, `..${shorter}`, 2, n, m, most),
              want,
              `wide: ${longer} / ${shorter} at ${most}`,
            );
          }
        }
      }
    }
  });
});

describe("few", () => {
  test("gives the distance up to a quarter of the letters, and nothing above that", () => {
    const { text, edit, next } = seeded(83);
    for (const alphabet of [LATIN, "ab", unlike(40, 0x3041)]) {
      for (const length of [40, 64, 65, 95, 96, 116, 125, 127]) {
        let found = 0;
        for (let round = 0; round < 24; round++) {
          const word = text(length, alphabet);
          const other = edit(
            word.slice(0, 2) + word[3] + word[2] + word.slice(4),
            Math.floor(next() * (length >> 2)),
            alphabet,
          );
          const [longer, shorter] = [`x${word}x`, `y${other}y`].sort((one, two) => two.length - one.length);
          for (const { table } of WAYS) {
            const edits = table(longer, shorter);
            const got = few(`..${longer}`, `..${shorter}`, 2, longer.length, shorter.length, table === referenceSwaps);
            if (got === edits) found++;
            if (got !== -1) assert.equal(got, edits, `${longer} / ${shorter}`);
            if (edits > Math.min(shorter.length >> 2, 29)) assert.equal(got, -1, `${longer} / ${shorter}`);
          }
        }
        assert.ok(found > 0, `${length} letters`);
      }
      const word = text(100, alphabet);
      assert.equal(few(`x${word}${"z".repeat(28)}`, `y${word}`, 0, 129, 101, false), -1);
    }
  });
});

describe("within, alike and alikeEnd", () => {
  test("within takes any limit, also one above the lengths", () => {
    const { text, edit } = seeded(59);
    for (const length of [3, 20, 33, 64, 80, 300]) {
      for (let round = 0; round < 20; round++) {
        const first = `x${text(length, "abcd")}x`;
        const second = `y${edit(first.slice(1, -1), round, "abcd").slice(0, length)}y`;
        const at = "abc";
        for (const { table } of WAYS) {
          const edits = table(first, second);
          for (const most of [0, 1, 2, 3, 29, 30, edits, first.length, first.length * 3, Number.MAX_SAFE_INTEGER]) {
            const got = within(
              at + first,
              at + second,
              at.length,
              first.length,
              second.length,
              most,
              table === referenceSwaps,
            );
            assert.equal(got, Math.min(edits, most + 1), `${first} / ${second} at ${most}`);
          }
        }
      }
    }
    assert.equal(within("abcd", "", 0, 4, 0, 4, false), 4);
    assert.equal(within("abcd", "", 0, 4, 0, 3, false), 4);
    assert.equal(within("ab", "cd", 0, 2, 2, 2, false), 2);
    assert.equal(within("ab", "c", 0, 2, 1, 2, false), 2);
  });

  test("alike and alikeEnd count what is the same, and stop where they are told to", () => {
    const word = seeded(61).text(400, LATIN);
    for (let same = 0; same <= 300; same++) {
      const other = `${word.slice(0, same)}#${word.slice(same + 1)}`;
      const back = `${word.slice(0, 400 - same - 1)}#${word.slice(400 - same)}`;
      for (const most of new Set([0, 1, 31, 32, 33, 64, 95, 96, 97, 224, same - 1, same, same + 1, 400])) {
        if (most < 0) continue;
        assert.equal(alike(`..${word}`, 2, other, 0, most), Math.min(same, most), `${same} of ${most}`);
        assert.equal(
          alikeEnd(`${word}..`, 400, back, 400, most),
          Math.min(same, most),
          `${same} of ${most} from the end`,
        );
      }
    }
  });
});

// Long strings and one edit to spare: the tails after the first difference are compared whole.
describe("within one edit, strings of hundreds of letters", () => {
  test.each([256, 700, 3000])("%i letters", (length) => {
    const text = "abcd".repeat(length / 4);
    const at = length >> 1;
    for (const [other, edits] of [
      [text, 0],
      [`${text.slice(0, at)}z${text.slice(at + 1)}`, 1],
      [`${text.slice(0, at)}${text.slice(at + 1)}`, 1],
      [`${text}z`, 1],
      [text.slice(0, -1), 1],
      [`${text.slice(0, at)}zz${text.slice(at + 2)}`, 2],
      [`${text.slice(0, at)}z${text.slice(at + 1, -1)}z`, 2],
    ] as const) {
      assert.equal(distance(text, other, 1), edits, other.slice(at - 4, at + 4));
      assert.equal(distance(other, text, 1), edits, other.slice(at - 4, at + 4));
    }
  });
});
