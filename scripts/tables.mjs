// Fills the tables of the benchmarks in the READMEs and the guides, between <!-- bench:NAME --> and <!-- /bench:NAME -->.
// Every figure in them comes from compare/results. The guides in docs/guides/ja are in Japanese, and so is a block of a README
// that is called bench:NAME:ja.
//
//   node scripts/tables.mjs            fill them all
//   node scripts/tables.mjs --check    change nothing, and fail when one is not what the results give
//   node scripts/tables.mjs --from <a results file> --pages <a copy of the repository's pages>
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spaced } from "../compare/figures.mjs";
import { overallText } from "../compare/overall.mjs";
import { FILE, read } from "../compare/results.mjs";
import { slowerText } from "../compare/slower.mjs";
import { benchmarkBlocks } from "./tables/benchmarks.mjs";
import { factBlocks } from "./tables/coverage.mjs";
import { rankingBlocks } from "./tables/ranking.mjs";
import { readmeBlocks } from "./tables/readme.mjs";
import { summaryBlocks } from "./tables/summary.mjs";
import { theirBlocks } from "./tables/their-benchmarks.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

const BLOCKS = {
  ...rankingBlocks,
  ...summaryBlocks,
  ...benchmarkBlocks,
  ...factBlocks,
  ...theirBlocks,
  ...readmeBlocks,
};
export const NAMES = Object.keys(BLOCKS);

// ---- The pages ----

const say = { en: (en) => en, ja: (_en, ja) => ja };

/** One block in one language. */
export const make = (name, results, language) =>
  language === "ja" ? spaced(BLOCKS[name](results, say.ja)) : BLOCKS[name](results, say.en);

/** A page with its blocks filled. `language` is that of the page: a block that ends in :ja is in Japanese on any of them. */
export function fill(page, results, language) {
  return page.replace(/<!-- bench:([\w-]+)(:ja)? -->[\s\S]*?<!-- \/bench:\1\2 -->/g, (_all, name, japanese = "") => {
    if (!BLOCKS[name]) throw new Error(`There is no block called ${name}. There are ${NAMES.join(", ")}`);
    return `<!-- bench:${name}${japanese} -->\n\n${make(name, results, japanese ? "ja" : language)}\n\n<!-- /bench:${name}${japanese} -->`;
  });
}

export const pages = (root = ROOT) => [
  ["README.md", "en"],
  ["native/python/README.md", "en"],
  ...[
    ["docs/guides", "en"],
    ["docs/guides/ja", "ja"],
  ].flatMap(([folder, language]) =>
    readdirSync(join(root, folder))
      .filter((file) => file.endsWith(".md"))
      .map((file) => [join(folder, file), language]),
  ),
];

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const after = (flag, other) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : other);
  const root = after("--pages", ROOT);
  const file = after("--from", FILE);
  const results = read(file);
  const old = [];
  // The whole list of the block "slower" and the whole ranking, beside the results.
  for (const [name, text] of [
    ["slower", slowerText(results)],
    ["overall", overallText(results)],
  ]) {
    const beside = join(dirname(file), `${name}.json`);
    if (existsSync(beside) && readFileSync(beside, "utf8") === text) continue;
    old.push(`compare/results/${name}.json`);
    if (!args.includes("--check")) writeFileSync(beside, text);
  }
  for (const [page, language] of pages(root)) {
    const before = readFileSync(join(root, page), "utf8");
    const filled = fill(before, results, language);
    if (filled === before) continue;
    old.push(page);
    if (!args.includes("--check")) writeFileSync(join(root, page), filled);
  }
  if (args.includes("--check") && old.length) {
    console.error(
      `The tables are not what the results give in ${old.join(", ")}. Fill them again with node scripts/tables.mjs`,
    );
    process.exitCode = 1;
  } else console.log(old.length ? `Filled the tables of ${old.join(", ")}` : "Every table is what the results give");
}
