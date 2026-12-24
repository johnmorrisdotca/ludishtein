// Words and texts made from a fixed seed, the typing mistakes in them, and a task of pairs with its right answers.
import * as plain from "./plain.mjs";

export const SEED = 20261223;
export const LETTERS = "abcdefghijklmnopqrstuvwxyz";
export const TYPED = 22000;

// The answers to this many search words are checked for every package, however slow it is. On a list so long that a package
// which compares with every word takes a tenth of a second for each, fewer are, the same ones for everyone.
export const CHECKED = 100;
const checkedOn = (size) => (size > 200000 ? 30 : CHECKED);

// What people who type Japanese get wrong most: the marks of a voiced sound, a small letter for a large one, and a small っ or
// a long ー too many or too few.
const VOICED = [..."かがきぎくぐけげこごさざしじすずせぜそぞただちぢつづてでとどはばひびふぶへべほぼ"];
const SMALL = [..."やゃゆゅよょつっ"];
const partner = (letter) => {
  const list = VOICED.includes(letter) ? VOICED : SMALL;
  const at = list.indexOf(letter);
  return at < 0 ? undefined : list[at ^ 1];
};

/** Random words and typing mistakes. `letters` gives a letter to type by mistake, `kana` adds the mistakes of Japanese typing. */
export function seeded(seed, { letters = LETTERS, kana = false } = {}) {
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const pick = (from) => from[Math.floor(next() * from.length)];
  const mistypeKana = (text) => {
    const at = Math.floor(next() * text.length);
    if (partner(text[at])) return text.slice(0, at) + partner(text[at]) + text.slice(at + 1);
    if (text[at] === "っ" || text[at] === "ー") return text.slice(0, at) + text.slice(at + 1);
    return text.slice(0, at + 1) + (next() < 0.5 ? "ー" : "っ") + text.slice(at + 1);
  };
  const mistype = (text, edits) => {
    let out = text;
    for (let i = 0; i < edits; i++) {
      if (kana && next() < 0.5) {
        out = mistypeKana(out);
        continue;
      }
      const at = Math.floor(next() * (out.length + 1));
      const how = next();
      if (how < 0.3 && out.length > 2) out = out.slice(0, at) + out.slice(at + 1);
      else if (how < 0.6) out = out.slice(0, at) + pick(letters) + out.slice(at);
      else if (how < 0.85) out = out.slice(0, at) + pick(letters) + out.slice(at + 1);
      else if (at > 0 && at < out.length) out = out.slice(0, at - 1) + out[at] + out[at - 1] + out.slice(at + 1);
    }
    return out;
  };
  // Syllables, so letters repeat and neighbours share starts and ends, as real words do.
  const starts = [
    "b",
    "c",
    "d",
    "f",
    "g",
    "h",
    "k",
    "l",
    "m",
    "n",
    "p",
    "r",
    "s",
    "t",
    "v",
    "st",
    "tr",
    "ch",
    "sh",
    "pl",
  ];
  const vowels = ["a", "e", "i", "o", "u", "ai", "ou", "ea"];
  const word = (syllables) => {
    let out = "";
    for (let i = 0; i < syllables; i++) out += pick(starts) + pick(vowels);
    return next() < 0.3 ? out + pick(starts) : out;
  };
  const name = () => `${word(1 + Math.floor(next() * 3))} ${word(2 + Math.floor(next() * 2))}`;
  return { next, pick, mistype, word, name };
}

// The distances of the closest `count` words to each typed one, or as many as there are within the limit.
export function nearestTo(typed, words, count, measure, limit = Number.POSITIVE_INFINITY) {
  return typed.slice(0, checkedOn(words.length)).map((one) => {
    const tally = [];
    for (const word of words) {
      if (Math.abs(word.length - one.length) > limit) continue;
      // A swap is two plain edits, so what is over twice the limit in those is over it in any of these measures.
      if (measure !== plain.levenshtein && plain.levenshtein(one, word) > limit * 2) continue;
      const edits = measure(one, word);
      if (edits <= limit) tally[edits] = (tally[edits] ?? 0) + 1;
    }
    const nearest = [];
    for (let edits = 0; edits < tally.length; edits++) {
      for (let i = 0; i < (tally[edits] ?? 0) && nearest.length < count; i++) nearest.push(edits);
    }
    return nearest;
  });
}
export const first = (nearest) => nearest.map(([closest = -1]) => closest);
export const inside = (nearest, limit = Number.POSITIVE_INFINITY) =>
  nearest.map((all) => all.filter((far) => far <= limit));

export function once(make) {
  const kept = new Map();
  return (key) => {
    if (!kept.has(key)) kept.set(key, make(key));
    return kept.get(key);
  };
}

export const edits = (limit) =>
  limit === undefined ? "at any distance" : `within ${limit} edit${limit === 1 ? "" : "s"}`;
export const number = (value) => value.toLocaleString("en");

// ---- Two texts ----

// How many different pairs there are in every test of two texts. With 20 or 40 of them the processor learns the way through each,
// and some methods look up to a third faster than they are on texts they have not seen.
export const PAIRS = 1000;

// RapidFuzz on every core is measured where it has a whole list or a whole batch to work through, and not on single pairs.

export const pairsOf = (measure, pairs) => ({
  does: "pairs",
  measure,
  calls: pairs.length,
  pairs,
  wants: pairs.map(([one, other]) => plain[measure](one, other)),
});
