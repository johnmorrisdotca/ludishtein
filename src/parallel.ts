// Many distances and searches at once, on every core. The calling thread does the first part and times it, and shares out
// the rest only when that pays. The answers are those of one core, in the same order.
import { checkWords, keyFrom, wholeFrom } from "./checks.js";
import { checkCounts } from "./counts.js";
import type { Match, MatchOptions } from "./match.js";
import { cutLists, type Done, FEW, type Job, type Order, worker as partsOf, sizeOf, uncut } from "./parallel-work.js";

export type { Match };

// The one part of the web platform's `URL` that is used, which the library does not otherwise ask for.
declare const URL: new (path: string, base: string) => object;

/** A Web Worker, or as much of one as is used.
 *
 * @example
 * ```ts
 * import type { WorkerLike } from "@johnmorrisdotca/ludishtein/parallel";
 *
 * const stopped = (worker: WorkerLike) => worker.terminate();
 * console.log(typeof stopped);
 * // function
 * ```
 */
export interface WorkerLike {
  postMessage(message: unknown): void;
  terminate(): unknown;
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((event: unknown) => void) | null;
}

/** How a batch is shared over cores.
 *
 * @example
 * ```ts
 * import { distancePairs, type ShareOptions } from "@johnmorrisdotca/ludishtein/parallel";
 *
 * const options: ShareOptions = { threads: 1 };
 * console.log(await distancePairs(["kitten"], ["sitting"], options));
 * // Int32Array(1) [ 3 ]
 * ```
 */
export interface ShareOptions {
  /** The most workers. All the cores when left out, and never more than them. 1 does everything on the calling thread. */
  threads?: number;
  /** `"always"` shares out even where it does not pay, for measuring. `"auto"` when left out. */
  share?: "auto" | "always";
  /** Makes a Web Worker, for a bundler that needs to see it made:
   * `() => new Worker(new URL("@johnmorrisdotca/ludishtein/parallel-worker", import.meta.url), { type: "module" })`. */
  worker?: () => WorkerLike;
}

/** How distances are counted in a batch.
 *
 * @example
 * ```ts
 * import { distanceTable, type TableOptions } from "@johnmorrisdotca/ludishtein/parallel";
 *
 * const options: TableOptions = { swaps: true, limit: 2 };
 * console.log((await distanceTable(["ab"], ["ba", "xyzw"], options)).distances);
 * // Int32Array(2) [ 1, 3 ]
 * ```
 */
export interface TableOptions extends ShareOptions {
  /** The largest distance that is of interest. A larger one is given as `limit + 1`. */
  limit?: number;
  /** Counts a swap of two adjacent characters as one edit. */
  swaps?: boolean;
  /** Changes every string before it is compared. It runs on the calling thread. */
  normalize?: (text: string) => string;
}

/** Every query with every choice.
 *
 * @example
 * ```ts
 * import { type DistanceTable, distanceTable } from "@johnmorrisdotca/ludishtein/parallel";
 *
 * const table: DistanceTable = await distanceTable(["cat"], ["cart", "dog"]);
 * console.log(table.rows, table.columns, table.distances);
 * // 1 2 Int32Array(2) [ 1, 3 ]
 * ```
 */
export interface DistanceTable {
  /** How many queries. */
  rows: number;
  /** How many choices. */
  columns: number;
  /** The distance of query `r` and choice `c` is at `r * columns + c`. */
  distances: Int32Array;
}

/** How `closestMany` looks up.
 *
 * @example
 * ```ts
 * import { closestMany, type ClosestManyOptions } from "@johnmorrisdotca/ludishtein/parallel";
 *
 * const options: ClosestManyOptions = { maxDistance: 1 };
 * console.log(await closestMany(["xyzzy"], ["cat"], options));
 * // [ undefined ]
 * ```
 */
export interface ClosestManyOptions extends ShareOptions, Omit<MatchOptions, "prepareFor"> {
  /** The most edits allowed. Any number when left out. */
  maxDistance?: number;
}

// What one thread of a program can do for the workers, in one shape for Node, Bun, Deno and browsers.
interface Thread {
  send(order: Order): void;
  end(): void;
  hold(on: boolean): void;
  listen(done: (done: Done) => void, failed: (error: unknown) => void): void;
}

interface NodeThreads {
  Worker: new (
    url: object,
  ) => {
    postMessage(message: unknown): void;
    terminate(): unknown;
    ref(): void;
    unref(): void;
    on(event: string, listener: (value: never) => void): void;
  };
}

const host = globalThis as unknown as {
  process?: { getBuiltinModule?: (name: string) => unknown };
  navigator?: { hardwareConcurrency?: number };
  Worker?: new (url: object, options: { type: "module" }) => WorkerLike;
  setTimeout: (run: () => void, ms: number) => { unref?: () => void };
  clearTimeout: (timer: unknown) => void;
  performance: { now(): number };
};
const builtin = <T>(name: string): T | undefined => host.process?.getBuiltinModule?.(name) as T | undefined;

