// Draws the graphs of the benchmarks: docs/images/<name>.svg in English and <name>.ja.svg in Japanese.
// Everything on them, the findings in their titles included, comes from compare/results. Run again, it writes the same bytes.
//
//   node scripts/charts.mjs            draw them all
//   node scripts/charts.mjs --check    change nothing, and fail when one is not what the results give
//   node scripts/charts.mjs --from <a results file> --to <a folder>
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { FILE, read } from "../compare/results.mjs";
import { coresCharts } from "./charts/cores.mjs";
import { costCharts } from "./charts/cost.mjs";
import { coverageCharts } from "./charts/coverage.mjs";
import { everyTestCharts } from "./charts/every-test.mjs";
import { indexCharts } from "./charts/index-work.mjs";
import { listCharts } from "./charts/list-search.mjs";
import { pairCharts } from "./charts/pairs.mjs";
import { rankingCharts } from "./charts/ranking.mjs";
import { realCharts } from "./charts/real-lists.mjs";
import { STYLE, safe, WIDTH } from "./charts/style.mjs";
import { theirCharts } from "./charts/their-benchmarks.mjs";
import { waitCharts } from "./charts/wait.mjs";

export { widthOf, wrap } from "./charts/style.mjs";
export const IMAGES = fileURLToPath(new URL("../docs/images/", import.meta.url));

// ---- The graphs ----

export const CHARTS = {
  ...everyTestCharts,
  ...waitCharts,
  ...coresCharts,
  ...costCharts,
  ...indexCharts,
  ...realCharts,
  ...listCharts,
  ...pairCharts,
  ...coverageCharts,
  ...rankingCharts,
  ...theirCharts,
};

// ---- All of them ----

export const NAMES = Object.keys(CHARTS);

/** Every graph the results have figures for, as { "growth.svg": "<svg ...", ... }. */
export function draw(results) {
  const files = {};
  for (const [name, make] of Object.entries(CHARTS)) {
    for (const language of ["en", "ja"]) {
      const drawn = make(results, (en, ja) => (language === "ja" ? ja : en));
      if (!drawn) continue;
      const { title, desc, height, out } = drawn;
      files[`${name}${language === "ja" ? ".ja" : ""}.svg`] =
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH * 1.25}" height="${height * 1.25}" lang="${language}" role="img" aria-labelledby="title desc"><title id="title">${safe(title)}</title><desc id="desc">${safe(desc)}</desc><style>${STYLE}</style><rect width="${WIDTH}" height="${height}" class="surface"/>${out}</svg>\n`;
    }
  }
  return files;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const after = (flag, other) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : other);
  const folder = `${after("--to", IMAGES)}/`.replace("//", "/");
  const files = draw(read(after("--from", FILE)));
  const old = Object.entries(files)
    .filter(([name, svg]) => !existsSync(folder + name) || readFileSync(folder + name, "utf8") !== svg)
    .map(([name]) => name);
  if (args.includes("--check")) {
    if (old.length) {
      console.error(`Not what the results give: ${old.join(", ")}. Draw them again with node scripts/charts.mjs`);
      process.exitCode = 1;
    }
  } else {
    mkdirSync(folder, { recursive: true });
    for (const name of old) writeFileSync(folder + name, files[name]);
    console.log(`${Object.keys(files).length} graphs, ${old.length} of them changed`);
  }
}
