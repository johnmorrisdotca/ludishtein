// What can be counted instead of timed: the size of each package, what it brings with it, what it is written in and what it can
// do, and how much of a list our search really compares. Writes results/facts.json.
//
//   node compare/facts.mjs
//   node compare/facts.mjs --python <python with rapidfuzz>
//   node compare/facts.mjs --tests                      count the tests in each package's repository again, from GitHub
//   node compare/facts.mjs --print                      show it, write nothing

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { Session } from "node:inspector/promises";
import { createRequire } from "node:module";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setFlagsFromString } from "node:v8";
import { gunzipSync, gzipSync } from "node:zlib";
import { snapshot, versionOf } from "./bench.mjs";
import { OURS } from "./figures.mjs";
import { madeUpWords, realWords, unluckyWords } from "./list-tasks.mjs";
import { installed, PACKAGES } from "./packages.mjs";
import { EXTRA, MEASURES, RATIOS } from "./pair-tasks.mjs";
import { RAPIDFUZZ } from "./rapidfuzz.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const bytes = (files) => ({
  size: files.reduce((sum, file) => sum + file.length, 0),
  gzipped: files.reduce((sum, file) => sum + gzipSync(file, { level: 9 }).length, 0),
});
const filesIn = (folder) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));

// ---- What each package weighs ----

// What the benchmarks import of each. Anything compiled that comes with it is counted as well.
const USED = {
  "fastest-levenshtein": 'export { closest, distance } from "fastest-levenshtein"',
  "js-levenshtein": 'export { default } from "js-levenshtein"',
  leven: 'export { closestMatch, default } from "leven"',
  levenjs: 'export { default } from "levenjs"',
  ukkonen: 'export { default } from "ukkonen"',
  talisman: 'export { default } from "talisman/metrics/levenshtein"',
  "rapidfuzz-js": 'export * from "rapidfuzz-js"; export * from "rapidfuzz-js/fuzz"',
  "string-metrics-wasm": 'export * from "@3leaps/string-metrics-wasm"',
  "distance-wasm": 'export * from "@nlptools/distance-wasm"',
  "rapid-fuzzy": 'export * from "rapid-fuzzy"',
  didyoumean2: 'export { default } from "didyoumean2"',
  "symspell-ts": 'export { SymSpell, Verbosity } from "symspell-ts"',
  "node-symspell": 'export { default } from "node-symspell"',
  "mnemonist (SymSpell)": 'module.exports = require("mnemonist/symspell")',
  "spellchecker-wasm": 'export * from "spellchecker-wasm"',
  "mnemonist (Pass-Join)": 'module.exports = require("mnemonist/passjoin-index")',
  "mnemonist (BK-tree)": 'module.exports = require("mnemonist/bk-tree")',
  liblevenshtein: 'export { Builder } from "liblevenshtein"',
  "fastest-damerau-levenshtein": 'export { closest, compare } from "fastest-damerau-levenshtein"',
  "damerau-levenshtein": 'export { default } from "damerau-levenshtein"',
};

const binaries = (folder) => (existsSync(folder) ? filesIn(folder).filter((file) => /\.(wasm|node)$/.test(file)) : []);

async function weigh(contents, folder, compiled = []) {
  const { build } = await import("esbuild");
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: folder },
    bundle: true,
    minify: true,
    write: false,
    format: "esm",
    platform: "node",
    loader: { ".wasm": "empty", ".node": "empty" },
    logLevel: "silent",
    external: ["*.node", "*.wasm"],
  });
  const code = bytes([Buffer.from(outputFiles[0].contents)]);
  if (!compiled.length) return code;
  const { size, gzipped } = bytes(compiled.map((file) => readFileSync(file)));
  return { size: code.size + size, gzipped: code.gzipped + gzipped, compiled: gzipped };
}

/** Every package that comes along when this one is installed. */
function brought(name, from = join(here, "node_modules"), found = new Set()) {
  const folder = [join(from, name, ""), join(here, "node_modules", name)].find((path) =>
    existsSync(join(path, "package.json")),
  );
  for (const needed of Object.keys(json(join(folder, "package.json")).dependencies ?? {})) {
    if (found.has(needed)) continue;
    found.add(needed);
    brought(needed, join(folder, "node_modules"), found);
  }
  return found;
}

// ---- What each package is written in ----

// A WebAssembly file names its languages in a section of its own, "producers".
const compiledFrom = (file) => {
  const text = readFileSync(file).toString("latin1");
  if (/rustc|\.cargo|Rust/.test(text)) return "Rust";
  if (/clang|emscripten|GCC/i.test(text)) return "C++";
  throw new Error(`${file} does not say what it was written in`);
};

