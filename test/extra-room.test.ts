import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { describe, test } from "vitest";
import { firstBytes, secondBytes } from "../src/bytes.js";
import {
  bagDistance,
  commonSubstring,
  cosine,
  dice,
  gotoh,
  jaccard,
  mongeElkan,
  needlemanWunsch,
  ratcliffObershelp,
  sift4,
  smithWaterman,
} from "../src/extra.js";
import { partialRatio } from "../src/index.js";
import { seeded } from "./slow.js";
import { slowCosine, slowGroups, slowShared } from "./slow-extra.js";

// A buffer of more than 65,536 numbers is let go of after the call that made it (see room.ts).
const { text } = seeded(65_536);
const short = text(40, "abcdef ");
const long = text(70_000, "abcdef ");
const words = "ab cd ef ".repeat(24_000);
const MANY = `${Array.from({ length: 90 }, (_, i) => String.fromCharCode(33 + i)).join("")}京`;
const kanji = Array.from({ length: 70_000 }, (_, i) => String.fromCharCode(0x4e00 + ((i * 7919) % 20_000))).join("");
const costs = { match: 2, mismatch: -1, gap: -1 };

const CALLS: Record<string, () => unknown> = {
  "partialRatio of thousands of kinds of letter": () => partialRatio(kanji, `x${kanji}`),
  smithWaterman: () => smithWaterman(short, long),
  "smithWaterman with costs": () => smithWaterman(short, long, costs),
  needlemanWunsch: () => needlemanWunsch(short, long),
  "needlemanWunsch with costs": () => needlemanWunsch(short, long, costs),
  gotoh: () => gotoh(short, long),
  commonSubstring: () => commonSubstring(short, long),
  ratcliffObershelp: () => ratcliffObershelp(short, long),
  dice: () => dice(long, `${long}x`),
  "cosine in groups": () => cosine(long, `x${long}`, { size: 3 }),
  "jaccard in groups": () => jaccard(`${long}京`, long, { size: 2 }),
  bagDistance: () => bagDistance(`${long}x`, long),
  sift4: () => sift4(long, `x${long}`),
  mongeElkan: () => mongeElkan("ab xy", words, { symmetric: true }),
};

describe("room for long texts", () => {
  // First, while every buffer is still small: one that had already grown would hide what it keeps.
  test("nothing of it is kept", async () => {
    setFlagsFromString("--expose-gc");
    const collect = runInNewContext("gc") as () => void;
    const held = async () => {
      for (let i = 0; i < 4; i++) {
        collect();
        await wait(10);
      }
      return process.memoryUsage().arrayBuffers;
    };
    for (const [name, call] of Object.entries(CALLS)) {
      const before = await held();
      call();
      const kept = (await held()) - before;
      assert.ok(kept < 100_000, `${name} keeps ${kept} bytes`);
    }
  });

  test("every measure gives the same answer before and after it is gone", async () => {
    const answers = () => Object.values(CALLS).map((call) => call());
    const first = answers();
    assert.deepEqual(answers(), first);
    await null;
    assert.deepEqual([firstBytes.length, secondBytes.length], [1024, 1024]);
    assert.deepEqual(answers(), first);
  });

  test("groups are counted right when only some of it is gone, whatever the lengths before", async () => {
    for (const length of [100, 10_000, 17_500, 20_000, 200, 35_000, 17_000, 16_000]) {
      // Many letters, so that nearly every group is new and the far end of the room is used.
      const [first, second] = [text(length, MANY), text(length, MANY)];
      const groups = [slowGroups(first, { size: 3 }), slowGroups(second, { size: 3 })];
      // The slow way compares every pair of groups, so it is only asked about the short texts.
      if (length <= 200) {
        assert.equal(
          dice(first, second, { size: 3 }),
          (2 * slowShared(groups[0], groups[1])) / (groups[0].length + groups[1].length),
        );
        assert.ok(Math.abs(cosine(first, second, { size: 3 }) - slowCosine(groups[0], groups[1])) < 1e-12);
      }
      const times = (list: string[]) =>
        list.reduce((map, group) => map.set(group, (map.get(group) ?? 0) + 1), new Map<string, number>());
      const [a, b] = [times(groups[0]), times(groups[1])];
      const both = [...a].reduce((sum, [group, count]) => sum + Math.min(count, b.get(group) ?? 0), 0);
      assert.equal(bagDistance(first, second, { size: 3 }), groups[0].length - both, `${length}`);
      await null;
    }
  });
});
