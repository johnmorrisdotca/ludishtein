// Lookups beyond two edits. `matcher` makes an index for them when enough have needed one, which must change no answer.
import assert from "node:assert/strict";
import { beforeEach, describe, test, vi } from "vitest";
import { closest, matcher, nearDuplicates, osaDistance } from "../src/index.js";
import { prepare, search } from "../src/pieces.js";
import { LATIN, reference, seeded, slowClosest, slowSeveral } from "./slow.js";

vi.mock("../src/pieces.js", async (original) => {
  const pieces = await original<typeof import("../src/pieces.js")>();
  return { ...pieces, prepare: vi.fn(pieces.prepare), search: vi.fn(pieces.search) };
});
const made = vi.mocked(prepare).mock;
beforeEach(() => {
  vi.mocked(prepare).mockClear();
});

const digits = (i: number) => String((i * 7919) % 1_000_000).padStart(6, "0");

test("the next index is made after 32 lookups that needed it, one at a time, up to five edits", () => {
  const { text } = seeded(60);
  const words = Array.from({ length: 500 }, () => text(9, "abcdef"));
  const lookup = matcher(words);
  for (let i = 0; i < 100; i++) assert.equal(lookup("zzzzzzzzz", 2), undefined);
  assert.equal(lookup(words[7], 5)?.distance, 0);
  assert.equal(made.calls.length, 1);
  for (let i = 0; i < 32; i++) assert.equal(lookup("zzzzzzzzz", 3), undefined);
  assert.equal(made.calls.length, 1);
  for (let i = 0; i < 100; i++) assert.equal(lookup("zzzzzzzzz", 3), undefined);
  assert.equal(made.calls.length, 2);
  for (let i = 0; i < 200; i++) assert.equal(lookup("zzzzzzzzz")?.index, 0);
  assert.deepEqual(
    made.calls.map(([, indexes]) => indexes),
    [
      [
        [1, 2],
        [2, 3],
      ],
      [[3, 4]],
      [[4, 5]],
      [[5, 6]],
    ],
  );
});

test("the same for the closest few, but not where every word has to be gone through", () => {
  const { text } = seeded(61);
  const words = Array.from({ length: 300 }, () => text(9, "abcdef"));
  const lookup = matcher(words);
  for (let i = 0; i < 100; i++) lookup.search(words[i], Number.POSITIVE_INFINITY, 6);
  for (let i = 0; i < 100; i++) lookup.search(words[i], 300);
  assert.equal(made.calls.length, 1);
  for (let i = 0; i < 100; i++)
    assert.deepEqual(
      lookup.search(words[i], Number.POSITIVE_INFINITY, 3),
      slowSeveral(words, words[i], 300, 3, reference),
    );
  assert.equal(made.calls.length, 2);
  for (let i = 0; i < 100; i++)
    assert.deepEqual(lookup.search(words[i], 200), slowSeveral(words, words[i], 200, 99, reference));
  assert.equal(made.calls.length, 4);
});

test("with swaps, one for three edits and only for a long list", () => {
  const { text } = seeded(62);
  const words = Array.from({ length: 4000 }, () => text(9, "abcdef"));
  for (const [list, count] of [
    [words, 2],
    [words.slice(1), 1],
  ] as const) {
    vi.mocked(prepare).mockClear();
    const lookup = matcher(list, { swaps: true });
    for (let i = 0; i < 70; i++) lookup("zzzzzzzzz");
    assert.equal(made.calls.length, count);
  }
});

test("the 33rd lookup beyond two edits makes the index for three", () => {
  const { text } = seeded(65);
  const lookup = matcher(Array.from({ length: 500 }, () => text(9, "abcdef")));
  for (let i = 0; i < 33; i++) assert.equal(lookup("?".repeat(20), 3), undefined);
  assert.equal(made.calls.length, 2);
});

