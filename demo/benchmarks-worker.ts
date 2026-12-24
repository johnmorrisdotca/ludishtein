// Runs one package through one test, in a worker of its own, so that no package is slowed down or warmed up by another.
import { PACKAGES } from "./packages.js";
import type { Job, List } from "./tests.js";
import { madeUp, mistyped, pairsOf, randomStrings } from "./words.js";

export type Ran = { perSecond: number; prepare: number; answers: string };

const CHECKED = 40;
const lines = async (name: "english" | "japanese") =>
  (await (await fetch(new URL(`${name}.txt`, import.meta.url))).text()).split("\n").filter(Boolean);
async function dictionary() {
  const { body } = await fetch(new URL("dictionary.txt.gz", import.meta.url));
  return (await new Response((body as ReadableStream).pipeThrough(new DecompressionStream("gzip"))).text())
    .split("\n")
    .filter(Boolean);
}
const wordsOf = (list: List) =>
  list === "madeUp" ? madeUp(100_000) : list === "dictionary" ? dictionary() : lines(list);

// The referee, which shares no code with any package.
function plain(first: string, second: string): number {
  let previous = Array.from({ length: second.length + 1 }, (_, i) => i);
  for (let line = 1; line <= first.length; line++) {
    const current = [line];
    for (let column = 1; column <= second.length; column++) {
      current[column] =
        first[line - 1] === second[column - 1]
          ? (previous[column - 1] as number)
          : Math.min(previous[column - 1] as number, previous[column] as number, current[column - 1] as number) + 1;
    }
    previous = current;
  }
  return previous[second.length] as number;
}

// The middle one of five goes, after a warm-up. `ask` is called with 0, 1, 2 and so on.
function timed(ask: (turn: number) => unknown): number {
  let turn = 0;
  const go = (least: number) => {
    const start = performance.now();
    let turns = 0;
    let spent = 0;
    do {
      // The clock is read rarely, so that it costs quick packages nothing.
      const many = spent === 0 ? 1 : Math.max(1, Math.floor((turns / spent) * 2));
      for (let i = 0; i < many; i++) ask(turn++);
      turns += many;
      spent = performance.now() - start;
    } while (spent < least);
    return (turns * 1000) / spent;
  };
  go(40);
  return [go(24), go(24), go(24), go(24), go(24)].sort((one, other) => one - other)[2] as number;
}

async function run(job: Job, name: string): Promise<Ran> {
  const loaded = await (PACKAGES[name] as (typeof PACKAGES)[string])();
  if (job.does === "closest") {
    const words = await wordsOf(job.list);
    const typed = mistyped(words, 4000);
    const start = performance.now();
    const find = (loaded.closest as NonNullable<typeof loaded.closest>)(words, job.limit);
    const prepare = performance.now() - start;
    // Comparing with every word takes a tenth of a second in the largest list.
    const answers = typed.slice(0, words.length > 200_000 ? 10 : CHECKED).map((one) => {
      const word = find(one);
      return word === undefined ? "-" : plain(one, word);
    });
    return { perSecond: timed((turn) => find(typed[turn % typed.length] as string)), prepare, answers: answers.join() };
  }
  if (job.does === "duplicates") {
    const words = (await wordsOf(job.list))
      .filter((_, at, all) => at % Math.floor(all.length / job.count) === 0)
      .slice(0, job.count);
    const find = loaded.duplicates as NonNullable<typeof loaded.duplicates>;
    const answers = find(words, job.limit)
      .map((pair) => pair.join("-"))
      .sort()
      .join();
    return { perSecond: timed(() => find(words, job.limit)), prepare: 0, answers };
  }
  if (job.does === "everyDistance") {
    const distance = loaded.measures.levenshtein as (first: string, second: string) => number;
    const words = randomStrings(job.count);
    const queries = words.filter((_, at) => at % 100 === 0);
    const all = (query: string) => {
      let sum = 0;
      for (const word of words) sum += distance(query, word);
      return sum;
    };
    return {
      perSecond: timed((turn) => all(queries[turn % queries.length] as string)),
      prepare: 0,
      answers: String(all(queries[0] as string)),
    };
  }
  const pairs = pairsOf(job.texts, await lines(job.texts.of === "japanese" ? "japanese" : "english"));
  const { limit } = job;
  if (limit !== undefined) {
    const limited = loaded.limited as NonNullable<typeof loaded.limited>;
    const ask = ([first, second]: [string, string]) => limited(first, second, limit);
    return {
      perSecond: timed((turn) => ask(pairs[turn % pairs.length] as [string, string])),
      prepare: 0,
      answers: pairs.map((pair) => Math.min(ask(pair), limit + 1)).join(),
    };
  }
  const measure = loaded.measures[job.measure] as (first: string, second: string) => number;
  const answers = pairs.map(([first, second]) => Math.round(measure(first, second) * 1e6) / 1e6).join();
  return {
    perSecond: timed((turn) => {
      const [first, second] = pairs[turn % pairs.length] as [string, string];
      return measure(first, second);
    }),
    prepare: 0,
    answers,
  };
}

addEventListener("message", ({ data }: MessageEvent<{ job: Job; name: string }>) => {
  run(data.job, data.name).then(
    (ran) => postMessage(ran),
    (error: unknown) => postMessage({ error: String(error) }),
  );
});
