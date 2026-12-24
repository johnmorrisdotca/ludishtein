import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import { applyEdits, distance, type EditOperation, editBlocks, editOperations } from "../src/index.js";
import { editsBack } from "../src/path.js";
import { onlyStrings, sameForAllPairs } from "./rapidfuzz.js";
import { reference, seeded } from "./slow.js";
import { corners, slowApply } from "./slow-measures.js";

const KINDS = { replace: 1, insert: 2, delete: 3, equal: 4 };
const short = ({ kind, fromIndex, toIndex }: EditOperation) => `${kind} ${fromIndex} ${toIndex}`;

describe("editOperations: lists known by hand", () => {
  for (const [from, to, edits] of [
    ["", "", []],
    ["same", "same", []],
    ["", "ab", ["insert 0 0", "insert 0 1"]],
    ["ab", "", ["delete 0 0", "delete 1 0"]],
    ["a", "b", ["replace 0 0"]],
    ["kitten", "sitting", ["replace 0 0", "replace 4 4", "insert 6 6"]],
    ["commt", "commit", ["insert 4 4"]],
    ["qabxcd", "abycdf", ["delete 0 0", "replace 3 2", "insert 6 5"]],
    ["東京都", "京都府", ["delete 0 0", "insert 3 2"]],
  ] as const) {
    test(`${JSON.stringify(from)} to ${JSON.stringify(to)}`, () =>
      assert.deepEqual(editOperations(from, to).map(short), edits));
  }
});

describe("editBlocks: lists known by hand", () => {
  for (const [from, to, blocks] of [
    ["", "", []],
    ["same", "same", [["equal", 0, 4, 0, 4]]],
    ["", "ab", [["insert", 0, 0, 0, 2]]],
    ["ab", "", [["delete", 0, 2, 0, 0]]],
    [
      "qabxcd",
      "abycdf",
      [
        ["delete", 0, 1, 0, 0],
        ["equal", 1, 3, 0, 2],
        ["replace", 3, 4, 2, 3],
        ["equal", 4, 6, 3, 5],
        ["insert", 6, 6, 5, 6],
      ],
    ],
    [
      "push it",
      "pushed it",
      [
        ["equal", 0, 4, 0, 4],
        ["insert", 4, 4, 4, 6],
        ["equal", 4, 7, 6, 9],
      ],
    ],
  ] as const) {
    test(`${JSON.stringify(from)} to ${JSON.stringify(to)}`, () => {
      assert.deepEqual(
        editBlocks(from, to).map((block) => [block.kind, block.fromStart, block.fromEnd, block.toStart, block.toEnd]),
        blocks,
      );
    });
  }
});

describe("what must hold for any two texts", () => {
  for (const [corner, texts] of Object.entries(corners())) {
    const both = texts.flatMap(([first, second]) => [
      [first, second],
      [second, first],
    ]);

    test(`the edits are as many as the distance, in order, and lead from one to the other: ${corner}`, () => {
      for (const [from, to] of both) {
        const edits = editOperations(from, to);
        assert.equal(edits.length, reference(from, to));
        assert.equal(applyEdits(edits, from, to), to);
        assert.equal(slowApply(edits, from, to), to);
        for (let i = 1; i < edits.length; i++)
          assert.ok(edits[i].fromIndex >= edits[i - 1].fromIndex && edits[i].toIndex >= edits[i - 1].toIndex);
        for (const { kind, fromIndex: at, toIndex: source } of edits)
          if (kind === "replace") assert.notEqual(from[at], to[source]);
      }
    });

    test(`the blocks cover both texts without a gap: ${corner}`, () => {
      for (const [from, to] of both) {
        let [atFrom, atTo, edits, kindBefore] = [0, 0, 0, ""];
        for (const { kind, fromStart, fromEnd, toStart, toEnd } of editBlocks(from, to)) {
          assert.deepEqual([fromStart, toStart], [atFrom, atTo]);
          assert.notEqual(kind, kindBefore);
          const [out, put] = [fromEnd - fromStart, toEnd - toStart];
          if (kind === "equal") assert.equal(from.slice(fromStart, fromEnd), to.slice(toStart, toEnd));
          else edits += Math.max(out, put);
          assert.ok(
            kind === "insert"
              ? out === 0 && put > 0
              : kind === "delete"
                ? out > 0 && put === 0
                : out > 0 && out === put,
          );
          [atFrom, atTo, kindBefore] = [fromEnd, toEnd, kind];
        }
        assert.deepEqual([atFrom, atTo, edits], [from.length, to.length, distance(from, to)]);
      }
    });
  }
});

