// Reads what the benchmarks wrote, for the graphs, the tables and the demo page. Every number and every factor on those is computed
// here and in figures.mjs, so that no two of them can disagree.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compare, isOurs, packageOf, RAPID_ALL, RAPID_ONE } from "./figures.mjs";

export const FOLDER = fileURLToPath(new URL("./results/", import.meta.url));
// The computer of the main graphs and tables. Every other results file in the folder is another computer.
export const FILE = `${FOLDER}m5-max.json`;

const json = (path) => (existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined);

export function read(file = FILE) {
  const results = json(file);
  if (!results)
    throw new Error(
      `There are no results in ${file}. Make them with node compare/all.mjs, or take ours from https://github.com/johnmorrisdotca/ludishtein/tree/main/compare/results`,
    );
  // The rest is beside it, or in this folder when it is not.
  const rest = ["facts", "found", "platforms", "languages", "by-cores", "small", "split", "parallel"].map((name) => [
    name,
    json(join(dirname(file), `${name}.json`)) ?? json(`${FOLDER}${name}.json`),
  ]);
  const rankings = Object.fromEntries(
    ["python", "cpp", "rust"].map((id) => [
      id,
      json(join(dirname(file), `ranking-${id}.json`)) ?? json(`${FOLDER}ranking-${id}.json`),
    ]),
  );
  return { ...results, ...Object.fromEntries(rest), rankings, machines: [results, ...others(file, results)] };
}
// The same benchmarks on other computers: first the one with the same processor.
const others = (file, { cpu, quick }) =>
  readdirSync(dirname(file))
    .filter((name) => name.endsWith(".json") && name !== basename(file))
    .sort()
    .map((name) => json(join(dirname(file), name)))
    .filter((one) => one.benchmarks && one.cores && one.quick === quick)
    .sort((one, other) => Number(other.cpu === cpu) - Number(one.cpu === cpu));

/** The computer with the fewest cores, for what to expect without a fast one. */
export const smallest = ({ machines }) =>
  machines.filter(({ virtual }) => !virtual).sort((one, other) => one.cores - other.cores)[0];

/** How many different pairs of strings the tests of another package's benchmark have, where that is fewer than in the tests here. */
export function fewPairs(benchmark, t) {
  const pairs = benchmark.tasks.map(({ different }) => different).filter((one) => one < 1000);
  if (!pairs.length) return undefined;
  const [low, high] = [Math.min(...pairs), Math.max(...pairs)];
  return low === high
    ? t(`${low} different pair${low === 1 ? "" : "s"}`, `${low}組`)
    : t(`${low} to ${high} different pairs`, `${low}〜${high}組`);
}

// ---- One task of one benchmark ----

/** Everyone who did the task, the fastest first. */
export function fastestFirst(benchmark, at) {
  return Object.entries(benchmark.packages)
    .map(([name, results]) => ({ name, ...results[at] }))
    .filter(({ time }) => time !== undefined)
    .sort((one, other) => one.time - other.time);
}
// For the top of the README and the home page: the packages most used for this, whatever their figures, and of the SymSpells
// the fastest.
const BEST_KNOWN = [RAPID_ALL, RAPID_ONE, "fastest-levenshtein", "leven", "js-levenshtein", "didyoumean2"];
export function bestKnown(benchmark, at) {
  const symSpell = fastestFirst(benchmark, at).find(({ name }) => /symspell/i.test(name))?.name;
  return (name) => isOurs(name) || BEST_KNOWN.includes(name) || name === symSpell;
}
/** Who could not do it, with what they said. */
export const failed = (benchmark, at) =>
  Object.entries(benchmark.packages).flatMap(([name, results]) =>
    results[at].failed ? [{ name, failed: results[at].failed }] : [],
  );

/**
 * Ours against the fastest of the others, among those whose answers were right: the two, and how far apart they are.
 * One whose answers differ did not do the same work, so it is shown and not counted.
 */
export function comparisonAt(benchmark, at) {
  const right = fastestFirst(benchmark, at).filter(({ wrong }) => !wrong);
  const ours = right.find(({ name }) => isOurs(name));
  const other = right.find(({ name }) => !isOurs(name));
  if (!ours) return undefined;
  if (!other) return { ours, alone: true, kind: "faster" };
  return { ours, other, ...compare(ours.time, other.time) };
}

/** Whether a package has a measure by a definition of its own: at least one answer in ten was another than that of the others. */
export function differs({ benchmarks }, measure, name) {
  for (const benchmark of [benchmarks.measures, benchmarks.ratios, benchmarks.extra]) {
    const at = benchmark?.tasks.findIndex((task) => task.measure === measure && task.kind === "names") ?? -1;
    const all =
      at < 0
        ? []
        : Object.entries(benchmark.packages)
            .filter(([one]) => packageOf(one) === name)
            .map(([, results]) => results[at]);
    if (all.some(({ wrong, time }) => time !== undefined && wrong > benchmark.tasks[at].calls / 10)) return true;
  }
  return false;
}

/** Whether something else was running on the computer at the time, so that the figures are only good for a first look. */
export const provisional = (results, names = Object.keys(results.benchmarks)) =>
  results.quick || names.some((name) => (results.benchmarks[name]?.busy ?? 1) > 0.15);

export const dateIn = (date, t) => {
  const [year, month, day] = date.split("-").map(Number);
  return t(
    `${day} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][month - 1]} ${year}`,
    `${year}年${month}月${day}日`,
  );
};
/** "macOS 27.0.1", or "Ubuntu 24.04.5 LTS in a virtual machine". */
export const systemOf = ({ system, virtual }, t) => {
  const name = system.replace(/ \S+$/, "");
  return virtual ? t(`${name} in a virtual machine`, `${name}（仮想マシン）`) : name;
};
/** The same in fewer letters: "macOS 27.0", or "Ubuntu 24.04, virtual". */
export const shortSystemOf = ({ system, virtual }, t) => {
  const name = system.replace(/ \S+$/, "").replace(/(\d+\.\d+)\..*$/, "$1");
  return virtual ? t(`${name}, virtual`, `${name}（仮想）`) : name;
};
export const machineOf = (results, t, day = results.date) =>
  [results.cpu, systemOf(results, t), `Node ${results.node}`, dateIn(day, t)].join(t(", ", "、"));
