// Writes test cases with the results of the TypeScript version, which the tests here compare with those of the C++
// version.
//   node native/test/vectors.mjs vectors.txt
import { writeFileSync } from "node:fs";
import process from "node:process";
import * as lm from "../../dist/index.js";

const { closest, distance, matcher, nearDuplicates, osaDistance } = lm;

let state = 20261223;
const next = () => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 4294967296;
};
const below = (n) => Math.floor(next() * n);
const pick = (from) => from[below(from.length)];

const ALPHABETS = {
  tiny: [..."abc"],
  latin: [..."abcdefghijklmnopqrstuvwxyz"],
  mixed: [..."abcdeABCDE 0123-é"],
  japanese: [..."あいうえおかきくけこアイウエオ東京都大阪府山川田中"],
  words: [..."abc   \u3000", "ab", "de", "of ", " the "],
  emoji: ["a", "b", "😀", "😃", "👍", "🎌", "é", "漢", "𠮷"],
};

// Lengths are in code units, so a character outside the first 65,536 can be cut in half. That is wanted too.
const text = (alphabet, low, high) => {
  const length = low + below(high - low + 1);
  let out = "";
  while (out.length < length) out += pick(alphabet);
  return out.slice(0, length);
};

const mistype = (word, edits, alphabet) => {
  let out = word;
  for (let i = 0; i < edits; i++) {
    const at = below(out.length + 1);
    const how = next();
    if (how < 0.25 && out.length > 0) out = out.slice(0, at) + out.slice(at + 1);
    else if (how < 0.5) out = out.slice(0, at) + text(alphabet, 1, 1) + out.slice(at);
    else if (how < 0.7) out = out.slice(0, at) + text(alphabet, 1, 1) + out.slice(at + 1);
    else if (at > 0 && at < out.length) out = out.slice(0, at - 1) + out[at] + out[at - 1] + out.slice(at + 1);
  }
  return out;
};

const hex = (word) =>
  word === ""
    ? "-"
    : Array.from({ length: word.length }, (_, i) => word.charCodeAt(i).toString(16).padStart(4, "0")).join("");
const limit = (value) => (value === undefined ? -1 : value);
const lines = [];

const listOf = (size, alphabet, low, high, copies) => {
  const words = [];
  while (words.length < size) {
    if (words.length > 3 && next() < copies) words.push(mistype(pick(words), below(4), alphabet));
    else words.push(text(alphabet, low, high));
  }
  return words;
};

const SHAPES = [];
for (const name of Object.keys(ALPHABETS)) {
  SHAPES.push([name, 60, 1, 8, 0.3], [name, 300, 0, 12, 0.3], [name, 1200, 6, 9, 0.4]);
}
SHAPES.push(
  ["latin", 5000, 1, 14, 0.2],
  ["tiny", 5000, 4, 12, 0.2],
  ["latin", 5000, 6, 10, 0.2],
  ["japanese", 3000, 2, 8, 0.3],
  ["latin", 1000, 1, 80, 0.3],
  ["tiny", 600, 55, 80, 0.5],
  ["japanese", 600, 30, 80, 0.5],
  ["emoji", 600, 60, 70, 0.5],
  ["latin", 200, 63, 66, 0.6],
);

for (const [name, size, low, high, copies] of SHAPES) {
  const alphabet = ALPHABETS[name];
  const words = listOf(size, alphabet, low, high, copies);
  if (size === 60) words[7] = words[31] = "";
  lines.push(`L ${words.length}`, ...words.map(hex));
  for (const swaps of [false, true]) {
    const lookup = matcher(words, { swaps });
    for (let i = 0; i < 90; i++) {
      const how = next();
      const query =
        how < 0.1
          ? pick(words)
          : how < 0.2
            ? text(alphabet, 0, high + 4)
            : mistype(pick(words), 1 + below(4), alphabet);
      for (const max of [0, 1, 2, 3, undefined]) {
        const found = lookup(query, max);
        const plain = i % 9 === 0 ? closest(query, words, max, { swaps }) : found;
        if (found?.index !== plain?.index || found?.distance !== plain?.distance)
          throw new Error("closest and matcher differ");
        lines.push(
          `Q ${+swaps} ${limit(max)} ${hex(query)} ${found ? found.index : -1} ${found ? found.distance : -1}`,
        );
      }
      if (i % 4 === 0) {
        const count = pick([1, 2, 5, 40, Number.POSITIVE_INFINITY]);
        const max = count === Number.POSITIVE_INFINITY ? below(3) : pick([0, 1, 2, 3, 6, undefined]);
        const found = lookup.search(query, count, max);
        lines.push(
          `S ${+swaps} ${count === Number.POSITIVE_INFINITY ? -1 : count} ${limit(max)} ${hex(query)} ${found.length} ${found.map((one) => `${one.index} ${one.distance}`).join(" ")}`,
        );
      }
    }
    for (const max of size <= 300 ? [0, 1, 2, 3, 7] : size <= 1200 ? [1, 2, 3] : [1, 2]) {
      const pairs = nearDuplicates(words, max, { swaps });
      // A list of very similar words has millions of pairs, which would only make the file large.
      if (pairs.length > 20000) continue;
      lines.push(
        `D ${+swaps} ${max} ${pairs.length} ${pairs.map((pair) => `${pair.first} ${pair.second} ${pair.distance}`).join(" ")}`,
      );
    }
  }
}