/** How many cores there are. */
function cores(): number {
  const os = builtin<{ availableParallelism(): number }>("node:os");
  return os?.availableParallelism() ?? host.navigator?.hardwareConcurrency ?? 1;
}

function fromWeb(made: WorkerLike): Thread {
  return {
    send: (order) => made.postMessage(order),
    end: () => {
      // Nothing that is still on its way from it is listened to.
      made.onmessage = null;
      made.onerror = null;
      made.terminate();
    },
    hold: () => {
      // A page has no program to keep running.
    },
    listen(done, failed) {
      made.onmessage = (event) => done(event.data as Done);
      made.onerror = failed;
    },
  };
}

function start(make: (() => WorkerLike) | undefined): Thread {
  if (make) return fromWeb(make());
  const node = builtin<NodeThreads>("node:worker_threads");
  if (node) {
    const made = new node.Worker(new URL("./parallel-worker.js", (import.meta as { url: string }).url));
    // Each event is listened to once, and passes to whoever `listen` named last: `on` would add one for every batch.
    let answer: (done: Done) => void;
    let failure: (error: unknown) => void;
    made.on("message", ((done: Done) => answer(done)) as (value: never) => void);
    made.on("error", ((error: unknown) => failure(error)) as (value: never) => void);
    made.on("exit", (() => failure(new Error("a worker ended"))) as (value: never) => void);
    return {
      send: (order) => made.postMessage(order),
      end: () => {
        // Its end is not a failure, and nothing that is still on its way from it is listened to: it must not touch the
        // workers that take its place.
        answer = () => undefined;
        failure = () => undefined;
        made.terminate();
      },
      hold: (on) => (on ? made.ref() : made.unref()),
      listen(done, failed) {
        answer = done;
        failure = failed;
      },
    };
  }
  // Written as bundlers look for it: `new Worker(new URL(…, import.meta.url))`.
  const { Worker } = host as { Worker: NonNullable<typeof host.Worker> };
  return fromWeb(new Worker(new URL("./parallel-worker.js", (import.meta as { url: string }).url), { type: "module" }));
}

// The workers that are running, kept for the next batch and ended after ten seconds without one.
let running: Thread[] = [];
let timer: unknown;
let turn: Promise<unknown> = Promise.resolve();
// Gives up the batch that the workers are at, when they are ended under it.
let giveUp: (() => void) | undefined;
const IDLE = 10_000;

/**
 * Ends the workers now. Nothing needs it: an idle worker does not keep a program running, and ends by itself after ten
 * seconds. The next batch starts new ones.
 *
 * @example
 * ```ts
 * import { stopWorkers } from "@johnmorrisdotca/ludishtein/parallel";
 *
 * stopWorkers();
 * ```
 */
export function stopWorkers(): void {
  host.clearTimeout(timer);
  for (const thread of running) thread.end();
  running = [];
  giveUp?.();
  giveUp = undefined;
}

// What sharing costs, in milliseconds: to start workers where none run, to reach one that does, and to send one string.
const COLD = 50;
const WARM = 1.5;
const SENT = 0.00003;
// A worker makes its index with code that has not run before, and beside the others: several times what it took here.
const BUILT = 4;
// How long the calling thread works before it estimates what is left, and how many parts each worker is given.
const PROBE = 4;
const PARTS = 4;

// Making words ready costs more than it saves in a table with fewer cells than this.
const SMALL = 4000;

// The parts of a job from `from` on, on `count` workers. `place` puts what comes back where it belongs.
function share(job: Job, from: number, count: number, make: ShareOptions["worker"], place: Place): Promise<void> {
  host.clearTimeout(timer);
  try {
    while (running.length < count) running.push(start(make));
  } catch (error) {
    stopWorkers();
    return Promise.reject(error);
  }
  const size = sizeOf(job);
  const lot = Math.max(1, Math.ceil((size - from) / (count * PARTS)));
  let next = from;
  let out = 0;
  return new Promise((resolve, reject) => {
    const threads = running.slice(0, count);
    const give = (thread: Thread) => {
      if (next >= size) return;
      out++;
      const to = Math.min(size, next + lot);
      thread.send({ from: next, to, lists: cutLists(job).map((list) => list.slice(next, to)) });
      next += lot;
    };
    const rest = () => {
      for (const thread of running) thread.hold(false);
      timer = host.setTimeout(stopWorkers, IDLE);
      (timer as { unref?: () => void }).unref?.();
    };
    const failed = (error: unknown) => {
      reject(error);
      stopWorkers();
    };
    giveUp = () => reject(new Error("the workers were stopped"));
    for (const thread of threads) {
      thread.listen((done) => {
        if ("error" in done) return failed(done.error);
        place(done.from, done.to, done.out);
        out--;
        give(thread);
        if (out === 0) {
          // The workers drop the job, which may be large.
          for (const one of threads)
            one.send({ job: { kind: "pairs", first: [], second: [], limit: 0, swaps: false } });
          giveUp = undefined;
          rest();
          resolve();
        }
      }, failed);
      thread.hold(true);
      thread.send({ job: uncut(job) });
      give(thread);
    }
  });
}