function language(name) {
  const folder = installed(name);
  const about = json(join(folder, "package.json"));
  const platform = Object.keys(about.optionalDependencies ?? {})
    .map(installed)
    .find(existsSync);
  const native = platform && binaries(platform).find((file) => file.endsWith(".node"));
  if (native) return { language: compiledFrom(native), form: "native" };
  const [wasm] = binaries(folder);
  if (wasm) return { language: compiledFrom(wasm), form: "WebAssembly" };
  const files = filesIn(folder).filter((file) => !relative(folder, file).startsWith("node_modules"));
  const scripts = files.filter((file) => /\.[cm]?js$/.test(file)).map((file) => readFileSync(file, "utf8"));
  if (scripts.some((code) => code.includes("Generated by CoffeeScript"))) return { language: "CoffeeScript" };
  // WebAssembly can also be inside a script, as text.
  const inside = files.find((file) => /_bg\.js$|wasm.*\.js$/.test(file) && /AGFzbQ/.test(readFileSync(file, "utf8")));
  if (inside || files.some((file) => file.endsWith("Cargo.toml"))) return { language: "Rust", form: "WebAssembly" };
  const typed =
    files.some((file) => /(^|[^d])\.[cm]?ts$/.test(file) && !/\.d\.[cm]?ts$/.test(file)) ||
    (about.devDependencies?.typescript &&
      files.some((file) => /^(dist|esm)\/.*\.d\.[cm]?ts$/.test(relative(folder, file))));
  return { language: typed ? "TypeScript" : "JavaScript" };
}

// ---- What each package can do ----

// What a package exports and the benchmarks do not use, because it does something else by that name or because a benchmark of its own
// would say nothing new. Each is looked up in the installed package.
const talisman = (name) => () =>
  typeof createRequire(import.meta.url)(`talisman/metrics/${name}`).default === "function" ||
  typeof createRequire(import.meta.url)(`talisman/metrics/${name}`) === "function";
const exported = (path, name) => async () => (await import(pathToFileURL(installed(path)).href))[name] !== undefined;
const required = (path, name) => () => createRequire(import.meta.url)(path)[name] !== undefined;
const [WASM, METRICS, JS] = [
  "@nlptools/distance-wasm/distance_wasm.js",
  "@3leaps/string-metrics-wasm/dist/index.js",
  "rapidfuzz-js/dist/index.js",
];
const OWN_WAY = {
  talisman: {
    dicePairs: talisman("dice"),
    jaccard: talisman("jaccard"),
    overlap: talisman("overlap"),
    tversky: talisman("tversky"),
    mongeElkan: talisman("monge-elkan"),
  },
  "string-metrics-wasm": { commonSubstring: exported(METRICS, "substringSimilarity") },
};
const ALSO = {
  "distance-wasm": { byName: exported(WASM, "compare"), share: exported(WASM, "levenshtein_normalized") },
  "string-metrics-wasm": { byName: exported(METRICS, "score"), share: exported(METRICS, "normalized_levenshtein") },
  "rapid-fuzzy": {
    records: required("rapid-fuzzy", "FuzzyObjectIndex"),
    limited: required("rapid-fuzzy", "levenshteinManyU32"),
    share: required("rapid-fuzzy", "normalizedLevenshtein"),
  },
  "rapidfuzz-js": {
    many: exported(JS, "scorePairs"),
    share: exported("rapidfuzz-js/dist/algorithms/levenshtein/index.js", "normalizedSimilarity"),
  },
};
/** What it does besides measuring two texts, by the names in labels.mjs. */
const doing = (has) => ({
  closest: has.closest ?? has.prepare ?? has.within,
  prepared: has.prepare ?? has.within,
  several: has.several ?? has.within,
  swaps: has.swaps,
  folded: has.folded,
  duplicates: has.duplicates,
  ranking: has.ranking ?? has.best,
  records: has.records,
  operations: has.operations,
  limited: has.limited,
  // Some answer with the limit itself for anything above it, so that nobody can tell that from an answer that is just the limit.
  told: has.limited && has.limited("aaaaaaaa", "bbbbbbbb", 2) > 2,
  many: has.every ?? has.batch,
});

