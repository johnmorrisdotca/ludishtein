import type { EditOperation, PartialMatch, Ranked, Scorer } from "../src/index.js";
import { reference, seeded } from "./slow.js";

// Every measure by its definition, with whole tables and every part and word tried. None of it shares anything with the
// code under test, which is held to it.

/** The longest common subsequence, every cell of the table filled in. */
export function slowCommon(first: string, second: string): number {
  const columns = Uint16Array.from({ length: second.length }, (_, column) => second.charCodeAt(column));
  let above = new Uint16Array(second.length + 1);
  for (let line = 0; line < first.length; line++) {
    const unit = first.charCodeAt(line);
    const current = new Uint16Array(second.length + 1);
    for (let column = 0; column < columns.length; column++) {
      current[column + 1] = unit === columns[column] ? above[column] + 1 : Math.max(above[column + 1], current[column]);
    }
    above = current;
  }
  return above[second.length];
}

/** Only letters put in and taken out: a table of its own, not worked out from the subsequence. */
export function slowIndel(first: string, second: string): number {
  let above = Array.from({ length: second.length + 1 }, (_, column) => column);
  for (let line = 0; line < first.length; line++) {
    const current = [line + 1];
    for (let column = 0; column < second.length; column++) {
      current.push(
        first.charCodeAt(line) === second.charCodeAt(column)
          ? above[column]
          : Math.min(above[column + 1], current[column]) + 1,
      );
    }
    above = current;
  }
  return above[second.length];
}

/** Lowrance and Wagner's table: a swap may have letters put in and taken out between its two. */
export function slowDamerau(first: string, second: string): number {
  const table = Array.from({ length: first.length + 1 }, (_, line) =>
    Array.from({ length: second.length + 1 }, (_, column) => (line === 0 ? column : line)),
  );
  for (let line = 1; line <= first.length; line++) {
    for (let column = 1; column <= second.length; column++) {
      const same = first.charCodeAt(line - 1) === second.charCodeAt(column - 1);
      let edits = Math.min(
        table[line - 1][column] + 1,
        table[line][column - 1] + 1,
        table[line - 1][column - 1] + (same ? 0 : 1),
      );
      const up = first.slice(0, line - 1).lastIndexOf(second[column - 1]) + 1;
      const back = second.slice(0, column - 1).lastIndexOf(first[line - 1]) + 1;
      if (up > 0 && back > 0)
        edits = Math.min(edits, table[up - 1][back - 1] + (line - up - 1) + 1 + (column - back - 1));
      table[line][column] = edits;
    }
  }
  return table[first.length][second.length];
}

export function slowHamming(first: string, second: string): number {
  let places = 0;
  for (let place = 0; place < Math.max(first.length, second.length); place++)
    if (first[place] !== second[place]) places++;
  return places;
}

export const slowSimilarity = (first: string, second: string): number =>
  first === "" && second === "" ? 1 : 1 - reference(first, second) / Math.max(first.length, second.length);

/** Each letter of the first string takes the first free one like it that is near enough. */
export function slowJaro(first: string, second: string): number {
  if (first === second) return 1;
  const near = Math.max(0, Math.floor(Math.max(first.length, second.length) / 2) - 1);
  const [shorter, longer] = first.length <= second.length ? [first, second] : [second, first];
  const partnerOf: number[] = new Array(shorter.length).fill(-1);
  for (let place = 0; place < longer.length; place++) {
    const partner = partnerOf.findIndex(
      (taken, at) => taken === -1 && Math.abs(at - place) <= near && shorter[at] === longer[place],
    );
    if (partner !== -1) partnerOf[partner] = place;
  }
  const ofShorter = partnerOf.flatMap((partner, at) => (partner === -1 ? [] : [shorter[at]]));
  const ofLonger = partnerOf
    .filter((partner) => partner !== -1)
    .sort((one, other) => one - other)
    .map((place) => longer[place]);
  const pairs = ofShorter.length;
  if (pairs === 0) return 0;
  const moved = Math.floor(ofShorter.filter((letter, at) => letter !== ofLonger[at]).length / 2);
  return (pairs / first.length + pairs / second.length + (pairs - moved) / pairs) / 3;
}

