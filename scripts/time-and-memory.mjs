// Fills the measured tables of docs/guides/time-and-memory.md, in both languages. Run it on a quiet machine, after `pnpm build`.
//
//   node scripts/time-and-memory.mjs            measure, print and write
//   node scripts/time-and-memory.mjs --print    measure and print only
//   node scripts/time-and-memory.mjs --only growth,first    only these tables; the names are the keys of TABLES below
//   node scripts/time-and-memory.mjs --dist <a folder with another build>
//
// Most of it is much the same on any machine: how much longer something takes when the strings or the list are twice as long, and
// bytes. Only the table of first calls has times. How many words a lookup checks was counted by compare/facts.mjs. The other
// packages are called as in the benchmarks, by compare/packages.mjs, which needs `pnpm install` in compare/.

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { OURS } from "../compare/figures.mjs";
import { PACKAGES } from "../compare/packages.mjs";
import { LISTS } from "../compare/words.mjs";

const args = process.argv.slice(2);
const dist = args.includes("--dist")
  ? resolve(args[args.indexOf("--dist") + 1])
  : fileURLToPath(new URL("../dist", import.meta.url));
const { closest, distance, editOperations, jaroWinkler, lcsLength, matcher, nearDuplicates, partialRatio, ranker } =
  await import(pathToFileURL(`${dist}/index.js`));

// The same strings in every run.
let seed = 17;
function below(n) {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) % n;
}
const letters = (n) => Buffer.from(Uint8Array.from({ length: n }, () => 97 + below(26))).toString();
function spoil(text, edits) {
  let out = text;
  for (let i = 0; i < edits; i++) {
    const at = below(out.length);
    out = out.slice(0, at) + letters(1) + out.slice(at + 1);
  }
  return Buffer.from(out).toString();
}
const dictionary = await LISTS.dictionary.words();
for (let i = dictionary.length - 1; i > 0; i--) {
  const j = below(i + 1);
  [dictionary[i], dictionary[j]] = [dictionary[j], dictionary[i]];
}

const unlike = (n) => Array.from({ length: 4 }, () => [letters(n), letters(n)]);
const alike = (n) => Array.from({ length: 4 }, () => letters(n)).map((text) => [text, spoil(text, 8)]);
const each = (list, run) => (i) => run(...list[i % list.length]);
const asked = (words, edits) =>
  Array.from({ length: 256 }, () => [edits === 0 ? letters(9) : spoil(words[below(words.length)], edits)]);
const list = (n) => dictionary.slice(0, n);
const other = (name) => PACKAGES[name].load(`${dist}/index.js`);
// The functions of an index in compare/packages.mjs: one returns the closest word, the other every word within the limit.
const indexed = ({ prepare, within }, words) => (prepare ? prepare(words) : within(words, 2));
const mistyped = Array.from({ length: 256 }, () => letters(7)).map((word) => [word, spoil(word, 2)]);

