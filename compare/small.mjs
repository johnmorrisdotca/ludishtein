// The small import beside the main import and the packages that do one or two things. Each package runs in a process of its
// own, so that none changes how another is compiled. Writes results/small.json.
//
//   node compare/small.mjs             after pnpm build
//   node compare/small.mjs --print     show it, write nothing
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { cpus, release, type } from "node:os";
import { fileURLToPath } from "node:url";
import { busy, versionOf } from "./bench.mjs";
import { run } from "./jobs.mjs";
import { listTask } from "./list-tasks.mjs";
import { PACKAGES } from "./packages.mjs";
import { lettersTask } from "./pair-tasks.mjs";

const OURS = {
  "ludishtein-match/small": "../dist/small.js",
  "ludishtein-match": "../dist/index.js",
};
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const NAMES = [...Object.keys(OURS), "fastest-levenshtein", "js-levenshtein", "leven", "levenjs", "ukkonen"];
const TASKS = () => [
  ...[4, 8, 16, 32, 64, 256, 1024].map((length) => ({ ...lettersTask(length, "random"), scale: 1e6 })),
  ...[16, 64, 1024].map((length) => ({ ...lettersTask(length, "typing mistakes"), scale: 1e6 })),
  { ...listTask(10000, 2), scale: 1e3 },
];

async function load(name) {
  if (!OURS[name]) return PACKAGES[name].load();
  const { closest, distance } = await import(OURS[name]);
  return { pairs: { levenshtein: distance }, closest: (typed, words, limit) => closest(typed, words, limit)?.word };
}

const args = process.argv.slice(2);
if (NAMES.includes(args[0])) {
  const has = await load(args[0]);
  const results = [];
  for (const task of TASKS()) results.push(await run(task, has, { scale: task.scale, quick: false }));
  console.log(JSON.stringify(results));
} else {
  const before = await busy();
  const packages = {};
  for (const name of NAMES)
    packages[name] = JSON.parse(
      execFileSync(process.execPath, [fileURLToPath(import.meta.url), name], { encoding: "utf8" }),
    );
  const results = {
    date: new Date().toISOString().slice(0, 10),
    cpu: cpus()[0].model,
    cores: cpus().length,
    system:
      type() === "Darwin"
        ? `macOS ${execFileSync("sw_vers", ["-productVersion"]).toString().trim()}`
        : `${type()} ${release()}`,
    node: process.versions.node,
    busy: Math.round(Math.max(before, await busy()) * 100) / 100,
    versions: Object.fromEntries(NAMES.map((name) => [name, OURS[name] ? version : versionOf(name)])),
    tasks: TASKS().map(({ length, kind = "closest" }) => ({ length, kind })),
    packages,
  };
  const text = `${JSON.stringify(results, (_key, value) => (typeof value === "number" && !Number.isInteger(value) ? Number(value.toPrecision(4)) : value), 1)}\n`;
  if (args.includes("--print")) console.log(text);
  else writeFileSync(new URL("./results/small.json", import.meta.url), text);
}
