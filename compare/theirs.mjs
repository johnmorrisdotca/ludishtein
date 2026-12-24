// The tests other packages publish about themselves, run on everyone. Each has the same texts or the same way of making them,
// the same work and the same figure as its author chose; what had to be changed is in `changed`, in English and in Japanese.
//
// Texts that cannot be made up again are fetched from the author's repository when the benchmark is run, at the one version whose
// fingerprint is written here, and kept beside the installed packages. None of them are in this repository.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as plain from "./plain.mjs";
import { edits, first, nearestTo, number, pairsOf, SEED, seeded } from "./random-texts.mjs";

const CACHE = fileURLToPath(new URL("./node_modules/.cache/their-tests/", import.meta.url));

async function fetched(repository, commit, path, fingerprint) {
  const file = join(CACHE, fingerprint);
  if (!existsSync(file)) {
    const answer = await fetch(`https://raw.githubusercontent.com/${repository}/${commit}/${path}`).catch(
      () => undefined,
    );
    if (!answer?.ok) return undefined;
    const bytes = Buffer.from(await answer.arrayBuffer());
    if (createHash("sha256").update(bytes).digest("hex") !== fingerprint)
      throw new Error(`${repository}/${path} is not the file it was`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, bytes);
  }
  return readFileSync(file, "utf8").replace(/^\ufeff/, "");
}

const ALNUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const text = (pick, letters, length) => Array.from({ length }, () => pick(letters)).join("");
// A string between quotes in somebody's JavaScript or TypeScript. The file is only read, never run.
const QUOTED = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g;
const quoted = (code) =>
  [...code.matchAll(QUOTED)].map(([, single, double]) => (single ?? double).replace(/\\(.)/g, "$1"));
const inTurn = (texts) => Array.from({ length: texts.length >> 1 }, (_, i) => [texts[i * 2], texts[i * 2 + 1]]);

const set = (name, measure, pairs, rest) => ({ name, calls: pairs.length, ...rest, ...pairsOf(measure, pairs) });

async function jsLevenshtein() {
  const code = await fetched(
    "gustf/js-levenshtein",
    "2f0829e179ef9205e010de73164d5862c69571f3",
    "bench.js",
    "e2738c1ee91d96f81ab7d420a0c4f4b4db775ed0a5706940aae98560bb94ba29",
  );
  return code
    ? ["paragraphs", "sentences", "words"].map((kind) => {
        const texts = quoted(code.split(new RegExp(`var ${kind} = \\[`))[1].split("\n];")[0]);
        return set(`${texts.length} ${kind}`, "levenshtein", inTurn(texts), { kind });
      })
    : [];
}

async function leven() {
  const code = await fetched(
    "sindresorhus/leven",
    "0c8c7f459c3bf29fcf4a0c679f7cced3c6c28a53",
    "bench.js",
    "7c66828a8b126802d44f3df50f05111e80f2487f7794451d5d15e6c5f28613c3",
  );
  if (!code) return [];
  const pairs = inTurn(quoted(code.split("function run(function_) {")[1].split("\n}")[0]));
  return [set(`${pairs.length} pairs, from one letter to a paragraph`, "levenshtein", pairs)];
}

async function distanceWasm() {
  const code = await fetched(
    "DemoMacro/nlptools",
    "547c0d9405c666f6e43b6577d9248860e97d6dc7",
    "playground/bench/distance.bench.ts",
    "cfd9acd2765b5a11b32d1f79fffe94a8fc621db1ca43be36827a22dda323515c",
  );
  if (!code) return [];
  const measures = [
    "levenshtein",
    "lcs",
    "jaccard",
    "cosine",
    "dice",
    "jaccardPairs",
    "cosinePairs",
    "damerau",
    "sift4",
    "smithWaterman",
    "ratcliffObershelp",
  ];
  const texts = ["SHORT", "MEDIUM", "LONG"].map((kind) => [
    kind.toLowerCase(),
    inTurn(quoted(code.split(`const ${kind}_STRINGS = [`)[1].split("\n];")[0])),
  ]);
  return measures.flatMap((measure) =>
    texts.map(([kind, pairs]) => set(`${measure}, ${kind}`, measure, pairs, { kind })),
  );
}