export function slowWinkler(first: string, second: string, prefixWeight = 0.1): number {
  const alike = slowJaro(first, second);
  if (alike <= 0.7) return alike;
  let shared = 0;
  for (; shared < 4 && shared < first.length && first[shared] === second[shared]; shared++);
  return Math.min(1, alike + shared * prefixWeight * (1 - alike));
}

export const slowRatio = (first: string, second: string): number =>
  first === "" && second === "" ? 100 : (200 * slowCommon(first, second)) / (first.length + second.length);

export const slowQuick = (first: string, second: string): number =>
  first === "" || second === "" ? 0 : slowRatio(first, second);

/** Two scores that differ by rounding only are the same score. */
const above = (score: number, best: number): boolean => score > best + 1e-9;

function bestPart(shorter: string, longer: string, within: PartialMatch["within"], best: PartialMatch): PartialMatch {
  const size = shorter.length;
  const parts: [number, number][] = [];
  for (let end = 1; end < size; end++) parts.push([0, end]);
  for (let start = 0; start + size <= longer.length; start++) parts.push([start, start + size]);
  for (let start = longer.length - size + 1; start < longer.length; start++) parts.push([start, longer.length]);
  let found = best;
  for (const [start, end] of parts) {
    const score = slowRatio(shorter, longer.slice(start, end));
    if (above(score, found.score)) found = { score, within, start, end };
  }
  return found;
}

const partsFound = new Map<string, PartialMatch>();

/** Every part of the longer text that is as long as the shorter one, or is cut off by an end. */
export function slowPart(first: string, second: string): PartialMatch {
  const none: PartialMatch = { score: 0, within: first.length > second.length ? "first" : "second", start: 0, end: 0 };
  if (first === "" || second === "") return first === second ? { ...none, score: 100 } : none;
  const key = JSON.stringify([first, second]);
  let found = partsFound.get(key) ?? none;
  if (partsFound.has(key)) return found;
  if (first.length <= second.length) found = bestPart(first, second, "second", found);
  if (second.length <= first.length) found = bestPart(second, first, "first", found);
  partsFound.set(key, found);
  return found;
}

export const slowPartial = (first: string, second: string): number => slowPart(first, second).score;

// Tab to carriage return, the four separators and the space, and what Unicode has beyond ASCII.
const SPACES = [9, 10, 11, 12, 13, 28, 29, 30, 31, 32, 0x85, 0xa0, 0x1680, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000];
for (let unit = 0x2000; unit <= 0x200a; unit++) SPACES.push(unit);
export const WHITE = SPACES.map((unit) => String.fromCharCode(unit));

export function slowWords(text: string): string[] {
  const words = [""];
  for (const letter of text.split("")) {
    if (WHITE.includes(letter)) words.push("");
    else words[words.length - 1] += letter;
  }
  return words.filter((word) => word !== "").sort();
}

const inOrder = (text: string): string => slowWords(text).join(" ");

export const slowTokenSort = (first: string, second: string): number => slowRatio(inOrder(first), inOrder(second));

/** The words of both texts, and the words that only one of them has. */
function sets(first: string, second: string): { both: string; one: string; other: string } {
  const [ones, others] = [new Set(slowWords(first)), new Set(slowWords(second))];
  return {
    both: [...ones].filter((word) => others.has(word)).join(" "),
    one: [...ones].filter((word) => !others.has(word)).join(" "),
    other: [...others].filter((word) => !ones.has(word)).join(" "),
  };
}

export function slowTokenSet(first: string, second: string): number {
  const { both, one, other } = sets(first, second);
  if (slowWords(first).length === 0 || slowWords(second).length === 0) return 0;
  if (both !== "" && (one === "" || other === "")) return 100;
  if (both === "") return slowRatio(one, other);
  const [withOne, withOther] = [`${both} ${one}`, `${both} ${other}`];
  return Math.max(slowRatio(both, withOne), slowRatio(both, withOther), slowRatio(withOne, withOther));
}

