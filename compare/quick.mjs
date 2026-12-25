#!/usr/bin/env node
// A benchmark of less than a minute, of this package and the best-known others. It only imports what is there: it uses
// no network, starts no other program and writes no file. `npx` brings the others:
//
//   npx -p @johnmorrisdotca/ludishtein -p fastest-levenshtein@1.0.16 ... ludishtein-bench
//
// The command with every package is in the README. The full benchmarks are in bench.mjs.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { availableParallelism, cpus, release, type } from "node:os";
import { fileURLToPath } from "node:url";
import { clock } from "./clock.mjs";
import { levenshtein, osa } from "./plain.mjs";
import { seeded } from "./random-texts.mjs";

const WORDS = 20_000;
const CHECKED = 50;
const LIMIT = 2;

// The closest word with a distance alone: words whose length is too different are passed over, and the limit comes down
// with every match.
const loop = (distance, words) => (typed) => {
  let best;
  let most = LIMIT + 1;
  for (const word of words) {
    if (Math.abs(word.length - typed.length) >= most) continue;
    const edits = distance(typed, word);
    if (edits < most) {
      most = edits;
      best = word;
      if (most === 0) break;
    }
  }
  return best;
};

// Each package: the version the command asks for, and how to get its distance, its search and the making of its index.
export const OTHERS = {
  "fastest-levenshtein": {
    version: "1.0.16",
    load: async () => {
      const { closest, distance } = await import("fastest-levenshtein");
      return { distance, search: (words) => (typed) => closest(typed, words) };
    },
  },
  leven: {
    version: "4.1.0",
    load: async () => {
      const { closestMatch, default: distance } = await import("leven");
      return { distance, search: (words) => (typed) => closestMatch(typed, words, { maxDistance: LIMIT }) };
    },
  },
  "js-levenshtein": {
    version: "1.1.6",
    load: async () => {
      const { default: distance } = await import("js-levenshtein");
      return { distance, search: (words) => loop(distance, words) };
    },
  },
  "rapidfuzz-js": {
    version: "0.13.0",
    load: async () => {
      const { createMatcher, createScorer } = await import("rapidfuzz-js");
      const { distance } = await import("rapidfuzz-js/levenshtein");
      const scorer = createScorer(distance);
      return {
        distance,
        index: (words) => createMatcher(words, { scorer }),
        search: (_words, made) => (typed) => made.best(typed, { threshold: LIMIT })?.item,
      };
    },
  },
  "symspell-ts": {
    version: "0.0.2",
    load: async () => {
      const { SymSpell, Verbosity } = await import("symspell-ts");
      return {
        // Its distance counts a swap of two letters as one edit, so its answers are checked with that.
        swaps: true,
        index: (words) => {
          const made = new SymSpell(words.length, LIMIT, 7);
          for (const word of words) made.createDictionaryEntry(word, 1);
          return made;
        },
        search: (_words, made) => (typed) => made.lookup(typed, Verbosity.Top, LIMIT)[0]?.term,
      };
    },
  },
};

const ours = async () => {
  const { distance, matcher } = await import("../dist/index.js");
  return {
    distance,
    index: (words) => matcher(words),
    search: (_words, made) => (typed) => made(typed, LIMIT)?.word,
  };
};

// The version of an installed package, from the package.json above the file that is imported.
function versionOf(name) {
  let folder = new URL(".", import.meta.resolve(name));
  for (;;) {
    const file = new URL("package.json", folder);
    if (existsSync(file)) {
      const own = JSON.parse(readFileSync(file, "utf8"));
      if (own.name === name) return own.version;
    }
    const up = new URL("..", folder);
    if (up.href === folder.href) return "?";
    folder = up;
  }
}

// The same words, typing mistakes and texts on every run. A mistake is a letter left out, added or changed: a swap of two
// letters counts as one edit in some packages and two in others.
function inputs() {
  const { next, pick, word } = seeded(73);
  const letters = "abcdefghijklmnopqrstuvwxyz";
  const text = (length) => Array.from({ length }, () => pick(letters)).join("");
  const typo = (from) => {
    const at = Math.floor(next() * from.length);
    const how = next();
    if (how < 0.3) return from.slice(0, at) + from.slice(at + 1);
    return from.slice(0, at) + pick(letters) + from.slice(how < 0.6 ? at : at + 1);
  };
  const seen = new Set();
  while (seen.size < WORDS) seen.add(word(1 + Math.floor(next() * 4)));
  const words = [...seen];
  const pairs = (length) =>
    Array.from({ length: 1000 }, () => {
      const one = text(length);
      return [one, typo(one)];
    });
  return {
    words,
    typed: Array.from({ length: 1000 }, () => typo(pick(words))),
    four: pairs(4),
    eight: pairs(8),
    long: Array.from({ length: 20 }, () => [text(1000), text(1000)]),
  };
}

const figure = (value) =>
  value >= 100 ? Math.round(value).toLocaleString("en") : value.toPrecision(value >= 10 ? 3 : 2);