function stringMetrics() {
  const pairs = [
    ["ratio", "kitten", "sitting"],
    ["indel", "kitten", "sitting"],
    ["lcs", "kitten", "sitting"],
    ["partialRatio", "fuzzy", "fuzzy wuzzy was a bear"],
    ["tokenSortRatio", "new york mets", "mets york new"],
    ["tokenSetRatio", "mariners vs angels", "angels vs mariners"],
    ["levenshtein", "hello", "world"],
    ["jaroWinkler", "hello", "world"],
  ];
  return pairs.map(([measure, one, other]) =>
    set(
      `${measure}: ${one} and ${other}`,
      measure,
      Array.from({ length: 100 }, () => [one, other]),
    ),
  );
}

function rapidfuzzJs() {
  const { next, pick } = seeded(SEED);
  return [8, 32, 128, 1024].map((length) => {
    const pairs = Array.from({ length: length > 1000 ? 25 : 200 }, () => {
      const one = text(pick, LOWER, length);
      const other = [...one];
      for (let i = 0; i < Math.max(1, length >> 4); i++) other[Math.floor(next() * length)] = pick(LOWER);
      return [one, other.join("")];
    });
    return set(`${number(length)} letters`, "levenshtein", pairs, { length });
  });
}

// Three letters each of the Latin, Arabic and Tibetan scripts.
function fastestDamerau() {
  const { pick } = seeded(SEED);
  const letters = "abc\u0621\u0622\u0623\u0f21\u0f22\u0f23";
  return [4, 16, 64, 256, 1024, 4096].map((length) => {
    const pairs = Array.from({ length: Math.max(2, Math.min(1000, Math.floor(16384 / length))) }, () => [
      text(pick, letters, length),
      text(pick, letters, length),
    ]);
    return set(`${number(length)} letters`, "damerau", pairs, { length });
  });
}

function fastestLevenshtein() {
  const { pick } = seeded(SEED);
  return [4, 8, 16, 32, 64, 128, 256, 512, 1024].map((length) =>
    set(
      `${number(length)} letters`,
      "levenshtein",
      Array.from({ length: 500 }, () => [text(pick, ALNUM, length), text(pick, ALNUM, length)]),
      { length },
    ),
  );
}

function rapidfuzz() {
  const { next, pick } = seeded(SEED);
  const words = Array.from({ length: 100000 }, () => text(pick, LOWER, 5 + Math.floor(next() * 16)));
  const typed = words.filter((_word, at) => at % 100 === 0);
  return [
    {
      does: "everyPair",
      name: "1,000 words against 100,000",
      size: words.length,
      words,
      typed,
      wants: words.slice(0, 1000).map((word) => plain.levenshtein(typed[0], word)),
    },
  ];
}

const RATIOS = [
  "ratio",
  "partialRatio",
  "tokenSortRatio",
  "tokenSetRatio",
  "partialTokenSortRatio",
  "partialTokenSetRatio",
  "weightedRatio",
];
function rapidfuzzRatios() {
  const { pick } = seeded(SEED);
  const letters = `${ALNUM} \t\n\r\x0b\x0c!"#$%&'()*+,-./:;<=>?@[\\]^_\`{|}~`;
  return RATIOS.flatMap((measure) =>
    [1, 3, 7, 15, 31, 63, 95, 127, 191, 255, 383, 511].map((length) => {
      const one = text(pick, letters, length);
      const pairs = Array.from({ length: 200 }, () => [one, text(pick, letters, length)]);
      // The right answers take the longer to work out the longer the texts are: a few of them are worked out for the longest.
      const checked = length < 64 ? 100 : length < 200 ? 10 : 2;
      return {
        ...set(`${measure}, ${length} letters`, measure, pairs.slice(0, checked), { length }),
        calls: pairs.length,
        pairs,
      };
    }),
  );
}

