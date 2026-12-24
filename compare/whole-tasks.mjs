// The other tasks: many pairs at once, many questions of one list, memory, duplicates, ranking and records.
import { madeUpWords, nearestMadeUp, realWords, typedFor } from "./list-tasks.mjs";
import { textPairs } from "./pair-tasks.mjs";
import * as plain from "./plain.mjs";
import { edits, first, inside, LETTERS, number, once, pairsOf, SEED, seeded, TYPED } from "./random-texts.mjs";

export const text = ({ pick }, length) => Array.from({ length }, () => pick(LETTERS)).join("");
export const LIMITS = { 8: [1, 3], 32: [1, 3, 10], 128: [1, 3, 10, 40], 1000: [1, 3, 10, 100], 10000: [1, 10, 100] };

export async function batchTasks({ quick }) {
  const { words, typed } = await realWords("english");
  const list = quick ? words.slice(0, 1000) : words;
  const pairs = textPairs("names");
  return [
    { ...pairsOf("levenshtein", pairs), does: "batch", name: `a batch of ${number(pairs.length)} pairs of names` },
    {
      does: "everyPair",
      name: `one query against all of ${number(list.length)} English words, every distance`,
      size: list.length,
      words: list,
      typed: typed.slice(0, 1000),
      wants: list.slice(0, 1000).map((word) => plain.levenshtein(typed[0], word)),
    },
  ];
}

export function questionsTask(size, questions, limit) {
  return {
    does: "questions",
    name: `${number(questions)} lookup${questions === 1 ? "" : "s"} in ${number(size)} words, ${edits(limit)}`,
    size,
    questions,
    limit,
    ...madeUpWords(size),
    wants: first(inside(nearestMadeUp(size), limit)),
  };
}

export const memoryTask = (size) => ({
  does: "memory",
  name: `${number(size)} words indexed, ${edits(2)}`,
  size,
  limit: 2,
  words: madeUpWords(size).words,
});

// Every pair within two edits, by a second method that shares nothing with the packages': two texts are within two edits only
// if leaving out up to two letters of each can give the same text. Texts that do are then measured.
export function closePairs(words) {
  const [hashes, owners] = [[], []];
  const add = (text, owner) => {
    let hash = 0;
    for (let i = 0; i < text.length; i++) hash = (Math.imul(hash, 16777619) + text.charCodeAt(i) + 1) | 0;
    hashes.push(hash >>> 0);
    owners.push(owner);
  };
  for (const [owner, word] of words.entries()) {
    const shorter = new Set([word]);
    for (let i = 0; i < word.length; i++) {
      const one = word.slice(0, i) + word.slice(i + 1);
      shorter.add(one);
      for (let j = i; j < one.length; j++) shorter.add(one.slice(0, j) + one.slice(j + 1));
    }
    for (const text of shorter) add(text, owner);
  }
  const order = Float64Array.from(hashes, (hash, at) => hash * 2 ** 21 + owners[at]).sort();
  const found = new Set();
  for (let i = 0, end = 0; i < order.length; i = end) {
    const hash = Math.floor(order[i] / 2 ** 21);
    for (end = i + 1; end < order.length && Math.floor(order[end] / 2 ** 21) === hash; end++);
    for (let a = i; a < end; a++) {
      for (let b = a + 1; b < end; b++) {
        const [one, other] = [order[a] % 2 ** 21, order[b] % 2 ** 21];
        if (one !== other) found.add(one * words.length + other);
      }
    }
  }
  return [...found]
    .filter((pair) => plain.levenshtein(words[Math.floor(pair / words.length)], words[pair % words.length]) <= 2)
    .sort((one, other) => one - other);
}

// Names, one in ten of them a copy of another with up to three mistakes.
export function duplicatesTask(size, names, kind) {
  const { next, pick, mistype } = seeded(SEED + size * 7);
  const words = [];
  while (words.length < size)
    words.push(words.length % 10 === 9 ? mistype(pick(words), Math.floor(next() * 4)) : names(words.length));
  return {
    does: "duplicates",
    name: `${number(size)} ${kind} names, every pair within 2 edits`,
    size,
    kind,
    limit: 2,
    words,
    wants: closePairs(words),
  };
}

// What is typed has a mistake, and every other time the two names the other way round.
const namesFor = once(async (size) => {
  const words = (await realWords("names")).words.slice(0, size);
  const typed = typedFor(words, seeded(SEED + size * 17), TYPED).map((one, i) =>
    i % 2 ? one : one.split(" ").reverse().join(" "),
  );
  return { words, typed };
});

// The answers are scores: which of two names with the same score comes first is each package's own rule.
export async function rankingTask(size, measure, count) {
  const { words, typed } = await namesFor(size);
  const wants = typed.slice(0, 20).map((one) =>
    words
      .map((name) => plain[measure](one, name))
      .sort((low, high) => high - low)
      .slice(0, count),
  );
  return {
    does: "ranking",
    name: `the ${count === 1 ? "best" : `${count} best`} of ${number(size)} names by ${measure}`,
    size,
    measure,
    count,
    words,
    typed,
    wants,
  };
}

// Names in two fields. What is typed is one of the two, with a mistake, and the family name counts for more.
export async function recordsTask(size) {
  const { words } = await realWords("names");
  const rows = words.slice(0, size).map((name) => name.split(" "));
  const weights = [0.6, 0.4];
  const { pick, mistype } = seeded(SEED + size * 19);
  const typed = Array.from({ length: TYPED }, (_, at) => mistype(pick(rows)[at % 2], 1)).filter(Boolean);
  const wants = typed
    .slice(0, 20)
    .map((one) =>
      Math.max(
        ...rows.map(
          ([family, given]) => plain.similarity(one, family) * weights[0] + plain.similarity(one, given) * weights[1],
        ),
      ),
    );
  return {
    does: "records",
    name: `the best of ${number(size)} records of two fields`,
    size,
    fields: weights.length,
    weights,
    rows,
    typed,
    wants,
  };
}
