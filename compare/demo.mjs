// The part of the results that a page needs to show the lists and the measures, in English and in Japanese, with every factor
// worked out. Writes results/demo.json from the results of the main graphs, and demo/headline.json for the home page, with the
// packages and the factors of the graph at the top of the README.
//
//   node compare/demo.mjs
//   node compare/demo.mjs --from <a results file> --print

import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { compare, isOurs, languageOf, nameOf, spaced, UNITS, versionOf } from "./figures.mjs";
import { testName } from "./labels.mjs";
import { bestKnown, FILE, FOLDER, fastestFirst, provisional, read, systemOf } from "./results.mjs";

const both = (make) => ({ en: make((en) => en), ja: spaced(make((_en, ja) => ja)) });
const PARTS = {
  lists: ["real-lists", ({ limit }) => limit === 2],
  measures: ["measures", ({ kind }) => kind === "names"],
};

export function demo(results) {
  const { cpu, cores, node, date } = results;
  const benchmarks = Object.entries(PARTS).flatMap(([id, [name, pick]]) => {
    const benchmark = results.benchmarks[name];
    if (!benchmark) return [];
    const { symbol, en, ja } = UNITS[benchmark.unit];
    const tasks = benchmark.tasks.flatMap((task, at) => {
      if (!pick(task)) return [];
      const all = fastestFirst(benchmark, at);
      const ours = all.find((one) => isOurs(one.name));
      const packages = all.map((one) => ({
        name: both((t) => nameOf(one.name, t)),
        version: versionOf(one.name, results),
        language: languageOf(one.name, results),
        time: Number(one.time.toPrecision(4)),
        wrong: one.wrong,
        ...(isOurs(one.name) ? { ours: true } : { we: compare(ours.time, one.time) }),
      }));
      return [{ name: both((t) => testName(task, t, name)), packages }];
    });
    return [{ id, unit: { symbol, en, ja }, provisional: provisional(results, [name]), tasks }];
  });
  return { computer: { cpu, cores, system: both((t) => systemOf(results, t)), node, date }, benchmarks };
}

/** The figures at the top of the home page. A factor under 1 is a package that is faster than ours. */
export function headline(results) {
  const { cpu, node, date } = results;
  const benchmark = results.benchmarks["real-lists"];
  const at = benchmark?.tasks.findIndex(({ list, limit }) => list === "english" && limit === 2) ?? -1;
  if (at < 0) return undefined;
  const all = fastestFirst(benchmark, at).filter(({ wrong }) => !wrong);
  const ours = all.find(({ name }) => isOurs(name));
  const shown = bestKnown(benchmark, at);
  const others = all
    .filter(({ name }) => !isOurs(name) && shown(name))
    .reverse()
    .map(({ name, time }) => {
      const { kind, by } = compare(ours.time, time);
      return {
        name: nameOf(name, (en) => en),
        factor: kind === "same" ? 1 : kind === "faster" ? by : Math.floor(100 / by) / 100,
        language: languageOf(name, results),
      };
    });
  return {
    machine: cpu,
    runtime: `Node ${node}`,
    date,
    task: {
      en: "the closest word in a list of English words, within 2 edits",
      ja: "英単語のリストから、2文字違いまでの一番近い単語を探す",
    },
    words: benchmark.tasks[at].size,
    others,
  };
}
export const headlineText = (results) => `${JSON.stringify(headline(results), null, 1)}\n`;
export const demoText = (results) => `${JSON.stringify(demo(results), null, 1)}\n`;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const text = demoText(read(args.includes("--from") ? args[args.indexOf("--from") + 1] : FILE));
  if (args.includes("--print")) console.log(text);
  else {
    writeFileSync(`${FOLDER}demo.json`, text);
    const page = new URL("../demo/", import.meta.url);
    if (existsSync(page)) writeFileSync(new URL("headline.json", page), headlineText(read(FILE)));
  }
}
