// Writes test cases with the results of the TypeScript version. tests/typescript.rs checks that the Rust version
// returns the same.
//   node rust/tests/vectors.mjs            writes rust/tests/vectors.txt
//   node rust/tests/vectors.mjs 20 <file>  twenty times as many, somewhere else
import { writeFileSync } from "node:fs";
import process from "node:process";
import { fileURLToPath } from "node:url";
import * as lib from "../../dist/index.js";

const { closest, distance, matcher, nearDuplicates, ranker, sortWords, osaDistance } = lib;

const rounds = Number(process.argv[2] ?? 1);
const file = process.argv[3] ?? fileURLToPath(new URL("vectors.txt", import.meta.url));

let state = 20261224;
const next = () => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 4294967296;
};
const below = (n) => Math.floor(next() * n);
const pick = (from) => from[below(from.length)];

const ALPHABETS = {
  tiny: [..."abc"],
  latin: [..."abcdefghijklmnopqrstuvwxyz"],
  french: [..."aàâbcçdeéèêëfiîïlmnoôrstuùûü'- "],
  japanese: [..."あいうえおかがきぎくぐアイウエオ東京都大阪府山川田中村"],
  emoji: ["a", "b", "😀", "😃", "👍", "🎌", "é", "漢", "𠮷"],
};

// Rust has no text with half a letter in it, so a pair of units is never cut in two.
const text = (alphabet, low, high) => {
  const length = low + below(high - low + 1);
  let out = "";
  while (out.length < length) out += pick(alphabet);
  return out;
};

const mistype = (word, edits, alphabet) => {
  const out = [...word];
  for (let i = 0; i < edits; i++) {
    const at = below(out.length + 1);
    const how = next();
    if (how < 0.25) out.splice(at, 1);
    else if (how < 0.5) out.splice(at, 0, pick(alphabet));
    else if (how < 0.7) out.splice(at, 1, pick(alphabet));
    else if (at > 0 && at < out.length) [out[at - 1], out[at]] = [out[at], out[at - 1]];
  }
  return out.join("");
};

// The last three are not white space. A tab and a line end are, but they separate the fields and lines of the file.
const SPACES = [" ", "  ", " \u3000", "\u00a0", "\u0085", "\v", "\f", "\r", "\u001c", "\u001f", "\u1680", "\u2003", "\u2028", "\u202f", "\u205f", "\ufeff", "\u200b", "\u180e"];

const SIMILARITIES = ["similarity", "jaro", "jaroWinkler"];
const RATIOS = ["ratio", "quickRatio", "partialRatio", "tokenSortRatio", "tokenSetRatio", "tokenRatio", "partialTokenSortRatio", "partialTokenSetRatio", "partialTokenRatio", "weightedRatio"];
const MEASURES = ["damerauDistance", "indelDistance", "lcsLength", "hammingDistance", ...SIMILARITIES];

// One to a few words, some of them the same, now and then with odd white space between or around them.
const phrase = (alphabet, words, most) => {
  const chosen = Array.from({ length: 1 + below(words) }, () => text(alphabet, 1, most));
  if (chosen.length > 1 && next() < 0.15) chosen[0] = pick(chosen);
  const odd = next() < 0.15;
  return (odd ? pick(SPACES) : "") + chosen.join(odd ? pick(SPACES) : " ") + (next() < 0.05 ? " " : "");
};

// Words in another order, one more or one fewer, and edits.
const rephrase = (from, alphabet) => {
  const words = from.split(" ");
  const how = next();
  if (how < 0.3) words.sort(() => next() - 0.5);
  else if (how < 0.5) words.splice(below(words.length + 1), 0, text(alphabet, 1, 8));
  else if (how < 0.7 && words.length > 1) words.splice(below(words.length), 1);
  return mistype(words.join(" "), below(4), alphabet);
};

const lines = [];
const line = (...fields) => lines.push(fields.join("\t"));
const limit = (max) => max ?? "any";

const SHAPES = [
  ["tiny", 60, 1, 8],
  ["latin", 60, 0, 12],
  ["japanese", 60, 0, 6],
  ["emoji", 60, 1, 8],
  ["tiny", 500, 3, 9],
  ["latin", 700, 5, 9],
  ["french", 700, 4, 10],
  ["japanese", 700, 4, 9],
  ["emoji", 400, 6, 9],
  ["latin", 60, 29, 35],
  ["tiny", 80, 61, 67],
  ["french", 60, 62, 66],
  ["japanese", 40, 126, 131],
];

