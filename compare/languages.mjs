// Takes what the benchmarks of the C++ version (native/benchmark, called from Python) and of the Rust version (rust/benchmark) measured, and
// writes it as results/languages.json, for the graph and the table. Each runs against packages of its own language.
//
//   sh native/benchmark/run.sh lookup pairs stringzilla
//   node compare/languages.mjs --python native/benchmark/results --rust <the built program of rust/benchmark>
//   node compare/languages.mjs --python <folder> --rust <file> --like compare/results/m5-max.json
// The second takes what was measured on another computer, the one of that results file. The file for Rust is what the program
// prints for "list words pairs --json", put in { "made": "2026-12-23", "load": [1.2, 1.4], "cores": 18, "tasks": [...] }.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { busy, machine } from "./bench.mjs";
import { RAPID, RAPID_ALL } from "./figures.mjs";
import { within } from "./labels.mjs";

const OURS = "ludishtein-match";
export const both = (make) => [make((en) => en), make((_en, ja) => ja)];
export const LISTS = {
  "English words": "英単語",
  "Japanese words": "日本語の単語",
  "words from SCOWL": "SCOWL の英単語",
  "made-up words": "架空の単語",
  "order numbers": "注文番号",
};
const KINDS = {
  random: ["unrelated strings", "共通点のない文字列"],
  "typing mistakes": ["a few typos", "少し打ち間違えた文字列"],
};
const WORDS = { unit: "microseconds per lookup", title: ["The closest word", "いちばん近い単語"] };
const PAIRS = { unit: "nanoseconds per call", title: ["Two strings", "二つの文字列"] };
const TABLES = {
  unit: "nanoseconds per distance",
  title: ["Batch distances, StringZilla too", "たくさんの距離をまとめて（StringZilla とも比較）"],
};

/** One benchmark of a version. `rows` are { label, all: { package: { time, wrong } } }, and a package without a time did not take part. */
const benchmarkOf = (language, about, rows) => {
  const names = [...new Set(rows.flatMap(({ all }) => Object.keys(all)))];
  return {
    language,
    ...about,
    tasks: rows.map(({ label, size, cores }) => ({
      name: label[0],
      label,
      ...(size ? { size } : {}),
      ...(cores ? { cores } : {}),
    })),
    packages: Object.fromEntries(
      names.map((name) => [name, rows.map(({ all }) => all[name] ?? { none: "it was not in this" })]),
    ),
  };
};

function python(folder) {
  const parts = ["lookup", "pairs", "stringzilla"]
    .map((name) => `${folder}/${name}.json`)
    .filter(existsSync)
    .map((file) => JSON.parse(readFileSync(file, "utf8")));
  const differing = parts.flatMap(({ rows }) => rows.filter(({ same }) => !same).map(({ name }) => name));
  if (differing.length)
    throw new Error(`The answers were not the same in ${differing.join("; ")}. Find out first who is wrong`);
  for (const { rows } of parts) rows.sort((one, other) => one.cores - other.cores);
  const row = ({ cores, ours, others, fastest }, label, size) => ({
    label,
    size,
    cores,
    all: { [OURS]: { time: ours, wrong: 0 }, [cores === 1 ? RAPID : RAPID_ALL]: { time: others[fastest], wrong: 0 } },
  });
  const used = (cores, t) => (cores === 1 ? t("1 core", "1コア") : t("all cores", "全コア"));
  const lookups = [];
  for (const one of parts.find(({ part }) => part === "lookup")?.rows ?? []) {
    const [, size, list] = /^([\d,]+) (.+), within 2, all in one call$/.exec(one.name) ?? [];
    if (LISTS[list])
      lookups.push(
        row(
          one,
          both(
            (t) =>
              `${t(`${size} ${list}`, `${LISTS[list]}${size}${list === "order numbers" ? "件" : "語"}`)}${t(", ", "、")}${within(2, t)}${t(", ", "、")}${used(one.cores, t)}`,
          ),
          Number(size.replaceAll(",", "")),
        ),
      );
  }
  const pairs = [];
  for (const one of parts.find(({ part }) => part === "pairs")?.rows ?? []) {
    const [, length, how] =
      /^\w+, ([\d,]+) (random characters|characters with typos), a list of pairs$/.exec(one.name) ?? [];
    if (how && one.cores === 1 && !/swap|osa/i.test(one.name))
      pairs.push(
        row(
          one,
          both(
            (t) =>
              `${length}${t(" characters, ", "文字、")}${t(...KINDS[how === "random characters" ? "random" : "typing mistakes"])}`,
          ),
        ),
      );
  }
  const tables = [];
  for (const { name, cores, ours, others } of parts.find(({ part }) => part === "stringzilla")?.rows ?? []) {
    const [, length] = /^([\d,]+) random characters, \d+ x \d+ table$/.exec(name) ?? [];
    const time = (value) => ({ time: value, wrong: 0 });
    if (length)
      tables.push({
        cores,
        label: both((t) => `${length}${t(" characters, ", "文字、")}${used(cores, t)}`),
        all: {
          [OURS]: { time: ours, wrong: 0 },
          StringZilla: time(others.stringzilla),
          [cores === 1 ? RAPID : RAPID_ALL]: time(others.rapidfuzz),
        },
      });
  }
  const [{ ours, rapidfuzz, made, load, cores }] = parts;
  const versions = {
    [OURS]: ours,
    [RAPID]: rapidfuzz,
    [RAPID_ALL]: rapidfuzz,
    StringZilla: parts.find(({ stringzilla }) => stringzilla)?.stringzilla,
  };
  return {
    versions,
    date: made,
    busy: load[0] / cores,
    benchmarks: [
      lookups.length && {
        ...benchmarkOf("C++", WORDS, lookups),
        shown: Math.max(
          0,
          lookups.findIndex(({ label }) => /English/.test(label[0])),
        ),
      },
      pairs.length && benchmarkOf("C++", PAIRS, pairs),
      tables.length && benchmarkOf("C++", TABLES, tables),
    ].filter(Boolean),
  };
}

