// Asks the built package the same questions on Node, Bun, Deno and three browsers, in the page and in a web worker, and wants the same answers from all.
// A platform that is not installed is an error, unless it is left out by name: --without=firefox,deno
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { chromium, firefox, webkit } from "@playwright/test";

const without =
  process.argv
    .find((one) => one.startsWith("--without="))
    ?.slice(10)
    .split(",") ?? [];
const probe = resolve("scripts/platform-probe.mjs");
const built = pathToFileURL(resolve("dist/index.js")).href;
const answers = [];

const run = (command, args) => {
  const { error, status, stderr, stdout } = spawnSync(command, args, { encoding: "utf8" });
  if (error || status !== 0) throw new Error(error?.code === "ENOENT" ? "not installed" : stderr);
  return stdout.trim();
};
const version = (command, flag) =>
  run(command, [flag])
    .split("\n")[0]
    .replace(/^v|^deno /, "")
    .split(" ")[0];

const inBrowser = (type) => async () => {
  const browser = await type.launch();
  try {
    const page = await browser.newPage();
    await page.route("**/*", (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname === "/")
        return route.fulfill({ body: "<!doctype html><title>probe</title>", contentType: "text/html" });
      if (pathname === "/worker.js")
        return route.fulfill({
          body: 'import { probe } from "/scripts/platform-probe.mjs"; postMessage(await probe("/dist/index.js"));',
          contentType: "text/javascript",
        });
      return route.fulfill({
        body: readFileSync(join(process.cwd(), pathname)),
        contentType: pathname.endsWith(".wasm") ? "application/wasm" : "text/javascript",
      });
    });
    await page.goto("https://probe.test/");
    const inPage = await page.evaluate(async () =>
      (await import("/scripts/platform-probe.mjs")).probe("/dist/index.js"),
    );
    const inWorker = await page.evaluate(
      () =>
        new Promise((done, fail) => {
          const worker = new Worker("/worker.js", { type: "module" });
          worker.onmessage = ({ data }) => done(data);
          worker.onerror = ({ message }) => fail(new Error(message));
        }),
    );
    if (inPage !== inWorker) throw new Error(`the page says ${inPage}, a worker says ${inWorker}`);
    return [browser.version(), inPage];
  } finally {
    await browser.close();
  }
};

const platforms = {
  node: () => [process.versions.node, run(process.execPath, [probe, "--print", built])],
  bun: () => [version("bun", "--version"), run("bun", [probe, "--print", built])],
  deno: () => [version("deno", "--version"), run("deno", ["run", "--allow-read", probe, "--print", built])],
  chromium: inBrowser(chromium),
  firefox: inBrowser(firefox),
  webkit: inBrowser(webkit),
};

for (const [name, ask] of Object.entries(platforms)) {
  if (without.includes(name)) continue;
  try {
    const [which, answer] = await ask();
    answers.push(answer);
    const same = answer === answers[0];
    console.log(`${same ? "ok  " : "FAIL"} ${name} ${which}: ${answer}`);
    if (!same) process.exitCode = 1;
  } catch (error) {
    console.error(`FAIL ${name}: ${error.message}`);
    process.exitCode = 1;
  }
}
if (!answers[0]?.startsWith("3 commit ")) process.exitCode = 1;