async function features(build, python) {
  const all = {};
  for (const [name, { package: from, load: loaded, ask }] of Object.entries(PACKAGES)) {
    if (ask || (!from && name !== OURS)) continue;
    const has = await loaded(build);
    const also = [];
    for (const [key, is] of Object.entries(ALSO[name] ?? {})) if (await is()) also.push(key);
    const own = [];
    for (const [key, is] of Object.entries(OWN_WAY[name] ?? {})) if (await is()) own.push(key);
    const folder = from && installed(from);
    const about = from && json(join(folder, "package.json"));
    const typed = !from || about.types || about.typings || filesIn(folder).some((file) => file.endsWith(".d.ts"));
    all[name] = {
      measures: [...MEASURES, "similarity", ...RATIOS, ...EXTRA].filter((measure) => has.pairs?.[measure]),
      ...(own.length ? { own } : {}),
      does: [
        ...Object.entries(doing(has))
          .filter(([, is]) => is)
          .map(([key]) => key),
        ...(name === OURS ? ["byName", "share"] : also),
        ...(typed ? ["types"] : []),
        ...(from && language(from).form === "native" ? [] : ["page"]),
      ],
    };
  }
  if (python) {
    const code =
      "import json, sys; sys.argv = ['', '/dev/stdin', 'one', '0']\n" +
      RAPIDFUZZ.split("given = json")[0] +
      "\nfrom rapidfuzz import process\n" +
      /SCORERS = \{[^}]+\}/.exec(RAPIDFUZZ)[0] +
      "\nprint(json.dumps({'measures': list(SCORERS), 'operations': hasattr(Levenshtein, 'editops'), 'matcher': hasattr(process, 'Matcher'), 'many': hasattr(process, 'cdist')}))";
    const found = JSON.parse(execFileSync(python, ["-I", "-c", code], { encoding: "utf8" }));
    // Its calls take a limit (score_cutoff), a function that prepares the texts (processor) and a number of cores (workers).
    all.RapidFuzz = {
      measures: found.measures,
      does: [
        "closest",
        ...(found.matcher ? ["prepared", "several", "duplicates"] : []),
        "swaps",
        "folded",
        "ranking",
        ...(found.operations ? ["operations"] : []),
        "limited",
        "told",
        ...(found.many ? ["many", "cores"] : []),
        "share",
      ],
    };
  }
  return all;
}

// Checked by hand: a package that would belong in these benchmarks, and why it is not in them.
const ABSENT = [
  {
    name: "StringZilla",
    package: "stringzilla",
    version: "5.3.2",
    date: "2026-12-23",
    why: ["no edit distance in the npm package", "npm のパッケージには編集距離の関数がない"],
  },
];

// ---- How many tests each package has ----

const TESTS =
  /(?<![.\w])(?:it|test|bench\.test|t\.test)(?:\.(?:each|prop|only|concurrent|failing))*\s*[(`]|^\s*(?:async )?def test_|#\[(?:wasm_bindgen_)?(?:test|rstest)\]/gm;
const countTests = (files) => files.reduce((sum, code) => sum + (code.match(TESTS)?.length ?? 0), 0);

/** The text files in a .tar.gz, read in memory: nothing is written and nothing is run. */
function* textsIn(archive) {
  const tar = gunzipSync(archive);
  const field = (at, from, length) => tar.toString("latin1", at + from, at + from + length).split("\0")[0];
  for (let at = 0; at + 512 <= tar.length; ) {
    const size = Number.parseInt(field(at, 124, 12), 8) || 0;
    const name = `${field(at, 345, 155)}/${field(at, 0, 100)}`;
    if (/\.(?:[cm]?[jt]sx?|py|rs|coffee)$/.test(name))
      yield { name, code: tar.toString("utf8", at + 512, at + 512 + size) };
    at += 512 + Math.ceil(size / 512) * 512;
  }
}

async function testsOf(repository, version) {
  for (const place of [`refs/tags/v${version}`, `refs/tags/${version}`, "HEAD"]) {
    const answer = await fetch(`https://codeload.github.com/${repository}/tar.gz/${place}`).catch(() => undefined);
    if (!answer?.ok) continue;
    const files = [...textsIn(Buffer.from(await answer.arrayBuffer()))].filter(
      ({ name }) =>
        /(?:^|[/_.-])(?:tests?|specs?|__tests?__)(?:[/_.-]|$)/i.test(name) &&
        !/node_modules|fixtures|\.d\.ts$/.test(name),
    );
    return { repository, at: place === "HEAD" ? "HEAD" : version, tests: countTests(files.map(({ code }) => code)) };
  }
  return undefined;
}

