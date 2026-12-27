#!/usr/bin/env node
import { createReadStream, readFileSync } from "node:fs";
import process from "node:process";
import { text } from "node:stream/consumers";
import { parseArgs } from "node:util";

const help = `Usage: ludishtein closest <word> [file ...]
       ludishtein duplicates [file ...]

closest     the lines of a word list closest to <word>, best first
duplicates  the lines of a list that are the same or nearly, tab-separated

A list is UTF-8, one entry per line. With no file, reads standard input.
Two swapped letters count as one mistake; capitals and accents are ignored.

  --limit <n>     closest only: how many lines (default 5)
  --distance <n>  the most typing mistakes allowed
                  (default: 1 for duplicates; for closest, 0, 1 or 2 by the length of the word)
  --json          write JSON
  --help          show this help
  --version       show the version
`;

// A reader that stops early, as `head` does, is not an error.
process.stdout.on("error", (error) => {
  if (error.code === "EPIPE") process.exit();
  throw error;
});

function number(name, value, least) {
  if (!/^\d+$/.test(value) || Number(value) < least)
    throw new Error(`--${name} needs a whole number of ${least} or more`);
  return Number(value);
}

async function read(files) {
  const lines = [];
  for (const file of files.length ? files : [undefined]) {
    let content;
    try {
      content = await text(file === undefined ? process.stdin : createReadStream(file));
    } catch (error) {
      const reason = error.code === "ENOENT" ? "no such file" : error.code;
      throw new Error(`${file ?? "standard input"}: ${reason}`);
    }
    for (const line of content.replace(/^\uFEFF/, "").split(/\r?\n/)) if (line.trim() !== "") lines.push(line);
  }
  return lines;
}

async function main() {
  const { values, positionals } = parseArgs({
    options: {
      limit: { type: "string" },
      distance: { type: "string" },
      json: { type: "boolean" },
      help: { type: "boolean" },
      version: { type: "boolean" },
    },
    allowPositionals: true,
  });
  if (values.version) {
    const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    process.stdout.write(`${version}\n`);
    return;
  }
  if (values.help || process.argv.length === 2) {
    process.stdout.write(help);
    return;
  }

  const [job, ...rest] = positionals;
  if (job !== "closest" && job !== "duplicates") throw new Error(job ? `unknown job: ${job}` : "no job given");
  if (job === "duplicates" && values.limit !== undefined) throw new Error("--limit is for closest only");
  const word = job === "closest" ? rest.shift() : undefined;
  if (job === "closest" && !word) throw new Error("closest needs a word");
  const limit = values.limit === undefined ? 5 : number("limit", values.limit, 1);
  const distance = values.distance === undefined ? undefined : number("distance", values.distance, 0);

  const { fold, matcher, nearDuplicates } = await import("../dist/index.js");
  const options = { swaps: true, normalize: fold };
  const lines = await read(rest);
  let found;
  let rows;
  if (job === "closest") {
    const most = word.length < 3 ? 0 : word.length < 6 ? 1 : 2;
    found = matcher(lines, options)
      .search(word, limit, distance ?? most)
      .map((match) => ({ word: match.word, distance: match.distance }));
    rows = found.map((match) => match.word);
    if (found.length === 0) process.exitCode = 1;
  } else {
    // Exact repeats are one group each, and only one of the copies is compared with the other lines.
    const copies = new Map();
    for (const line of lines) copies.set(line, (copies.get(line) ?? 0) + 1);
    const entries = [...copies.keys()];
    const repeats = entries.flatMap((entry, at) =>
      copies.get(entry) > 1 ? [{ first: at, second: at, distance: 0 }] : [],
    );
    found = [...repeats, ...nearDuplicates(entries, distance ?? 1, options)]
      .sort((a, b) => a.first - b.first || a.second - b.second)
      .map(({ first, second, distance }) => ({
        entries:
          first === second ? Array(copies.get(entries[first])).fill(entries[first]) : [entries[first], entries[second]],
        distance,
      }));
    rows = found.map((group) => group.entries.join("\t"));
  }
  if (rows.length) process.stdout.write(values.json ? `${JSON.stringify(found)}\n` : `${rows.join("\n")}\n`);
}

main().catch((error) => {
  process.stderr.write(`ludishtein: ${error.message}\n`);
  process.exitCode = 2;
});
