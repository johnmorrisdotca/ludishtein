// Builds the demo into ./site: the page, its script, and the licence texts of the packages the script carries.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { COMMON_WORDS } from "@johnmorrisdotca/jisho/words-common";
import {
  FAMILY_SCRIPT,
  FAMILY_TAB_NAMES,
  familyFooter,
  familyHeader,
  withFamilyTabs,
} from "@johnmorrisdotca/kazoku-ui/family-template";
import { EN_WORDS } from "@johnmorrisdotca/kotoba/words-en";
import { build } from "esbuild";
import { read } from "../compare/results.mjs";
import { matcher } from "../dist/index.js";
import { siteGraphs } from "./site-graphs/index.mjs";

rmSync("site", { recursive: true, force: true });
mkdirSync("site");
cpSync("demo/demo.css", "site/demo.css");
// The result for the first word on the page is written into it here, so that it is there before the word list is.
const dictionary = gunzipSync(readFileSync("compare/scowl/words.txt.gz")).toString("utf8").split("\n").filter(Boolean);
const found = matcher(dictionary, { swaps: true })
  .search("ludacrous", 5, 2)
  .map(({ word, distance }) => ({ word, distance }));
const answer = `<p class="mean" id="mean" data-count="${dictionary.length}" data-found='${JSON.stringify(found).replaceAll("'", "&#39;")}'>Did you mean <strong>${found[0].word}</strong>?</p>
              <ol id="suggestions" class="suggestions">${found
                .slice(1)
                .map(({ word, distance }) => `<li><b>${word}</b> <span>${distance} edits</span></li>`)
                .join("")}</ol>`;
const id = "ludishtein";
const cards = process.env.FAMILY_CARDS ?? "cards/";
if (cards === "cards/") cpSync("demo/cards", "site/cards", { recursive: true });
const { credits } = JSON.parse(readFileSync("docs/site.json", "utf8"));
const words = JSON.parse(readFileSync("demo/static-words.json", "utf8"));
const header = familyHeader({
  id,
  links: [
    { href: "#compare", say: "compare" },
    { href: "docs/", say: "docs" },
    { href: "#benchmarks", say: "benchmarks" },
    { href: "docs/guides/learn-edit-distance.html", say: "learn" },
  ],
}).replace("<nav>", '<nav data-say-label="site">');
const footer = familyFooter({ id, credits: credits.en, creditsJa: credits.ja, creditsHref: "licences.txt", cards });
const page = readFileSync("demo/index.html", "utf8")
  .replace("<!--answer-->", () => answer)
  .replace("<!--noscript:en-->", () => words.noscript.en)
  .replace("<!--noscript:ja-->", () => words.noscript.ja)
  .replace("<!--family:header-->", () => header)
  .replace("<!--family:footer-->", () => footer)
  .replace("<!--family:script-->", () => `<script>${FAMILY_SCRIPT}</script>`);
const front = withFamilyTabs(page, {
  id,
  own: [{ id: "duplicates", ...words.duplicates }],
  docs: "docs/",
  api: "api.html",
  cards,
});
// The search has its own name in both languages.
const label = ({ en, ja }) => `data-text-en="${en}" data-text-ja="${ja}">${en}</a>`;
writeFileSync("site/index.html", front.replace(label(FAMILY_TAB_NAMES.try), label(words.try)));

// The overall ranking. OVERALL names another file to draft the page with; with neither, the page leaves the ranking out.
const overall = process.env.OVERALL ?? "compare/results/overall.json";
writeFileSync("site/overall.json", existsSync(overall) ? readFileSync(overall) : '{"languages":[]}');
mkdirSync("site/figures");
for (const name of ["learn-kitten-steps", "learn-four-mistakes", "learn-pieces", "learn-jaro-steps"])
  for (const language of ["", ".ja"])
    cpSync(`docs/images/learn/${name}${language}.svg`, `site/figures/${name}${language}.svg`);
// Real words: English from Kotoba, Japanese readings and written forms from Jisho. The page fetches a list when it is chosen.
const english = Object.values(EN_WORDS)
  .flatMap((one) => Object.values(one))
  .filter((one) => typeof one === "string")
  .flatMap((one) => one.split(/\s+/));
const japanese = COMMON_WORDS.rows.flatMap((row) => row.split("\t").slice(0, 2)).flatMap((one) => one.split("|"));
for (const [name, words] of Object.entries({ english, japanese }))
  writeFileSync(`site/${name}.txt`, [...new Set(words)].filter(Boolean).join("\n"));
// A far larger list, for the search on the first tab and for the benchmarks.
cpSync("compare/scowl/words.txt.gz", "site/dictionary.txt.gz");
// The figures of the live graphs on the pages of the documentation.
for (const [name, languages] of Object.entries(siteGraphs(read(process.env.RESULTS))))
  for (const [language, data] of Object.entries(languages)) {
    mkdirSync(`site/graphs/${language}`, { recursive: true });
    writeFileSync(`site/graphs/${language}/${name}.json`, JSON.stringify(data));
  }
const { metafile } = await build({
  entryPoints: [
    "demo/demo.ts",
    "demo/finder.ts",
    "demo/benchmarks-worker.ts",
    { in: "demo/graphs/docs.ts", out: "graphs" },
  ],
  bundle: true,
  splitting: true,
  format: "esm",
  target: "es2022",
  minify: true,
  charset: "utf8",
  outdir: "site",
  logLevel: "warning",
  // mnemonist names its parts for "require" only, and an import is refused without this.
  conditions: ["require"],
  loader: { ".txt": "text" },
  metafile: true,
});

const folders = new Set(
  ["@johnmorrisdotca/kotoba", "@johnmorrisdotca/jisho"]
    .map((name) => `node_modules/${name}`)
    .concat(
      Object.keys(metafile.inputs).flatMap((input) => input.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0] ?? []),
    ),
);
const texts = [...folders].map((folder) => {
  const { name, version, license } = JSON.parse(readFileSync(join(folder, "package.json"), "utf8"));
  const file = readdirSync(folder).find((one) => /^licen[cs]e/i.test(one));
  if (file === undefined || !existsSync(join(folder, file))) throw new Error(`${name} has no licence file`);
  const notice = join(folder, "NOTICE.md");
  const all = [join(folder, file), ...(existsSync(notice) ? [notice] : [])].map((one) =>
    readFileSync(one, "utf8").trim(),
  );
  return { name, text: `${name} ${version} (${license})\n\n${all.join("\n\n")}\n` };
});
texts.push({
  name: "SCOWL",
  text: `SCOWL 2020.12.07, a list of English words\n\n${readFileSync("compare/scowl/Copyright", "utf8").trim()}\n`,
});
texts.sort((one, other) => one.name.localeCompare(other.name));
writeFileSync("site/licences.txt", texts.map(({ text }) => text).join(`\n${"-".repeat(72)}\n\n`));
writeFileSync("site/.nojekyll", "");