describe("prepareFor", () => {
  const { text } = seeded(68);
  const words = Array.from({ length: 4000 }, () => text(9, "abcdef"));
  const upTo = (most: number) => Array.from({ length: most }, (_, i) => [i + 1, i + 2]);

  test("makes the indexes at once, as many as it says and no more than there can be", () => {
    for (const [prepareFor, swaps, size, most] of [
      [undefined, false, 4000, 2],
      [0, false, 4000, 2],
      [2.9, false, 4000, 2],
      [3, false, 4000, 3],
      [4.5, false, 4000, 4],
      [Number.POSITIVE_INFINITY, false, 4000, 5],
      [5, true, 4000, 3],
      [5, true, 3999, 2],
    ] as const) {
      vi.mocked(prepare).mockClear();
      matcher(words.slice(0, size), { prepareFor, swaps });
      assert.deepEqual(
        made.calls.map(([, indexes]) => indexes),
        [upTo(most)],
        `${prepareFor}, ${swaps}, ${size}`,
      );
    }
  });

  test("the later ones are still made when enough lookups have needed them", () => {
    const lookup = matcher(words, { prepareFor: 3 });
    for (let i = 0; i < 100; i++) lookup("zzzzzzzzz", 3);
    assert.equal(made.calls.length, 1);
    for (let i = 0; i < 33; i++) lookup("zzzzzzzzz", 4);
    assert.deepEqual(
      made.calls.map(([, indexes]) => indexes),
      [upTo(3), [[4, 5]]],
    );
  });

  test("changes no answer", () => {
    const { edit } = seeded(69);
    const list = words.slice(0, 600);
    for (const swaps of [false, true]) {
      const [plain, prepared] = [matcher(list, { swaps }), matcher(list, { swaps, prepareFor: 5 })];
      for (let i = 0; i < 30; i++) {
        const typed = edit(list[i], i % 6, "abcdef");
        for (const limit of [3, 5, Number.POSITIVE_INFINITY]) {
          assert.deepEqual(prepared(typed, limit), plain(typed, limit), typed);
          assert.deepEqual(prepared.search(typed, 4, limit), plain.search(typed, 4, limit), typed);
        }
      }
    }
  });

  test("refuses what is no number of edits", () => {
    for (const wrong of ["3", null])
      assert.throws(() => matcher(words, { prepareFor: wrong as unknown as number }), {
        name: "TypeError",
        message: "prepareFor must be a number",
      });
    for (const wrong of [-1, Number.NaN])
      assert.throws(() => matcher(words, { prepareFor: wrong }), {
        name: "RangeError",
        message: "prepareFor must be zero or more",
      });
  });

  test("closest and nearDuplicates do without it", () => {
    const few = words.slice(0, 50);
    assert.deepEqual(closest("abcdefabc", few, 9, { prepareFor: 5 }), closest("abcdefabc", few, 9));
    assert.equal(made.calls.length, 0);
    assert.deepEqual(nearDuplicates(few, 3, { prepareFor: 5 }), nearDuplicates(few, 3));
    assert.deepEqual(
      made.calls.map(([, indexes]) => indexes),
      [[[3, 4]], [[3, 4]]],
    );
  });
});

test("where many words share a piece, a lookup that has to go through the list in the end does so sooner", () => {
  const words = Array.from({ length: 2000 }, (_, i) => `INV-2026-${digits(i)}`);
  const lookup = matcher(words);
  for (let i = 0; i < 130; i++) lookup("?".repeat(20), 6);
  assert.equal(made.calls.length, 4);
  const deepestSearched = (typed: string, limit?: number) => {
    vi.mocked(search).mockClear();
    assert.deepEqual(lookup(typed, limit), slowClosest(words, typed, limit), `${typed} within ${limit}`);
    return Math.max(...vi.mocked(search).mock.calls.map(([, pieces]) => pieces.most));
  };
  assert.equal(deepestSearched("INV/2062/8080808", 5), 5);
  assert.ok(deepestSearched("INV/2062/8080808") < 5);
  assert.ok(deepestSearched("INV/2062/8080808", 6) < 5);
});