describe("applyEdits", () => {
  test("with the first few edits gives a text on the way, one edit nearer each time", () => {
    const { text } = seeded(8);
    for (let round = 0; round < 40; round++) {
      const [from, to] = [text(round, "abc"), text(40 - round, "abc")];
      const edits = editOperations(from, to);
      for (let done = 0; done <= edits.length; done++) {
        const onTheWay = applyEdits(edits.slice(0, done), from, to);
        assert.equal(distance(from, onTheWay), done);
        assert.equal(distance(onTheWay, to), edits.length - done);
      }
    }
  });

  test("with no edits gives the text it started from", () =>
    assert.equal(applyEdits([], "Moncton", "London"), "Moncton"));

  test("refuses edits made from other strings, or not in order", () => {
    const error = { name: "RangeError", message: "the edits do not fit the strings" };
    const edits = editOperations("kitten", "sitting");
    for (const [from, to] of [
      ["kitten", "sit"],
      ["kit", "sitting"],
      ["", ""],
    ])
      assert.throws(() => applyEdits(edits, from, to), error);
    assert.throws(() => applyEdits(editOperations("ab", ""), "a", ""), error);
    assert.throws(() => applyEdits([...edits].reverse(), "kitten", "sitting"), error);
    assert.throws(() => applyEdits([{ kind: "insert", fromIndex: -1, toIndex: 0 }], "a", "b"), error);
  });

  test("refuses a place that is not a whole number", () => {
    const error = { name: "RangeError", message: "the edits do not fit the strings" };
    for (const [fromIndex, toIndex] of [
      [0.5, 0],
      [0, 0.5],
      ["0", 0],
      [0, "length"],
      [Number.NaN, 0],
      [undefined, 0],
    ]) {
      assert.throws(
        () => applyEdits([{ kind: "replace", fromIndex, toIndex } as EditOperation], "abc", "xyz"),
        error,
        `${fromIndex}, ${toIndex}`,
      );
    }
  });

  test("refuses a kind of edit that there is not, and says which", () => {
    const [first] = editOperations("ab", "xb");
    for (const kind of ["equal", "Replace", "", undefined]) {
      assert.throws(
        () => applyEdits([first, { kind, fromIndex: 1, toIndex: 1 } as unknown as EditOperation], "ab", "xb"),
        { name: "TypeError", message: "edits[1] is not an edit" },
      );
    }
  });

  test("refuses what is not a list of edits", () => {
    for (const wrong of [undefined, null, "abc", 3, {}]) {
      assert.throws(() => applyEdits(wrong as unknown as EditOperation[], "a", "b"), {
        name: "TypeError",
        message: "applyEdits takes an array of edits",
      });
    }
  });
});

describe("the same lists as RapidFuzz", () => {
  sameForAllPairs("editOperations", (from, to) =>
    editOperations(from, to).flatMap((edit) => [KINDS[edit.kind], edit.fromIndex, edit.toIndex]),
  );
  sameForAllPairs("editBlocks", (from, to) =>
    editBlocks(from, to).flatMap((block) => [
      KINDS[block.kind],
      block.fromStart,
      block.fromEnd,
      block.toStart,
      block.toEnd,
    ]),
  );
});

describe("tables too large to keep whole", () => {
  test("a stretch at a time gives the same list as all at once", () => {
    const { text, next } = seeded(64);
    for (let round = 0; round < 400; round++) {
      const [from, to] = [text(Math.floor(next() * 90), "abc"), text(Math.floor(next() * 90), "abc")];
      const whole = editsBack(from, to);
      for (const most of [1, 7, 40, 200]) assert.deepEqual(editsBack(from, to, most), whole);
    }
  });

  test("of a long table no more than a few columns are kept", () => {
    const { text } = seeded(68);
    const [from, to] = [text(3000, "abc"), text(3000, "abc")];
    const whole = editsBack(from, to);
    let most = 0;
    vi.stubGlobal(
      "Int32Array",
      new Proxy(Int32Array, {
        construct(target, given) {
          most = Math.max(most, given[0]);
          return Reflect.construct(target, given);
        },
      }),
    );
    // 188 numbers for a column. One column in 55 is kept, and as many columns are worked out at a time.
    assert.deepEqual(editsBack(from, to, 1), whole);
    vi.unstubAllGlobals();
    assert.ok(most <= 188 * 57, `${most} numbers`);
  });

  test("a grid of one row gives the same list as one with a row for each letter", () => {
    const { text, next } = seeded(66);
    for (let round = 0; round < 400; round++) {
      const letters = ["abc", "abcdefghijklmnopqrstuvwxyz"][round % 2];
      const [from, to] = [text(Math.floor(next() * 130), letters), text(Math.floor(next() * 130), letters)];
      const whole = editsBack(from, to);
      for (const most of [40, 1 << 21]) assert.deepEqual(editsBack(from, to, most, 1), whole);
    }
  });

  test("texts of 12,000 letters with 4,000 kinds of letter", () => {
    const { next } = seeded(67);
    const letters = (count: number) =>
      Array.from({ length: count }, () => String.fromCharCode(0x4e00 + Math.floor(next() * 4000))).join("");
    const from = letters(12_000);
    const to = `${from.slice(0, 3000)}${letters(50)}${from.slice(3100, 9000)}${from.slice(9001)}`;
    const edits = editOperations(from, to);
    assert.equal(edits.length, distance(from, to));
    assert.ok(applyEdits(edits, from, to) === to);
  });

  test("two texts of 12,000 letters", () => {
    const { text } = seeded(65);
    const [from, to] = [text(12_000, "abcdefghijkl"), text(11_500, "abcdefghijkl")];
    const edits = editOperations(from, to);
    assert.equal(edits.length, distance(from, to));
    assert.ok(applyEdits(edits, from, to) === to);
  });

  test("a text with more kinds of letter than there is room for at first", () => {
    const from = Array.from({ length: 600 }, (_, i) => String.fromCharCode(0x4e00 + i)).join("");
    const to = `x${from.slice(0, 300)}yz${from.slice(310)}`;
    assert.equal(editOperations(from, to).length, reference(from, to));
    assert.equal(applyEdits(editOperations(from, to), from, to), to);
  });
});

describe("wrong arguments", () => {
  onlyStrings({ editOperations, editBlocks, applyEdits: (from, to) => applyEdits([], from, to) });
});