type Place = (from: number, to: number, out: Int32Array) => void;

// Does a job: on the calling thread until it is clear whether sharing out the rest pays.
async function run(job: Job, options: ShareOptions, place: Place): Promise<void> {
  const { threads, share: when = "auto", worker } = options;
  const most = Math.min(cores(), threads === undefined ? Number.POSITIVE_INFINITY : wholeFrom(threads, "threads"));
  if (when !== "auto" && when !== "always") throw new TypeError('share must be "auto" or "always"');
  const size = sizeOf(job);
  const part = partsOf(job);
  const can = worker !== undefined || builtin("node:worker_threads") !== undefined || host.Worker !== undefined;
  const alone = () => {
    if (size > 0) place(0, size, part(0, size));
  };
  if (!can || most < 1 || size < 2 || (most < 2 && when === "auto")) return alone();

  let from = 0;
  let spent = 0;
  // Milliseconds for each string in the last step, which ran the warmest code.
  let rate = 0;
  if (when === "auto") {
    // The first search of a list makes its index, and the first row of a table makes its words ready. That is timed by
    // itself: each worker has to do it too.
    let building = 0;
    if (job.kind === "closest" || (job.kind === "table" && job.beside === (job.across ? "rows" : "columns"))) {
      const before = host.performance.now();
      place(0, 1, part(0, 1));
      building = host.performance.now() - before;
      from = 1;
    }
    // A table cut along the words that are made ready goes a good many at a time.
    const cutBeside = job.kind === "table" && job.beside === (job.across ? "columns" : "rows");
    for (let step = cutBeside ? 1024 : 1; from < size && spent < PROBE; step *= 2) {
      const to = Math.min(size, from + step);
      const started = host.performance.now();
      place(from, to, part(from, to));
      const took = host.performance.now() - started;
      spent += took;
      rate = took / (to - from);
      from = to;
    }
    if (from === size) return;
    const count = Math.min(most, size - from);
    const left = rate * (size - from);
    // The strings that are sent: those the job is cut along once, and the others to every worker.
    const strings =
      job.kind === "table"
        ? job.across
          ? job.columns.length + job.rows.length * count
          : job.rows.length + job.columns.length * count
        : job.kind === "pairs"
          ? 2 * size
          : size + job.words.length * count;
    const cost = (running.length >= count ? WARM : COLD) + BUILT * building + strings * SENT;
    if (left - left / count <= 2 * cost) {
      place(from, size, part(from, size));
      return;
    }
  }

  const count = Math.max(1, Math.min(most, size - from));
  const shared = turn.then(() => share(job, from, count, worker, place));
  // The next batch waits for this one, whether it fails or not.
  turn = shared.catch(() => undefined);
  try {
    await shared;
  } catch {
    // A page that allows no workers, a runtime that cannot start this one, or workers stopped under the batch: the calling
    // thread does it, with the same answers. An error of the work itself is thrown again here.
    place(from, size, part(from, size));
  }
}

// The strings as they are compared.
function keysOf(texts: unknown, name: string, normalize: ((text: string) => string) | undefined): string[] {
  checkWords(texts, name);
  return normalize === undefined ? texts.slice() : texts.map((text) => keyFrom(text, "a word", normalize));
}

/**
 * The distance of every query to every choice, on as many cores as pay. Each is what `distance` gives, or `osaDistance`
 * with `swaps`.
 *
 * @param queries The first strings, one row of the table each.
 * @param choices The second strings, one column each.
 * @param options The largest distance of interest, whether a swap is one edit, how to change the strings before they are
 * compared, and how to share the work.
 * @returns The table, row by row.
 * @throws {TypeError} When the queries or choices are not arrays of strings, or an option is of the wrong type.
 * @throws {RangeError} When `limit` or `threads` is below zero or `NaN`, or the table would be too large for one array.
 *
 * @example
 * ```ts
 * import { distanceTable } from "@johnmorrisdotca/ludishtein/parallel";
 *
 * const { distances } = await distanceTable(["comit", "psh"], ["commit", "push"]);
 * console.log(distances);
 * // Int32Array(4) [ 1, 5, 6, 1 ]
 * ```
 */
