// The tasks that look for the closest word in a list.
import * as plain from "./plain.mjs";
import {
  CHECKED,
  edits,
  first,
  inside,
  LETTERS,
  nearestTo,
  number,
  once,
  PAIRS,
  SEED,
  seeded,
  TYPED,
} from "./random-texts.mjs";
import { text } from "./whole-tasks.mjs";
import { DICTIONARY, LISTS } from "./words.mjs";

// ---- A list ----

// Words from the list with one or two typing mistakes, none of them a word of the list any more, and none of them twice. Every
// one is truly within two edits of a word of the list: two swaps, which are more, are not taken.
export function typedFor(words, { pick, mistype }, count) {
  const known = new Set(words);
  const typed = new Set();
  // A very short list may not have as many mistakes in it.
  for (let tries = 0; typed.size < count && tries < count * 5; tries++) {
    const meant = pick(words);
    const one = mistype(meant, 1 + (typed.size % 2));
    if (one && !known.has(one) && plain.levenshtein(meant, one) <= 2) typed.add(one);
  }
  return [...typed];
}

export const madeUpWords = once((size) => {
  const random = seeded(SEED + size);
  const set = new Set();
  while (set.size < size) set.add(random.word(1 + Math.floor(random.next() * 4)));
  const words = [...set];
  return { words, typed: typedFor(words, random, TYPED) };
});
export const nearestMadeUp = once((size) =>
  nearestTo(madeUpWords(size).typed, madeUpWords(size).words, 5, plain.levenshtein),
);

/** The list task with ten times as many search words, for browsers whose clocks are coarse. */
export function longListTask(size, limit) {
  const { words } = madeUpWords(size);
  const typed = typedFor(words, seeded(SEED + size * 23), TYPED * 10);
  return {
    does: "closest",
    name: `${number(size)} words, ${edits(limit)}`,
    size,
    limit,
    words,
    typed,
    wants: first(nearestTo(typed, words, 1, plain.levenshtein, limit)),
  };
}

export function listTask(size, limit) {
  return {
    does: "closest",
    name: `${number(size)} words, ${edits(limit)}`,
    size,
    limit,
    ...madeUpWords(size),
    wants: first(inside(nearestMadeUp(size), limit)),
  };
}

export function severalTask({ words, typed }, limit) {
  return {
    does: "several",
    name: `the 5 closest of ${number(words.length)} English words, ${edits(limit)}`,
    size: words.length,
    limit,
    count: 5,
    words,
    typed,
    wants: nearestTo(typed, words, 5, plain.levenshtein, limit),
  };
}

export function swapsTask({ words, typed }, limit) {
  const [wants, wantsFree] = [plain.osa, plain.damerau].map((measure) =>
    first(nearestTo(typed, words, 1, measure, limit)),
  );
  return {
    does: "swaps",
    name: `the closest of ${number(words.length)} English words, ${edits(limit)}, a swap as one edit`,
    size: words.length,
    limit,
    words,
    typed,
    wants,
    wantsFree,
  };
}

// The words with capitals and accents put in, and the typed ones with others. `plain` has both as they were, so no folding of
// any kind is needed to know the answers.
export function foldedTask({ words, typed }, limit) {
  const size = words.length;
  const { next, pick } = seeded(SEED + size * 3);
  const accents = { a: "àâä", e: "éèêë", i: "îï", o: "ôö", u: "ùûü", c: "ç", n: "ñ" };
  const dress = (word) => {
    let out = "";
    for (const letter of word) {
      const dressed = accents[letter] && next() < 0.2 ? pick(accents[letter]) : letter;
      out += next() < 0.2 ? dressed.toUpperCase() : dressed;
    }
    return out;
  };
  return {
    does: "folded",
    name: `the closest of ${number(size)} English words, ${edits(limit)}, case and accents ignored`,
    size,
    limit,
    words: words.map(dress),
    typed: typed.map(dress),
    plain: { words, typed: typed.slice(0, CHECKED) },
    wants: first(nearestTo(typed, words, 1, plain.levenshtein, limit)),
  };
}

/** The words of a real list, and words typed for it. The letters typed by mistake are the list's own, as often as it has them. */
export const realWords = once(async (key) => {
  const [name, file] = key.split("\n");
  const words = await LISTS[name].words(file);
  if (!words) return undefined;
  const random = seeded(SEED + words.length, { letters: words.join(""), kana: LISTS[name].kana });
  return { words, typed: typedFor(words, random, TYPED), random };
});

export async function realTasks(list, limits, { quick, dictionary = DICTIONARY }) {
  const key = list === "dictionary" ? `${list}\n${dictionary}` : list;
  const real = await realWords(key);
  if (!real) return [];
  const words = quick ? real.words.slice(0, 1000) : real.words;
  const nearest = nearestTo(real.typed, words, 1, plain.levenshtein, Math.max(...limits.map((limit) => limit ?? 0)));
  return limits.map((limit) => ({
    does: "closest",
    name: `${LISTS[list].name} (${number(words.length)}), ${edits(limit)}`,
    list,
    size: words.length,
    limit,
    words,
    typed: real.typed,
    wants:
      limit === undefined ? first(nearestTo(real.typed, words, 1, plain.levenshtein)) : first(inside(nearest, limit)),
  }));
}

