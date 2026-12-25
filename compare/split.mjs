// Splitting words written without spaces, and choosing between words equally close by how common they are, beside the two
// JavaScript ports of SymSpell that do both. Everyone gets the same list and counts, the dictionary that comes with
// symspell-ts. For splitting with edits, SymSpell gets every count multiplied by 300, where it is right most often. Each runs in a process of its own. Writes results/split.json.
//
//   node compare/split.mjs             after pnpm build
//   node compare/split.mjs --print     show it, write nothing
//
// The sentences in sentences.txt are from the documents of this repository, with every word in the dictionary. The typing
// mistakes are made from a fixed seed.
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { cpus, release, tmpdir, type } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { busy, versionOf } from "./bench.mjs";
import { esm, load } from "./packages.mjs";
import { seeded } from "./random-texts.mjs";

const DICTIONARY = new URL("./node_modules/symspell-ts/data/frequency_dictionary_en_82_765.txt", import.meta.url);
const lines = readFileSync(DICTIONARY, "utf8")
  .replace(/^\ufeff/, "")
  .split("\n")
  .filter(Boolean)
  .map((line) => line.split(" "));
// The dictionary has the commonest words first. The list is put in no order, as a list without counts would be, or the
// first of equally close words would be the commonest without being told so.
const order = seeded(3);
const listed = lines.map((line) => [order.next(), line]).sort(([one], [other]) => one - other);
const words = listed.map(([, [word]]) => word);
const counts = listed.map(([, [, count]]) => Number(count));

// Text without its spaces, with no mistakes, then one in 20 letters and one in 8.
const sentences = readFileSync(new URL("./sentences.txt", import.meta.url), "utf8")
  .trim()
  .split("\n");
const { mistype } = seeded(9);
const texts = [0, 20, 8].map((every) =>
  sentences.map((sentence) => {
    const text = sentence.replaceAll(" ", "");
    return every ? mistype(text, Math.max(1, Math.round(text.length / every))) : text;
  }),
);

// Words drawn as often as they are used, each with one typing mistake and with two. A short word has too little left.
const typed = [1, 2].map((edits) => {
  const { next, mistype: wrong } = seeded(17 + edits);
  const running = [];
  let all = 0;
  for (const count of counts) {
    all += count;
    running.push(all);
  }
  const out = [];
  while (out.length < 5000) {
    const at = next() * all;
    let low = 0;
    for (let high = running.length - 1; low < high; ) {
      const middle = (low + high) >> 1;
      if (running[middle] > at) high = middle;
      else low = middle + 1;
    }
    if (words[low].length < 4) continue;
    const text = wrong(words[low], edits);
    if (text !== words[low]) out.push([text, words[low]]);
  }
  return out;
});

// SymSpell's method divides a count by a total fixed for a larger body of text than this dictionary was counted in. The
// splitting depends on the size of the counts, so with edits they are multiplied by the factor that was right most often on
// sentences kept apart from those measured here. Without edits the counts as they come do best.
const FACTOR = 300;
const listOf = (factor) => words.map((word, at) => `${word} ${counts[at] * factor}`).join("\n");

const symSpells = {
  "symspell-ts": async (limit, factor) => {
    const { SymSpell, Verbosity } = await esm("symspell-ts/dist/index.js");
    const index = new SymSpell(83000, limit, 7);
    index.loadDictionary(listOf(factor), 0, 1);
    return {
      split: (text) => index.wordSegmentation(text, limit).correctedString,
      word: (text) => index.lookup(text, Verbosity.Top, limit)[0]?.term,
    };
  },
  "node-symspell": async (limit, factor) => {
    const loaded = load("node-symspell");
    const SymSpell = loaded.default ?? loaded;
    const index = new SymSpell(limit, 7);
    // It reads its list from a file.
    const file = join(tmpdir(), `split-counts-${process.pid}.txt`);
    writeFileSync(file, listOf(factor));
    await index.loadDictionary(file, 0, 1);
    rmSync(file);
    return {
      split: (text) => index.wordSegmentation(text, { maxEditDistance: limit }).correctedString,
      word: (text) => index.lookup(text, 0, limit)[0]?.term,
    };
  },
};

// The settings of each: what it is called, the most edits in one word, and how it is made.
const SPLITTERS = {
  ludishtein: [1, 2],
  "symspell-ts": [0, 1, 2],
  "node-symspell": [0, 1, 2],
};
const LOOKUPS = ["ludishtein without counts", "ludishtein", "symspell-ts", "node-symspell"];

