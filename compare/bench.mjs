// Measures ludishtein-match and other packages that do the same work. The rules are in README.md, beside this file.
//
//   node compare/bench.mjs                              every benchmark
//   node compare/bench.mjs real-lists modes             some of them: the names are in tasks.mjs and theirs.mjs
//   node compare/bench.mjs --python <python with rapidfuzz and numpy>
//   node compare/bench.mjs --words <a file of words>    a list of your own in place of the large dictionary, one word on each line
//   node compare/bench.mjs --machine "Apple M5 Max"     what to call this computer, where the system does not know
//   node compare/bench.mjs --only ludishtein-match,leven
//   node compare/bench.mjs --packages <your.mjs>      add packages of your own, written as in packages.mjs
//   node compare/bench.mjs --save results.json          keep the results; benchmarks already in the file are kept unless run again
//   node compare/bench.mjs --resume --save <file>       go on where a run was stopped
//   node compare/bench.mjs --add --save <file> ratios   only the tests of a benchmark that are not in the file yet
//   node compare/bench.mjs --quick                      a small look at everything, good for nothing but testing the benchmarks

import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { cpus, release, tmpdir, totalmem } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { setTimeout as pause } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { BENCHMARKS } from "./benchmarks.mjs";
import { OURS, RAPID, RAPID_ALL, RAPID_ONE } from "./figures.mjs";
import { reason, run } from "./jobs.mjs";
import { installed, PACKAGES } from "./packages.mjs";
import { SEED } from "./random-texts.mjs";
import { RAPIDFUZZ } from "./rapidfuzz.mjs";

const here = fileURLToPath(import.meta.url);
const dist = join(dirname(here), "../dist");
const PATIENCE = 240_000;
// Megabytes for one package: enough for the largest index, and never more than half of what the computer has.
const MEMORY = Math.min(8000, Math.floor(totalmem() / 2 ** 21));
const PYTHON = { [RAPID_ONE]: "one", [RAPID]: "many", [RAPID_ALL]: "all" };

export const packagesOf = async (file) => ({
  ...PACKAGES,
  ...(file ? (await import(pathToFileURL(resolve(file)).href)).default : {}),
});

// ---- One package, in a process of its own: a line of JSON for each task ----
// It ends before the first task with another measure, and that one starts in a new process. Node calls a function
// faster while a loop has only ever called that one, so a package with many functions would be measured slower than one
// with a single function.

async function child([file, name, start, build, extra]) {
  const { tasks, scale, quick } = JSON.parse(readFileSync(file, "utf8"));
  const packages = await packagesOf(extra);
  const has = await packages[name].load(build);
  if (packages[name].ask) has.ask = packages[name].ask;
  const from = Number(start);
  const other = tasks.findIndex((task, at) => at > from && task.measure !== tasks[from].measure);
  for (const task of tasks.slice(from, other === -1 ? tasks.length : other))
    process.stdout.write(`${JSON.stringify(await run(task, has, { scale, quick }))}\n`);
}

// ---- The benchmarks ----

/** Runs one package through a list of tasks. A task that ends its process is written down as failed, and the next one starts anew. */
function runner({ file, build, python, packages: extra }) {
  const start = (name, from) => {
    if (PYTHON[name])
      return spawn(python, ["-I", "-c", RAPIDFUZZ, file, PYTHON[name], String(from)], {
        env: { ...process.env, RAPIDFUZZ_IMPLEMENTATION: "cpp" },
        stdio: ["ignore", "pipe", "pipe"],
      });
    return spawn(
      process.execPath,
      [
        "--no-warnings",
        "--expose-gc",
        `--max-old-space-size=${MEMORY}`,
        here,
        "--child",
        file,
        name,
        String(from),
        build,
        ...(extra ? [extra] : []),
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
  };
  return async (name, tasks) => {
    const results = [];
    const about = {};
    while (results.length < tasks) {
      const from = results.length;
      const worker = start(name, from);
      let errors = "";
      let late = false;
      let timer;
      const wait = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          late = true;
          worker.kill();
        }, PATIENCE);
      };
      wait();
      worker.stderr.on("data", (text) => {
        errors = `${errors}${text}`.slice(-4000);
      });
      const done = new Promise((settle) => worker.on("close", settle));
      for await (const line of createInterface({ input: worker.stdout })) {
        wait();
        const one = JSON.parse(line);
        if (one.version) Object.assign(about, one);
        else results.push(one);
      }
      const code = await done;
      clearTimeout(timer);
      if (results.length >= tasks) break;
      if (code === 0 && results.length > from) continue;
      const message = late
        ? `it took over ${PATIENCE / 60000} minutes`
        : /heap out of memory/i.test(errors)
          ? "it ran out of memory"
          : reason(
              errors
                .trim()
                .split("\n")
                .findLast((line) => /error/i.test(line)) ?? "it stopped",
            );
      // One that cannot even be started fails everywhere, for the same reason.
      if (results.length === from && !late && !/out of memory/.test(message) && from === 0)
        return { results: Array.from({ length: tasks }, () => ({ failed: message })), about };
      results.push({ failed: message });
    }
    return { results, about };
  };
}

