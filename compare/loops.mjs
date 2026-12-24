// How a job is timed: the loops round a package's distance, the choice of its fastest way, and the clock of its lookups.
import { clock, middle } from "./clock.mjs";

// What the timed calls give goes here, so that none of them can be left out as useless.
export let sink = 0;
export const count = (items, wrong) => items.reduce((sum, item, at) => sum + (wrong(item, at) ? 1 : 0), 0);

// ---- Loops round a package's distance, for packages with no function of their own for a job ----

export function closestLoop(words, limit, measure) {
  return (typed) => {
    let best;
    let most = limit ?? Number.POSITIVE_INFINITY;
    for (const word of words) {
      if (Math.abs(word.length - typed.length) > most) continue;
      const far = measure(typed, word, most);
      if (far > most) continue;
      best = word;
      most = far - 1;
      if (most < 0) break;
    }
    return best;
  };
}

export function bestLoop(words, wanted, measure, limit = Number.POSITIVE_INFINITY, skipLengths = true) {
  return (typed) => {
    const kept = [];
    let most = limit;
    for (const word of words) {
      if (skipLengths && Math.abs(word.length - typed.length) > most) continue;
      const far = measure(typed, word, most);
      if (far > most || (kept.length === wanted && far >= kept.at(-1).far)) continue;
      let at = kept.length;
      while (at > 0 && kept[at - 1].far > far) at--;
      kept.splice(at, 0, { word, far });
      if (kept.length > wanted) kept.pop();
      if (kept.length === wanted) most = kept.at(-1).far;
    }
    return kept.map(({ word }) => word);
  };
}

export function pairsLoop(words, limit, measure) {
  const pairs = [];
  for (let i = 0; i < words.length; i++) {
    const one = words[i];
    for (let j = i + 1; j < words.length; j++) {
      if (Math.abs(one.length - words[j].length) <= limit && measure(one, words[j], limit) <= limit) pairs.push([i, j]);
    }
  }
  return pairs;
}

export async function pairsFrom(within, words, limit, measure) {
  const lookup = await within(words, limit);
  const places = new Map();
  for (const [i, word] of words.entries()) places.set(word, [...(places.get(word) ?? []), i]);
  const pairs = [];
  for (let i = 0; i < words.length; i++) {
    for (const found of new Set(lookup(words[i]))) {
      if (measure(words[i], found) > limit) continue;
      for (const j of places.get(found)) if (j > i) pairs.push([i, j]);
    }
  }
  return pairs;
}

// ---- Choosing and timing ----

// Every way a package has of doing the job is tried on the same few words, and the fastest one is timed. A way that gives
// undefined cannot do this job. One that throws has failed, and its message is kept in case no other way is left.
async function choose(ways, typed, quick) {
  let best;
  let failed;
  for (const [way, make] of Object.entries(ways)) {
    if (!make) continue;
    try {
      const begun = performance.now();
      const lookup = await make();
      if (!lookup) continue;
      const ready = performance.now() - begun;
      let each = 0;
      for (let round = 0; round < 2; round++) {
        const started = performance.now();
        let done = 0;
        do sink += lookup(typed[done++ % typed.length]) ? 1 : 0;
        while (performance.now() - started < (quick ? 2 : 15));
        each = (performance.now() - started) / done;
      }
      if (!best || each < best.each) best = { way, make, lookup, each, ready };
    } catch (error) {
      failed ??= error;
    }
  }
  if (!best && failed) throw failed;
  return best;
}

async function prepareTime(make, quick) {
  const times = [];
  let spent = 0;
  while (times.length < (quick ? 1 : 7) && spent < 300) {
    const started = performance.now();
    await make();
    times.push(performance.now() - started);
    spent += times.at(-1);
  }
  return middle(times.length > 1 ? times.slice(1) : times);
}

// Every search word is asked for once. Asked for again and again, the same few would be learnt by the processor, and the faster
// a lookup is the more that flatters it. Up to 2,000 words warm it up, and then each round has words of its own.
function askOnce(lookup, typed, each, { scale, quick }) {
  const warm = typed.length > 4000 ? 2000 : 0;
  const started = performance.now();
  for (let i = 0; i < (warm || typed.length) && performance.now() - started < (quick ? 5 : 60); i++)
    sink += lookup(typed[i]) ? 1 : 0;
  const most = Math.floor((typed.length - warm) / 5);
  const size = Math.min(most, Math.max(20, Math.ceil((quick ? 3 : 40) / each)));
  const rounds = [];
  for (let round = 0; round < (size * each > 600 ? 1 : size * each > 200 ? 3 : 5); round++) {
    const from = warm + round * size;
    const start = performance.now();
    for (let i = from; i < from + size; i++) sink += lookup(typed[i]) ? 1 : 0;
    rounds.push(((performance.now() - start) / size) * scale);
  }
  return {
    time: middle(rounds),
    low: Math.min(...rounds),
    high: Math.max(...rounds),
    rounds: rounds.length,
    typed: size * rounds.length,
  };
}

export async function lookups(task, ways, wrong, options) {
  const chosen = await choose(ways, task.typed.slice(-20), options.quick);
  if (!chosen) return undefined;
  const { way, make, lookup, each, ready } = chosen;
  const timed = askOnce(lookup, task.typed, each, options);
  const mistakes = count(task.wants, (want, at) => wrong(lookup(task.typed[at]), task.typed[at], want));
  const prepared =
    way === "prepared" || way === "index" || way === "own"
      ? { prepare: ready > 3000 ? ready : await prepareTime(make, options.quick) }
      : {};
  return { ...timed, wrong: mistakes, way, ...prepared };
}

// Pairs of texts, for which a package may have several calls: [the answer for one pair, a run through the first so many]. Every
// one is tried, since a limit does not pay in every package or at every length, and the fastest is timed. A package that needs more
// than six tenths of a second for them all is timed on as many as it does in that time: 10,000 characters can take it a fifth of a second.
export function overPairs({ pairs, wants }, ways, wrong, options) {
  let best;
  for (let round = 0; round < 2; round++) {
    best = undefined;
    for (const [way, calls] of Object.entries(ways)) {
      if (!calls) continue;
      const [ask, run] = calls;
      let [done, spent] = [0, 0];
      const started = performance.now();
      for (let size = 1; spent < (options.quick ? 2 : 15); size = Math.min(size * 2, pairs.length)) {
        run(size);
        done += size;
        spent = performance.now() - started;
      }
      if (!best || spent / done < best.each) best = { way, ask, run, each: spent / done };
    }
  }
  const { way, ask, run, each } = best;
  const some = Math.min(pairs.length, Math.max(2, Math.ceil(600 / each)));
  const timed = clock(() => run(some), { ...options, scale: options.scale / some });
  return {
    timed: {
      ...timed,
      wrong: count(wants.slice(0, some), (want, at) => wrong(ask(at), want, at)),
      way,
      ...(some < pairs.length ? { pairs: some } : {}),
    },
    ask,
  };
}
