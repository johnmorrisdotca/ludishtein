// The same two benchmarks on every runtime and browser this computer has: the closest of 10,000 words within two edits, and the
// distance of two short texts, ours against fastest-levenshtein. Writes results/platforms.json.
//
//   node compare/platforms.mjs             Node 22, 24 and 26 from nvm or Homebrew, bun and deno from the PATH, and Playwright's browsers
//   node compare/platforms.mjs --print     show it, write nothing
//   node compare/platforms.mjs --quick     a small look, good for nothing but testing this file
// One that is not there is written down as missing.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { cpus, homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { busy, snapshot, versionOf } from "./bench.mjs";
import { longListTask } from "./list-tasks.mjs";
import { BENCHMARKS } from "./tasks.mjs";

const here = dirname(fileURLToPath(import.meta.url));

/** One file with both packages, the clock and the checks in it, which runs anywhere. */
async function bundle(build) {
  const { build: make } = await import("esbuild");
  const contents = `
    import { distance, matcher } from ${JSON.stringify(build)};
    import { closest, distance as theirs } from "fastest-levenshtein";
    import { run } from "./jobs.mjs";
    const packages = {
      "ludishtein-match": { pairs: { levenshtein: distance }, prepare: (words) => { const find = matcher(words); return (typed, limit) => find(typed, limit)?.word; } },
      "fastest-levenshtein": { pairs: { levenshtein: theirs }, closest, closestTakesNoLimit: true },
    };
    globalThis.measureHere = async (tasks) => {
      const results = {};
      for (const [name, has] of Object.entries(packages)) {
        results[name] = [];
        for (const { scale, quick, ...task } of tasks) results[name].push(await run(task, has, { scale, quick }));
      }
      return results;
    };`;
  const { outputFiles } = await make({
    stdin: { contents, resolveDir: here },
    bundle: true,
    write: false,
    format: "esm",
    platform: "neutral",
    mainFields: ["module", "main"],
    logLevel: "silent",
  });
  return outputFiles[0].text;
}

const newest = (folder, major) =>
  existsSync(folder) &&
  readdirSync(folder)
    .filter((name) => name.startsWith(`v${major}.`))
    .sort((one, other) => one.localeCompare(other, "en", { numeric: true }))
    .at(-1);

function runtime(command, file, version) {
  const { error, status, stdout, stderr } = spawnSync(command[0], [...command.slice(1), file], {
    encoding: "utf8",
    maxBuffer: 1e8,
  });
  if (error?.code === "ENOENT") return { missing: true };
  if (error || status !== 0) return { failed: `${error?.message ?? stderr}`.trim().split("\n")[0].slice(0, 160) };
  return { version, ...JSON.parse(stdout) };
}
const versionIs = (command) =>
  spawnSync(command, ["--version"], { encoding: "utf8" }).stdout?.match(/\d+\.\d+\.\d+/)?.[0];

async function browser(type, code, tasks) {
  const { default: playwright } = await import("@playwright/test");
  let opened;
  try {
    opened = await playwright[type].launch();
  } catch {
    return { missing: true };
  }
  try {
    const page = await opened.newPage();
    await page.addScriptTag({ content: code, type: "module" });
    await page.waitForFunction("globalThis.measureHere");
    return { version: opened.version(), results: await page.evaluate((all) => globalThis.measureHere(all), tasks) };
  } finally {
    await opened.close();
  }
}

export async function platforms({ quick = false } = {}) {
  const { build, folder } = snapshot();
  try {
    const list = longListTask(quick ? 1000 : 10000, 2);
    const pairs = BENCHMARKS.short.tasks({}).find(({ length, kind }) => length === 8 && kind === "typing mistakes");
    // Without a limit the browsers would be sent `null` for it.
    const tasks = [
      { ...list, scale: 1e3, quick },
      { ...pairs, scale: 1e6, quick },
    ];
    const code = await bundle(build);
    const file = join(folder, "bench.mjs");
    const about = `(globalThis.Deno ? Deno.version : process.versions)`;
    writeFileSync(
      file,
      `${code}\nconst tasks = ${JSON.stringify(tasks)};\nconst { v8, webkit } = ${about};\nconsole.log(JSON.stringify({ engine: webkit ? "JavaScriptCore" : \`V8 \${v8.split("-")[0]}\`, results: await measureHere(tasks) }));\n`,
    );
    const before = await busy();
    const nvm = join(process.env.NVM_DIR ?? join(homedir(), ".nvm"), "versions/node");
    const found = [];
    for (const major of [22, 24, 26]) {
      const version = newest(nvm, major);
      const at = [
        process.versions.node.startsWith(`${major}.`) && process.execPath,
        version && join(nvm, version, "bin/node"),
        `/opt/homebrew/opt/node@${major}/bin/node`,
      ].find((path) => path && existsSync(path));
      found.push({ name: "Node", major, ...(at ? runtime([at], file, versionIs(at)) : { missing: true }) });
    }
    found.push(
      { name: "Bun", ...runtime(["bun"], file, versionIs("bun")) },
      { name: "Deno", ...runtime(["deno", "run", "--allow-all"], file, versionIs("deno")) },
    );
    for (const [type, name, engine] of [
      ["chromium", "Chromium", "V8"],
      ["firefox", "Firefox", "SpiderMonkey"],
      ["webkit", "WebKit", "JavaScriptCore"],
    ])
      found.push({ name, engine, ...(await browser(type, code, tasks)) });
    return {
      cpu: cpus()[0].model.trim(),
      date: new Date().toISOString().slice(0, 10),
      busy: Math.max(before, await busy()),
      versions: { "fastest-levenshtein": versionOf("fastest-levenshtein") },
      tasks: [
        { name: list.name, does: "closest", size: list.size, limit: list.limit, unit: "microseconds per lookup" },
        { name: pairs.name, does: "pairs", length: pairs.length, kind: pairs.kind, unit: "nanoseconds per call" },
      ],
      platforms: found,
    };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const round = (_key, value) =>
  typeof value === "number" && !Number.isInteger(value) ? Number(value.toPrecision(5)) : value;
export const platformsText = ({ platforms: all, ...about }) =>
  `{\n${Object.entries(about)
    .map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value, round)},\n`)
    .join("")}  "platforms": [\n${all.map((one) => `    ${JSON.stringify(one, round)}`).join(",\n")}\n  ]\n}\n`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = join(here, "results/platforms.json");
  const text = platformsText(await platforms({ quick: process.argv.includes("--quick") }));
  if (process.argv.includes("--print")) console.log(text);
  else writeFileSync(file, text);
}