const LARGE = ["words", "typed", "wants", "wantsFree", "pairs", "plain", "limits", "rows"];
// How many different pairs of texts a test has is kept with it: a processor learns the way through a few that repeat.
const slim = (task) => ({
  ...Object.fromEntries(Object.entries(task).filter(([key]) => !LARGE.includes(key))),
  ...(task.pairs ? { different: new Set(task.pairs.map((pair) => JSON.stringify(pair))).size } : {}),
});

/** The slower of two runs of the same package, task by task. */
const slower = (one, other) =>
  one.map((first, at) =>
    first.time !== undefined && other[at].time !== undefined
      ? {
          ...(first.time >= other[at].time ? first : other[at]),
          wrong: Math.max(first.wrong, other[at].wrong),
          runs: [first.time, other[at].time],
        }
      : first,
  );

export const versionOf = (name) => JSON.parse(readFileSync(installed(`${name}/package.json`), "utf8")).version;

const show = (one) => {
  if (one.time === undefined) return one.failed ? `could not: ${one.failed}` : "-";
  const time = one.time >= 100 ? one.time.toFixed(0) : one.time.toPrecision(3);
  return one.wrong ? `${time} (${one.wrong} answers differ)` : time;
};

/** How much of the computer is in use when no benchmark is running, from 0 to 1. */
export async function busy() {
  const spent = () =>
    cpus().map(({ times: { idle, ...rest } }) => [idle, Object.values(rest).reduce((sum, one) => sum + one, idle)]);
  const before = spent();
  await pause(500);
  const [idle, all] = spent().reduce(
    ([idle, all], [one, other], at) => [idle + one - before[at][0], all + other - before[at][1]],
    [0, 0],
  );
  return all ? 1 - idle / all : 0;
}

const progress = (words = "") =>
  process.stderr.isTTY && process.stderr.write(`\r${words.padEnd(70)}${words ? "" : "\r"}`);

async function runBenchmark(name, options, before) {
  const {
    title,
    unit,
    scale,
    like = name,
    rapid = ["one", "many", "all"],
    of,
    url,
    changed,
    tasks: make,
  } = BENCHMARKS[name];
  const started = performance.now();
  const load = await busy();
  const all = await make(options);
  const tasks = before ? all.filter((task) => !before.tasks.some((one) => one.name === task.name)) : all;
  if (!tasks.length) return before;
  const folder = mkdtempSync(join(tmpdir(), "benchmark-"));
  const file = join(folder, "tasks.json");
  writeFileSync(file, JSON.stringify({ tasks, scale, quick: options.quick }));
  const go = runner({ ...options, file });
  const turn = Object.keys(BENCHMARKS).indexOf(name);
  const others = [
    ...Object.entries(options.known)
      .filter(
        ([one, { benchmarks }]) => !one.startsWith(OURS) && (benchmarks.includes(like) || benchmarks.includes(name)),
      )
      .map(([one]) => one),
    ...(options.python ? Object.keys(PYTHON).filter((one) => rapid.includes(PYTHON[one])) : []),
  ];
  // Every benchmark starts with another package, so none always has the coolest or the busiest computer.
  const first = turn % (others.length || 1);
  const own = Object.entries(options.known)
    .filter(([one, { benchmarks }]) => one.startsWith(OURS) && (benchmarks.includes(like) || benchmarks.includes(name)))
    .map(([one]) => one);
  const names = [...own, ...others.slice(first), ...others.slice(0, first)].filter(
    (one) => !options.only || options.only.includes(one),
  );
  const packages = {};
  const ours = [];
  try {
    for (const one of names) {
      progress(`${name}: ${one}`);
      const { results, about } = await go(one, tasks.length);
      if (one.startsWith(OURS)) ours.push(one);
      if (results.every((result) => result.none)) continue;
      packages[one] = results;
      const { package: from } = options.known[one] ?? {};
      if (about.version) Object.assign(options.versions, { rapidfuzz: about.version, python: about.python });
      else if (from) options.versions[from] = versionOf(from);
    }
    // Ours is run again at the end, so what the computer does meanwhile cannot help it. The slower time counts.
    if (names.length > ours.length) {
      for (const one of ours)
        if (packages[one]) packages[one] = slower(packages[one], (await go(one, tasks.length)).results);
    }
  } finally {
    progress();
    rmSync(folder, { recursive: true, force: true });
  }
  // Saved and shown in the order of packages.mjs, whatever order they ran in.
  const order = [...Object.keys(options.known), ...Object.keys(PYTHON)].filter((one) => packages[one]);
  const sorted = Object.fromEntries(order.map((one) => [one, packages[one]]));
  const table = Object.fromEntries(
    tasks.map((task, at) => [
      task.name,
      Object.fromEntries(Object.entries(sorted).map(([one, results]) => [one, show(results[at])])),
    ]),
  );
  console.log(`\n${title} (${unit}, lower is better)`);
  for (const [task, times] of Object.entries(table)) {
    console.log(`  ${task}`);
    for (const [one, time] of Object.entries(times)) if (time !== "-") console.log(`    ${one.padEnd(32)} ${time}`);
  }
  const result = {
    title,
    unit,
    ...(of ? { of, url, ...(changed ? { changed } : {}) } : {}),
    date: new Date().toISOString().slice(0, 10),
    build: options.version,
    busy: Math.max(load, await busy()),
    seconds: Math.round((performance.now() - started) / 1000),
    tasks: tasks.map(slim),
    packages: sorted,
  };
  return before
    ? together(
        before,
        result,
        all.map((task) => task.name),
      )
    : result;
}