export const slowTokenRatio = (first: string, second: string): number =>
  Math.max(slowTokenSort(first, second), slowTokenSet(first, second));

export const slowPartialTokenSort = (first: string, second: string): number =>
  slowPartial(inOrder(first), inOrder(second));

export function slowPartialTokenSet(first: string, second: string): number {
  const { both, one, other } = sets(first, second);
  if (both !== "") return 100;
  return one === "" || other === "" ? 0 : slowPartial(one, other);
}

export const slowPartialToken = (first: string, second: string): number =>
  Math.max(slowPartialTokenSort(first, second), slowPartialTokenSet(first, second));

export function slowWeighted(first: string, second: string): number {
  if (first === "" || second === "") return 0;
  const times = Math.max(first.length, second.length) / Math.min(first.length, second.length);
  if (times < 1.5) return Math.max(slowRatio(first, second), slowTokenRatio(first, second) * 0.95);
  const less = times <= 8 ? 0.9 : 0.6;
  return Math.max(
    slowRatio(first, second),
    slowPartial(first, second) * less,
    slowPartialToken(first, second) * 0.95 * less,
  );
}

/** Makes a list of edits, each at its place in a table of the letters. */
export function slowApply(edits: readonly EditOperation[], from: string, to: string): string {
  const letters: (string | undefined)[] = from.split("");
  const before: string[] = new Array(from.length + 1).fill("");
  for (const { kind, fromIndex: at, toIndex: source } of edits) {
    if (kind === "insert") before[at] += to[source];
    else letters[at] = kind === "delete" ? undefined : to[source];
  }
  return before.map((added, at) => added + (letters[at] ?? "")).join("");
}

/** Every word scored, sorted, and the first few taken. */
export function slowRank(
  words: readonly string[],
  score: Scorer,
  typed: string,
  count: number,
  minimum = Number.NEGATIVE_INFINITY,
): Ranked[] {
  return words
    .map((word, index) => ({ word, index, score: score(typed, word) }))
    .filter((found) => found.score >= minimum)
    .sort((one, other) => other.score - one.score || one.index - other.index)
    .slice(0, count);
}

export type Pair = readonly [string, string];

const LETTERS = "abcdefghijklmnopqrstuvwxyz";

