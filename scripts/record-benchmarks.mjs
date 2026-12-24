// Runs every test of the demo's Benchmarks tab in Chromium and writes demo/recorded.json, which the page shows until its reader runs them.
// Run it on a quiet machine, after `pnpm site`. Then run `node demo/headline.mjs` and build the site again.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { chromium } from "@playwright/test";

const port = Number(process.env.RECORD_PORT ?? 9127);
const server = spawn(process.execPath, ["scripts/dev.mjs", String(port)], { stdio: ["ignore", "pipe", "inherit"] });
await once(server.stdout, "data");
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${port}/#benchmarks`);
  await page.getByRole("button", { name: "Run every test" }).waitFor();
  const outcomes = await page.evaluate(
    () =>
      new Promise((done) => {
        document.addEventListener("benchmarked", ({ detail }) => done(detail), { once: true });
        document.getElementById("start").click();
      }),
  );
  for (const [id, { failed, results }] of Object.entries(outcomes)) {
    if (failed) throw new Error(`${id}: a package stopped with an error`);
    for (const result of results)
      for (const key of ["perSecond", "prepare"]) result[key] = Number(result[key].toPrecision(4));
  }
  const lines = Object.entries(outcomes).map(
    ([id, outcome]) => `    ${JSON.stringify(id)}: ${JSON.stringify(outcome)}`,
  );
  const head = {
    machine: cpus()[0].model,
    browser: `Chromium ${browser.version().split(".")[0]}`,
    date: new Date().toISOString().slice(0, 10),
  };
  writeFileSync(
    "demo/recorded.json",
    `{\n${Object.entries(head)
      .map(([key, value]) => `  "${key}": ${JSON.stringify(value)},\n`)
      .join("")}  "outcomes": {\n${lines.join(",\n")}\n  }\n}\n`,
  );
  console.log(`ok   ${lines.length} tests recorded on ${head.machine}, ${head.browser}`);
} finally {
  await browser.close();
  server.kill();
}
