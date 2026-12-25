import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { type Split, type SplitOptions, splitter } from "../src/index.js";
import { ALPHABETS, reference, referenceSwaps, seeded } from "./slow.js";

// The price model, written out again: a word costs the logarithm of how rare it is and 8 for each edit, and a run of
// letters that no word explains costs 8 and 9 for each letter.
function model(words: readonly string[], options: SplitOptions) {
  const { counts = words.map(() => 1), maxDistance = 1, swaps, normalize = (word: string) => word } = options;
  const total = counts.reduce((sum, count) => sum + count, words.length + 1);
  const priceOf = (index: number) => Math.log(total / (counts[index] + 1));
  const measure = swaps ? referenceSwaps : reference;
  function closestTo(piece: string) {
    const most = piece.length < 2 ? 0 : piece.length < 4 ? Math.min(1, maxDistance) : Math.floor(maxDistance);
    let best: { index: number; distance: number } | undefined;
    for (let index = 0; index < words.length; index++) {
      const distance = measure(normalize(piece), normalize(words[index]));
      if (distance > most) continue;
      if (!best || distance < best.distance || (distance === best.distance && counts[index] > counts[best.index]))
        best = { index, distance };
    }
    return best;
  }
  // The price of the cheapest cut of a part without spaces, by trying every start of every last word.
  function cheapest(part: string): number {
    const between = (at: number) => !(at > 0 && at < part.length && /[\ud800-\udbff]/.test(part[at - 1]));
    const known = [0];
    const unknown = [Number.POSITIVE_INFINITY];
    const price = (at: number) => Math.min(known[at], unknown[at]);
    for (let end = 1; end <= part.length; end++) {
      known[end] = unknown[end] = Number.POSITIVE_INFINITY;
      if (!between(end)) continue;
      for (let start = 0; start < end; start++) {
        if (!between(start)) continue;
        const letters = 9 * (end - start);
        unknown[end] = Math.min(unknown[end], known[start] + 8 + letters, unknown[start] + letters);
        const match = closestTo(part.slice(start, end));
        if (match) known[end] = Math.min(known[end], price(start) + priceOf(match.index) + 8 * match.distance);
      }
    }
    return price(part.length);
  }
  return { priceOf, closestTo, cheapest };
}

// Every part is where it says, is the closest word of what was typed there, and the whole costs the least there is.
function check(text: string, words: readonly string[], options: SplitOptions, got: Split) {
  const { priceOf, closestTo, cheapest } = model(words, options);
  const about = JSON.stringify([text, words, options, got]);
  let rest = got.words;
  for (const { 0: part, index: from } of text.matchAll(/\S+/g)) {
    const mine = rest.filter((word) => word.start >= from && word.end <= from + part.length);
    rest = rest.slice(mine.length);
    let at = from;
    let price = 0;
    let after = false;
    for (const word of mine) {
      assert.equal(word.start, at, about);
      at = word.end;
      const piece = text.slice(word.start, word.end);
      if (word.index === -1) {
        assert.ok(!after, `two runs side by side: ${about}`);
        assert.equal(word.word, piece, about);
        assert.equal(word.distance, 0, about);
        price += 8 + 9 * piece.length;
      } else {
        const match = closestTo(piece);
        assert.deepEqual({ index: word.index, distance: word.distance }, match, about);
        assert.equal(word.word, words[word.index], about);
        price += priceOf(word.index) + 8 * word.distance;
      }
      after = word.index === -1;
    }
    assert.equal(at, from + part.length, about);
    assert.ok(Math.abs(price - cheapest(part)) < 1e-9, `${price}, not ${cheapest(part)}: ${about}`);
  }
  assert.equal(rest.length, 0, about);
  assert.equal(got.text, got.words.map((word) => word.word).join(" "), about);
  assert.equal(
    got.distance,
    got.words.reduce((sum, word) => sum + word.distance, 0),
    about,
  );
}

describe("splitter", () => {
  test("gives a cut that costs the least of all cuts, for a thousand and more texts", () => {
    const { next, text, edit } = seeded(21);
    const pick = <T>(from: readonly T[]): T => from[Math.floor(next() * from.length)];
    let texts = 0;
    for (let list = 0; list < 120; list++) {
      const letters = pick(Object.values(ALPHABETS));
      const words = Array.from({ length: Math.floor(next() * 25) }, () => text(Math.floor(next() * 8), letters));
      const options: SplitOptions = {
        counts: next() < 0.6 ? words.map(() => pick([0, 1, 5, 100, 100000])) : undefined,
        maxDistance: pick([undefined, 0, 1, 2, 3, 1.5]),
        swaps: next() < 0.3,
        normalize: next() < 0.2 ? (word) => word.replaceAll("é", "e").replaceAll("b", "a") : undefined,
      };
      const split = splitter(words, options);
      for (let round = 0; round < 12; round++) {
        let typed = "";
        const pieces = Math.floor(next() * 6);
        for (let i = 0; i < pieces; i++) {
          typed += words.length && next() < 0.8 ? pick(words) : text(Math.floor(next() * 5), letters);
          if (next() < 0.1) typed += " ";
        }
        if (next() < 0.6) typed = edit(typed, Math.floor(next() * 4), letters);
        check(typed, words, options, split(typed));
        texts++;
      }
    }
    assert.ok(texts >= 1000);
  });

  test("splits words written without spaces, with mistakes", () => {
    const words = ["the", "quick", "brown", "fox"];
    assert.equal(splitter(words)("thequickbrownfox").text, "the quick brown fox");
    assert.equal(splitter(words)("thequikbrwnfox").distance, 2);
    assert.deepEqual(splitter(words, { maxDistance: 0 })("thezzzfox").words, [
      { word: "the", index: 0, distance: 0, start: 0, end: 3 },
      { word: "zzz", index: -1, distance: 0, start: 3, end: 6 },
      { word: "fox", index: 3, distance: 0, start: 6, end: 9 },
    ]);
  });

  test("keeps the spaces that are there, and gives nothing for no text", () => {
    const split = splitter(["ice", "cream", "icecream"]);
    assert.equal(split("icecream").text, "icecream");
    assert.equal(split(" ice  cream ").text, "ice cream");
    assert.deepEqual(split("  "), { text: "", distance: 0, words: [] });
  });

  test("does not cut a character in two", () => {
    assert.deepEqual(
      splitter(["ab"])("😀ab😀").words.map((word) => word.word),
      ["😀", "ab", "😀"],
    );
  });

  test("does not see later changes to the list or the counts", () => {
    const words = ["cat", "car"];
    const counts = [1, 9];
    const split = splitter(words, { counts });
    words[1] = "dog";
    counts[1] = 0;
    assert.equal(split("cax").text, "car");
  });

  test("throws for arguments of the wrong kind", () => {
    const text = 5 as unknown as string;
    assert.throws(() => splitter(["a"])(text), { name: "TypeError", message: "the text must be a string" });
    assert.throws(() => splitter("a" as unknown as string[]), TypeError);
    assert.throws(() => splitter(["a"], { maxDistance: -1 }), RangeError);
    assert.throws(() => splitter(["a", "b"], { counts: [Number.POSITIVE_INFINITY, 1] }), RangeError);
    assert.throws(() => splitter(["a", "b"], { counts: [1e308, 1e308] }), RangeError);
    assert.throws(() => splitter(["a"], { maxDistance: "1" as unknown as number }), TypeError);
    assert.throws(() => splitter(["a"], { counts: [] }), TypeError);
  });
});
