// Takes the tests of native/benchmark that were run on one core and on all of them, and writes them as results/by-cores.json, for the graph
// of what more cores give: the lookups with an index, and every pair compared without one.
//
//   sh native/benchmark/run.sh lookup stringzilla
//   node compare/by-cores.mjs --python native/benchmark/results
//   node compare/by-cores.mjs --python <folder> --like compare/results/m5-max.json
// The second takes what was measured on another computer, the one of that results file.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { machine } from "./bench.mjs";
import { both, LISTS } from "./languages.mjs";

const args = process.argv.slice(2);
const after = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
if (!after("--python"))
  throw new Error("Say where the results are: --python <the folder that native/benchmark/run.sh wrote>");
const [lookup, zilla] = ["lookup", "stringzilla"].map((name) =>
  JSON.parse(readFileSync(`${after("--python")}/${name}.json`, "utf8")),
);
const differing = [lookup, zilla].flatMap(({ rows }) => rows.filter(({ same }) => !same).map(({ name }) => name));
if (differing.length)
  throw new Error(`The answers were not the same in ${differing.join("; ")}. Find out first who is wrong`);

const number = (digits) => Number(digits.replaceAll(",", ""));
const short = (times) =>
  Object.fromEntries(Object.entries(times).map(([name, time]) => [name, Number(time.toPrecision(5))]));
/** Each test once, with the times on one core and on all. `testOf` gives its label and the time of each package, or nothing. */
function tests(rows, testOf) {
  const found = new Map();
  for (const row of rows) {
    const test = testOf(row);
    if (!test) continue;
    const { times, ...about } = test;
    const key = JSON.stringify(about);
    found.set(key, { ...(found.get(key) ?? about), [row.cores === 1 ? "one" : "all"]: short(times) });
  }
  return [...found.values()];
}

const lookups = tests(lookup.rows, ({ name, ours, others }) => {
  const [, size, list, limit] = /^([\d,]+) (.+), (?:within (\d+)|no limit), all in one call$/.exec(name) ?? [];
  return (
    size && {
      label: both((t) => t(`${size} ${list}`, `${LISTS[list]}${size}${list === "order numbers" ? "件" : "語"}`)),
      size: number(size),
      ...(limit ? { limit: Number(limit) } : {}),
      times: { "ludishtein-match": ours, RapidFuzz: Math.min(...Object.values(others)) },
    }
  );
}).sort((one, other) => one.size - other.size);

const pairs = tests(zilla.rows, ({ name, ours, others }) => {
  const [, length, rows, columns] =
    /^(?:([\d,]+) random characters|Japanese words), (\d+) x (\d+) table$/.exec(name) ?? [];
  const [, against] = /^one word against ([\d,]+)$/.exec(name) ?? [];
  if (!rows && !against) return undefined;
  // One word against a list is timed as a whole, in microseconds.
  const each = against ? 1000 / number(against) : 1;
  const table = `${rows} × ${columns}`;
  return {
    label: both((t) =>
      against
        ? t(`One word against ${against}`, `1語を${against}語と比較`)
        : length
          ? t(`${length} characters, ${table}`, `${length}文字、${table}`)
          : t(`Japanese words, ${table}`, `日本語の単語、${table}`),
    ),
    times: {
      "ludishtein-match": ours * each,
      RapidFuzz: others.rapidfuzz * each,
      StringZilla: others.stringzilla * each,
    },
  };
});

const { cpu, cores, system } = after("--like") ? JSON.parse(readFileSync(after("--like"), "utf8")) : machine();
const all = {
  cpu,
  cores,
  system,
  date: lookup.made,
  busy: Math.max(...[lookup, zilla].map(({ load }) => load[0] / cores)),
  versions: {
    "ludishtein-match": lookup.ours,
    RapidFuzz: lookup.rapidfuzz,
    StringZilla: zilla.stringzilla,
    Python: lookup.python,
  },
  lookups,
  pairs,
};
writeFileSync(
  after("--save") ?? fileURLToPath(new URL("./results/by-cores.json", import.meta.url)),
  `${JSON.stringify(all, null, 1)}\n`,
);