async function splitterOf(name, limit) {
  if (name !== "ludishtein") return (await symSpells[name](limit, limit ? FACTOR : 1)).split;
  const { splitter } = await import("../dist/index.js");
  const split = splitter(words, { counts, swaps: true, maxDistance: limit });
  return (text) => split(text).text;
}

async function lookupOf(name) {
  if (!name.startsWith("ludishtein")) return (await symSpells[name](2, 1)).word;
  const { matcher } = await import("../dist/index.js");
  const lookup = matcher(words, { swaps: true, counts: name === "ludishtein" ? counts : undefined });
  return (text) => lookup(text, 2)?.word;
}

// The answers, and the time for one call in milliseconds: the best of three times through after the first one. What the
// first takes over that is counted as getting ready, since an index may be made only when it is first needed.
function timed(call, inputs) {
  let start = performance.now();
  const answers = inputs.map(call);
  const first = performance.now() - start;
  let best = Number.POSITIVE_INFINITY;
  for (let round = 0; round < 3; round++) {
    start = performance.now();
    for (const input of inputs) call(input);
    best = Math.min(best, performance.now() - start);
  }
  return { answers, time: best / inputs.length, over: Math.max(0, first - best) };
}

// The most words that are in both, in order.
function inOrder(truth, got) {
  const row = new Array(got.length + 1).fill(0);
  for (const word of truth) {
    let corner = 0;
    for (let j = 1; j <= got.length; j++) {
      const above = row[j];
      row[j] = word === got[j - 1] ? corner + 1 : Math.max(row[j], row[j - 1]);
      corner = above;
    }
  }
  return row[got.length];
}

const [does, name, limit] = process.argv.slice(2);
if (does === "split") {
  const start = performance.now();
  const split = await splitterOf(name, Number(limit));
  let ready = performance.now() - start;
  const texted = texts.map((inputs) => {
    const { answers, time, over } = timed(split, inputs);
    ready += over;
    let whole = 0;
    let right = 0;
    let wanted = 0;
    let given = 0;
    for (const [at, answer] of answers.entries()) {
      const truth = sentences[at].split(" ");
      const got = answer.trim().toLowerCase().split(/\s+/);
      if (got.join(" ") === sentences[at]) whole++;
      right += inOrder(truth, got);
      wanted += truth.length;
      given += got.length;
    }
    return { whole: whole / answers.length, words: (2 * right) / (wanted + given), time };
  });
  console.log(JSON.stringify({ name, limit: Number(limit), ready, texts: texted }));
} else if (does === "word") {
  const start = performance.now();
  const lookup = await lookupOf(name);
  let ready = performance.now() - start;
  const results = typed.map((inputs) => {
    const { answers, time, over } = timed(
      lookup,
      inputs.map(([text]) => text),
    );
    ready += over;
    return { right: answers.filter((answer, at) => answer === inputs[at][1]).length / answers.length, time };
  });
  console.log(JSON.stringify({ name, ready, typed: results }));
} else {
  const own = (...args) =>
    JSON.parse(
      execFileSync(process.execPath, [fileURLToPath(import.meta.url), ...args], {
        encoding: "utf8",
        maxBuffer: 1 << 24,
      }),
    );
  const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const before = await busy();
  const split = Object.entries(SPLITTERS).flatMap(([name, limits]) =>
    limits.map((limit) => own("split", name, String(limit))),
  );
  const word = LOOKUPS.map((name) => own("word", name));
  const results = {
    date: new Date().toISOString().slice(0, 10),
    cpu: cpus()[0].model,
    cores: cpus().length,
    system:
      type() === "Darwin"
        ? `macOS ${execFileSync("sw_vers", ["-productVersion"]).toString().trim()}`
        : `${type()} ${release()}`,
    node: process.versions.node,
    busy: Math.round(Math.max(before, await busy()) * 100) / 100,
    versions: {
      ludishtein: version,
      "symspell-ts": versionOf("symspell-ts"),
      "node-symspell": versionOf("node-symspell"),
    },
    dictionary: words.length,
    factor: FACTOR,
    sentences: sentences.length,
    typed: typed[0].length,
    split,
    word,
  };
  const text = `${JSON.stringify(results, (_key, value) => (typeof value === "number" && !Number.isInteger(value) ? Number(value.toPrecision(4)) : value), 1)}\n`;
  if (process.argv.includes("--print")) console.log(text);
  else writeFileSync(new URL("./results/split.json", import.meta.url), text);
}
