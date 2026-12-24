// What a package written for JavaScript is asked to do in each kind of task, how it is timed and how its answers are checked.
import { clock, middle } from "./clock.mjs";
import { bestLoop, closestLoop, count, lookups, overPairs, pairsFrom, pairsLoop } from "./loops.mjs";
import * as plain from "./plain.mjs";

// What the timed calls give goes here, so that none of them can be left out as useless.
export let sink = 0;
const same = (one, other) => typeof one === "number" && Math.abs(one - other) < 1e-6;

// Not from node:timers/promises: this file runs in browsers as well.
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

// ---- The tasks ----

const NONE = { none: "it has nothing for this" };

const jobs = {
  pairs(task, has, options) {
    const measure = has.pairs?.[task.measure];
    const free = !measure && task.wantsFree && has.pairs?.damerau;
    const run = measure ?? free;
    if (!run) return NONE;
    const { pairs } = task;
    const wrong = count(free ? task.wantsFree : task.wants, (want, at) => !same(run(...pairs[at]), want));
    const timed = clock(
      () => {
        for (let i = 0; i < pairs.length; i++) sink += run(pairs[i][0], pairs[i][1]);
      },
      { ...options, scale: options.scale / pairs.length },
    );
    return { ...timed, wrong, ...(free ? { free: true } : {}) };
  },

  closest(task, has, options) {
    const { words, limit } = task;
    const known = new Set(words);
    const measure = has.bounded ?? has.pairs?.levenshtein;
    const ways = {
      prepared: has.prepare && (() => has.prepare(words, limit)),
      index:
        has.within &&
        (async () => {
          if (limit === undefined) return undefined;
          const within = await has.within(words, limit);
          return within && ((typed) => closestLoop(within(typed), limit, has.measure)(typed));
        }),
      "own function":
        has.closest &&
        (() => {
          if (!has.closestTakesNoLimit) return (typed) => has.closest(typed, words, limit);
          return (typed) => {
            const word = has.closest(typed, words);
            return limit === undefined || has.pairs.levenshtein(typed, word) <= limit ? word : undefined;
          };
        }),
      loop: measure && (() => closestLoop(words, limit, measure)),
      "loop without a limit":
        has.bounded && has.pairs?.levenshtein && (() => closestLoop(words, limit, has.pairs.levenshtein)),
    };
    // The prepared search looks a word up with its limit, and the others have theirs already.
    if (ways.prepared) {
      const make = ways.prepared;
      ways.prepared = async () => {
        const lookup = await make();
        return lookup && ((typed) => lookup(typed, limit));
      };
    }
    return lookups(
      task,
      ways,
      (word, typed, want) =>
        word === undefined ? want !== -1 : !known.has(word) || plain.levenshtein(typed, word) !== want,
      options,
    );
  },

  several(task, has, options) {
    const { words, limit, count: wanted } = task;
    const known = new Set(words);
    const measure = has.bounded ?? has.pairs?.levenshtein;
    const ways = {
      own: has.several && (() => has.several(words, limit, wanted)),
      index:
        has.within &&
        (async () => {
          if (limit === undefined) return undefined;
          const within = await has.within(words, limit);
          return within && ((typed) => bestLoop(within(typed), wanted, has.measure, limit)(typed));
        }),
      loop: measure && (() => bestLoop(words, wanted, measure, limit)),
      "loop without a limit":
        has.bounded && has.pairs?.levenshtein && (() => bestLoop(words, wanted, has.pairs.levenshtein, limit)),
    };
    const wrong = (found, typed, want) =>
      found.length !== want.length ||
      new Set(found).size !== found.length ||
      found.some((word, at) => !known.has(word) || plain.levenshtein(typed, word) !== want[at]);
    return lookups(task, ways, wrong, options);
  },

  swaps(task, has, options) {
    const { words, limit } = task;
    const known = new Set(words);
    const free = !has.pairs?.osa && Boolean(has.pairs?.damerau);
    const measure = has.pairs?.osa ?? has.pairs?.damerau;
    const wants = free ? task.wantsFree : task.wants;
    const far = free ? plain.damerau : plain.osa;
    const ways = {
      own: has.swaps && (() => has.swaps(words, limit)),
      loop: measure && (() => closestLoop(words, limit, measure)),
    };
    return lookups(
      { ...task, wants },
      ways,
      (word, typed, want) => (word === undefined ? want !== -1 : !known.has(word) || far(typed, word) !== want),
      options,
    );
  },

  folded(task, has, options) {
    const { words, limit } = task;
    const places = new Map(words.map((word, at) => [word, at]));
    let asked = 0;
    const wrong = (word, _typed, want) => {
      const typed = task.plain.typed[asked++];
      return word === undefined
        ? want !== -1
        : !places.has(word) || plain.levenshtein(typed, task.plain.words[places.get(word)]) !== want;
    };
    return lookups(task, { own: has.folded && (() => has.folded(words, limit)) }, wrong, options);
  },

  ranking(task, has, options) {
    const { words, measure, count: wanted } = task;
    const known = new Set(words);
    const score = has.pairs?.[measure];
    const ways = {
      own: has.ranking && (() => has.ranking(words, measure, wanted)),
      "own function": has.best && wanted === 1 && (() => has.best(words, measure)),
      loop:
        score && (() => bestLoop(words, wanted, (one, other) => -score(one, other), Number.POSITIVE_INFINITY, false)),
    };
    const wrong = (found, typed, want) =>
      found.length !== want.length ||
      new Set(found).size !== found.length ||
      found.some((word, at) => !known.has(word) || !same(plain[measure](typed, word), want[at]));
    return lookups(task, ways, wrong, options);
  },

  // Records of several fields, each scored by itself, and the best by the mean of the scores.
  records(task, has, options) {
    const { rows, weights } = task;
    const score = has.pairs?.similarity;
    const whole = weights.reduce((sum, weight) => sum + weight, 0);
    const mean = (measure, typed, row) =>
      row.reduce((sum, text, key) => sum + measure(typed, text) * weights[key], 0) / whole;
    const loop = (typed) => {
      let [best, most] = [undefined, -1];
      for (let at = 0; at < rows.length; at++) {
        const value = mean(score, typed, rows[at]);
        if (value > most) [best, most] = [at, value];
      }
      return best;
    };
    const wrong = (at, typed, want) => !rows[at] || !same(mean(plain.similarity, typed, rows[at]), want);
    return lookups(
      task,
      { own: has.records && (() => has.records(rows, weights)), loop: score && (() => loop) },
      wrong,
      options,
    );
  },

  // Every word within the limit, for the benchmark of indexes.
  within(task, has, options) {
    const { words, limit } = task;
    const measure = has.bounded ?? has.pairs?.levenshtein;
    const known = new Set(words);
    const ways = {
      own: has.several && (() => has.several(words, limit, words.length)),
      index:
        has.within &&
        (async () => {
          const within = await has.within(words, limit);
          return within && ((typed) => within(typed).filter((word) => has.measure(typed, word) <= limit));
        }),
      loop:
        measure &&
        (() => (typed) =>
          words.filter(
            (word) => Math.abs(word.length - typed.length) <= limit && measure(typed, word, limit) <= limit,
          )),
      "loop without a limit":
        has.bounded &&
        has.pairs?.levenshtein &&
        (() => (typed) =>
          words.filter(
            (word) => Math.abs(word.length - typed.length) <= limit && has.pairs.levenshtein(typed, word) <= limit,
          )),
    };
    return lookups(
      task,
      ways,
      (found, typed, want) =>
        new Set(found).size !== want ||
        found.some((word) => !known.has(word) || plain.levenshtein(typed, word) > limit),
      options,
    );
  },

  // The distance of every search word to every word of the list, timed for one of them.
  everyPair(task, has, options) {
    const measure = has.pairs?.levenshtein;
    const { words, wants } = task;
    const loop = (one) => {
      const far = new Uint32Array(words.length);
      for (let i = 0; i < words.length; i++) far[i] = measure(one, words[i]);
      return far;
    };
    const every = has.every ? (one) => has.every(one, words) : measure && loop;
    if (!every) return NONE;
    const typed = task.typed.slice(0, options.quick ? 1 : 10);
    const timed = clock(
      () => {
        for (const one of typed) sink += every(one).length;
      },
      { ...options, scale: options.scale / (typed.length * words.length) },
    );
    const far = every(typed[0]);
    return { ...timed, wrong: count(wants, (want, at) => far[at] !== want) };
  },

  // Many pairs, all wanted at once.
  batch(task, has, options) {
    const measure = has.pairs?.levenshtein;
    const { pairs, wants } = task;
    const all = has.batch
      ? () => has.batch(pairs)
      : measure && (() => pairs.map(([one, other]) => measure(one, other)));
    if (!all) return NONE;
    const timed = clock(
      () => {
        sink += all().length;
      },
      { ...options, scale: options.scale / pairs.length },
    );
    const far = all();
    return { ...timed, wrong: count(wants, (want, at) => far[at] !== want) };
  },

  // Is the distance of two texts within a limit?
  atMost(task, has, options) {
    const [{ bounded, isWithin }, whole] = [has, has.pairs?.levenshtein];
    if (!bounded && !whole) return NONE;
    const { pairs, limit } = task;
    const ways = {
      limit: bounded && [
        (at) => bounded(pairs[at][0], pairs[at][1], limit) <= limit,
        (upTo) => {
          for (let i = 0; i < upTo; i++) sink += bounded(pairs[i][0], pairs[i][1], limit) <= limit ? 1 : 0;
        },
      ],
      "yes or no": isWithin && [
        (at) => isWithin(pairs[at][0], pairs[at][1], limit),
        (upTo) => {
          for (let i = 0; i < upTo; i++) sink += isWithin(pairs[i][0], pairs[i][1], limit) ? 1 : 0;
        },
      ],
      "without a limit": whole && [
        (at) => whole(pairs[at][0], pairs[at][1]) <= limit,
        (upTo) => {
          for (let i = 0; i < upTo; i++) sink += whole(pairs[i][0], pairs[i][1]) <= limit ? 1 : 0;
        },
      ],
    };
    const { timed } = overPairs(task, ways, (got, want) => got !== want, options);
    return { ...timed, ...(bounded ? {} : { free: true }) };
  },

  // Pairs that may each have a limit of their own. Above it any answer will do that is no lower. An answer of just the limit
  // is right too, but leaves open whether the distance is the limit or more, and those are counted.
  limited(task, has, options) {
    const [{ limited: given }, whole] = [has, has.pairs?.levenshtein];
    if (!whole) return NONE;
    const { pairs, limits, wants } = task;
    const one = (at) =>
      limits[at] ? given(pairs[at][0], pairs[at][1], limits[at]) : whole(pairs[at][0], pairs[at][1]);
    const ways = {
      limit: given &&
        limits.some(Boolean) && [
          one,
          (upTo) => {
            for (let i = 0; i < upTo; i++) sink += one(i);
          },
        ],
      "without a limit": [
        (at) => whole(pairs[at][0], pairs[at][1]),
        (upTo) => {
          for (let i = 0; i < upTo; i++) sink += whole(pairs[i][0], pairs[i][1]);
        },
      ],
    };
    const over = (at) => limits[at] && wants[at] > limits[at];
    const { timed, ask } = overPairs(
      task,
      ways,
      (got, want, at) => (over(at) ? got < limits[at] : got !== want),
      options,
    );
    const unsure = count(wants, (_want, at) => over(at) && ask(at) === limits[at]);
    return { ...timed, ...(unsure ? { unsure } : {}) };
  },

  async duplicates(task, has, options) {
    const { words, limit } = task;
    const measure = has.bounded ?? has.pairs?.levenshtein;
    const ways = {
      own: has.duplicates && ((list) => has.duplicates(list, limit)),
      index: has.within && ((list) => pairsFrom(has.within, list, limit, has.measure)),
      loop: measure && ((list) => pairsLoop(list, limit, measure)),
      "loop without a limit":
        has.bounded && has.pairs?.levenshtein && ((list) => pairsLoop(list, limit, has.pairs.levenshtein)),
    };
    const some = words.slice(0, 2000);
    const once = async (find, size) => {
      const started = performance.now();
      await find(words.slice(0, size));
      return performance.now() - started;
    };
    let best;
    for (const [way, find] of Object.entries(ways)) {
      if (!find) continue;
      let each = 0;
      for (let round = 0; round < 3; round++) each = await once(find, some.length);
      if (!best || each < best.each) best = { way, find, each };
    }
    if (!best) return NONE;
    // Comparing every pair takes a hundred times as long for ten times the names. An index may do better: how much, two shorter lists show.
    let whole = best.each * (words.length / some.length) ** 2;
    if (best.way === "index" && whole > 30000) {
      const [half, full] = [await once(best.find, 5000), await once(best.find, 10000)];
      whole = full * (words.length / 10000) ** Math.min(2, Math.log2(full / half));
    }
    if (whole > 30000) return { none: "left out: by its time for shorter lists it would take more than half a minute" };
    let found;
    let timed;
    if (best.way === "index") {
      const times = [];
      do {
        const started = performance.now();
        found = await best.find(words);
        times.push(performance.now() - started);
      } while (times.length < 5 && times.reduce((sum, time) => sum + time) < 3000);
      timed = {
        time: middle(times) * options.scale,
        low: Math.min(...times) * options.scale,
        high: Math.max(...times) * options.scale,
        rounds: times.length,
      };
    } else {
      timed = clock(() => {
        found = best.find(words);
      }, options);
    }
    const got = new Set(found.map(([i, j]) => i * words.length + j));
    const wants = new Set(task.wants);
    return { ...timed, wrong: wants.difference(got).size + got.difference(wants).size, way: best.way, found: got.size };
  },

  async memory(task, has) {
    const { words, limit } = task;
    const make = has.prepare ?? has.within;
    if (!make) return NONE;
    const held = () => {
      globalThis.gc();
      globalThis.gc();
      const { heapUsed, arrayBuffers } = process.memoryUsage();
      return heapUsed + arrayBuffers;
    };
    const copies = [];
    const fill = async (count) => {
      while (copies.length < count) {
        const lookup = await make(words, limit);
        lookup(words[0], limit);
        copies.push(lookup);
      }
    };
    // The first copy is for what is only made once. The list is emptied, not just forgotten: what a paused function forgot is still counted.
    await fill(1);
    copies.length = 0;
    await pause(10);
    const before = held();
    await fill(Math.max(2, 50000 / words.length));
    await pause(10);
    const bytes = (held() - before) / copies.length + (copies[0].outside?.() ?? 0);
    return bytes > 0 ? { time: bytes / 1e6, wrong: 0 } : { none: "too little to measure" };
  },

  // A number of questions to one list, whatever is prepared for them included.
  async questions(task, has, options) {
    const { words, limit, wants } = task;
    const typed = task.typed.slice(0, task.questions);
    const inLimit = (one, word) =>
      has.closestTakesNoLimit && has.pairs.levenshtein(one, word) > limit ? undefined : word;
    const ask =
      has.prepare && has.ask !== "closest"
        ? async () => {
            const lookup = await has.prepare(words, limit);
            return (one) => lookup(one, limit);
          }
        : has.within
          ? async () => {
              const within = await has.within(words, limit);
              return (one) => closestLoop(within(one), limit, has.measure)(one);
            }
          : async () => (one) => inLimit(one, has.closest(one, words, limit));
    const times = [];
    const started = performance.now();
    do {
      const start = performance.now();
      const lookup = await ask();
      for (const one of typed) sink += lookup(one) ? 1 : 0;
      times.push(performance.now() - start);
    } while (
      !options.quick &&
      (times.length < 6 || performance.now() - started < 300) &&
      performance.now() - started < 3000
    );
    // The first run warms the code up, and does not count when there are others.
    const rounds = (times.length > 1 ? times.slice(1) : times).map((time) => time * options.scale);
    const lookup = await ask();
    const far = (one, word) => (word === undefined ? -1 : plain.levenshtein(one, word));
    return {
      time: middle(rounds),
      low: Math.min(...rounds),
      high: Math.max(...rounds),
      rounds: rounds.length,
      wrong: count(wants.slice(0, typed.length), (want, at) => far(typed[at], lookup(typed[at])) !== want),
    };
  },

  editSteps(task, has, options) {
    const make = has[task.form];
    if (!make) return NONE;
    const { pairs } = task;
    const wrong = count(pairs, ([one, other], at) => {
      const { text, edits } = follow(one, other, has.steps ? has.steps(make(one, other)) : make(one, other));
      return text !== other || edits !== task.wants[at];
    });
    const timed = clock(
      () => {
        for (let i = 0; i < pairs.length; i++) sink += make(pairs[i][0], pairs[i][1]) ? 1 : 0;
      },
      { ...options, scale: options.scale / pairs.length },
    );
    return { ...timed, wrong };
  },
};

/** Does the edits, and says what text they give and how many they are. */
export function follow(one, other, steps) {
  let text = "";
  let at = 0;
  let edits = 0;
  for (const {
    tag,
    from,
    fromEnd = tag === "insert" ? from : from + 1,
    to,
    toEnd = tag === "delete" ? to : to + 1,
  } of steps) {
    text += one.slice(at, from);
    text += tag === "equal" ? one.slice(from, fromEnd) : other.slice(to, toEnd);
    if (tag !== "equal") edits += Math.max(fromEnd - from, toEnd - to);
    at = fromEnd;
  }
  return { text: text + one.slice(at), edits };
}

export const reason = (error) => `${error?.message ?? error}`.split("\n")[0].slice(0, 160);

export async function run(task, has, options) {
  try {
    return (await jobs[task.does](task, has, options)) ?? NONE;
  } catch (error) {
    return { failed: reason(error) };
  }
}