async function run(program) {
  const before = await busy();
  const tasks = JSON.parse(
    execFileSync(program, ["list", "words", "pairs", "--json"], { encoding: "utf8", maxBuffer: 1e9 }),
  );
  return { made: new Date().toISOString().slice(0, 10), tasks, busy: Math.max(before, await busy()) };
}

async function rust(from) {
  const {
    made,
    tasks: all,
    load,
    cores,
    busy: used = load[0] / cores,
  } = from.endsWith(".json") ? JSON.parse(readFileSync(from, "utf8")) : await run(from);
  const number = (digits) => Number(digits).toLocaleString("en");
  const rows = (pattern, scale, label) =>
    all.flatMap(({ task, results }) => {
      const found = pattern.exec(task);
      return found
        ? [
            {
              label: both((t) => label(found, t)),
              size: Number(found[1]),
              all: Object.fromEntries(
                results.map(({ name, median, ready, wrong, note }) => [
                  name,
                  {
                    time: median / scale,
                    wrong,
                    ...(ready ? { prepare: ready / 1e6 } : {}),
                    ...(note ? { note } : {}),
                  },
                ]),
              ),
            },
          ]
        : [];
    });
  const lookups = rows(
    /^(\d+) words(?: of (english|japanese).txt)?, within 2$/,
    1e3,
    ([, size, list], t) =>
      `${t(`${number(size)} `, "")}${{ english: t("English words", "英単語"), japanese: t("Japanese words", "日本語の単語") }[list] ?? t("made-up words", "架空の単語")}${t("", `${number(size)}語`)}${t(", ", "、")}${within(2, t)}`,
  );
  const pairs = rows(
    /^(\d+) letters, (random|typing mistakes)$/,
    1,
    ([, length, kind], t) => `${number(length)}${t(" characters, ", "文字、")}${t(...KINDS[kind])}`,
  );
  const lock = readFileSync(new URL("../rust/benchmark/Cargo.lock", import.meta.url), "utf8");
  const versions = Object.fromEntries(
    [...lock.matchAll(/name = "([^"]+)"\nversion = "([^"]+)"/g)].map(([, name, version]) => [name, version]),
  );
  const benchmarks = [
    {
      ...benchmarkOf("Rust", WORDS, lookups),
      shown: Math.max(
        0,
        lookups.findIndex(({ label }) => /English/.test(label[0])),
      ),
    },
    benchmarkOf("Rust", PAIRS, pairs),
  ];
  const crates = new Set(benchmarks.flatMap(({ packages }) => Object.keys(packages)));
  return {
    versions: Object.fromEntries([...crates].map((name) => [name, versions[name.split(",")[0]] ?? ""])),
    date: made,
    busy: used,
    benchmarks,
  };
}

export async function languages({ python: folder, rust: program, like }) {
  const found = [folder && ["C++", python(folder)], program && ["Rust", await rust(program)]].filter(Boolean);
  const [[, { date }]] = found;
  const { cpu, cores, system } = like ? JSON.parse(readFileSync(like, "utf8")) : machine();
  return {
    cpu,
    cores,
    system,
    date,
    busy: Math.max(...found.map(([, one]) => one.busy)),
    versions: Object.fromEntries(found.map(([language, { versions }]) => [language, versions])),
    benchmarks: found.flatMap(([, { benchmarks }]) => benchmarks),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const after = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
  const [folder, program] = [after("--python"), after("--rust")];
  if (!folder && !program) {
    console.error(
      "Say where the results are: --python <the folder benchmark.py wrote>, --rust <the built program of rust/benchmark, or a file with what it printed>, or both",
    );
    process.exitCode = 1;
  } else {
    const all = await languages({ python: folder, rust: program, like: after("--like") });
    const round = (_key, value) =>
      typeof value === "number" && !Number.isInteger(value) ? Number(value.toPrecision(5)) : value;
    mkdirSync(new URL("./results/", import.meta.url), { recursive: true });
    writeFileSync(
      after("--save") ?? fileURLToPath(new URL("./results/languages.json", import.meta.url)),
      `${JSON.stringify(all, round, 1)}\n`,
    );
  }
}
