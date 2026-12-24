// A call that breaks off in the middle, for a stack overflow or for lack of memory, and a program that catches the
// error and goes on. Tables are shared between calls, so what the broken one left in them must not get into the next
// answer, and a call from inside another must not disturb it.
import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";
import * as extra from "../src/extra.js";
import * as main from "../src/index.js";
import { reference, referenceSwaps, seeded, slowClosest } from "./slow.js";
import { slowCommon } from "./slow-measures.js";

interface Exports {
  memory: { buffer: ArrayBuffer; grow(pages: number): number };
  plain(text: number, carry: number, end: number): number;
  swaps(text: number, carry: number, end: number): number;
  common(units: number, size: number, count: number, carry: number): number;
}
const real = (
  globalThis as unknown as { WebAssembly: { Module: unknown; Instance: new (module: object) => { exports: Exports } } }
).WebAssembly;
const broken = () => new RangeError("Maximum call stack size exceeded");

// The library, with WebAssembly whose functions are changed by `change`, or with none.
async function load(change?: (exports: Exports) => Exports) {
  const Instance = class {
    readonly exports: Exports;
    constructor(module: object) {
      this.exports =
        change === undefined ? new real.Instance(module).exports : change({ ...new real.Instance(module).exports });
    }
  };
  vi.stubGlobal("WebAssembly", change && { Module: real.Module, Instance });
  vi.resetModules();
  return { ...(await import("../src/index.js")), ...(await import("../src/extra.js")) };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("a call inside a call", () => {
  const WORDS = [
    "commit",
    "comment",
    "command",
    "checkout",
    "cherry-pick",
    "status",
    "stash",
    "a long line of several words",
  ];
  const { closest, distance, lcsLength, matcher, ranker, similarity } = main;
  const queries = ["comit", "chekout", "stats", "a long lien of severl words", "xyz"];
  // Uses the tables of nearly every function, with other texts than those of the call around it.
  const busy = <T>(value: T): T => {
    assert.equal(distance("kitten".repeat(8), "sitting".repeat(8)), 24);
    assert.equal(lcsLength("sitting", "kitten"), 4);
    assert.equal(closest("sttus", WORDS)?.word, "status");
    assert.equal(ranker(WORDS)("comand")?.word, "command");
    return value;
  };

  test("from normalize", () => {
    for (const swaps of [false, true]) {
      const plain = matcher(WORDS, { swaps });
      const inside = matcher(WORDS, { swaps, normalize: (text) => busy(text) });
      for (const query of queries) {
        assert.deepEqual(inside(query), plain(query));
        assert.deepEqual(inside.search(query, 3), plain.search(query, 3));
      }
    }
  });

  test("from score, and from get", () => {
    const plain = ranker(WORDS, { score: similarity });
    const inside = ranker(WORDS, { score: (one, other) => busy(similarity(one, other)) });
    const records = extra.recordRanker(WORDS, [{ get: (word) => busy(word) }], {
      score: (one, other) => busy(similarity(one, other)),
    });
    for (const query of queries) {
      const expected = plain.search(query, 3);
      assert.deepEqual(inside.search(query, 3), expected);
      assert.deepEqual(
        records.search(query, 3).map(({ index, score }) => [index, score]),
        expected.map(({ index, score }) => [index, score]),
      );
    }
  });
});

// Makes a call and breaks it off when it has read `after` letters.
const unitAt = String.prototype.charCodeAt;
function breakOff(call: () => unknown, after: number) {
  let left = after;
  const spy = vi.spyOn(String.prototype, "charCodeAt").mockImplementation(function (this: string, at) {
    if (left-- === 0) throw broken();
    return unitAt.call(this, at);
  });
  try {
    call();
  } catch (error) {
    assert.ok(error instanceof RangeError);
  } finally {
    spy.mockRestore();
  }
}

describe("a call that breaks off", () => {
  test("in the comparison of long strings", async () => {
    const { text } = seeded(81);
    const pairs = Array.from({ length: 6 }, () => [text(150, "abcdefgh"), text(160, "abcdefgh")]);
    const breaks = new Set(["plain", "swaps"]);
    const { distance, lcsLength, osaDistance } = await load((made) => ({
      ...made,
      plain(...given) {
        if (breaks.delete("plain")) throw broken();
        return made.plain(...given);
      },
      swaps(...given) {
        if (breaks.delete("swaps")) throw broken();
        return made.swaps(...given);
      },
    }));
    assert.throws(() => distance(text(150, "abcdefgh"), text(160, "abcdefgh")), RangeError);
    // This one works with the same table.
    for (const [first, second] of pairs) assert.equal(lcsLength(first, second), slowCommon(first, second));
    assert.throws(() => osaDistance(text(150, "abcdefgh"), text(160, "abcdefgh")), RangeError);
    for (const [first, second] of pairs) {
      assert.equal(distance(first, second), reference(first, second));
      assert.equal(osaDistance(first, second), referenceSwaps(first, second));
    }
  });

  test("in the comparison of long strings without WebAssembly", async () => {
    const { text } = seeded(86);
    const { distance, osaDistance } = await load();
    const [first, second] = [text(150, "abcdefgh"), text(160, "abcdefgh")];
    const right = [reference(first, second), referenceSwaps(first, second)];
    for (let after = 0; after < 1200; after += 7) {
      breakOff(() => distance(text(150, "abcdefgh"), text(160, "abcdefgh")), after);
      assert.equal(distance(first, second), right[0], `broken off after ${after} letters`);
      breakOff(() => osaDistance(text(150, "abcdefgh"), text(160, "abcdefgh")), after);
      assert.equal(osaDistance(first, second), right[1], `broken off after ${after} letters`);
    }
  });

  test("in the longest common subsequence without WebAssembly", async () => {
    const { text } = seeded(82);
    const { lcsLength } = await load();
    vi.spyOn(Uint8Array.prototype, "subarray").mockImplementationOnce(() => {
      throw broken();
    });
    assert.throws(() => lcsLength(text(200, "abcdefgh"), text(210, "abcdefgh")), RangeError);
    for (let round = 0; round < 6; round++) {
      const [first, second] = [text(100, "abcdefgh"), text(130, "abcdefgh")];
      assert.equal(lcsLength(first, second), slowCommon(first, second));
    }
  });

  test("in a lookup, at any word it compares", () => {
    const { text, edit } = seeded(83);
    const words = Array.from({ length: 400 }, () => text(9, "abcdefgh"));
    const lookups = [main.matcher(words), main.matcher(words, { swaps: true })];
    const rank = main.ranker(words, { score: main.ratio });
    const typed = Array.from({ length: 5 }, () => edit(words[7], 2, "abcdefgh"));
    const answers = () =>
      typed.map((one) => [...lookups.map((lookup) => lookup(one)), rank(one), main.closest(one, words)]);
    const right = answers();
    assert.deepEqual(
      right.map(([plain]) => plain),
      typed.map((one) => slowClosest(words, one)),
    );
    for (let after = 0; after < 200; after += 9) {
      for (const lookup of lookups) breakOff(() => lookup("hgfedcbah"), after);
      breakOff(() => lookups[0].search("hgfedcbah", 5), after);
      breakOff(() => rank("hgfedcbah"), after);
      breakOff(() => main.closest("hgfedcbah", words), after);
      // Making a matcher reads other words, and this query has no letter in common with any word.
      main.matcher(["z".repeat(20)]);
      assert.equal(main.closest("xxxxxxxxx", words)?.distance, 9, `broken off after ${after} letters`);
      assert.deepEqual(answers(), right, `broken off after ${after} letters`);
    }
  });

  test("at the end of the stack", () => {
    const { text } = seeded(84);
    const [first, second] = [text(300, "abcdefgh"), text(310, "abcdefgh")];
    const calls: Record<string, () => unknown> = {
      distance: () => main.distance(first, second),
      osaDistance: () => main.osaDistance(first, second),
      lcsLength: () => main.lcsLength(first, second),
      partialRatio: () => main.partialRatio(first, second),
      editOperations: () => main.editOperations(first, second).length,
      commonSubstring: () => extra.commonSubstring(first, second),
      ratcliffObershelp: () => extra.ratcliffObershelp(first, second),
    };
    const answers = () => Object.values(calls).map((call) => call());
    const right = answers();
    for (const [name, call] of Object.entries(calls)) {
      let deepest = 0;
      const down = (depth: number, from: number): void => {
        deepest = depth;
        if (depth > from) call();
        down(depth + 1, from);
      };
      // Each time with other frames above it, so that the stack ends in another place.
      const shifted = (frames: number, from: number): void => (frames > 0 ? shifted(frames - 1, from) : down(0, from));
      for (let i = 0; i < 3; i++) assert.throws(() => shifted(0, Number.POSITIVE_INFINITY), RangeError);
      const from = deepest - 25;
      for (let frames = 0; frames < 20; frames++) {
        // Any error: some end in the test runner's own code for imports, which makes another kind of it.
        assert.throws(() => shifted(frames, from));
        assert.deepEqual(answers(), right, `${name}, ${frames}`);
      }
    }
  });
});

describe("no room", () => {
  const { text } = seeded(85);
  const kanji = Array.from({ length: 900 }, (_, i) => String.fromCharCode(0x4e00 + i)).join("");
  const [first, second] = [text(3000, "abcdef "), text(3100, "abcdef ")];
  const costs = { match: 2, mismatch: -1, gap: -1 };
  const CALLS: Record<string, (from: typeof main & typeof extra, first: string, second: string) => unknown> = {
    distance: ({ distance }, ...texts) => distance(...texts),
    osaDistance: ({ osaDistance }, ...texts) => osaDistance(...texts),
    damerauDistance: ({ damerauDistance }, ...texts) => damerauDistance(...texts),
    lcsLength: ({ lcsLength }, ...texts) => lcsLength(...texts),
    jaro: ({ jaro }, ...texts) => jaro(...texts),
    partialRatio: ({ partialRatio }, ...texts) => partialRatio(...texts),
    weightedRatio: ({ weightedRatio }, ...texts) => weightedRatio(...texts),
    editOperations: ({ editOperations }, ...texts) => editOperations(...texts).length,
    commonSubstring: ({ commonSubstring }, ...texts) => commonSubstring(...texts),
    dice: ({ dice }, ...texts) => dice(...texts, { size: 3 }),
    smithWaterman: ({ smithWaterman }, ...texts) => [smithWaterman(...texts), smithWaterman(...texts, costs)],
    needlemanWunsch: ({ needlemanWunsch }, ...texts) => [needlemanWunsch(...texts), needlemanWunsch(...texts, costs)],
    gotoh: ({ gotoh }, ...texts) => gotoh(...texts),
    mongeElkan: ({ mongeElkan }, ...texts) => mongeElkan(...texts, { symmetric: true }),
  };
  // These fill a whole table, which takes long, and their buffers are as long as a string at least.
  const ALIGNMENTS = ["smithWaterman", "needlemanWunsch", "gotoh"];

  for (const [name, call] of Object.entries(CALLS)) {
    test(`for one of the buffers of ${name}: the next answer is right`, async () => {
      const length = ALIGNMENTS.includes(name) ? 1200 : 3000;
      const pairs = [
        [first.slice(-length), second.slice(-length - 100)],
        [second.slice(-length - 95), first.slice(9 - length)],
        [`${kanji}${kanji}`, `x${kanji}y${kanji}`],
      ] as const;
      const right = pairs.map(([one, other]) => call({ ...main, ...extra }, one, other));
      for (let refused = 1, all = false; !all; refused++) {
        const library = await load();
        let asked = 0;
        let refusing = true;
        for (const Kind of [Uint8Array, Uint16Array, Int32Array, Float64Array]) {
          vi.stubGlobal(
            Kind.name,
            new Proxy(Kind, {
              construct(target, given) {
                if (typeof given[0] === "number" && refusing && given[0] >= 1100 && ++asked === refused)
                  throw new RangeError("Array buffer allocation failed");
                return Reflect.construct(target, given);
              },
            }),
          );
        }
        for (const [at, [one, other]] of pairs.entries()) {
          if (asked >= refused) break;
          try {
            assert.deepEqual(call(library, one, other), right[at]);
          } catch (error) {
            assert.equal((error as Error).message, "Array buffer allocation failed");
          }
        }
        all = asked < refused;
        refusing = false;
        // At once, while the buffers that were made are still there, and again when they are gone.
        for (let again = 0; again < 2; again++) {
          for (const at of [2, 0, 1])
            assert.deepEqual(call(library, pairs[at][0], pairs[at][1]), right[at], `${name}, the ${refused}th refused`);
          await null;
        }
      }
    });
  }

  test("for the memory of the WebAssembly module to grow: the same answers", async () => {
    const [short, long] = [text(200, "abcdefgh"), text(70_000, "abcdefgh")];
    const { distance, lcsLength } = await load(({ memory, ...made }) => ({
      ...made,
      memory: {
        buffer: memory.buffer,
        grow() {
          throw new RangeError("WebAssembly.Memory.grow(): Unable to grow instance memory");
        },
      },
    }));
    assert.equal(distance(short, long), reference(short, long));
    assert.equal(lcsLength(short, long), slowCommon(short, long));
    assert.equal(distance(short, long.slice(0, 300)), reference(short, long.slice(0, 300)));
  });

  test("for a second WebAssembly module, in the middle of one comparison", async () => {
    // Alike at a third of the length only, so that they are first compared as if they were alike everywhere.
    const one = `(${text(70_000, "abcdefgh")})`;
    const at = Math.floor(one.length / 3);
    const other = `[${text(at - 21, "abcdefgh")}${one.slice(at - 20, at + 20)}${text(70_001 - at - 20, "abcdefgh")}]`;
    const plain = await load();
    const right = plain.lcsLength(one, other);
    let made = 0;
    const { indelDistance, lcsLength } = await load((exports) => {
      if (++made > 1) throw new RangeError("WebAssembly.Instance(): Out of memory");
      return exports;
    });
    assert.equal(lcsLength(one, other), right);
    assert.equal(indelDistance(one, other), one.length + other.length - 2 * right);
  });
});