/** Pairs of texts for each corner a measure has, both made by hand and made up. */
export function corners(): Record<string, Pair[]> {
  const { text, edit, next } = seeded(2026);
  const pairs = (count: number, make: (round: number) => Pair): Pair[] =>
    Array.from({ length: count }, (_, round) => make(round));
  const edges = (lengths: number[], letters: string): Pair[] =>
    lengths.flatMap((one) =>
      lengths.flatMap((other): Pair[] => {
        const first = text(one, letters);
        if (one !== other) return [[first, text(other, letters)]];
        return [
          [first, text(other, letters)],
          [first, edit(first, 1 + Math.floor(next() * 5), letters)],
          [first, text(one >> 1, letters) + first],
        ];
      }),
    );
  const words = ["toronto", "montreal", "of", "the", "a", "maple", "leafs", "north", "bay", "st.", "john's"];
  const phrase = (count: number) =>
    Array.from({ length: count }, () => words[Math.floor(next() * words.length)]).join(" ");
  return {
    "empty texts": [
      ["", ""],
      ["", "a"],
      ["abc", ""],
      ["", " "],
      ["", "two words"],
      ["  ", ""],
    ],
    "one letter": [
      ["a", "a"],
      ["a", "b"],
      ["a", "ab"],
      ["b", "ab"],
      ["a", "bcd"],
      ["c", "abcabc"],
      ["a", " a "],
      ["x", LETTERS],
    ],
    "equal texts": ["ab", "Montréal", "東京都", "two words", LETTERS, LETTERS.repeat(3), `${LETTERS} `.repeat(6)].map(
      (one): Pair => [one, one.slice(0, 1) + one.slice(1)],
    ),
    "no letter in common": [
      ["abc", "xyz"],
      ["abcdefghij", "KLMNOPQRSTU"],
      ["a".repeat(33), "b".repeat(40)],
      ["one two", "Q Z"],
      ["a b c", "XYZ"],
      ["ab".repeat(40), "cd".repeat(90)],
    ],
    "only one letter, many times": [
      ["aaaa", "aa"],
      ["a".repeat(31), "a".repeat(32)],
      ["a".repeat(33), "a".repeat(64)],
      ["a".repeat(65), "a".repeat(130)],
      ["aaaabaaaa", "aaaaaaaa"],
    ],
    "31, 32 and 33 letters": edges([31, 32, 33], "abcd"),
    "62 to 65 letters": edges([62, 63, 64, 65], "abcdefgh"),
    "93, 125 and 190 letters": [...edges([93, 125], "abcde "), [text(190, "abcde "), text(203, "abcde ")]],
    accents: [
      ["Montréal", "Montreal"],
      ["Québec", "Quebec"],
      ["Trois-Rivières", "Trois Rivieres"],
      ["é", "e\u0301"],
      ["naïve café", "café naïve"],
      ["ÉCOLE", "école"],
      ["œuvre", "oeuvre"],
    ],
    Japanese: [
      ["東京都", "京都府"],
      ["かな", "カナ"],
      ["東京都千代田区", "千代田区"],
      ["大阪府　大阪市", "大阪市 大阪府"],
      ["ルーディシュタイン", "レーベンシュタイン"],
      ["北海道札幌市", "札幌"],
    ],
    emoji: [
      ["😀", "😁"],
      ["😀🎉", "🎉😀"],
      ["go 🎉", "🎉 go"],
      ["👨‍👩‍👧", "👨‍👩‍👦"],
      ["🇨🇦", "🇯🇵"],
      ["party 🎉 time", "party time"],
      ["😀".repeat(20), "😁".repeat(20)],
    ],
    "repeated words": [
      ["a a b", "a b b"],
      ["the the the", "the"],
      ["fuzzy was a bear", "fuzzy fuzzy was a bear"],
      ["a b a b", "b a"],
      ["toronto toronto", "toronto maple leafs"],
      ["x x y", "z z y"],
      ["no no", "on on"],
    ],
    "white space": [
      ["   ", "   "],
      ["  ", "a b"],
      [" a  b ", "a b"],
      ["a\tb\nc", "c b a"],
      ["a\u3000b", "b a"],
      ["a\u00a0b c", "c a b"],
      ["\u001cx", "x"],
      ["a\ufeffb", "b\ufeffa"],
      ["a \u2003\u2028 b", "b a"],
    ],
    "same letters in another order": [
      ["abcdef", "badcfe"],
      ["listen", "silent"],
      ["abcdefgh", "hgfedcba"],
      ["ca", "abc"],
      ["acb", "bca"],
      ["a cat", "an abct"],
    ],
    "one inside the other": [
      ["maple", "the maple leaf"],
      ["leaf", "the maple leaf"],
      ["the", "the maple leaf"],
      ["bc", "abcabc"],
      [LETTERS, `xx${LETTERS}yy`],
      [LETTERS.repeat(2), `x${LETTERS.repeat(2)}yy`],
    ],
    phrases: pairs(40, () => [phrase(1 + Math.floor(next() * 5)), phrase(1 + Math.floor(next() * 7))]),
    "short random texts": pairs(300, (round) => [
      text(Math.floor(next() * 9), ["ab", "abc ", "abcdef"][round % 3]),
      text(Math.floor(next() * 12), ["ab", "abc ", "abcdef"][round % 3]),
    ]),
    "random texts with a few edits": pairs(60, (round) => {
      const first = text(Math.floor(next() * 80), ["abcd ", `${LETTERS}    `, "東京都大阪府é "][round % 3]);
      return [first, edit(first, 1 + Math.floor(next() * 8), "abcxyz ")];
    }),
    "random texts of any length": pairs(40, (round) => {
      const letters = ["ab", `${LETTERS}    `][round % 2];
      return [text(Math.floor(next() * 140), letters), text(Math.floor(next() * 140), letters)];
    }),
  };
}