// What is measured in a process of its own, so that nothing done earlier counts.
const FIRST = {
  short: () => each(mistyped, (a, b) => distance(a, b)),
  long: () => each(unlike(100), (a, b) => distance(a, b)),
  lookup: () => ((find) => each(asked(list(10000), 1), (typed) => find(typed, 2)))(matcher(list(10000))),
};
const CALLS = {
  short: FIRST.short,
  limit: () => each(alike(1000), (a, b) => distance(a, b, 10)),
  lookup: FIRST.lookup,
  closest: () => ((words) => each(asked(words, 1), (typed) => closest(typed, words, 2)))(list(500)),
  ranker: () => each(asked(list(10000), 1), ranker(list(10000))),
  operations: () => each(mistyped, editOperations),
};
async function settle() {
  for (let i = 0; i < 4; i++) {
    globalThis.gc();
    await new Promise((done) => setTimeout(done, 5));
  }
  const { arrayBuffers, heapUsed } = process.memoryUsage();
  return { arrayBuffers, all: arrayBuffers + heapUsed };
}
const CHILDREN = {
  // Bytes a word that a prepared list keeps.
  async prepared(what, size) {
    const make = { matcher, later: matcher, ranker }[what];
    const words = list(Number(size));
    make(["warm up", "first"])("warm");
    const before = await settle();
    const kept = make(words);
    // Lookups with no close match make a matcher cut its words again, for 3 edits and then for 4 and 5.
    if (what === "later") for (let i = 0; i < 200; i++) kept(letters(12));
    const after = await settle();
    return kept && (after.all - before.all) / words.length;
  },
  // The same for an index of another package, made for a limit of 2.
  async index(name, size) {
    const theirs = await other(name);
    const words = list(Number(size));
    // Looked up too, because some of it may be made by the first lookups. Once before, so that the compiled code is not counted.
    const build = (some) => {
      const find = indexed(theirs, some);
      for (const [typed] of asked(some, 1)) find(typed, 2);
      return find;
    };
    for (let i = 0; i < 5; i++) build(list(1000));
    const before = await settle();
    const kept = build(words);
    const after = await settle();
    return kept && (after.all - before.all) / words.length;
  },
  // Bytes of the typed arrays and the WebAssembly memory that a distance function keeps once it has compared some strings.
  // Node does not count WebAssembly memory with the typed arrays. Ordinary arrays cannot be told from compiled code.
  // This package is loaded already when a child starts, so what it takes then is measured by loaded() and added.
  async kept(name) {
    const memories = [];
    WebAssembly.Instance = new Proxy(WebAssembly.Instance, {
      construct(Instance, given) {
        const instance = new Instance(...given);
        memories.push(...Object.values(instance.exports).filter((one) => one instanceof WebAssembly.Memory));
        return instance;
      },
    });
    const before = await settle();
    const measure = name === OURS ? distance : (await other(name)).pairs.levenshtein;
    for (const [a, b] of [...unlike(8), ...unlike(1000)]) measure(a, b);
    const { arrayBuffers } = await settle();
    return memories.reduce((sum, { buffer }) => sum + buffer.byteLength, arrayBuffers - before.arrayBuffers);
  },
  // Bytes, typed arrays included, that one comparison of two strings of 1,000 characters leaves behind.
  async pair(name) {
    const run = each(unlike(1000), (await other(name)).pairs.levenshtein);
    for (let i = 0; i < 2000; i++) run(i);
    const used = () => process.memoryUsage().heapUsed + process.memoryUsage().arrayBuffers;
    const rounds = Array.from({ length: 9 }, () => {
      globalThis.gc();
      const before = used();
      for (let i = 0; i < 200; i++) run(i);
      return (used() - before) / 200;
    });
    return Math.max(0, rounds.sort((x, y) => x - y)[4]);
  },
  // Bytes that one call leaves behind for the garbage collector, once it is warm.
  async call(what) {
    const run = CALLS[what]();
    for (let i = 0; i < 20000; i++) run(i);
    // The compiler takes and gives back room on the heap as well, so the middle one of several rounds counts.
    const rounds = Array.from({ length: 9 }, () => {
      globalThis.gc();
      const before = process.memoryUsage().heapUsed;
      for (let i = 0; i < 1000; i++) run(i);
      return (process.memoryUsage().heapUsed - before) / 1000;
    });
    return rounds.sort((x, y) => x - y)[4];
  },
  // Nanoseconds for the first call, for each of the next nine, and for one of many.
  async first(what) {
    const run = FIRST[what]();
    const timed = (from, times) => {
      const start = process.hrtime.bigint();
      for (let i = from; i < from + times; i++) run(i);
      return Number(process.hrtime.bigint() - start) / times;
    };
    const cold = [timed(0, 1), timed(1, 9), timed(10, 990)];
    timed(1000, 50000);
    return [...cold, Math.min(...Array.from({ length: 10 }, () => timed(0, 5000)))];
  },
};
if (args[0] === "--child") {
  const [, kind, ...rest] = args;
  console.log(JSON.stringify(await CHILDREN[kind](...rest)));
  process.exit();
}
const node = (...given) =>
  JSON.parse(
    execFileSync(process.execPath, ["--expose-gc", "--min-semi-space-size=64", "--max-semi-space-size=64", ...given], {
      encoding: "utf8",
    }),
  );