// As many words of each length from 3 to 64 letters.
const evenWords = once((size) => {
  const random = seeded(SEED + 11);
  const words = new Set();
  for (let length = 3; length <= 64; length++) {
    const stop = Math.round((size * (length - 2)) / 62);
    while (words.size < stop) {
      let word = "";
      while (word.length < length) word += random.word(1);
      words.add(word.slice(0, length));
    }
  }
  return [...words];
});

// The search words are all of one length, and have one or two letters changed.
export function lengthTask(size, length, limit) {
  const words = evenWords(size);
  const known = new Set(words);
  const { next, pick } = seeded(SEED + length * 13);
  const source = words.filter((word) => word.length === length);
  const found = new Set();
  for (let tries = 0; found.size < TYPED && tries < TYPED * 5; tries++) {
    let one = pick(source);
    for (let i = 0; i <= found.size % 2; i++) {
      const at = Math.floor(next() * length);
      one = one.slice(0, at) + pick(LETTERS) + one.slice(at + 1);
    }
    if (!known.has(one)) found.add(one);
  }
  const typed = [...found];
  return {
    does: "closest",
    name: `${number(size)} words, a query of ${length} characters, ${edits(limit)}`,
    size,
    length,
    limit,
    words,
    typed,
    wants: first(nearestTo(typed, words, 1, plain.levenshtein, limit)),
  };
}

/** Lists and search words that are hard to search: no close match, or a list in which everything is close. */
export async function unluckyWords({ quick } = {}) {
  const size = quick ? 300 : 10000;
  const all = (await realWords("english")).words;
  const english = Array.from({ length: size }, (_, at) => all[Math.floor((at * all.length) / size)]);
  // Order numbers: they all start alike, and are all as long.
  const orders = Array.from({ length: size }, (_, at) => `ORD-2026-${String(at * 7 + 100003).padStart(7, "0")}`);
  const lists = [
    ["English words", english, "abcdefghijklmnopqrstuvwxyz"],
    ["order numbers", orders, "0123456789"],
  ];
  return lists.flatMap(([list, words, letters]) => {
    const random = seeded(SEED + size + list.length, { letters });
    const near = typedFor(words, random, quick ? 100 : 5000);
    // As long as the words of the list, with rare letters in them. Two edits can turn a short word into many others, so none is short.
    const long = words.filter((word) => word.length > 5);
    const far = Array.from({ length: quick ? 100 : 5000 }, () =>
      Array.from(random.pick(long), () => random.pick("qxzjvkwy")).join(""),
    );
    return [
      { list, kind: "near", words, typed: near },
      { list, kind: "far", words, typed: far },
    ];
  });
}

// Search words whose nearest word is exactly three edits away, and that still share many pieces with the list: just over a limit
// of 2, where an index has much to look at and finds nothing. An order number gets three of its first nine characters wrong, in
// letters that no number has. An English word gets three typing mistakes, and is taken when no word is within two edits of it.
function justOver(words, list, count) {
  const { next, pick, mistype } = seeded(SEED + words.length + list.length * 5, {
    letters: "abcdefghijklmnopqrstuvwxyz",
  });
  const typed = new Set();
  while (typed.size < count) {
    const meant = pick(words);
    if (list === "order numbers") {
      const wrong = new Set();
      while (wrong.size < 3) wrong.add(Math.floor(next() * 9));
      typed.add(Array.from(meant, (letter, at) => (wrong.has(at) ? pick("qxzjvkwy") : letter)).join(""));
      continue;
    }
    const one = mistype(meant, 3);
    if (plain.levenshtein(meant, one) === 3 && !words.some((word) => plain.within(one, word, 2))) typed.add(one);
  }
  return [...typed];
}

export async function unluckyTasks(options) {
  const lists = await unluckyWords(options);
  const over = lists
    .filter(({ kind }) => kind === "near")
    .map(({ list, words }) => ({
      list,
      kind: "over",
      words,
      typed: justOver(words, list, options.quick ? 100 : 2000),
    }));
  return [...lists, ...over].flatMap(({ list, kind, words, typed }) => {
    const nearest =
      kind === "over" ? typed.slice(0, CHECKED).map(() => 3) : first(nearestTo(typed, words, 1, plain.levenshtein));
    return (kind === "over" ? [2, 3, undefined] : [2, undefined]).map((limit) => ({
      does: "closest",
      name: `${number(words.length)} ${list}, ${{ near: "a word within 2 edits", far: "no close match", over: "the nearest 3 edits away" }[kind]}, ${edits(limit)}`,
      list,
      kind,
      size: words.length,
      limit,
      words,
      typed,
      wants: nearest.map((edits) => (limit !== undefined && edits > limit ? -1 : edits)),
    }));
  });
}

// Two texts, and whether they are within a limit: the one has about half as many mistakes as it allows, or is another text.
export function limitTask(length, limit, kind) {
  const random = seeded(SEED + length * 3 + limit, {});
  const pairs = Array.from({ length: PAIRS }, () => {
    const one = text(random, length);
    return [one, kind === "near" ? random.mistype(one, Math.max(1, limit >> 1)) : text(random, length)];
  });
  return {
    does: "atMost",
    name: `${number(length)} characters, within ${limit}? ${kind === "near" ? "a few typos" : "another string"}`,
    length,
    limit,
    kind,
    pairs,
    wants: pairs.map(([one, other]) => plain.within(one, other, limit)),
  };
}