async function symSpell({ quick }) {
  const from = (path, fingerprint) =>
    fetched("wolfgarbe/SymSpell", "91fe939e9c1259813ee817e95239629c5badf8ec", path, fingerprint);
  const queries = await from(
    "SymSpell.Benchmark/test_data/noisy_query_en_1000.txt",
    "d634d552d174ab34e32ecfb614a122873c75629083ab520b66f32d114ff2ecfe",
  );
  const lists = [
    await from(
      "SymSpell/frequency_dictionary_en_82_765.txt",
      "c604e1121e398ae7c7fbf777f11e0a0f2fa66eda932cb9fba1321466cf3acd7b",
    ),
    await from(
      "SymSpell.Benchmark/test_data/frequency_dictionary_en_500_000.txt",
      "b4c92de40c207fc5b4ad718f60fa27335a961030c4ffaf832a9b7d450c533d40",
    ),
  ];
  if (!queries || lists.some((list) => !list)) return [];
  const column = (list) => [
    ...new Set(
      list
        .split(/\r?\n/)
        .map((line) => line.split(/\s/)[0])
        .filter(Boolean),
    ),
  ];
  const typed = column(queries);
  return lists.flatMap((list) => {
    const words = quick ? column(list).slice(0, 1000) : column(list);
    const nearest = nearestTo(typed, words, 1, plain.osa, 3);
    return [1, 2, 3].map((limit) => ({
      does: "swaps",
      name: `${number(words.length)} words, ${edits(limit)}, a swap as one edit`,
      size: words.length,
      limit,
      words,
      typed,
      wants: first(nearest.map((all) => all.filter((far) => far <= limit))),
    }));
  });
}

async function mnemonist({ quick }) {
  const list = await fetched(
    "Yomguithereal/mnemonist",
    "aa77755152c2b885f716dc0c923ca54ecfd1675b",
    "benchmark/critbit/words.json",
    "c7700d54ad861459b2441b20493a33cddb8fcacea024c9fc861a82d3b83a0a2c",
  );
  if (!list) return [];
  const words = [...new Set(JSON.parse(list))].slice(0, quick ? 1000 : undefined);
  const { pick } = seeded(SEED);
  const typed = Array.from({ length: 200 }, () => pick(words));
  return (quick ? [1] : [1, 2, 3]).map((limit) => ({
    does: "within",
    name: `every one of ${number(words.length)} words ${edits(limit)}`,
    size: words.length,
    limit,
    words,
    typed,
    wants: typed
      .slice(0, 100)
      .map((one) =>
        words.reduce(
          (sum, word) =>
            sum + (Math.abs(word.length - one.length) <= limit && plain.levenshtein(one, word) <= limit ? 1 : 0),
          0,
        ),
      ),
  }));
}