async function main() {
  const runtime = globalThis.Bun
    ? `Bun ${globalThis.Bun.version}`
    : globalThis.Deno
      ? `Deno ${globalThis.Deno.version.deno}`
      : `Node ${process.versions.node}`;
  console.log(
    `${cpus()[0]?.model ?? "unknown processor"}, ${availableParallelism()} cores, ${type()} ${release()}, ${runtime}`,
  );

  const own = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const found = [{ name: "ludishtein", version: own.version, ...(await ours()) }];
  for (const [name, { version, load }] of Object.entries(OTHERS)) {
    try {
      found.push({ name, ...(await load()), version: versionOf(name) });
    } catch (error) {
      console.log(
        /(Cannot|Could not) find (package|module)|not found/i.test(error.message)
          ? `${name} is not here, so it is left out. To add it: -p ${name}@${version}`
          : `${name} is left out: ${error.message.split("\n")[0]}`,
      );
    }
  }
  console.log(found.map(({ name, version }) => `${name} ${version}`).join(", "));
  console.log(`Measuring, for up to half a minute. Words and typing mistakes are made up, the same on every run.\n`);

  const { words, typed, four, eight, long } = inputs();
  const wrong = new Map();
  const differs = (name, row) => wrong.set(`${name} ${row}`, true);
  // The distance of the closest word to each of the first search words, by a plain reference.
  const nearest = (measure) =>
    typed.slice(0, CHECKED).map((one) => {
      let best = Number.POSITIVE_INFINITY;
      for (const word of words)
        if (Math.abs(word.length - one.length) <= LIMIT) best = Math.min(best, measure(one, word));
      return best;
    });
  const plain = nearest(levenshtein);
  const swapped = found.some((one) => one.swaps) ? nearest(osa) : plain;

  const rows = [
    { key: "closest", title: `Closest of ${WORDS.toLocaleString("en")} words (µs)`, cells: new Map() },
    { key: "index", title: "Making the list ready (ms)", cells: new Map() },
    { key: "four", title: "Two words, 4 letters (ns)", cells: new Map() },
    { key: "eight", title: "Two words, 8 letters (ns)", cells: new Map() },
    { key: "long", title: "Two texts, 1,000 letters (µs)", cells: new Map() },
  ];
  const [closestRow, indexRow, ...pairRows] = rows;
  for (const one of found) {
    let made;
    if (one.index) {
      indexRow.cells.set(
        one.name,
        clock(() => {
          made = one.index(words);
        }).time,
      );
    }
    const search = one.search(words, made);
    const measure = one.swaps ? osa : levenshtein;
    (one.swaps ? swapped : plain).forEach((want, at) => {
      const got = search(typed[at]);
      const edits = got === undefined ? Number.POSITIVE_INFINITY : measure(typed[at], got);
      if (edits !== (want <= LIMIT ? want : Number.POSITIVE_INFINITY)) differs(one.name, closestRow.key);
    });
    let next = 0;
    closestRow.cells.set(one.name, clock(() => search(typed[next++ % typed.length])).time * 1000);

    if (!one.distance) continue;
    for (const [row, pairs, scale] of [
      [pairRows[0], four, 1e6],
      [pairRows[1], eight, 1e6],
      [pairRows[2], long, 1e3],
    ]) {
      if (pairs.some(([a, b]) => one.distance(a, b) !== levenshtein(a, b))) differs(one.name, row.key);
      let sum = 0;
      const { time } = clock(() => {
        for (const [a, b] of pairs) sum += one.distance(a, b);
      });
      // The sum is used, so that the work cannot be dropped.
      if (sum < 0) throw new Error("a distance below zero");
      row.cells.set(one.name, (time / pairs.length) * scale);
    }
  }

  const table = [["", ...found.map(({ name }) => name)]];
  for (const { key, title, cells } of rows) {
    const right = [...cells].filter(([name]) => !wrong.has(`${name} ${key}`)).map(([, time]) => time);
    const best = Math.min(...right);
    table.push([
      title,
      ...found.map(({ name }) => {
        if (!cells.has(name)) return "-";
        if (wrong.has(`${name} ${key}`)) return `${figure(cells.get(name))} differs`;
        return `${figure(cells.get(name))}${cells.get(name) === best ? " *" : "  "}`;
      }),
    ]);
  }
  const widths = table[0].map((_, column) => Math.max(...table.map((row) => row[column].length)));
  for (const row of table)
    console.log(
      row.map((cell, column) => (column ? cell.padStart(widths[column]) : cell.padEnd(widths[column]))).join("  "),
    );
  console.log(
    [
      "",
      "Lower is better. * is the fastest of its row. Differences under a tenth are about the same.",
      "- means the package has nothing for that row. A list that is made ready has to be made once, before the first search.",
      wrong.size
        ? `"differs": the package gave another distance than a plain reference, so it is not counted as the fastest.`
        : "Every package here gave the same distances as a plain reference.",
      ...(found.some((one) => one.swaps)
        ? ["symspell-ts counts a swap of two letters as one edit, so a word it finds can be a plain edit further away."]
        : []),
      "One run on one computer, with made-up words: yours will differ. The full benchmarks: compare/README.md.",
    ].join("\n"),
  );
}

// Run as a program, not when a test imports the list of packages.
if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) await main();