for (let round = 0; round < rounds; round++) {
  for (const [name, size, low, high] of SHAPES) {
    const alphabet = ALPHABETS[name];
    const words = [];
    while (words.length < size) words.push(words.length > 3 && next() < 0.35 ? mistype(pick(words), below(4), alphabet) : text(alphabet, low, high));
    if (size === 60) words[7] = words[31] = "";
    line("L", ...words);
    for (const swaps of [false, true]) {
      const lookup = matcher(words, { swaps });
      for (let i = 0; i < 24; i++) {
        // Now and then a word from another alphabet, such as Japanese typed at a list that has none.
        const other = pick([alphabet, alphabet, alphabet, ALPHABETS.french, ALPHABETS.emoji]);
        const typed = i % 8 === 0 ? pick(words) : i % 8 === 1 ? text(other, 0, high + 4) : mistype(pick(words), 1 + below(4), other);
        for (const max of [0, 1, 2, 3, undefined]) {
          const found = lookup(typed, max);
          const plain = closest(typed, words, max, { swaps });
          if (found?.index !== plain?.index || found?.distance !== plain?.distance) throw new Error("closest and matcher differ");
          line("Q", +swaps, limit(max), typed, found ? `${found.index} ${found.distance}` : "none");
        }
        if (i % 4 === 0) {
          const max = pick([0, 1, 2, 3, 6, undefined]);
          const count = pick([1, 2, 5, 20]);
          const found = lookup.search(typed, count, max);
          line("S", +swaps, count, limit(max), typed, found.map((one) => `${one.index} ${one.distance}`).join(","));
          const all = lookup.search(typed, Number.POSITIVE_INFINITY, below(3));
          line("S", +swaps, "all", all.length === 0 ? 0 : all.at(-1).distance, typed, all.map((one) => `${one.index} ${one.distance}`).join(","));
        }
      }
      for (const max of [0, 1, 2, 3, 7]) {
        const pairs = nearDuplicates(words, max, { swaps });
        if (pairs.length > 1500) continue;
        line("D", +swaps, max, pairs.map((pair) => `${pair.first} ${pair.second} ${pair.distance}`).join(","));
      }
    }
  }

  for (const alphabet of Object.values(ALPHABETS)) {
    for (const length of [0, 1, 2, 3, 7, 8, 9, 15, 16, 17, 31, 32, 33, 63, 64, 65, 127, 128, 129, 300, 700]) {
      for (let i = 0; i < (length < 300 ? 6 : 2); i++) {
        const first = text(alphabet, length, length);
        const second = i % 3 === 0 ? text(alphabet, 0, length + 20) : mistype(first, 1 + below(1 + (length >> (i % 3 === 1 ? 4 : 1))), alphabet);
        line("P", first, second, distance(first, second), osaDistance(first, second));
      }
    }
  }

  for (const [alphabetName, alphabet] of Object.entries(ALPHABETS)) {
    const compare = (first, second) => {
      line("M", first, second, ...MEASURES.map((name) => lib[name](first, second)), lib.jaroWinkler(first, second, 0.25));
      const { within, start, end } = lib.partialMatch(first, second);
      line("R", first, second, ...RATIOS.map((name) => lib[name](first, second)), `${within} ${start} ${end}`);
      if (first.length > 300 && alphabetName !== "tiny") return;
      const edits = lib.editOperations(first, second);
      if (lib.applyEdits(edits, first, second) !== second) throw new Error("the edits do not give the second string");
      const blocks = lib.editBlocks(first, second);
      line("E", first, second, edits.map((edit) => `${edit.kind} ${edit.fromIndex} ${edit.toIndex}`).join(","), blocks.map((block) => `${block.kind} ${block.fromStart} ${block.fromEnd} ${block.toStart} ${block.toEnd}`).join(","));
    };
    for (const length of [0, 1, 2, 3, 7, 8, 9, 16, 17, 32, 33, 63, 64, 65, 128, 129, 400]) {
      for (let i = 0; i < (length < 100 ? 4 : 2); i++) {
        const first = text(alphabet, length, length);
        const second = i % 2 === 1 ? text(alphabet, 0, length * 2 + 3) : mistype(first, 1 + below(2 + (length >> 3)), alphabet);
        if (i < 2) compare(first, second);
        else compare(second, first);
      }
    }
    for (let i = 0; i < 60; i++) {
      const first = phrase(alphabet, 1 + (i % 6), 9);
      compare(first, i % 4 === 0 ? phrase(alphabet, 1 + below(9), 9) : rephrase(first, alphabet));
    }

    for (const [size, words, most] of [[90, 1, 9], [160, 3, 9], [60, 5, 7], [20, 16, 9]]) {
      const list = [];
      while (list.length < size) list.push(list.length > 3 && next() < 0.4 ? rephrase(pick(list), alphabet) : phrase(alphabet, words, most));
      if (size === 90) list[5] = list[50] = "";
      if (size === 60) list[9] = pick(SPACES);
      line("L", ...list);
      for (const name of [...SIMILARITIES, ...RATIOS]) {
        const lookup = ranker(list, { score: lib[name] });
        const highest = SIMILARITIES.includes(name) ? 1 : 100;
        for (let i = 0; i < 6; i++) {
          const other = pick([alphabet, alphabet, alphabet, ALPHABETS.french, ALPHABETS.emoji]);
          const typed = i === 0 ? pick(list) : i === 1 ? phrase(other, words, most) : rephrase(pick(list), other);
          const count = pick([1, 1, 2, 5, size]);
          const minimum = pick([undefined, undefined, highest * 0.5, highest * 0.8, highest * 0.95, highest]);
          const found = lookup.search(typed, count, minimum);
          const best = lookup(typed, minimum);
          if (found[0]?.index !== best?.index || found[0]?.score !== best?.score) throw new Error("the best and the search differ");
          line("K", name, count, limit(minimum), typed, found.map((one) => `${one.index} ${one.score}`).join(","));
        }
      }
    }
  }

  for (let i = 0; i < 40; i++) {
    const words = Array.from({ length: below(5) }, () => text(pick(Object.values(ALPHABETS)), 0, 4));
    const messy = words.map((word) => word + pick(SPACES)).join("");
    line("W", messy, sortWords(messy));
  }
}

writeFileSync(file, `${lines.join("\n")}\n`);
const kinds = {};
for (const one of lines) kinds[one[0]] = (kinds[one[0]] ?? 0) + 1;
console.log(file, kinds);