export async function distanceTable(
  queries: readonly string[],
  choices: readonly string[],
  options: TableOptions = {},
): Promise<DistanceTable> {
  const { limit, swaps = false, normalize } = options;
  const rows = keysOf(queries, "distanceTable", normalize);
  const columns = keysOf(choices, "distanceTable", normalize);
  const most = limit === undefined ? Number.POSITIVE_INFINITY : wholeFrom(limit, "limit");
  const distances = new Int32Array(rows.length * columns.length);
  // The words of the longer list are compared many at once, against those of the shorter one, when the table is large
  // enough. The table is cut along the shorter list if that has enough to go round, so that a worker makes the longer one
  // ready once.
  const shorter = Math.min(rows.length, columns.length);
  const longer = Math.max(rows.length, columns.length);
  const beside =
    longer >= FEW && shorter >= 3 && longer * shorter >= SMALL
      ? columns.length >= rows.length
        ? "columns"
        : "rows"
      : undefined;
  const across = shorter >= 16 ? columns.length < rows.length : columns.length > rows.length;
  await run({ kind: "table", rows, columns, across, beside, limit: most, swaps }, options, (from, to, out) => {
    if (!across) distances.set(out, from * columns.length);
    else
      for (let row = 0; row < rows.length; row++)
        distances.set(out.subarray(row * (to - from), (row + 1) * (to - from)), row * columns.length + from);
  });
  return { rows: rows.length, columns: columns.length, distances };
}

/**
 * The distance of `first[i]` to `second[i]` for every `i`, on as many cores as pay.
 *
 * @param first The first string of each pair.
 * @param second The second string of each pair, as many as the first.
 * @param options As for `distanceTable`.
 * @returns The distances in the order of the pairs.
 * @throws {TypeError} When the lists are not arrays of strings of the same length, or an option is of the wrong type.
 * @throws {RangeError} When `limit` or `threads` is below zero or `NaN`.
 *
 * @example
 * ```ts
 * import { distancePairs } from "@johnmorrisdotca/ludishtein/parallel";
 *
 * console.log(await distancePairs(["kitten", "flaw"], ["sitting", "lawn"]));
 * // Int32Array(2) [ 3, 2 ]
 * ```
 */
export async function distancePairs(
  first: readonly string[],
  second: readonly string[],
  options: TableOptions = {},
): Promise<Int32Array> {
  const { limit, swaps = false, normalize } = options;
  const one = keysOf(first, "distancePairs", normalize);
  const other = keysOf(second, "distancePairs", normalize);
  if (one.length !== other.length) throw new TypeError("distancePairs takes two arrays of the same length");
  const most = limit === undefined ? Number.POSITIVE_INFINITY : wholeFrom(limit, "limit");
  const distances = new Int32Array(one.length);
  await run({ kind: "pairs", first: one, second: other, limit: most, swaps }, options, (from, _to, out) =>
    distances.set(out, from),
  );
  return distances;
}

/**
 * The closest word in a list to each of many queries, on as many cores as pay. Each answer is what
 * `matcher(words, options)(query, maxDistance)` gives.
 *
 * @param queries The words to look for.
 * @param words The words to choose from.
 * @param options The most edits allowed, whether a swap is one edit, how common each word is, how to change the words
 * before they are compared, and how to share the work.
 * @returns For each query the closest word, or `undefined` when none is close enough.
 * @throws {TypeError} When `queries` or `words` is not an array of strings, or an option is of the wrong type.
 * @throws {RangeError} When `maxDistance`, `threads` or one of `counts` is below zero or `NaN`.
 *
 * @example
 * ```ts
 * import { closestMany } from "@johnmorrisdotca/ludishtein/parallel";
 *
 * const found = await closestMany(["comit", "psh"], ["commit", "push"]);
 * console.log(found.map((match) => match?.word));
 * // [ 'commit', 'push' ]
 * ```
 */
export async function closestMany(
  queries: readonly string[],
  words: readonly string[],
  options: ClosestManyOptions = {},
): Promise<(Match | undefined)[]> {
  const { maxDistance, swaps = false, normalize, counts } = options;
  checkWords(queries, "closestMany");
  checkWords(words, "closestMany");
  if (counts !== undefined) checkCounts(counts, words);
  const originals = words.slice();
  const keys = keysOf(originals, "closestMany", normalize);
  const asked = keysOf(queries, "closestMany", normalize);
  const limit = maxDistance === undefined ? Number.POSITIVE_INFINITY : wholeFrom(maxDistance, "maxDistance");
  const found = new Array<Match | undefined>(asked.length);
  const job: Job = { kind: "closest", queries: asked, words: keys, limit, swaps, counts: counts?.slice() };
  await run(job, options, (from, to, out) => {
    for (let at = from; at < to; at++) {
      const index = out[2 * (at - from)];
      found[at] = index === -1 ? undefined : { word: originals[index], index, distance: out[2 * (at - from) + 1] };
    }
  });
  return found;
}
