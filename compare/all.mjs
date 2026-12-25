// Does it all, one thing after another: the benchmarks, what is counted, the runtimes and browsers, and from those the graphs and the
// tables. It takes the options of bench.mjs, and without --save it writes the results of the main graphs.
//
//   node compare/all.mjs --python <python with rapidfuzz and numpy>
//   node compare/all.mjs --python <python> --resume      go on where a run was stopped
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { FILE } from "./results.mjs";

const args = process.argv.slice(2);
const python = args.includes("--python") ? ["--python", args[args.indexOf("--python") + 1]] : [];
const save = args.includes("--save") ? [] : ["--save", FILE];
const steps = [
  ["compare/bench.mjs", ...args, ...save],
  ["compare/facts.mjs", ...python],
  ["compare/found.mjs"],
  ["compare/platforms.mjs"],
  ["compare/small.mjs"],
  ["compare/split.mjs"],
  ["compare/parallel.mjs", ...python],
  ["compare/demo.mjs"],
  ["scripts/charts.mjs"],
  ["scripts/tables.mjs"],
  ["scripts/time-and-memory.mjs"],
  // The package on npm has only the first and the third: the others need the tests and the pages of the repository.
].filter(([file]) => existsSync(new URL(`../${file}`, import.meta.url)));
for (const step of steps) {
  const started = performance.now();
  const { status } = spawnSync(process.execPath, step, {
    cwd: fileURLToPath(new URL("..", import.meta.url)),
    stdio: "inherit",
  });
  if (status !== 0) {
    console.error(`${step[0]} failed with exit code ${status}. What was measured is kept: go on with --resume`);
    process.exit(status ?? 1);
  }
  console.log(`${step[0]}: ${Math.round((performance.now() - started) / 60000)} minutes`);
}
