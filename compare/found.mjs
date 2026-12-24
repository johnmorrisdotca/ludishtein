// How often the word that was meant is the one that is found: words from two real lists, typed with one, two or three mistakes,
// looked up with limits of one, two and three edits, a swap of two letters counted as two edits and as one.
// Nothing here is timed, so the figures are the same on every computer. Writes results/found.json.
//
//   node compare/found.mjs
//   node compare/found.mjs --print         show it, write nothing
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { realWords } from "./list-tasks.mjs";
import { SEED, seeded } from "./random-texts.mjs";
import { LISTS } from "./words.mjs";

export const TYPED = 2000;

export async function found(build = new URL("../dist/index.js", import.meta.url).href) {
  const { matcher } = await import(build);
  const rows = [];
  for (const list of ["english", "readings"]) {
    const { words } = await realWords(list);
    const lookups = [false, true].map((swaps) => matcher(words, { swaps }));
    for (const mistakes of [1, 2, 3]) {
      const { pick, mistype } = seeded(SEED + mistakes, { letters: words.join(""), kana: LISTS[list].kana });
      const asked = [];
      // Of a mistake that changes nothing there is nothing to find.
      while (asked.length < TYPED) {
        const meant = pick(words);
        const typed = mistype(meant, mistakes);
        if (typed && typed !== meant) asked.push([typed, meant]);
      }
      for (const limit of [1, 2, 3]) {
        const [plain, swaps] = lookups.map(
          (lookup) => asked.filter(([typed, meant]) => lookup(typed, limit)?.word === meant).length / TYPED,
        );
        rows.push({ list, size: words.length, mistakes, limit, plain, swaps });
      }
    }
  }
  return { seed: SEED, typed: TYPED, rows };
}

export const foundText = ({ rows, ...about }) =>
  `{\n${Object.entries(about)
    .map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)},\n`)
    .join("")}  "rows": [\n${rows.map((row) => `    ${JSON.stringify(row)}`).join(",\n")}\n  ]\n}\n`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const text = foundText(await found());
  if (process.argv.includes("--print")) console.log(text);
  else {
    mkdirSync(new URL("./results/", import.meta.url), { recursive: true });
    writeFileSync(fileURLToPath(new URL("./results/found.json", import.meta.url)), text);
  }
}
