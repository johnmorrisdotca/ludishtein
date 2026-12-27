// Writes t/data/cases.txt.gz: a sample of the cases that native/test/vectors.mjs takes from the TypeScript version,
// small enough for the CPAN archive. Build the JavaScript package first (pnpm build), then:
//   node perl/tools/cases.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { nearDuplicates } from "../../dist/index.js";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const folder = mkdtempSync(join(tmpdir(), "ludishtein-cases-"));
const all = join(folder, "vectors.txt");
execFileSync(process.execPath, [here("../../native/test/vectors.mjs"), all], { stdio: "inherit" });

// One line in so many of each kind. Lists of more than 1,200 words and ranker cases are left out.
const every = { Q: 5, S: 1, D: 1, P: 2, M: 2, W: 2, E: 2 };
const seen = {};
const out = [];
let listed = false;
let words = 0;
for (const line of readFileSync(all, "utf8").split("\n")) {
  // The words of a list follow its L line, and go where it goes.
  if (words > 0) {
    words--;
    if (listed) out.push(line);
    continue;
  }
  const kind = line[0];
  if (kind === "L") {
    words = Number(line.slice(2));
    listed = words <= 1200;
    if (listed) out.push(line);
  } else if (kind in every && (listed || !"QSD".includes(kind))) {
    seen[kind] = (seen[kind] ?? 0) + 1;
    if ((seen[kind] - 1) % every[kind] === 0) out.push(line);
  }
}
rmSync(folder, { recursive: true });

// The shared cases have few lists, so near_duplicates gets many small ones of its own.
let state = 20261225;
const below = (n) => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return Math.floor((state / 4294967296) * n);
};
const hex = (word) =>
  word === "" ? "-" : Array.from(word, (letter) => letter.charCodeAt(0).toString(16).padStart(4, "0")).join("");
for (let i = 0; i < 1100; i++) {
  const alphabet = ["abc", "abcdefgh", "あいうえ東京", "ab é"][i % 4];
  const words = [];
  for (let size = 2 + below(14); words.length < size; )
    words.push(Array.from({ length: below(8) }, () => alphabet[below(alphabet.length)]).join(""));
  const swaps = below(2);
  const max = below(4);
  const pairs = nearDuplicates(words, max, { swaps: swaps === 1 });
  out.push(`L ${words.length}`, ...words.map(hex));
  out.push(
    `D ${swaps} ${max} ${pairs.length} ${pairs.map((pair) => `${pair.first} ${pair.second} ${pair.distance}`).join(" ")}`,
  );
}

writeFileSync(here("../t/data/cases.txt.gz"), gzipSync(`${out.join("\n")}\n`, { level: 9 }));