// Texts between double quotes, and the limit that some pairs have.
const PAIR = /"((?:[^"\\\n]|\\.)*)",\s*(?:to:\s*)?"((?:[^"\\\n]|\\.)*)",?\s*(?:threshold:\s*)?(\d+)?/g;
const limitedPairs = (name, code) => {
  const found = [...code.matchAll(PAIR)].map(([, one, other, limit]) => ({
    pair: [one, other],
    limit: limit ? Number(limit) : null,
  }));
  const pairs = found.map(({ pair }) => pair);
  return {
    does: "limited",
    name,
    calls: pairs.length,
    pairs,
    limits: found.map(({ limit }) => limit),
    wants: pairs.map(([one, other]) => plain.levenshtein(one, other)),
  };
};

async function levenjs() {
  const code = await fetched(
    "mammothb/levenjs",
    "54b6c9df6c7413fc4cc38f14f12915067db50d0e",
    "bench.js",
    "b653ac4f6eabbbc14b9ed9de742cfc4a834b87cfc4d8c1ee0d42f5322c6c0edb",
  );
  const cases = {
    oneWord: "one word",
    shortTextSmallDiff: "a short sentence",
    shortTextSimilarSmallDiff: "a short sentence that starts and ends the same",
    longTextSmallDiff: "a long text, few differences",
    longTextMax3: "a long text, few differences, a limit of 3",
    longTextMax20: "a long text, few differences, a limit of 20",
    longTextManyDiff: "a long text, many differences",
    longTextManyDiff40: "a long text, many differences, a limit of 40",
  };
  return code
    ? Object.entries(cases).map(([key, name]) =>
        limitedPairs(name, code.split(`const ${key} = (fn) => {`)[1].split("\n};")[0]),
      )
    : [];
}

async function ukkonen() {
  const code = await fetched(
    "sunesimonsen/ukkonen",
    "d4968b3129beea9000d5240e7a849f2ad7dd9ff9",
    "bench.js",
    "ed414fc3d26ab5b00a2a8805ecb8482013eecb8ea4a4db89f2447ec9b933514d",
  );
  if (!code) return [];
  return code
    .split(/\nsuite\(/)
    .slice(1)
    .map((part) =>
      limitedPairs(
        quoted(part)[0].replace("Edit distance on ", "").replace("Edit distance ", ""),
        part.replace(/from:\s*/g, "").slice(part.indexOf(",")),
      ),
    );
}

async function rapidFuzzy() {
  const code = await fetched(
    "derodero24/rapid-fuzzy",
    "9eedd3bec6929de188e8193381ea5d6a56a83966",
    "__test__/bench-fixtures.ts",
    "8bd4fbb569f2527c29fb6043daa45548f3c35553aa5e46aaffccb4d4a40845b1",
  );
  if (!code) return [];
  const [pairs, alike] = ["pairs", "equalLengthPairs"].map((name) =>
    inTurn(quoted(code.split(`export const ${name}: [string, string][] = [`)[1].split("\n];")[0])),
  );
  return [
    ...["levenshtein", "similarity", "damerau", "jaroWinkler", "dicePairs"].map((measure) =>
      set(`${measure}, ${pairs.length} pairs`, measure, pairs),
    ),
    set(`hamming, ${alike.length} pairs`, "hamming", alike),
  ];
}

const few = (make) => async (options) =>
  options.quick ? (await make(options)).filter((_task, at) => at % 5 === 0) : make(options);

/** Run like those in tasks.mjs. `of` is whose test it is. `rapid` is which ways of calling RapidFuzz belong in it. */
export const THEIRS = {
  "their-benchmark": {
    of: "fastest-levenshtein",
    url: "https://github.com/ka-weihe/fastest-levenshtein",
    title: "fastest-levenshtein's own benchmark: 500 pairs of random characters and digits",
    like: "short",
    rapid: ["one", "many"],
    tasks: few(fastestLevenshtein),
  },
  "their-benchmark-js-levenshtein": {
    of: "js-levenshtein",
    url: "https://github.com/gustf/js-levenshtein",
    title: "js-levenshtein's own benchmark: paragraphs, sentences and words",
    like: "short",
    rapid: ["one", "many"],
    tasks: jsLevenshtein,
  },
  "their-benchmark-leven": {
    of: "leven",
    url: "https://github.com/sindresorhus/leven",
    title: "leven's own benchmark: pairs from one character to a paragraph",
    like: "short",
    rapid: ["one", "many"],
    tasks: leven,
  },
  "their-benchmark-levenjs": {
    of: "levenjs",
    url: "https://github.com/mammothb/levenjs",
    title: "levenjs's own benchmark: from one word to long strings, some with a limit",
    changed: [
      "leven is given the limit in the way its present version takes it, { maxDistance }.",
      "leven には、いまの版の書き方（{ maxDistance }）で上限を渡している。",
    ],
    like: "short",
    rapid: ["one"],
    tasks: levenjs,
  },
  "their-benchmark-ukkonen": {
    of: "ukkonen",
    url: "https://github.com/sunesimonsen/ukkonen",
    title: "ukkonen's own benchmark: from one word to long strings, some with a limit",
    like: "short",
    rapid: ["one"],
    tasks: ukkonen,
  },
  "their-benchmark-rapid-fuzzy": {
    of: "rapid-fuzzy",
    url: "https://github.com/derodero24/rapid-fuzzy",
    title: "rapid-fuzzy's own benchmark: a few pairs for each measure",
    like: "measures",
    rapid: ["one"],
    tasks: rapidFuzzy,
  },
  "their-benchmark-rapidfuzz-js": {
    of: "rapidfuzz-js",
    url: "https://github.com/sarunast/rapidfuzz-js/blob/main/BENCHMARKS.md",
    title: "rapidfuzz-js's own benchmark: pairs with a few typos",
    like: "short",
    rapid: ["one", "many"],
    tasks: rapidfuzzJs,
  },
  "their-benchmark-rapidfuzz": {
    of: "RapidFuzz",
    url: "https://github.com/rapidfuzz/RapidFuzz#benchmark",
    title: "RapidFuzz's own benchmark: 1,000 words against 100,000, every distance",
    changed: [
      "Those that take one pair at a time do 10 of the 1,000 words, and the time is for each distance.",
      "1組ずつ計算するものは、1,000語のうち10語だけ。時間は距離一つあたり。",
    ],
    like: "short",
    tasks: rapidfuzz,
  },
  "their-benchmark-rapidfuzz-ratios": {
    of: "RapidFuzz",
    url: "https://github.com/rapidfuzz/RapidFuzz/blob/main/bench/benchmark_fuzz.py",
    title: "RapidFuzz's own benchmark of its ratios: one string against others of the same length",
    changed: [
      "12 of its 256 lengths, against 200 others and not 1,000.",
      "長さは256種類のうち12種類、相手は1,000個ではなく200個。",
    ],
    like: "measures",
    rapid: ["one", "many"],
    tasks: few(rapidfuzzRatios),
  },
  "their-benchmark-string-metrics-wasm": {
    of: "string-metrics-wasm",
    url: "https://github.com/3leaps/string-metrics-wasm",
    title: "string-metrics-wasm's own benchmark: one pair for each measure",
    like: "measures",
    rapid: ["one", "many"],
    tasks: stringMetrics,
  },
  "their-benchmark-distance-wasm": {
    of: "distance-wasm",
    url: "https://github.com/DemoMacro/nlptools",
    title: "distance-wasm's own benchmark: short, medium and long strings",
    like: "measures",
    rapid: ["one"],
    tasks: few(distanceWasm),
  },
  "their-benchmark-fastest-damerau-levenshtein": {
    of: "fastest-damerau-levenshtein",
    url: "https://github.com/nadalaba/fastest-damerau-levenshtein",
    title: "fastest-damerau-levenshtein's own benchmark: a swap as one edit, three alphabets",
    changed: [
      "No emoji, which some packages count as one character and others as two, and fewer pairs of the long strings.",
      "絵文字は、1文字と数えるものと2文字と数えるものがあるので、使っていない。長い文字列は組の数を減らした。",
    ],
    like: "measures",
    rapid: ["one", "many"],
    tasks: few(fastestDamerau),
  },
  "their-benchmark-symspell": {
    of: "SymSpell",
    url: "https://github.com/wolfgarbe/SymSpell",
    title: "SymSpell's own benchmark: 1,000 misspelled words",
    changed: [
      "The original is in C# and is not included: these are its JavaScript ports.",
      "元の C# 版は含まない。ここにあるのは JavaScript 用に移植されたもの。",
    ],
    like: "indexes",
    rapid: ["one", "many"],
    tasks: symSpell,
  },
  "their-benchmark-mnemonist": {
    of: "mnemonist",
    url: "https://github.com/Yomguithereal/mnemonist",
    title: "mnemonist's own benchmark: every word within a limit",
    changed: ["Limits of 1, 2 and 3, on its list of words.", "上限は1、2、3。単語は mnemonist のリスト。"],
    like: "indexes",
    rapid: ["many"],
    tasks: mnemonist,
  },
};
for (const [name, benchmark] of Object.entries(THEIRS)) {
  const lookups = /symspell|mnemonist/.test(name);
  Object.assign(
    benchmark,
    lookups ? { unit: "microseconds per word", scale: 1e3 } : { unit: "nanoseconds per call", scale: 1e6 },
  );
}
