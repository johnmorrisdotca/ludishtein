// Past 32 units the longest common subsequence is found in WebAssembly where there is any, and in plain JavaScript
// where there is none or where a page refuses it. All three have to give the textbook's answers.
import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";
import { ALPHABETS, reference, seeded } from "./slow.js";
import { slowCommon, slowTokenSort } from "./slow-measures.js";

const real = (globalThis as unknown as { WebAssembly: object }).WebAssembly;
const WAYS = {
  "with WebAssembly": real,
  "with WebAssembly refused": {
    Module: class {
      constructor() {
        throw new Error("Refused to compile or instantiate WebAssembly module");
      }
    },
  },
  "without WebAssembly": undefined,
};

// The library as a page gets it that has that kind of WebAssembly, or none.
async function load(way: keyof typeof WAYS) {
  vi.stubGlobal("WebAssembly", WAYS[way]);
  vi.resetModules();
  return {
    ...(await import("../src/index.js")),
    ...(await import("../src/lcs-long.js")),
    ...(await import("../src/wasm.js")),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

const known = new Map<string, number>();
function right(first: string, second: string): number {
  const key = `${first}\n${second}`;
  const answer = known.get(key) ?? slowCommon(first, second);
  known.set(key, answer);
  return answer;
}

const unitsOf = (text: string) => Uint16Array.from(text, (_, at) => text.charCodeAt(at));

for (const way of Object.keys(WAYS) as (keyof typeof WAYS)[]) {
  describe(way, () => {
    test("lengths around the edges of the words and blocks", async () => {
      const { lcsLength } = await load(way);
      const { text, edit } = seeded(61);
      const lengths = [31, 32, 33, 62, 63, 64, 65, 93, 124, 125, 127, 128, 129, 191, 192, 193, 255, 256, 257, 385];
      for (const n of lengths) {
        for (const m of lengths) {
          for (const alphabet of [ALPHABETS.four, ALPHABETS.mixed]) {
            const first = text(n, alphabet);
            const second = m === n ? edit(first, 9, alphabet) : text(m, alphabet);
            assert.equal(lcsLength(first, second), right(first, second), `${first} / ${second}`);
          }
        }
      }
    });

    test("texts that look nearly the same, and only look so", async () => {
      const { lcsLength, indelDistance } = await load(way);
      const { text, edit, next } = seeded(62);
      for (let round = 0; round < 120; round++) {
        const alphabet = [ALPHABETS.latin, ALPHABETS.two, ALPHABETS.mixed][round % 3];
        const first = text(130 + Math.floor(next() * 300), alphabet);
        // One letter in common at both thirds, and nothing like each other elsewhere.
        const third = Math.floor(first.length / 3);
        const second =
          round % 2 === 0
            ? edit(first, 1 + (round % 40), alphabet)
            : text(third, alphabet) +
              first.slice(third, third + 8) +
              text(third - 8, alphabet) +
              first.slice(third * 2, third * 2 + 8) +
              text(third, alphabet);
        const common = right(first, second);
        assert.equal(lcsLength(first, second), common, `${first} / ${second}`);
        assert.equal(lcsLength(second, first), common, `${second} / ${first}`);
        assert.equal(indelDistance(first, second), first.length + second.length - 2 * common);
      }
    });

    test("a few letters that have moved, up to and past the edge of what is looked at for texts nearly the same", async () => {
      const { lcsLength } = await load(way);
      const { text } = seeded(66);
      const [before, after] = [text(150, "abcdefgh"), text(150, "abcdefgh")];
      for (let far = 5; far < 40; far++) {
        for (const moved of ["1", "12", "123"]) {
          const first = `${before}${"x".repeat(far)}${moved}${after}`;
          const second = `${before}${moved}${"y".repeat(far)}${after}`;
          assert.equal(lcsLength(first, second), 300 + moved.length, `${moved}, ${far} away`);
          assert.equal(
            lcsLength(`-${first}-`, `+${second.slice(0, -4)}+`),
            296 + moved.length,
            `${moved}, ${far} away`,
          );
        }
      }
    });

    test("as many units without a partner as are allowed for, one fewer and one more, wherever they are", async () => {
      const { lcsLength } = await load(way);
      const { text } = seeded(67);
      for (const length of [129, 200, 256, 257, 390]) {
        const word = text(length, "abcdefgh");
        for (let alone = 29; alone <= 35; alone++) {
          for (const at of [0, 1, 70, 128 - alone, 120, length - 30, length]) {
            // The shorter text has units the other does not, all in one place, and the other as many or more.
            const first = `(${word.slice(0, at)}${"x".repeat(alone)}${word.slice(at)})`;
            for (const more of [0, 1, 40]) {
              const second = `[${word.slice(0, at >> 1)}${"y".repeat(alone + more)}${word.slice(at >> 1)}]`;
              assert.equal(lcsLength(first, second), length, `${alone} and ${more} at ${at} of ${length}`);
              assert.equal(
                lcsLength(second, first),
                length,
                `${alone} and ${more} at ${at} of ${length}, turned round`,
              );
            }
          }
        }
      }
    });

    test("33 to 64 units against a text of any length, with and without a start and an end in common", async () => {
      const { lcsLength, ratio } = await load(way);
      const { text, edit } = seeded(68);
      for (const alphabet of [ALPHABETS.latin, ALPHABETS.mixed, ALPHABETS.two]) {
        for (const n of [33, 34, 40, 48, 62, 63, 64, 65]) {
          for (const m of [n, n + 1, 90, 200, 999, 1000, 1001]) {
            const first = text(n, alphabet);
            const second = m === n ? edit(first, 9, alphabet) : text(m, alphabet);
            const common = right(first, second);
            assert.equal(lcsLength(first, second), common, `${first} / ${second}`);
            assert.equal(
              lcsLength(`ab${first}cd`, `ab${second}cd`),
              right(`ab${first}cd`, `ab${second}cd`),
              `${first} / ${second}`,
            );
            assert.ok(Math.abs(ratio(second, first) - (200 * common) / (first.length + second.length)) < 1e-9);
          }
        }
      }
    });

    test("texts over 65,536 units, and short ones after them", async () => {
      const { lcsLength } = await load(way);
      const { text } = seeded(63);
      const long = text(70_000, ALPHABETS.four);
      for (const n of [40, 200]) {
        const short = text(n, ALPHABETS.four);
        assert.equal(lcsLength(short, long), right(short, long));
        assert.equal(lcsLength(short, long.slice(0, 300)), right(short, long.slice(0, 300)));
      }
      // Every second letter of one is in the other.
      assert.equal(lcsLength("ab".repeat(33_000), "ac".repeat(33_000)), 33_000);
      assert.equal(lcsLength(`x${"ab".repeat(40)}`, `y${"ac".repeat(33_000)}`), 40);
    });

    test("it shares its table with the distance, and neither spoils the other's answers", async () => {
      const { distance, lcsLength, tokenSortRatio, wasmRoom } = await load(way);
      const { text } = seeded(64);
      for (let round = 0; round < 40; round++) {
        const first = text(70 + round * 7, ALPHABETS.mixed);
        const second = text(90 + round * 5, ALPHABETS.mixed);
        assert.equal(lcsLength(first, second), right(first, second));
        assert.equal(distance(first, second), reference(first, second));
        assert.equal(tokenSortRatio(first, second).toFixed(9), slowTokenSort(first, second).toFixed(9));
      }
      const room = wasmRoom(1);
      assert.equal(room === null, way !== "with WebAssembly");
      assert.ok(room === null || room.places.every((bits) => bits === 0));
    });

    test("a stretch from the middle of each text", async () => {
      const { commonLong, ONCE, wasmRoom } = await load(way);
      const { text } = seeded(65);
      const first = text(500, "abcdef");
      const second = text(500, "abcdef");
      for (const [aFrom, n, bFrom, m] of [
        [0, 1, 0, 1],
        [3, 128, 7, 129],
        [10, 300, 0, 500],
        [499, 1, 400, 100],
      ]) {
        const room = wasmRoom(ONCE + m);
        if (room === null) continue;
        const common = right(first.slice(aFrom, aFrom + n), second.slice(bFrom, bFrom + m));
        assert.equal(commonLong(room, unitsOf(first), aFrom, n, unitsOf(second), bFrom, m), common);
        // With fewer units allowed to be without a partner, the answer is the same or there is none.
        for (const most of [n - common, n - common - 1])
          assert.ok(
            [common, -1].includes(commonLong(room, unitsOf(first), aFrom, n, unitsOf(second), bFrom, m, most)) ||
              most < 0,
          );
      }
    });
  });
}
