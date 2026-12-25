// Holds `ranker` to scoring one word at a time, over random lists and queries. Each case is one lookup: a list, a query,
// a count and a minimum. The lists are asked often enough that their words are compared all at once, and the calls into
// WebAssembly are counted so that a run that never got there fails.
//
//   node scripts/check-rank.mjs [cases] [processes]
import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
import process from "node:process";
import { fileURLToPath } from "node:url";

const SCORERS = ["similarity", "ratio", "quickRatio"];
const ALPHABETS = [
  [..."ab"],
  [..."abcdefghijklmnopqrstuvwxyz     "],
  [..."あいうえおアイウ東京大阪府ー"],
  [..."ab é😀😂🎉𠮷"],
  // Halves of surrogate pairs on their own.
  ["a", "b", "\ud83d", "\ude00", "\ude02"],
  // More kinds of character than a table has rows.
  Array.from({ length: 600 }, (_, i) => String.fromCharCode(0x4e00 + i)),
];
const EDGES = [0, 1, 2, 7, 8, 9, 15, 16, 17, 31, 32, 33, 63, 64, 65, 66, 100, 200];

async function shard(seed, cases, vectors) {
  let calls = 0;
  let lcsCalls = 0;
  if (vectors) {
    const { Instance } = WebAssembly;
    WebAssembly.Instance = class {
      constructor(module) {
        const made = new Instance(module).exports;
        this.exports = { memory: made.memory };
        for (const [name, run] of Object.entries(made))
          if (name.startsWith("edits") || name.startsWith("lcs"))
            this.exports[name] = (...given) => {
              calls++;
              if (name.startsWith("lcs")) lcsCalls++;
              run(...given);
            };
          else this.exports[name] = run;
      }
    };
  } else {
    // As an engine without 128-bit vectors: the module is refused.
    WebAssembly.Module = class {
      constructor() {
        throw new WebAssembly.CompileError("no vectors");
      }
    };
  }
  const ludishtein = await import("../dist/index.js");

  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  const below = (n) => Math.floor(next() * n);
  const one = (from) => from[below(from.length)];

  let done = 0;
  let lists = 0;
  while (done < cases) {
    const name = SCORERS[lists % SCORERS.length];
    const score = ludishtein[name];
    const alphabet = ALPHABETS[below(next() < 0.08 ? ALPHABETS.length : ALPHABETS.length - 1)];
    // Short words, words about one length, or any length.
    const kind = below(3);
    const usual = 3 + below(60);
    const length = () => {
      if (next() < 0.2) return one(EDGES);
      return kind === 0 ? below(12) : kind === 1 ? usual + below(5) : below(80);
    };
    const text = (n) => {
      let out = "";
      while (out.length < n) out += one(alphabet);
      return out;
    };
    const near = (word) => {
      let out = word;
      for (let edits = below(4); edits > 0; edits--) {
        const at = below(out.length + 1);
        const how = below(3);
        out = out.slice(0, at) + (how === 0 ? "" : one(alphabet)) + out.slice(at + (how === 1 ? 0 : 1));
      }
      return out;
    };
    const words = [];
    const grow = (count) => {
      const added = [];
      for (let i = 0; i < count; i++) {
        const known = words.length + added.length;
        const earlier = () => (words.length ? one(words) : "");
        added.push(known && next() < 0.2 ? near(earlier()) : text(length()));
      }
      words.push(...added);
      return added;
    };
    // One list in forty is longer than the thousand up to which every word is looked at.
    grow(next() < 0.025 ? 1001 + below(600) : 64 + below(next() < 0.1 ? 400 : 80));
    const lookup = ludishtein.ranker(words, { score });
    lists++;
    const scale = name === "similarity" ? 1 : 100;
    const queries = words.length > 1000 ? 60 : 120;
    for (let i = 0; i < queries && done < cases; i++) {
      if (i === 70 && next() < 0.2) lookup.add(grow(1 + below(150)));
      const query = next() < 0.3 ? near(one(words)) : text(length());
      const all = words
        .map((word, index) => ({ word, index, score: score(query, word) }))
        .sort((a, b) => b.score - a.score || a.index - b.index);
      for (let j = 0; j < 4; j++) {
        const count = one([1, 1, 2, 3, 5, 10, 32, 33, 64, Number.POSITIVE_INFINITY]);
        // No minimum, a round one, the score of a word, which has to be let in, and one that lets none in.
        const minimum = one([
          undefined,
          undefined,
          0,
          scale / 2,
          all[below(all.length)].score,
          all[0].score,
          scale * 1.01,
        ]);
        const want = (minimum === undefined ? all : all.filter((found) => found.score >= minimum)).slice(0, count);
        const what = () => JSON.stringify({ seed, lists, name, query, count, minimum, words });
        if (count === 1 && next() < 0.5) assert.deepStrictEqual(lookup(query, minimum), want[0], what());
        else assert.deepStrictEqual(lookup.search(query, count, minimum), want, what());
        done++;
      }
    }
  }
  // Both kernels have to have run, the distance and the longest common subsequence.
  assert.ok(vectors ? lcsCalls > 0 && calls > lcsCalls : calls === 0, `calls into WebAssembly: ${calls}, ${lcsCalls}`);
  return { done, lists, calls, lcsCalls };
}

if (process.argv[2] === "--shard") {
  const [seed, cases, vectors] = process.argv.slice(3);
  process.send(await shard(Number(seed), Number(cases), vectors === "1"), () => process.disconnect());
} else {
  const cases = Number(process.argv[2] ?? 1_000_000);
  const processes = Number(process.argv[3] ?? Math.min(12, availableParallelism()));
  const started = performance.now();
  // One process in eight has no vectors, and takes the plain path for everything.
  const results = await Promise.all(
    Array.from({ length: processes }, (_, i) => {
      const vectors = processes > 1 && i % 8 === 7 ? 0 : 1;
      const child = fork(fileURLToPath(import.meta.url), [
        "--shard",
        String(i + 1),
        String(Math.ceil(cases / processes)),
        String(vectors),
      ]);
      return new Promise((resolve, reject) => {
        let result;
        child.on("message", (message) => {
          result = { ...message, vectors };
        });
        child.on("exit", (code) =>
          code === 0 && result ? resolve(result) : reject(new Error(`process ${i}: ${code}`)),
        );
      });
    }),
  );
  const total = (of) => results.reduce((sum, result) => sum + of(result), 0);
  console.log(
    `${total((r) => r.done)} cases over ${total((r) => r.lists)} lists, all the same as one word at a time ` +
      `(${total((r) => (r.vectors ? 0 : r.done))} of them without WebAssembly vectors; ` +
      `${total((r) => r.calls)} calls into WebAssembly, ${total((r) => r.lcsCalls)} of them for ratios; ${((performance.now() - started) / 1000).toFixed(0)} s, ` +
      `${processes} processes)`,
  );
}