const child = (...given) => node(fileURLToPath(import.meta.url), "--child", ...given, "--dist", dist);
// Bytes of the tables that a part of the package makes when it is loaded.
const loaded = (file) =>
  node(
    "--input-type=module",
    "-e",
    `const all = () => (gc(), process.memoryUsage().arrayBuffers); const before = all(); await import(${JSON.stringify(pathToFileURL(`${dist}/${file}.js`).href)}); console.log(all() - before);`,
  );

const LENGTHS = [2048, 4096, 8192, 16384];
const SIZES = [31250, 62500, 125000, 250000, 500000];

// What is measured, what twice as much should make of the time, the sizes, and the work for one of them.
const ROWS = [
  [
    "`distance`, unrelated, 8 to 32 characters",
    "`distance`、似ていない 8〜32 文字",
    "2",
    [8, 16, 32],
    (n) => each(unlike(n), (a, b) => distance(a, b)),
  ],
  [
    "`distance`, unrelated, 2,048 to 16,384 characters",
    "`distance`、似ていない 2,048〜16,384 文字",
    "4",
    LENGTHS,
    (n) => each(unlike(n), (a, b) => distance(a, b)),
  ],
  [
    "`distance`, 8 characters changed, 16,384 to 131,072 characters",
    "`distance`、8 文字違いの 16,384〜131,072 文字",
    "1 to 2",
    [16384, 32768, 65536, 131072],
    (n) => each(alike(n), (a, b) => distance(a, b)),
  ],
  [
    "`distance` with a limit of 3, unrelated, 2,048 to 16,384 characters",
    "`distance`（上限 3）、似ていない 2,048〜16,384 文字",
    "1",
    LENGTHS,
    (n) => each(unlike(n), (a, b) => distance(a, b, 3)),
  ],
  [
    "`lcsLength`, unrelated, 2,048 to 16,384 characters",
    "`lcsLength`、似ていない 2,048〜16,384 文字",
    "4",
    LENGTHS,
    (n) => each(unlike(n), lcsLength),
  ],
  [
    "`jaroWinkler`, unrelated, 2,048 to 16,384 characters",
    "`jaroWinkler`、似ていない 2,048〜16,384 文字",
    "2",
    LENGTHS,
    (n) => each(unlike(n), (a, b) => jaroWinkler(a, b)),
  ],
  [
    "`editOperations`, unrelated, 512 to 4,096 characters",
    "`editOperations`、似ていない 512〜4,096 文字",
    "4",
    [512, 1024, 2048, 4096],
    (n) => each(unlike(n), editOperations),
  ],
  [
    "`partialRatio`, 256 to 2,048 characters in a string ten times as long",
    "`partialRatio`、10 倍の長さの文字列の中の 256〜2,048 文字",
    "4 to 6",
    [256, 512, 1024, 2048],
    (n) => each([[letters(n), letters(n * 10)]], partialRatio),
  ],
  ["`matcher`, building the index", "`matcher` の索引の作成", "2", SIZES, (n) => () => matcher(list(n))],
  [
    "`matcher`, a word with one typo",
    "`matcher`、1 文字違いの単語",
    "1 to 2",
    SIZES,
    (n) => each(asked(list(n), 1), matcher(list(n))),
  ],
  [
    "`matcher`, no close match, limit 2",
    "`matcher`、近い単語がない（上限 2）",
    "1 to 2",
    SIZES,
    (n) => ((find) => each(asked(list(n), 0), (typed) => find(typed, 2)))(matcher(list(n))),
  ],
  [
    "`matcher`, no close match, no limit",
    "`matcher`、近い単語がない（上限なし）",
    "2",
    SIZES,
    (n) => each(asked(list(n), 0), matcher(list(n))),
  ],
  [
    "`closest`",
    "`closest`",
    "2",
    SIZES,
    (n) => ((words) => each(asked(words, 1), (typed) => closest(typed, words)))(list(n)),
  ],
  [
    "`nearDuplicates`, limit 1",
    "`nearDuplicates`（上限 1）",
    "2 to 4",
    SIZES.slice(0, 3),
    (n) =>
      (
        (words) => () =>
          nearDuplicates(words, 1)
      )(list(n)),
  ],
  [
    "`ranker`, one lookup",
    "`ranker` の検索",
    "1 to 2",
    SIZES.slice(0, 4),
    (n) => each(asked(list(n), 1), ranker(list(n))),
  ],
];