async function tests(packages) {
  const own = readdirSync(join(here, "../test"))
    .filter((file) => file.endsWith(".test.ts"))
    .map((file) => readFileSync(join(here, "../test", file), "utf8"));
  const all = { [OURS]: { at: packages[OURS].version, tests: countTests(own) } };
  const asked = new Map();
  for (const [name, { package: from, version }] of Object.entries(packages)) {
    if (name === OURS) continue;
    const repository =
      name === "RapidFuzz"
        ? "rapidfuzz/RapidFuzz"
        : `${json(installed(`${from}/package.json`)).repository?.url ?? json(installed(`${from}/package.json`)).repository ?? ""}`
            .replace(/^github:/, "github.com/")
            .match(/(?:github\.com[/:]|^)([\w.-]+\/[\w.-]+?)(?:\.git)?(?:$|[/#])/)?.[1];
    if (!repository) continue;
    if (!asked.has(from)) asked.set(from, await testsOf(repository, version));
    if (asked.get(from)) all[name] = asked.get(from);
  }
  return all;
}

// ---- RapidFuzz ----

function rapidfuzz(python) {
  const [folder, version] = execFileSync(
    python,
    ["-I", "-c", "import rapidfuzz, os; print(os.path.dirname(rapidfuzz.__file__)); print(rapidfuzz.__version__)"],
    { encoding: "utf8" },
  )
    .trim()
    .split("\n");
  const files = filesIn(folder).filter((file) => /\.(so|pyd|py)$/.test(file));
  const compiled = files.filter((file) => !file.endsWith(".py"));
  if (!compiled.some((file) => /cpp/.test(file))) throw new Error("This RapidFuzz has none of its C++ in it");
  return {
    package: "rapidfuzz",
    version,
    language: "C++",
    form: "Python",
    dependencies: 0,
    ...bytes(files.map((file) => readFileSync(file))),
    compiled: bytes(compiled.map((file) => readFileSync(file))).gzipped,
    whole: true,
  };
}

// ---- How much of a list is really compared ----

// The functions of the build are counted while they run. A word is looked at when the letters in it are set against those of
// the search word, and compared when its distance is worked out.
const MARKS = {
  looked: [
    ["pieces.js", "const near =", "reachable("],
    ["match.js", "function farther(", "const theirs"],
  ],
  compared: [
    ["match.js", "function editsTo(", "typedWord.length"],
    ["match.js", "function editsAfter(", "passed !== word.length"],
  ],
};

async function counting(session, folder, work) {
  await session.post("Profiler.takePreciseCoverage");
  const after = await work();
  const { result } = await session.post("Profiler.takePreciseCoverage");
  const times = ([file, start, mark]) => {
    const code = readFileSync(join(folder, file), "utf8");
    const opens = code.indexOf(start);
    const at = code.indexOf(mark, opens);
    if (opens < 0 || at < 0)
      throw new Error(
        `The build has changed: "${start}" with "${mark}" is no longer in ${file}. Bring MARKS in facts.mjs up to date`,
      );
    const script = result.find(({ url }) => url === pathToFileURL(join(folder, file)).href);
    let inner;
    for (const { ranges } of script?.functions ?? []) {
      for (const range of ranges)
        if (
          range.startOffset <= at &&
          at < range.endOffset &&
          (!inner || range.endOffset - range.startOffset <= inner.endOffset - inner.startOffset)
        )
          inner = range;
    }
    return inner?.count ?? 0;
  };
  return {
    ...Object.fromEntries(
      Object.entries(MARKS).map(([name, marks]) => [name, marks.reduce((sum, mark) => sum + times(mark), 0)]),
    ),
    ...after,
  };
}

async function work() {
  // Code that the engine has optimised is not counted in full.
  for (const flag of ["--no-opt", "--no-maglev", "--no-sparkplug"]) setFlagsFromString(flag);
  const { build, folder: made } = snapshot();
  const folder = realpathSync(made);
  const rows = [];
  try {
    const { matcher } = await import(pathToFileURL(join(folder, basename(build))).href);
    // One session for all of it: a second one is only told how often whole functions ran.
    const session = new Session();
    session.connect();
    await session.post("Profiler.enable");
    await session.post("Profiler.startPreciseCoverage", { callCount: true, detailed: true });
    const count = async (about, words, typed) => {
      const find = matcher(words);
      const { looked, compared, found } = await counting(session, folder, () => {
        let found = 0;
        for (const one of typed) if (find(one, about.limit)) found++;
        return { found };
      });
      const all = words.length * typed.length;
      rows.push({
        ...about,
        size: words.length,
        questions: typed.length,
        found,
        looked: looked / typed.length,
        compared: compared / typed.length,
        share: compared / all,
      });
    };
    for (const size of [1000, 10000, 100000]) {
      const { words, typed } = madeUpWords(size);
      for (const limit of [1, 2, 3, undefined]) await count({ about: "size", limit }, words, typed.slice(0, 500));
    }
    const english = await realWords("english");
    const readings = await realWords("readings");
    for (const [list, { words, typed }] of [
      ["english", english],
      ["readings", readings],
    ])
      for (const limit of [1, 2, 3, undefined]) await count({ about: "list", list, limit }, words, typed.slice(0, 500));
    for (const length of [3, 4, 5, 6, 7, 8])
      await count(
        { about: "length", list: "english", length, limit: 2 },
        english.words,
        english.typed.filter((one) => one.length === length).slice(0, 300),
      );
    for (const { list, kind, words, typed } of await unluckyWords())
      for (const limit of [2, undefined])
        await count({ about: "unlucky", list, kind, limit }, words, typed.slice(0, 300));
    session.disconnect();
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  return rows;
}

// ---- All of it ----

export async function facts({ python, count } = {}) {
  const packages = {};
  const dist = join(here, "../dist");
  packages[OURS] = {
    package: json(join(here, "../package.json")).name,
    version: json(join(here, "../package.json")).version,
    language: "TypeScript",
    // The bytes every WebAssembly file starts with, as text.
    ...(readdirSync(dist).some(
      (file) => file.endsWith(".js") && readFileSync(join(dist, file), "utf8").includes("AGFzbQ"),
    )
      ? { form: "WebAssembly" }
      : {}),
    licence: json(join(here, "../package.json")).license,
    dependencies: Object.keys(json(join(here, "../package.json")).dependencies ?? {}).length,
    ...(await weigh('export * from "./index.js"', dist)),
    parts: {
      distance: await weigh('export { distance } from "./index.js"', dist),
      closest: await weigh('export { closest } from "./index.js"', dist),
      matcher: await weigh('export { matcher } from "./index.js"', dist),
      splitter: await weigh('export { splitter } from "./index.js"', dist),
      extra: await weigh('export * from "./extra.js"', dist),
      "small distance": await weigh('export { distance } from "./small.js"', dist),
      small: await weigh('export * from "./small.js"', dist),
    },
  };
  for (const [name, { package: from }] of Object.entries(PACKAGES)) {
    if (!from) continue;
    const platform = Object.keys(json(installed(`${from}/package.json`)).optionalDependencies ?? {}).find((one) =>
      existsSync(installed(one)),
    );
    const compiled = platform ? binaries(installed(platform)) : binaries(installed(from));
    packages[name] = {
      package: from,
      version: versionOf(from),
      ...language(from),
      licence:
        json(installed(`${from}/package.json`)).license ??
        readFileSync(installed(`${from}/LICENSE`), "utf8")
          .match(/\w+ License/)?.[0]
          .replace(" License", ""),
      dependencies: brought(from).size,
      ...(USED[name] ? await weigh(USED[name], here, compiled) : {}),
    };
  }
  if (python) packages.RapidFuzz = rapidfuzz(python);
  const { build, folder } = snapshot();
  try {
    const can = await features(build, python);
    return {
      date: new Date().toISOString().slice(0, 10),
      packages,
      features: can,
      ...(count ? { tests: await tests(packages) } : {}),
      absent: ABSENT,
      work: await work(),
    };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** One line for each package and for each count. */
export function factsText({ packages, features: can = {}, tests: counted = {}, ...lists }) {
  const round = (_key, value) =>
    typeof value === "number" && !Number.isInteger(value) ? Number(value.toPrecision(4)) : value;
  const parts = Object.entries(lists).map(
    ([name, value]) =>
      `  ${JSON.stringify(name)}: ${Array.isArray(value) ? `[\n${value.map((one) => `    ${JSON.stringify(one, round)}`).join(",\n")}\n  ]` : JSON.stringify(value, round)}`,
  );
  const named = (key, all) =>
    `  ${JSON.stringify(key)}: {\n${Object.entries(all)
      .map(([name, one]) => `    ${JSON.stringify(name)}: ${JSON.stringify(one, round)}`)
      .join(",\n")}\n  },\n`;
  return `{\n${named("packages", packages)}${named("features", can)}${named("tests", counted)}${parts.join(",\n")}\n}\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const python = args.includes("--python") ? args[args.indexOf("--python") + 1] : undefined;
  const file = join(here, "results/facts.json");
  const before = existsSync(file) ? json(file) : {};
  const found = await facts({ python, count: args.includes("--tests") || !before.tests });
  found.tests ??= before.tests;
  // Without a Python, what was written down about RapidFuzz before is kept.
  if (!python && before.packages)
    for (const part of ["packages", "features"])
      if (before[part]?.RapidFuzz) found[part].RapidFuzz = before[part].RapidFuzz;
  if (args.includes("--print")) console.log(factsText(found));
  else writeFileSync(file, factsText(found));
}