/** A benchmark with the tests that were measured later put in their places. */
export function together(before, added, names) {
  const NOT = { none: "it was not in this test" };
  const at = (one, name) => one.tasks.findIndex((task) => task.name === name);
  const order = [...new Set([...names, ...before.tasks.map((task) => task.name)])].filter(
    (name) => at(before, name) >= 0 || at(added, name) >= 0,
  );
  const from = (name) => (at(added, name) >= 0 ? added : before);
  const packages = [...new Set([...Object.keys(added.packages), ...Object.keys(before.packages)])];
  return {
    ...before,
    date: added.date,
    busy: Math.max(before.busy, added.busy),
    seconds: before.seconds + added.seconds,
    tasks: order.map((name) => from(name).tasks[at(from(name), name)]),
    packages: Object.fromEntries(
      packages.map((one) => [one, order.map((name) => from(name).packages[one]?.[at(from(name), name)] ?? NOT)]),
    ),
  };
}

// ---- The results ----

const round = (_key, value) =>
  typeof value === "number" && !Number.isInteger(value) ? Number(value.toPrecision(5)) : value;

/** Readable and easy to compare: one line for each task and each package. */
export function text({ benchmarks, ...about }) {
  const lines = (items, indent) => items.join(`,\n${indent}`);
  const shown = Object.entries(benchmarks).map(([name, { tasks, packages, ...rest }]) => {
    const head = Object.entries(rest).map(([key, value]) => `${JSON.stringify(key)}: ${JSON.stringify(value, round)}`);
    return `    ${JSON.stringify(name)}: {
      ${lines(head, "      ")},
      "tasks": [
        ${lines(
          tasks.map((task) => JSON.stringify(task)),
          "        ",
        )}
      ],
      "packages": {
        ${lines(
          Object.entries(packages).map(([one, results]) => `${JSON.stringify(one)}: ${JSON.stringify(results, round)}`),
          "        ",
        )}
      }
    }`;
  });
  return `{\n  ${Object.entries(about)
    .map(([key, value]) => `${JSON.stringify(key)}: ${JSON.stringify(value)}`)
    .join(",\n  ")},\n  "benchmarks": {\n${shown.join(",\n")}\n  }\n}\n`;
}

const file = (path) => (existsSync(path) ? readFileSync(path, "utf8") : "");
function system() {
  if (process.platform === "darwin")
    return `macOS ${execFileSync("sw_vers", ["-productVersion"], { encoding: "utf8" }).trim()}`;
  const [, linux] = /^PRETTY_NAME="?(.*?)"?$/m.exec(file("/etc/os-release")) ?? [];
  return linux ?? `${{ linux: "Linux", win32: "Windows" }[process.platform] ?? process.platform} ${release()}`;
}
// The kernels of Docker Desktop, OrbStack and WSL, and the mark that Linux gives any x86 processor that is not a real one.
const virtual = () =>
  process.platform === "linux" &&
  (/linuxkit|orbstack|microsoft/i.test(release()) || /^flags\s*:.*\bhypervisor\b/m.test(file("/proc/cpuinfo")));
export function machine(called) {
  const { model = "" } = cpus()[0] ?? {};
  const cpu = called ?? (/^(unknown)?$/i.test(model.trim()) ? process.arch : model.trim());
  return {
    cpu,
    cores: cpus().length,
    system: `${system()} ${process.arch}`,
    ...(virtual() ? { virtual: true } : {}),
    node: process.version.slice(1),
  };
}

