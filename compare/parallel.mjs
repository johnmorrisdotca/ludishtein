// Many distances and searches in one call, on 1, 4 and every core: this package in TypeScript (workers), Python and Rust,
// beside RapidFuzz's cdist and cpdist from Python. Compare one language at a time. Writes results/parallel.json.
//
//   node compare/parallel.mjs --python <python with rapidfuzz, numpy and ludishtein>   after pnpm build
//   node compare/parallel.mjs --python <...> --print
//
// Without --python only TypeScript and Rust are measured, and without cargo no Rust.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, cpus, release, tmpdir, type } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { busy, versionOf } from "./bench.mjs";
import { seeded } from "./random-texts.mjs";
import { LISTS } from "./words.mjs";

const PYTHON = `
import json, sys, time
import numpy, rapidfuzz, ludishtein
from rapidfuzz import process
from rapidfuzz.distance import Levenshtein

folder = sys.argv[1]
def lines(name): return open(f"{folder}/{name}.txt", encoding="utf-8").read().splitlines()
words, queries, many, first, second = (lines(name) for name in ("words", "queries", "many", "first", "second"))
results = []
def timed(task, name, threads, run, total):
    total(run())
    best = float("inf")
    for _ in range(3):
        started = time.perf_counter(); got = run(); best = min(best, (time.perf_counter() - started) * 1000)
    results.append({"task": task, "name": name, "threads": threads, "time": best, "sum": total(got)})
every = lambda table: int(numpy.asarray(table).sum(dtype=numpy.int64))
mine = ludishtein.Matcher(words)
theirs = process.Matcher(words, Levenshtein.distance)
for threads in (1, 4, int(sys.argv[2])):
    for count in (1, 100, 1000):
        some = queries[:count]
        timed(f"table {count}", "ludishtein", threads, lambda: ludishtein.score_table(ludishtein.distance, some, words, threads=threads), every)
        timed(f"table {count}", "rapidfuzz", threads, lambda: process.cdist(some, words, scorer=Levenshtein.distance, dtype=numpy.int32, workers=threads), every)
    timed("pairs", "ludishtein", threads, lambda: ludishtein.score_pairs(ludishtein.distance, first, second, threads=threads), every)
    timed("pairs", "rapidfuzz", threads, lambda: process.cpdist(first, second, scorer=Levenshtein.distance, dtype=numpy.int32, workers=threads), every)
    for count, asked in ((1000, queries), (100000, many)):
        some = asked[:count]
        timed(f"closest {count}", "ludishtein", threads, lambda: mine.closest_many(some, 2, threads=threads), lambda all: sum(one.distance + 1 for one in all if one))
        def far(found):
            distances, places = numpy.asarray(found.scores)[:, 0], numpy.asarray(found.indices)[:, 0]
            return int((distances[places >= 0] + 1).sum())
        timed(f"closest {count}", "rapidfuzz", threads, lambda: theirs.topk(some, k=1, score_cutoff=2, workers=threads), far)
print(json.dumps({"version": rapidfuzz.__version__, "results": results}))
`;

const args = process.argv.slice(2);
const python = args.includes("--python") ? args[args.indexOf("--python") + 1] : undefined;
const cores = availableParallelism();

const words = await LISTS.english.words();
const { pick, mistype } = seeded(41);
const typed = (count) => Array.from({ length: count }, () => mistype(pick(words), 1 + (count % 2)));
const lists = { words, queries: typed(1000), many: typed(100000), first: [], second: [] };
for (let at = 0; at < 200000; at++) {
  lists.first.push(pick(words));
  lists.second.push(pick(words));
}