for (const alphabet of Object.values(ALPHABETS)) {
  for (const length of [0, 1, 2, 3, 8, 31, 32, 33, 63, 64, 65, 80, 127, 128, 129, 256, 700, 1500]) {
    for (let i = 0; i < 24; i++) {
      const first = text(alphabet, length, length);
      const second =
        i % 3 === 0
          ? text(alphabet, 0, length + 20)
          : mistype(first, 1 + below(1 + (length >> (i % 3 === 1 ? 4 : 1))), alphabet);
      lines.push(`P ${hex(first)} ${hex(second)} ${distance(first, second)} ${osaDistance(first, second)}`);
    }
  }
}

// In the order of `Kind`, from damerau_distance on.
const MEASURES = [
  lm.damerauDistance,
  lm.indelDistance,
  lm.lcsLength,
  lm.hammingDistance,
  lm.similarity,
  lm.jaro,
  lm.jaroWinkler,
  lm.ratio,
  lm.quickRatio,
  lm.partialRatio,
  lm.tokenSortRatio,
  lm.tokenSetRatio,
  lm.tokenRatio,
  lm.partialTokenSortRatio,
  lm.partialTokenSetRatio,
  lm.partialTokenRatio,
  lm.weightedRatio,
];
const CHANGES = { equal: 0, replace: 1, insert: 2, delete: 3 };
for (const alphabet of Object.values(ALPHABETS)) {
  for (const length of [0, 1, 2, 3, 5, 8, 13, 21, 31, 32, 33, 50, 63, 64, 65, 80, 128, 129, 300]) {
    for (let i = 0; i < 30; i++) {
      const first = text(alphabet, length, length);
      const way = i % 5;
      const second =
        way === 0
          ? text(alphabet, 0, length * 3 + 5)
          : way === 1
            ? text(alphabet, 0, length) + mistype(first, 1 + below(3), alphabet) + text(alphabet, 0, length)
            : way === 2
              ? first.split(" ").reverse().join(" ")
              : way === 3
                ? text(alphabet, length, length)
                : mistype(first, 1 + below(1 + (length >> 2)), alphabet);
      const part = lm.partialMatch(first, second);
      lines.push(
        `M ${hex(first)} ${hex(second)} ${MEASURES.map((measure) => measure(first, second)).join(" ")} ${part.score} ${{ first: 1, second: 2 }[part.within]} ${part.start} ${part.end}`,
      );
      lines.push(`W ${hex(first)} ${hex(lm.sortWords(first))}`);
      const edits = lm.editOperations(first, second);
      lines.push(
        `E ${hex(first)} ${hex(second)} ${edits.length} ${edits.map(({ kind, fromIndex, toIndex }) => `${CHANGES[kind]} ${fromIndex} ${toIndex}`).join(" ")}`,
      );
    }
  }
}

const SCORERS = MEASURES.slice(4);
for (const [name, size, low, high] of [
  ["words", 150, 0, 14],
  ["words", 400, 5, 60],
  ["latin", 300, 3, 9],
  ["mixed", 300, 10, 70],
  ["japanese", 200, 1, 8],
  ["words", 3, 1, 5],
]) {
  const alphabet = ALPHABETS[name];
  const words = listOf(size, alphabet, low, high, 0.3);
  lines.push(`L ${words.length}`, ...words.map(hex));
  for (let which = 0; which < SCORERS.length; which++) {
    const rank = lm.ranker(words, { score: SCORERS[which] });
    for (let i = 0; i < 12; i++) {
      const query =
        i < 3
          ? text(alphabet, 0, high + 4)
          : i < 5
            ? pick(words).split(" ").reverse().join(" ")
            : i < 7
              ? `${pick(words)} ${pick(words)}`
              : mistype(pick(words), 1 + below(4), alphabet);
      const count = pick([1, 2, 5, 1000]);
      const minimum = which < 3 ? pick([-1, 0.5, 0.8]) : pick([-1, 30, 60, 90]);
      const found = rank.search(query, count, minimum);
      lines.push(
        `R ${which} ${count} ${minimum} ${hex(query)} ${found.length} ${found.map((one) => `${one.index} ${one.score}`).join(" ")}`,
      );
    }
  }
}

const wrong = lines.find((line) => /undefined|NaN/.test(line));
if (wrong !== undefined) throw new Error(`a result is missing: ${wrong.slice(0, 200)}`);
writeFileSync(process.argv[2] ?? "vectors.txt", `${lines.join("\n")}\n`);
const kinds = {};
for (const line of lines) if (/^[LQSDPMER] /.test(line)) kinds[line[0]] = (kinds[line[0]] ?? 0) + 1;
console.log(kinds);
