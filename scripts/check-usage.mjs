// Packs the package as npm would, puts it beside a copy of the examples, and runs, type-checks or builds every one. The pages are opened and used.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import process from "node:process";
import { chromium, expect } from "@playwright/test";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import vue from "@vitejs/plugin-vue";
import { build as bundle } from "esbuild";
import { build as vite } from "vite";

const name = "@johnmorrisdotca/ludishtein";
const usage = resolve(".usage");
const home = join(usage, "node_modules", name);
const at = (...parts) => join(usage, "examples", ...parts);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
};
const page = "https://app.test";
const failures = [];

async function step(what, run) {
  try {
    await run();
    console.log(`ok   ${what}`);
  } catch (error) {
    failures.push(what);
    console.error(`FAIL ${what}\n${error.stdout || error.stack || error}`);
  }
}

rmSync(usage, { recursive: true, force: true });
mkdirSync(home, { recursive: true });
const [{ filename }] = JSON.parse(
  execFileSync("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", usage], { encoding: "utf8" }),
);
execFileSync("tar", ["-xzf", join(usage, filename), "-C", home, "--strip-components=1"]);
cpSync("examples", at(), { recursive: true });
writeFileSync(join(usage, "package.json"), '{ "type": "module" }');

const node = (...args) => spawnSync(process.execPath, args, { cwd: usage, encoding: "utf8" });
// The lines under a call that start with "// " are what the reader is told it prints.
for (const file of ["did-you-mean.mjs", "duplicates.mjs"]) {
  await step(`node/${file}`, () => {
    const promised = readFileSync(at("node", file), "utf8")
      .split("\n")
      .filter((line) => line.startsWith("// "))
      .map((line) => line.slice(3));
    const { stdout, stderr } = node(at("node", file));
    assert.equal(stderr, "");
    assert.ok(promised.length > 0);
    assert.deepEqual(stdout.trim().split("\n"), promised);
  });
}
await step("node/notes.mjs", () => {
  assert.equal(node(at("node", "notes.mjs"), "count").stdout, "3\n");
  const { status, stderr } = node(at("node", "notes.mjs"), "serach");
  assert.equal(status, 1);
  assert.match(stderr, /Did you mean "search"\?/);
  assert.match(node(at("node", "notes.mjs"), "xyzzy").stderr, /notes help/);
});

for (const [module, moduleResolution] of [
  ["nodenext", "nodenext"],
  ["esnext", "bundler"],
]) {
  await step(`typescript/index.ts (${moduleResolution})`, () => {
    const compilerOptions = { noEmit: true, strict: true, target: "es2022", types: [], module, moduleResolution };
    writeFileSync(at("typescript", "tsconfig.json"), JSON.stringify({ compilerOptions, include: ["index.ts"] }));
    execFileSync(resolve("node_modules/.bin/tsc"), ["-p", at("typescript")], { cwd: usage, encoding: "utf8" });
  });
}

// The small import, as a program and a type check see it in the packed package.
await step("the small import", () => {
  const code = `import { closest, distance } from "${name}/small";
console.log(distance("kitten", "sitting"), closest("comit", ["add", "commit", "push"])?.word);
`;
  writeFileSync(join(usage, "small.mjs"), code);
  writeFileSync(join(usage, "small.ts"), code.replace("console.log", "export const answers = Array.of<unknown>"));
  assert.equal(node(join(usage, "small.mjs")).stdout, "3 commit\n");
  const options = ["--noEmit", "--strict", "--target", "es2022", "--module", "nodenext"];
  execFileSync(resolve("node_modules/.bin/tsc"), [...options, "small.ts"], { cwd: usage, encoding: "utf8" });
});

// Work shared over every core, by a program and by a page that a bundler made, where the worker is a file of its own.
const shared = `import { distanceTable } from "${name}/parallel";
const words = Array.from({ length: 3000 }, (_, at) => "word" + at);
const { distances } = await distanceTable(words.slice(0, 20), words, { share: "always" });
`;
await step("work shared over cores", () => {
  writeFileSync(join(usage, "parallel.mjs"), `${shared}console.log(distances[1], distances.at(-1));\n`);
  assert.equal(node(join(usage, "parallel.mjs")).stdout, "1 3\n");
});