const before = await busy();
const { closestMany, distancePairs, distanceTable, stopWorkers } = await import("../dist/parallel.js");
const results = [];
// The best of three after one that is not timed.
async function timed(task, threads, run, total) {
  await run();
  let time = Number.POSITIVE_INFINITY;
  let got;
  for (let round = 0; round < 3; round++) {
    const start = performance.now();
    got = await run();
    time = Math.min(time, performance.now() - start);
  }
  results.push({ language: "TypeScript", task, name: "ludishtein", threads, time, sum: total(got) });
}
const every = (distances) => distances.reduce((sum, one) => sum + one, 0);
const found = (all) => all.reduce((sum, one) => sum + (one ? one.distance + 1 : 0), 0);
for (const threads of [1, 4, cores]) {
  // The workers are running, as after an earlier call. What the first call takes is measured further on.
  stopWorkers();
  if (threads > 1) await distancePairs(lists.first, lists.second, { threads, share: "always" });
  for (const count of [1, 100, 1000]) {
    const queries = lists.queries.slice(0, count);
    await timed(
      `table ${count}`,
      threads,
      () => distanceTable(queries, words, { threads }),
      (table) => every(table.distances),
    );
  }
  await timed("pairs", threads, () => distancePairs(lists.first, lists.second, { threads }), every);
  for (const [count, asked] of [
    [1000, lists.queries],
    [100000, lists.many],
  ]) {
    const queries = asked.slice(0, count);
    await timed(`closest ${count}`, threads, () => closestMany(queries, words, { threads, maxDistance: 2 }), found);
  }
}
// The first call, which has the workers to start.
const cold = [];
for (const count of [1, 100, 1000]) {
  stopWorkers();
  await new Promise((resolve) => setTimeout(resolve, 200));
  const start = performance.now();
  await distanceTable(lists.queries.slice(0, count), words);
  const time = performance.now() - start;
  const alone = results.find((one) => one.task === `table ${count}` && one.threads === 1).time;
  cold.push({ task: `table ${count}`, time, alone });
}
stopWorkers();

const folder = mkdtempSync(join(tmpdir(), "many-"));
let rapidfuzz;
try {
  for (const [name, list] of Object.entries(lists)) writeFileSync(join(folder, `${name}.txt`), `${list.join("\n")}\n`);
  if (python) {
    const out = execFileSync(python, ["-I", "-c", PYTHON, folder, String(cores)], {
      encoding: "utf8",
      maxBuffer: 1 << 24,
    });
    const { version, results: theirs } = JSON.parse(out);
    rapidfuzz = version;
    results.push(...theirs.map((one) => ({ language: "Python", ...one })));
  }
  if (spawnSync("cargo", ["--version"]).status === 0) {
    const manifest = fileURLToPath(new URL("../rust/benchmark/Cargo.toml", import.meta.url));
    const out = execFileSync(
      "cargo",
      ["run", "--release", "--quiet", "--manifest-path", manifest, "--bin", "many", "--", folder],
      {
        encoding: "utf8",
      },
    );
    results.push(...JSON.parse(out).map((one) => ({ language: "Rust", ...one })));
  }
} finally {
  rmSync(folder, { recursive: true, force: true });
}

// Every way has to come to the same sum, or one of them is wrong.
for (const one of results) {
  const want = results.find(({ task }) => task === one.task).sum;
  if (one.sum !== want) throw new Error(`${one.language} ${one.name}, ${one.task}: ${one.sum}, not ${want}`);
}

const output = {
  date: new Date().toISOString().slice(0, 10),
  cpu: cpus()[0].model,
  cores,
  system:
    type() === "Darwin"
      ? `macOS ${execFileSync("sw_vers", ["-productVersion"]).toString().trim()}`
      : `${type()} ${release()}`,
  node: process.versions.node,
  busy: Math.round(Math.max(before, await busy()) * 100) / 100,
  versions: {
    ...(rapidfuzz ? { rapidfuzz } : {}),
    "rapidfuzz (Rust)": "0.5.0",
    kotoba: versionOf("@johnmorrisdotca/kotoba"),
  },
  words: words.length,
  pairs: lists.first.length,
  results: results.map(({ sum, ...rest }) => rest),
  cold,
};
const text = `${JSON.stringify(output, (_key, value) => (typeof value === "number" && !Number.isInteger(value) ? Number(value.toPrecision(4)) : value), 1)}\n`;
if (args.includes("--print")) console.log(text);
else writeFileSync(new URL("./results/parallel.json", import.meta.url), text);