// The other packages. `distance`, `matcher` and `closest` of this one are measured beside them, on the same strings and lists.
const STRINGS = ["fastest-levenshtein", "js-levenshtein", "leven", "levenjs", "rapidfuzz-js", "ukkonen"];
const INDEXES = [["rapidfuzz-js", "`createMatcher`"], ["mnemonist (SymSpell)"], ["mnemonist (Pass-Join)"]];
const SCANS = [
  ["fastest-levenshtein", "`closest`"],
  ["leven", "`closestMatch`"],
];
const LISTED = [12500, 25000, 50000, 100000];
const NO_LIMIT = new Set(["fastest-levenshtein", "js-levenshtein"]);

function timed(run, times) {
  const start = performance.now();
  for (let i = 0; i < times; i++) run(i);
  return (performance.now() - start) / times;
}
// The sizes take turns, and the fastest of several rounds counts: whatever else the machine does only adds time.
function growth(sizes, make) {
  const jobs = sizes.map((n) => ({ n, run: make(n), times: 1, best: Number.POSITIVE_INFINITY }));
  for (const job of jobs) while (timed(job.run, job.times) * job.times < 4 && job.times < 1 << 20) job.times *= 2;
  for (let round = 0; round < 9; round++)
    for (const job of jobs) job.best = Math.min(job.best, timed(job.run, job.times));
  // The slope of a straight line through the logarithms.
  const points = jobs.map(({ n, best }) => [Math.log2(n), Math.log2(best)]);
  const middle = [0, 1].map((k) => points.reduce((sum, point) => sum + point[k], 0) / points.length);
  return (
    2 **
    (points.reduce((sum, [x, y]) => sum + (x - middle[0]) * (y - middle[1]), 0) /
      points.reduce((sum, [x]) => sum + (x - middle[0]) ** 2, 0))
  );
}
const table = (rows) =>
  rows.map((row, i) => `| ${row.join(" | ")} |${i === 0 ? `\n|${row.map(() => "---|").join("")}` : ""}`).join("\n");
const whole = (n) => Math.round(n).toLocaleString("en-CA");

const about = [new Date().toISOString().slice(0, 10), cpus()[0].model, `Node ${process.versions.node}`];
const measured = { en: `\n\nMeasured on ${about.join(", ")}.`, ja: `\n\n測定：${about.join("、")}` };
const mega = (n) => (n / 1e6).toFixed(2);
const grown = (sizes, make) => growth(sizes, make).toFixed(1);