const browser = await chromium.launch();

/** Serves a folder at app.test, and a bundle of the package where the page asks jsDelivr for one. */
async function open(folder, use) {
  const tab = await browser.newPage();
  const errors = [];
  tab.on("pageerror", (error) => errors.push(String(error)));
  tab.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await tab.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === "https://cdn.jsdelivr.net" && url.pathname === `/npm/${name}@1/+esm`) {
      const { outputFiles } = await bundle({
        entryPoints: [join(home, "dist", "index.js")],
        bundle: true,
        format: "esm",
        write: false,
      });
      return route.fulfill({
        body: outputFiles[0].text,
        contentType: types[".js"],
        headers: { "access-control-allow-origin": "*" },
      });
    }
    const file = join(folder, url.pathname === "/" ? "index.html" : url.pathname);
    if (url.pathname === "/favicon.ico") return route.fulfill({ status: 204 });
    if (url.origin !== page || !existsSync(file)) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ body: readFileSync(file), contentType: types[extname(file)] ?? "application/octet-stream" });
  });
  try {
    await tab.goto(`${page}/`);
    await use(tab);
    assert.deepEqual(errors, []);
  } finally {
    await tab.close();
  }
}

/** The one thing every page does: it suggests a city, puts it in the field when asked, and stays quiet otherwise. */
async function city(tab) {
  const field = tab.getByLabel("City");
  const hint = tab.getByRole("status");
  await field.fill("montrael");
  await expect(hint).toHaveText("Did you mean Montréal?");
  await hint.getByRole("button", { name: "Montréal" }).click();
  await expect(field).toHaveValue("Montréal");
  await expect(field).toBeFocused();
  await expect(hint).toHaveText("");
  await field.fill("Reykjavik");
  await expect(hint).toHaveText("");
}

await step("browser/index.html", () => open(at("browser"), city));
for (const [folder, plugins] of [
  ["vite", []],
  ["react", []],
  ["vue", [vue()]],
  ["svelte", [svelte({ configFile: false })]],
]) {
  await step(folder, async () => {
    await vite({
      root: at(folder),
      configFile: false,
      logLevel: "warn",
      plugins,
      build: { outDir: join(usage, "out", folder), emptyOutDir: true },
    });
    await open(join(usage, "out", folder), city);
  });
}
await step("work shared over cores, in a bundled page", async () => {
  const root = join(usage, "parallel");
  mkdirSync(root);
  writeFileSync(
    join(root, "index.html"),
    '<!doctype html><output></output><script type="module" src="./main.js"></script>',
  );
  writeFileSync(join(root, "main.js"), `${shared}document.querySelector("output").value = [...distances].length;\n`);
  const outDir = join(usage, "out", "parallel");
  await vite({ root, configFile: false, logLevel: "warn", build: { outDir, emptyOutDir: true, target: "es2022" } });
  let workers = 0;
  await open(outDir, async (tab) => {
    tab.on("worker", () => workers++);
    await tab.reload();
    await expect(tab.locator("output")).toHaveText("60000");
    assert.ok(workers > 0, "no worker was started");
  });
});
await step("angular", async () => {
  const outdir = join(usage, "out", "angular");
  await bundle({
    entryPoints: [at("angular", "main.ts")],
    outfile: join(outdir, "main.ts"),
    bundle: true,
    format: "esm",
    logLevel: "warning",
    tsconfigRaw: {
      compilerOptions: { experimentalDecorators: true, useDefineForClassFields: false, target: "ES2022" },
    },
  });
  cpSync(at("angular", "index.html"), join(outdir, "index.html"));
  types[".ts"] = types[".js"];
  await open(outdir, city);
});
await browser.close();

const checked = ["angular", "browser", "node", "react", "svelte", "typescript", "vite", "vue"];
for (const folder of readdirSync("examples"))
  if (!checked.includes(folder)) failures.push(`examples/${folder} is not tested by scripts/check-usage.mjs`);

rmSync(usage, { recursive: true, force: true });
console.log(
  failures.length ? `\nnot right: ${failures.join(", ")}` : "\nEvery example works with the package as npm packs it.",
);
if (failures.length) process.exit(1);
