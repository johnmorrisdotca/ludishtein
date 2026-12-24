// What the benchmarks ask. Everything here is the same every time.
import type { Texts } from "./tests.js";

type Pick = (below: number) => number;

function seeded(seed: number): Pick {
  let state = seed;
  return (below) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * below);
  };
}

function mistype(word: string, edits: number, letters: string[], pick: Pick): string {
  let out = word;
  for (let edit = 0; edit < edits; edit++) {
    const at = pick(out.length);
    const letter = letters[pick(letters.length)] as string;
    const how = pick(4);
    if (how === 0) out = out.slice(0, at) + letter + out.slice(at);
    else if (how === 1) out = out.slice(0, at) + letter + out.slice(at + 1);
    else if (how === 2 && out.length > 2) out = out.slice(0, at) + out.slice(at + 1);
    else out = out.slice(0, at) + (out[at + 1] ?? "") + out[at] + out.slice(at + 2);
  }
  return out;
}

/** Typing mistakes in words of the list, all different and none of them a word of the list. */
export function mistyped(words: readonly string[], count: number): string[] {
  const pick = seeded(20261223);
  const letters = [...new Set(words.join(""))];
  const known = new Set(words);
  const typed = new Set<string>();
  while (typed.size < count) {
    const word = words[pick(words.length)] as string;
    const out = mistype(word, word.length < 5 ? 1 : 1 + (typed.size % 2), letters, pick);
    if (!known.has(out)) typed.add(out);
  }
  return [...typed];
}

const STARTS = [
  "b",
  "c",
  "d",
  "f",
  "g",
  "h",
  "j",
  "k",
  "l",
  "m",
  "n",
  "p",
  "r",
  "s",
  "t",
  "v",
  "w",
  "z",
  "br",
  "ch",
  "cl",
  "cr",
  "dr",
  "fl",
  "gr",
  "pl",
  "pr",
  "sh",
  "sl",
  "st",
  "th",
  "tr",
];
const MIDDLES = ["a", "e", "i", "o", "u", "ai", "ea", "ee", "ie", "oo", "ou"];
const ENDS = ["", "", "", "n", "r", "s", "t", "l", "m", "ck", "nd", "ng", "st"];

/** Different words of one to four made-up syllables. */
export function madeUp(count: number): string[] {
  const pick = seeded(20261223 + count);
  const one = (from: string[]) => from[pick(from.length)] as string;
  const words = new Set<string>();
  while (words.size < count) {
    let word = "";
    for (let syllables = 1 + pick(4); syllables > 0; syllables--) word += one(STARTS) + one(MIDDLES) + one(ENDS);
    words.add(word);
  }
  return [...words];
}

/** Strings of 5 to 20 random small letters, as in RapidFuzz's own benchmark. */
export function randomStrings(count: number): string[] {
  const pick = seeded(18);
  return Array.from({ length: count }, () =>
    Array.from({ length: 5 + pick(16) }, () => String.fromCharCode(97 + pick(26))).join(""),
  );
}

const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"];

/** Pairs of texts. Of words, sentences and paragraphs, every second pair is a text and itself mistyped, and the others are two different ones. */
export function pairsOf(texts: Texts, words: readonly string[]): [string, string][] {
  const pick = seeded(20261224);
  const word = () => words[pick(words.length)] as string;
  const text = (length: number) => {
    let made = word();
    while (made.length < length) made += ` ${word()}`;
    return made.slice(0, length);
  };
  if (texts.of === "letters") {
    const random = () => Array.from({ length: texts.length }, () => LETTERS[pick(LETTERS.length)]).join("");
    return Array.from({ length: 500 }, () => [random(), random()]);
  }
  const letters = [...new Set(words.slice(0, 2000).join(""))];
  if (texts.of === "long") {
    return Array.from({ length: 20 }, () => {
      const first = text(texts.length);
      return [first, texts.apart === "far" ? text(texts.length) : mistype(first, texts.edits ?? 0, letters, pick)];
    });
  }
  const paragraphs = texts.of === "paragraphs";
  const make = texts.of === "sentences" ? () => text(20 + pick(76)) : paragraphs ? () => text(240 + pick(261)) : word;
  return Array.from({ length: paragraphs ? 50 : 1000 }, (_, at) => {
    const first = make();
    return [first, at % 2 === 0 ? mistype(first, 1 + pick(paragraphs ? 12 : 3), letters, pick) : make()];
  });
}