// Each returns the table in English and in Japanese.
const TABLES = {
  growth() {
    const rows = ROWS.map(([en, ja, expected, sizes, make]) => {
      const times = grown(sizes, make);
      console.log(`${en}: x${times}, expected x${expected}`);
      return { en, ja, expected, times };
    });
    return {
      en:
        table([
          ["What is measured", "Expected", "Measured"],
          ...rows.map(({ en, expected, times }) => [en, `×${expected.replace(" to ", " to ×")}`, `**×${times}**`]),
        ]) + measured.en,
      ja:
        table([
          ["測ったもの", "予想", "実測"],
          ...rows.map(({ ja, expected, times }) => [ja, `${expected.replace(" to ", "〜")} 倍`, `**${times} 倍**`]),
        ]) + measured.ja,
    };
  },
  async "other-strings"() {
    const pairs = Object.fromEntries(
      [8, 16, 32, ...LENGTHS].map((n) => [n, { unrelated: unlike(n), similar: alike(n) }]),
    );
    const rows = [];
    for (const name of ["`distance`", ...STRINGS]) {
      const ours = name === "`distance`";
      const {
        limited,
        pairs: { levenshtein },
      } = ours ? { limited: distance, pairs: { levenshtein: distance } } : await other(name);
      // An option that a package does not know is silently ignored, and the row would show the time without a limit.
      if (!NO_LIMIT.has(name) && limited(...pairs[2048].unrelated[0], 3) > 4)
        throw new Error(`${name} ignores the limit`);
      const over = (kind, run) => (n) => each(pairs[n][kind], run);
      const times = [
        grown(
          [8, 16, 32],
          over("unrelated", (a, b) => levenshtein(a, b)),
        ),
        grown(
          LENGTHS,
          over("unrelated", (a, b) => levenshtein(a, b)),
        ),
        grown(
          LENGTHS,
          over("similar", (a, b) => levenshtein(a, b)),
        ),
        NO_LIMIT.has(name)
          ? "–"
          : grown(
              LENGTHS,
              over("unrelated", (a, b) => limited(a, b, 3)),
            ),
      ];
      const bytes = ours
        ? [loaded("distance") + child("kept", OURS), child("pair", OURS)]
        : [child("kept", name), child("pair", name)];
      rows.push({ name: ours ? OURS : name, times, bytes: [whole(bytes[0] / 1000), whole(bytes[1])] });
      console.log(name, ...times, ...rows.at(-1).bytes);
    }
    const cells = (sign) =>
      rows.map(({ name, times, bytes }) => [name, ...times.map((x) => (x === "–" ? x : sign(x))), ...bytes]);
    return {
      en:
        table([
          [
            "Twice as long",
            "Unrelated, 8 to 32 characters",
            "Unrelated, 2,048 to 16,384",
            "8 characters changed, 2,048 to 16,384",
            "Unrelated, limit 3, 2,048 to 16,384",
            "Memory kept, kB",
            "Garbage per call, bytes",
          ],
          ...cells((x) => `×${x}`),
        ]) + measured.en,
      ja:
        table([
          [
            "長さが 2 倍になると",
            "似ていない 8〜32 文字",
            "似ていない 2,048〜16,384 文字",
            "8 文字違いの 2,048〜16,384 文字",
            "似ていない 2,048〜16,384 文字、上限 3",
            "保持するメモリー（kB）",
            "呼び出しごとのガベージ（バイト）",
          ],
          ...cells((x) => `${x} 倍`),
        ]) + measured.ja,
    };
  },
  async "other-lists"() {
    const lists = Object.fromEntries(LISTED.map((n) => [n, { words: list(n), typed: asked(list(n), 1) }]));
    const rows = [];
    const add = (name, code, build, lookup, bytes) => {
      rows.push({ name, code, build, lookup, bytes });
      console.log(name, code ?? "", build, lookup, ...bytes);
    };
    const bytes = (kind, name) => [10000, 100000].map((n) => whole(child(kind, name, String(n))));
    const lookups = (find) => (n) => ((look) => each(lists[n].typed, (typed) => look(typed, 2)))(find(lists[n].words));
    add(
      OURS,
      "`matcher`",
      grown(LISTED, (n) => () => matcher(lists[n].words)),
      grown(LISTED, lookups(matcher)),
      bytes("prepared", "matcher"),
    );
    for (const [name, code] of INDEXES) {
      const theirs = await other(name);
      add(
        name,
        code,
        grown(LISTED, (n) => () => indexed(theirs, lists[n].words)),
        grown(
          LISTED,
          lookups((words) => indexed(theirs, words)),
        ),
        bytes("index", name),
      );
    }
    add(
      OURS,
      "`closest`",
      "–",
      grown(
        LISTED,
        lookups((words) => (typed, limit) => closest(typed, words, limit)),
      ),
      ["–", "–"],
    );
    for (const [name, code] of SCANS) {
      const theirs = await other(name);
      add(
        name,
        code,
        "–",
        grown(
          LISTED,
          lookups((words) => (typed, limit) => theirs.closest(typed, words, NO_LIMIT.has(name) ? undefined : limit)),
        ),
        ["–", "–"],
      );
    }
    const cells = (sign, called) =>
      rows.map(({ name, code, build, lookup, bytes: [few, many] }) => [
        called(name, code),
        build === "–" ? build : sign(build),
        sign(lookup),
        few,
        many,
      ]);
    return {
      en:
        table([
          [
            "Twice as many words",
            "Building the index",
            "One lookup",
            "Bytes per word, 10,000 words",
            "Bytes per word, 100,000 words",
          ],
          ...cells(
            (x) => `×${x}`,
            (name, code) => (code ? `${name}, ${code}` : name),
          ),
        ]) + measured.en,
      ja:
        table([
          [
            "単語の数が 2 倍になると",
            "索引の作成",
            "1 回の検索",
            "1 語あたりのバイト数（10,000 語）",
            "1 語あたりのバイト数（100,000 語）",
          ],
          ...cells(
            (x) => `${x} 倍`,
            (name, code) => (code ? `${name} の ${code}` : name.replace(" (", "（").replace(")", "）")),
          ),
        ]) + measured.ja,
    };
  },
  work() {
    const { work } = JSON.parse(readFileSync(new URL("../compare/results/facts.json", import.meta.url), "utf8"));
    const found = work.filter(({ about: kind, limit }) => kind === "size" && limit === 2);
    const unlucky = (name, kind, most) =>
      work.find((row) => row.about === "unlucky" && row.list === name && row.kind === kind && row.limit === most);
    const hard = [
      unlucky("order numbers", "near", 2),
      unlucky("English words", "far"),
      unlucky("order numbers", "far"),
    ];
    const counted = (size, names) => [
      ...found.map((row) => [size(whole(row.size)), whole(row.looked), whole(row.compared)]),
      ...hard.map((row, i) => [names[i](whole(row.size)), whole(row.looked), whole(row.compared)]),
    ];
    return {
      en: table([
        ["The list and the lookup", "Checked", "Compared"],
        ...counted(
          (n) => `${n} dictionary words, a match within 2 edits`,
          [
            (n) => `${n} order numbers, a match within 2 edits`,
            (n) => `${n} English words, no close match, no limit`,
            (n) => `${n} order numbers, no close match, no limit`,
          ],
        ),
      ]),
      ja: table([
        ["リスト", "見た単語", "比べた単語"],
        ...counted(
          (n) => `辞書の単語 ${n} 語、2 文字違いまでに見つかる`,
          [
            (n) => `注文番号 ${n} 件、2 文字違いまでに見つかる`,
            (n) => `英単語 ${n} 語、近い単語も上限もない`,
            (n) => `注文番号 ${n} 件、近い番号も上限もない`,
          ],
        ),
      ]),
    };
  },
  bytes() {
    const rows = [10000, 100000, 500000].map((n) => [
      whole(n),
      ...["matcher", "later", "ranker"].map((what) => whole(child("prepared", what, String(n)))),
    ]);
    return {
      en: table([
        ["Bytes per word, by the number of words", "`matcher`", "`matcher`, indexed for 3 to 5 edits too", "`ranker`"],
        ...rows,
      ]),
      ja: table([
        [
          "リストの単語数と、1 語あたりのバイト数",
          "`matcher`",
          "`matcher`（3〜5 文字違い用の索引も作ったあと）",
          "`ranker`",
        ],
        ...rows,
      ]),
    };
  },
  async once() {
    const { LONG_WASM } = await import(pathToFileURL(`${dist}/long-wasm.js`));
    const { memory } = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(LONG_WASM, "base64"))).exports;
    const [all, extra, match, pair, jaro] = ["index", "extra", "match", "distance", "jaro"].map((file) =>
      mega(loaded(file)),
    );
    const long = mega(memory.buffer.byteLength);
    return {
      en: table([
        ["What you import", "MB"],
        ["Everything", all],
        ["Everything in `/extra`", extra],
        ["Only `matcher`", match],
        ["Only `distance`", pair],
        ["Only `jaroWinkler`", jaro],
        ["Added by the first long string", long],
      ]),
      ja: table([
        ["import するもの", "MB"],
        ["すべて", all],
        ["`/extra` のすべて", extra],
        ["`matcher` だけ", match],
        ["`distance` だけ", pair],
        ["`jaroWinkler` だけ", jaro],
        ["長い文字列を初めて比べたときに増える分", long],
      ]),
    };
  },
  calls() {
    const calls = Object.fromEntries(Object.keys(CALLS).map((what) => [what, whole(child("call", what))]));
    return {
      en: table([
        ["One call", "Bytes"],
        ["`distance`, 7 characters", calls.short],
        ["`distance`, 1,000 characters, limit 10", calls.limit],
        ["`matcher`, one lookup", calls.lookup],
        ["`closest`, 500 words", calls.closest],
        ["`editOperations`, 7 characters", calls.operations],
        ["`ranker`, one lookup in 10,000", calls.ranker],
      ]),
      ja: table([
        ["1 回の呼び出し", "バイト"],
        ["`distance`、7 文字", calls.short],
        ["`distance`、1,000 文字、上限 10", calls.limit],
        ["`matcher` の検索", calls.lookup],
        ["`closest`、500 語", calls.closest],
        ["`editOperations`、7 文字", calls.operations],
        ["`ranker` の検索、10,000 語", calls.ranker],
      ]),
    };
  },
  first() {
    const first = Object.fromEntries(
      Object.keys(FIRST).map((what) => {
        const runs = Array.from({ length: 15 }, () => child("first", what));
        return [
          what,
          [0, 1, 2, 3]
            .map((k) => (runs.map((run) => run[k]).sort((x, y) => x - y)[7] / 1000).toPrecision(2))
            .map((time) => (Number(time) >= 100 ? whole(Number(time)) : String(Number(time)))),
        ];
      }),
    );
    return {
      en: table([
        ["Microseconds per call", "1st", "2nd to 10th", "11th to 1,000th", "Warm"],
        ["`distance`, 7 characters", ...first.short],
        ["`distance`, 100 characters", ...first.long],
        ["`matcher`, a lookup in 10,000 words", ...first.lookup],
      ]),
      ja: table([
        ["1 回あたりのマイクロ秒", "1 回目", "2〜10 回目", "11〜1,000 回目", "十分に呼んだあと"],
        ["`distance`、7 文字", ...first.short],
        ["`distance`、100 文字", ...first.long],
        ["`matcher`、10,000 語から検索", ...first.lookup],
      ]),
    };
  },
};
const names = args.includes("--only") ? args[args.indexOf("--only") + 1].split(",") : Object.keys(TABLES);
const pages = Object.entries({ en: "docs/guides/time-and-memory.md", ja: "docs/guides/ja/time-and-memory.md" }).map(
  ([language, file]) => ({ language, file, url: new URL(`../${file}`, import.meta.url) }),
);
const place = (name) => new RegExp(`(<!-- table:${name} -->\n)[^]*?(<!-- /table:${name} -->)`);
// A name without a place on the pages is an error at once, not after ten minutes of measuring.
if (!args.includes("--print"))
  for (const { file, url } of pages)
    for (const name of names)
      if (!place(name).test(readFileSync(url, "utf8"))) throw new Error(`${file} has no place for the table "${name}"`);
const made = {};
for (const name of names) made[name] = await TABLES[name]();
for (const { language, url } of pages) {
  if (args.includes("--print")) for (const name of names) console.log(`\n${name}\n${made[name][language]}`);
  else
    writeFileSync(
      url,
      names.reduce(
        (page, name) => page.replace(place(name), (_, open, close) => `${open}\n${made[name][language]}\n\n${close}`),
        readFileSync(url, "utf8"),
      ),
    );
}
