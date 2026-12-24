// Long strings are compared in WebAssembly where there is any, and in plain JavaScript where there is none or where a
// page refuses it. All three have to give the textbook's answers.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, describe, test, vi } from "vitest";
import { ALPHABETS, reference, referenceSwaps, seeded } from "./slow.js";

interface Compiler {
  Module: new (bytes: Uint8Array) => object;
  Instance: new (module: object) => object;
}
const real = (globalThis as unknown as { WebAssembly: Compiler }).WebAssembly;
const count = { modules: 0, instances: 0 };

const WAYS = {
  "with WebAssembly": {
    Module: class {
      constructor(bytes: Uint8Array) {
        count.modules++;
        // biome-ignore lint/correctness/noConstructorReturn: a stand-in that counts and gives the real thing
        return new real.Module(bytes);
      }
    },
    Instance: class {
      constructor(module: object) {
        count.instances++;
        // biome-ignore lint/correctness/noConstructorReturn: a stand-in that counts and gives the real thing
        return new real.Instance(module);
      }
    },
  },
  "with WebAssembly refused": {
    Module: class {
      constructor() {
        count.modules++;
        throw new Error("Refused to compile or instantiate WebAssembly module");
      }
    },
  },
  "without WebAssembly": undefined,
};

// The library as a page gets it that has that kind of WebAssembly, or none.
async function load(way: keyof typeof WAYS) {
  count.modules = 0;
  count.instances = 0;
  vi.stubGlobal("WebAssembly", WAYS[way]);
  vi.resetModules();
  return import("../src/index.js");
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

// The textbook's answers, worked out once for all three ways.
const known = new Map<string, { edits: number; swaps: number }>();
function right(first: string, second: string) {
  const key = `${first}\n${second}`;
  const answer = known.get(key) ?? { edits: reference(first, second), swaps: referenceSwaps(first, second) };
  known.set(key, answer);
  return answer;
}

const swapAt = (text: string, at: number) => text.slice(0, at) + text[at + 1] + text[at] + text.slice(at + 2);

for (const way of Object.keys(WAYS) as (keyof typeof WAYS)[]) {
  describe(way, () => {
    test("lengths around the edges of the blocks", async () => {
      const { distance, osaDistance } = await load(way);
      const { text, edit } = seeded(31);
      const lengths = [31, 32, 33, 63, 64, 65, 66, 95, 96, 97, 127, 128, 129, 191, 192, 193, 256, 257];
      for (const n of lengths) {
        for (const m of lengths) {
          for (const alphabet of [ALPHABETS.four, ALPHABETS.mixed]) {
            const first = text(n, alphabet);
            const second = m === n ? edit(first, 9, alphabet) : text(m, alphabet);
            assert.equal(distance(first, second), right(first, second).edits, `${first} / ${second}`);
            assert.equal(osaDistance(first, second), right(first, second).swaps, `${first} / ${second}`);
          }
        }
      }
    });

    test("one swap at every place, and two swaps side by side", async () => {
      const { distance, osaDistance } = await load(way);
      const { text } = seeded(32);
      for (const length of [70, 130, 200]) {
        const word = text(length, "abcdefghijklmnopqrstuvwxyz");
        for (let at = 1; at < length - 5; at++) {
          // Different at both ends, so that nothing is left out before the comparison.
          const typed = `1${swapAt(swapAt(word, at), at + 2)}2`;
          assert.equal(osaDistance(`3${word}4`, typed), right(`3${word}4`, typed).swaps, `${word} at ${at}`);
          assert.equal(osaDistance(`3${word}4`, typed, 3), Math.min(4, right(`3${word}4`, typed).swaps));
        }
        const typed = `1${swapAt(word, length >> 1)}2`;
        assert.equal(distance(`3${word}4`, typed), right(`3${word}4`, typed).edits);
      }
    });

    test("few edits in long strings, of the same length or not, and many edits after a start that is alike", async () => {
      const { distance, osaDistance } = await load(way);
      const { stripes } = await import("../src/long.js");
      const { text, edit, next } = seeded(33);
      for (let round = 0; round < 60; round++) {
        const length = 250 + Math.floor(next() * 400);
        const alphabet = [ALPHABETS.latin, ALPHABETS.two, ALPHABETS.mixed][round % 3];
        const first = text(length, alphabet);
        const middle = length >> 1;
        let second = edit(first.slice(Math.floor(next() * 5)), [3, 20, 90][round % 3], alphabet);
        if (round % 4 === 0) second = second.slice(0, middle) + text(middle + (round % 8) * 10, alphabet);
        const { edits, swaps } = right(first, second);
        assert.equal(distance(first, second), edits, `${first} / ${second}`);
        assert.equal(osaDistance(second, first), swaps, `${first} / ${second}`);
        for (const limit of [0, 1, edits - 1, edits, edits + 1, 40, edits >> 1]) {
          assert.equal(distance(first, second, limit), Math.min(edits, limit + 1), `${first} / ${second}, ${limit}`);
          assert.equal(osaDistance(first, second, limit), Math.min(swaps, limit + 1), `${first} / ${second}, ${limit}`);
          // `distance` does not come here when there are few edits.
          const [one, other] = first.length < second.length ? [second, first] : [first, second];
          const ask = (swapping: boolean) =>
            Math.min(stripes(one, other, 0, one.length, other.length, limit, swapping), limit + 1);
          assert.equal(ask(false), Math.min(edits, limit + 1), `${first} / ${second}, ${limit}`);
          assert.equal(ask(true), Math.min(swaps, limit + 1), `${first} / ${second}, ${limit}`);
        }
      }
    });

    test("lengths that are far apart", async () => {
      const { distance, osaDistance } = await load(way);
      const { text } = seeded(34);
      for (const [n, m] of [
        [400, 33],
        [400, 65],
        [600, 130],
        [129, 1],
        [300, 0],
        [700, 340],
      ]) {
        const first = text(n, ALPHABETS.four);
        const second = text(m, ALPHABETS.four);
        const { edits, swaps } = right(first, second);
        assert.equal(distance(second, first), edits);
        assert.equal(osaDistance(first, second), swaps);
        for (const limit of [n - m - 1, n - m, n - m + 1, edits])
          assert.equal(distance(first, second, limit), Math.min(edits, limit + 1));
      }
    });

    test("a start that is alike, and lengths further apart than the first guess", async () => {
      const { distance, osaDistance } = await load(way);
      const { text, edit } = seeded(40);
      for (const [n, m] of [
        [1000, 780],
        [600, 500],
        [300, 230],
      ]) {
        const first = text(n, ALPHABETS.latin);
        const second = `!${edit(first.slice(1, m), 5, ALPHABETS.latin)}?`;
        const { edits, swaps } = right(first, second);
        assert.equal(distance(first, second), edits);
        assert.equal(osaDistance(first, second), swaps);
      }
    });

    test("the narrowest band that holds the answer: letters moved from one end to the other, and a swap at every place", async () => {
      await load(way);
      const { stripes } = await import("../src/long.js");
      const { text } = seeded(41);
      for (const length of [135, 200]) {
        const word = text(length, "abcdefghijklmnopqrstuvwxyz");
        for (const moved of [1, 4, 16]) {
          // Every fifth place: that comes to each bit of a word, and the textbook's way is slow.
          for (let at = 1; at < length - 2; at += 5) {
            const [first, second] = [`${"1".repeat(moved)}${word}`, `${swapAt(word, at)}${"2".repeat(moved)}`];
            for (const [one, other] of [
              [first, second],
              [second, first],
              [`${first}3`, second],
              [`3${second}`, first],
              // Here the way to the last corner is another diagonal than the one it begins on.
              [`${"1".repeat(moved)}${swapAt(word, at)}`, word],
              [`${swapAt(word, at)}${"2".repeat(moved)}`, word],
            ]) {
              const { edits, swaps } = right(one, other);
              const ask = (most: number, swapping: boolean) =>
                stripes(one, other, 0, one.length, other.length, most, swapping);
              const what = `${one} / ${other}`;
              assert.equal(ask(edits, false), edits, what);
              assert.equal(ask(swaps, true), swaps, what);
              assert.ok(ask(edits - 1, false) >= edits, what);
              assert.ok(ask(swaps - 1, true) >= swaps, what);
            }
          }
        }
      }
    });

    test("some thousand letters, with about as many edits as the start promises, or many more", async () => {
      const { distance } = await load(way);
      const { text } = seeded(35);
      const first = text(4000, "abcdefghijklmnopqrstuvwxyz");
      for (const [from, to, every] of [
        [1, 4000, 10],
        [1, 4000, 100],
        [2000, 4000, 2],
        [1000, 4000, 1],
      ]) {
        // A letter that is not in the first string takes an edit each, so the answer is known.
        const second = Array.from(first, (letter, at) =>
          at === 0 || (at >= from && at < to && at % every === 0) ? "!" : letter,
        ).join("");
        const edits = second.split("!").length - 1;
        assert.equal(distance(first, second), edits);
        assert.equal(distance(first, second, edits - 1), edits);
        assert.equal(distance(first, second, 10), Math.min(edits, 11));
      }
    });

    test("more than 65,536 letters, and short strings after that", async () => {
      const { distance, osaDistance } = await load(way);
      const { stripes } = await import("../src/long.js");
      const { text } = seeded(36);
      const first = `1${text(70_000, "abcdefgh")}2`;
      const letters = Array.from(first);
      for (const at of [0, 17, 40_000, 65_535, 65_536, 70_001]) letters[at] = "!";
      const second = letters.join("");
      const [short, other] = [text(100, "abcd"), text(90, "abcd")];
      for (let round = 0; round < 2; round++) {
        assert.equal(distance(first, second), 6);
        assert.equal(distance(first, second, 5), 6);
        for (const swaps of [false, true])
          assert.equal(stripes(first, second, 0, first.length, second.length, 8, swaps), 6);
        assert.equal(
          osaDistance(first, `!${swapAt(first, 40_000).slice(1)}!`),
          first[40_000] === first[40_001] ? 2 : 3,
        );
        assert.equal(distance(short, other), right(short, other).edits);
      }
    });
  });
}

describe("WebAssembly", () => {
  test("is not made for short strings, and only once for long ones", async () => {
    const { distance, osaDistance } = await load("with WebAssembly");
    const { text } = seeded(37);
    distance(text(64, "abcd"), text(60, "abcd"));
    assert.deepEqual(count, { modules: 0, instances: 0 });
    for (let round = 0; round < 5; round++) {
      distance(text(200, "abcd"), text(190, "abcd"));
      osaDistance(text(200, "abcd"), text(190, "abcd"));
    }
    assert.deepEqual(count, { modules: 1, instances: 1 });
  });

  test("lets a grown memory go", async () => {
    const { distance } = await load("with WebAssembly");
    const { text } = seeded(38);
    const long = text(70_000, "abcd");
    const { stripes } = await import("../src/long.js");
    assert.equal(stripes(`1${long}`, `${long}2`, 0, 70_001, 70_001, 8, false), 2);
    distance(text(200, "abcd"), text(190, "abcd"));
    assert.deepEqual(count, { modules: 1, instances: 2 });
  });

  test("is asked for once where it is refused", async () => {
    const { distance } = await load("with WebAssembly refused");
    const { text } = seeded(39);
    for (let round = 0; round < 5; round++) distance(text(200, "abcd"), text(190, "abcd"));
    assert.deepEqual(count, { modules: 1, instances: 0 });
  });

  test("long-wasm.ts was made from long.wat as it is", () => {
    const [source, made] = ["long.wat", "long-wasm.ts"].map((name) =>
      readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8"),
    );
    assert.equal(
      made.match(/sha256: (\w+)/)?.[1],
      createHash("sha256").update(source).digest("hex"),
      "run node scripts/wasm.mjs",
    );
  });
});