describe("no answer depends on which indexes there are", () => {
  const { text, edit, next } = seeded(63);
  const lists: Record<string, [entry: (i: number) => string, alphabet: string]> = {
    "random words": [() => text(3 + Math.floor(next() * 9), LATIN), LATIN],
    "two letters": [() => text(1 + Math.floor(next() * 12), "ab"), "ab"],
    "few letters": [() => text(2 + Math.floor(next() * 14), "abcde"), "abcde"],
    "order numbers": [(i) => `INV-2026-${digits(i)}`, "0123456789-"],
    "words around the edge of a block": [() => text(29 + Math.floor(next() * 7), "abcdef"), "abcdef"],
  };
  for (const [name, [entry, alphabet]] of Object.entries(lists)) {
    test(name, () => {
      const words = Array.from({ length: 600 }, (_, i) => entry(i));
      const lookup = matcher(words);
      for (let i = 0; i < 240; i++) {
        // Half of them as the indexes come along, and half with all of them there.
        if (i === 120) for (let j = 0; j < 130; j++) lookup("zzzzzzzzz", 6);
        const typed = i % 8 === 7 ? text(1 + (i % 13), alphabet) : edit(words[(i * 7) % 600], 2 + (i % 5), alphabet);
        const limit = [3, 4, 5, undefined, 6][i % 5];
        assert.deepEqual(lookup(typed, limit), slowClosest(words, typed, limit), `${typed} within ${limit}`);
        if (i % 3 === 0)
          assert.deepEqual(
            lookup.search(typed, 5, limit),
            slowSeveral(words, typed, 5, limit ?? 99, reference),
            `${typed} within ${limit}`,
          );
      }
      assert.ok(made.calls.length >= 3);
    });
  }

  test("with swaps, one to three of them at every place", () => {
    const words = Array.from({ length: 4000 }, (_, i) =>
      i % 2 ? text(4 + (i % 7), "abcdefghij") : `INV-2026-${digits(i)}`,
    );
    const lookup = matcher(words, { swaps: true });
    const swapped = (word: string, at: number) => word.slice(0, at) + word[at + 1] + word[at] + word.slice(at + 2);
    for (let i = 0; i < 40; i++) assert.equal(lookup("zzzzzzzzzzzzzz", 3), undefined);
    assert.equal(made.calls.length, 2);
    const asked: string[] = [];
    for (const word of [words[1], words[2], words[3], words[5], words[7], words[9], words[11], words[13]]) {
      for (let a = 0; a < word.length - 1; a++) {
        asked.push(edit(swapped(word, a), 1 + (a % 2), "abcdefghij0123456789"));
        for (let b = a + 2; b < word.length - 1; b += 1 + (a % 3)) {
          const two = swapped(swapped(word, a), b);
          asked.push(
            b + 2 < word.length - 1 ? swapped(two, b + 2) : two,
            `x${two}`,
            two.slice(1),
            edit(two, 1, "abcdefghij0123456789"),
          );
        }
      }
    }
    for (const [i, typed] of asked.entries()) {
      const right = slowSeveral(words, typed, 4000, 3, (one, other) => osaDistance(one, other));
      assert.deepEqual(lookup(typed, 3), right[0], typed);
      if (i % 4 === 0) assert.deepEqual(lookup.search(typed, 4000, 3), right, typed);
    }
  });
});

test("a swap across a cut that a letter less before it, or a letter more, has moved", () => {
  const { text } = seeded(66);
  const words = Array.from({ length: 4000 }, () => text(12, LATIN));
  const lookup = matcher(words, { swaps: true });
  for (let i = 0; i < 33; i++) lookup("?".repeat(20), 3);
  assert.equal(made.calls.length, 2);
  for (const [index, word] of words.slice(0, 12).entries()) {
    for (let at = 1; at < 10; at++) {
      const [start, end] = [word.slice(0, at), word[at + 1] + word[at] + word.slice(at + 2)];
      for (let from = 0; from < at; from++) {
        for (let to = 2; to <= end.length; to++) {
          const less = start.slice(0, from) + start.slice(from + 1);
          const more = `${start.slice(0, from)}!${start.slice(from)}`;
          for (const typed of [
            `${less}${end.slice(0, to)}!${end.slice(to)}`,
            `${more}${end.slice(0, to)}${end.slice(to + 1)}`,
          ]) {
            const found = lookup(typed, 3);
            assert.equal(found?.index, index, `${word} / ${typed}`);
            assert.equal(found?.distance, osaDistance(word, typed));
          }
        }
      }
    }
  }
});

test("every close pair of a long list, three edits apart with swaps", () => {
  const { text, next } = seeded(64);
  const words = Array.from({ length: 4000 }, () => text(4 + Math.floor(next() * 6), LATIN));
  let right = 0;
  for (let i = 0; i < words.length; i++)
    for (let j = i + 1; j < words.length; j++) if (osaDistance(words[i], words[j], 3) <= 3) right++;
  const pairs = nearDuplicates(words, 3, { swaps: true });
  assert.equal(made.calls[0][1].length, 3);
  assert.equal(pairs.length, right);
  for (const { first, second, distance: edits } of pairs) assert.equal(edits, osaDistance(words[first], words[second]));
});