export function options(args) {
  const found = { names: [], quick: false, resume: false, add: false };
  const values = {
    "--python": "python",
    "--words": "dictionary",
    "--save": "save",
    "--packages": "packages",
    "--only": "only",
    "--machine": "machine",
  };
  for (let i = 0; i < args.length; i++) {
    const one = args[i];
    if (["--quick", "--resume", "--add"].includes(one)) found[one.slice(2)] = true;
    else if (values[one]) {
      if (!args[i + 1] || args[i + 1].startsWith("--")) return { problem: `${one} needs something after it` };
      found[values[one]] = args[++i];
    } else if (one.startsWith("-"))
      return {
        problem: `There is no option ${one}. There are ${Object.keys(values).join(", ")}, --quick, --resume and --add`,
      };
    else if (!Object.hasOwn(BENCHMARKS, one))
      return { problem: `There is no benchmark called ${one}. There are ${Object.keys(BENCHMARKS).join(", ")}` };
    else found.names.push(one);
  }
  for (const key of ["dictionary", "packages"])
    if (found[key] && !existsSync(found[key])) return { problem: `There is no file ${found[key]}` };
  if (found.resume && !found.save) return { problem: "--resume needs --save and the file to go on with" };
  if (found.add && !(found.save && existsSync(found.save) && found.names.length))
    return { problem: "--add needs --save, a file with results, and the names of the benchmarks" };
  if (found.only) found.only = found.only.split(",");
  return found;
}

// The built files are copied first, so a build in the middle of a benchmark changes nothing.
export function snapshot() {
  if (!existsSync(join(dist, "index.js"))) throw new Error("Build the package first, with pnpm build");
  const folder = mkdtempSync(join(tmpdir(), "bench-build-"));
  const hash = createHash("sha256");
  for (const file of readdirSync(dist, { recursive: true }).sort()) {
    if (!file.endsWith(".js")) continue;
    mkdirSync(dirname(join(folder, file)), { recursive: true });
    copyFileSync(join(dist, file), join(folder, file));
    hash.update(readFileSync(join(folder, file)));
  }
  writeFileSync(join(folder, "package.json"), '{"type":"module"}');
  return { build: join(folder, "index.js"), version: hash.digest("hex").slice(0, 12), folder };
}

async function main(args) {
  const chosen = options(args);
  if (chosen.problem) throw new Error(chosen.problem);
  const known = await packagesOf(chosen.packages);
  const unknown = chosen.only?.find((one) => !known[one] && !PYTHON[one]);
  if (unknown)
    throw new Error(
      `There is no package called ${unknown}. There are ${[...Object.keys(known), ...Object.keys(PYTHON)].join(", ")}`,
    );
  const ours = !chosen.only || chosen.only.some((one) => one.startsWith(OURS));
  if (!existsSync(installed("leven")) && !chosen.packages)
    throw new Error("Install the other packages first, with npm install --prefix compare --ignore-scripts");
  const { build = "", version = "", folder } = ours ? snapshot() : {};
  const saved = chosen.save && existsSync(chosen.save) ? JSON.parse(readFileSync(chosen.save, "utf8")) : {};
  const versions = { ...saved.versions };
  const results = {
    ...machine(chosen.machine),
    date: "",
    seed: SEED,
    quick: chosen.quick,
    versions,
    benchmarks: { ...saved.benchmarks },
  };
  try {
    for (const name of chosen.names.length ? chosen.names : Object.keys(BENCHMARKS)) {
      if (chosen.resume && results.benchmarks[name]?.build === version) continue;
      const before = chosen.add ? results.benchmarks[name] : undefined;
      if (before && before.build !== version)
        throw new Error(`${name} was measured with another build, so nothing can be added to it`);
      const result = await runBenchmark(name, { ...chosen, known, build, version, versions }, before);
      if (!result) {
        console.log(`\n${BENCHMARKS[name].title}: left out, because its texts are not on this computer`);
        continue;
      }
      results.benchmarks[name] = result;
      results.date = result.date;
      // In the order of tasks.mjs, whatever order they were run in.
      results.benchmarks = Object.fromEntries(
        Object.keys(BENCHMARKS)
          .filter((key) => results.benchmarks[key])
          .map((key) => [key, results.benchmarks[key]]),
      );
      if (chosen.save) {
        mkdirSync(dirname(resolve(chosen.save)), { recursive: true });
        writeFileSync(`${chosen.save}.part`, text(results));
        renameSync(`${chosen.save}.part`, chosen.save);
      }
    }
  } finally {
    if (folder) rmSync(folder, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === here) {
  try {
    if (process.argv[2] === "--child") await child(process.argv.slice(3));
    else await main(process.argv.slice(2));
  } catch (error) {
    console.error(reason(error));
    process.exitCode = 1;
  }
}
