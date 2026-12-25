import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";
import { distance, fold, matcher, osaDistance } from "../src/index.js";
import { closestMany, distancePairs, distanceTable, stopWorkers, type WorkerLike } from "../src/parallel.js";
import { answering, type Done, type Order } from "../src/parallel-work.js";
import { ALPHABETS, seeded } from "./slow.js";

let made = 0;
let ended = 0;
// A worker in this thread. What is sent is copied, as between threads, and what comes back arrives later.
class Here implements WorkerLike {
  onmessage: WorkerLike["onmessage"] = null;
  onerror: WorkerLike["onerror"] = null;
  private answer = answering((done: Done) => queueMicrotask(() => this.onmessage?.({ data: done })));
  constructor() {
    made++;
  }
  postMessage(order: unknown) {
    this.answer(structuredClone(order) as Order);
  }
  terminate() {
    ended++;
  }
}
const here = { share: "always", threads: 4, worker: () => new Here() } as const;

afterEach(() => {
  stopWorkers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const { next, text, edit } = seeded(31);
const pick = <T>(from: readonly T[]): T => from[Math.floor(next() * from.length)];

// Lists of every kind of text, with words near one another, so that the answers are not all alike.
function lists(rows: number, columns: number) {
  const letters = pick(Object.values(ALPHABETS));
  const longest = pick([4, 12, 40, 90]);
  const one = () => text(Math.floor(next() * (longest + 1)), letters);
  const choices = Array.from({ length: columns }, one);
  const queries = Array.from({ length: rows }, () =>
    choices.length && next() < 0.6 ? edit(pick(choices), Math.floor(next() * 4), letters) : one(),
  );
  return { queries, choices };
}

const LIMITS = [undefined, undefined, 0, 1, 2, 3.5, 30, 1e300];
const size = () => pick([0, 1, 2, 5, 17, 60]);

describe("many at once", () => {
  test("a table is what distance gives for every query and choice, shared out or not", async () => {
    let cells = 0;
    for (let round = 0; round < 80; round++) {
      const { queries, choices } = lists(size(), size());
      const limit = pick(LIMITS);
      const swaps = next() < 0.3;
      const normalize = next() < 0.2 ? fold : undefined;
      const how = next() < 0.8 ? here : { threads: 1 };
      const table = await distanceTable(queries, choices, { ...how, limit, swaps, normalize });
      const measure = swaps ? osaDistance : distance;
      const want = queries.flatMap((query) =>
        choices.map((choice) =>
          measure((normalize ?? String)(query), (normalize ?? String)(choice), limit ?? Number.POSITIVE_INFINITY),
        ),
      );
      assert.equal(table.rows, queries.length);
      assert.equal(table.columns, choices.length);
      assert.deepEqual(Array.from(table.distances), want, JSON.stringify([queries, choices, limit, swaps]));
      cells += want.length;
    }
    assert.ok(cells > 1000);
  });

  test("shares a table whose words are made ready, cut along either list", async () => {
    const word = () => text(Math.floor(next() * 40), "abcd");
    const long = Array.from({ length: 1500 }, word);
    // Few of the others, so that the table is cut along the words that are made ready, and enough to be cut along them.
    for (const count of [4, 40]) {
      const short = Array.from({ length: count }, word);
      for (const [rows, columns] of [
        [short, long],
        [long, short],
      ]) {
        const { distances } = await distanceTable(rows, columns, here);
        assert.deepEqual(
          Array.from(distances),
          rows.flatMap((one) => columns.map((other) => distance(one, other))),
        );
      }
    }
  });

  test("pairs are what distance gives for each, in order", async () => {
    let pairs = 0;
    for (let round = 0; round < 200; round++) {
      const { queries, choices } = lists(size(), 30);
      const second = queries.map(() => pick(choices));
      const limit = pick(LIMITS);
      const swaps = next() < 0.3;
      const got = await distancePairs(queries, second, { ...here, limit, swaps });
      const measure = swaps ? osaDistance : distance;
      assert.deepEqual(
        Array.from(got),
        queries.map((query, at) => measure(query, second[at], limit ?? Number.POSITIVE_INFINITY)),
      );
      pairs += got.length;
    }
    assert.ok(pairs > 1000);
  });

  test("closestMany is what matcher gives for each query", async () => {
    let asked = 0;
    for (let round = 0; round < 60; round++) {
      const { queries, choices } = lists(pick([0, 1, 3, 40, 90]), size());
      const options = {
        swaps: next() < 0.3,
        counts: next() < 0.4 ? choices.map(() => pick([0, 1, 5])) : undefined,
        normalize: next() < 0.2 ? fold : undefined,
      };
      const maxDistance = pick(LIMITS);
      const how = next() < 0.8 ? here : { threads: 1 };
      const got = await closestMany(queries, choices, { ...options, ...how, maxDistance });
      const lookup = matcher(choices, options);
      assert.deepEqual(
        got,
        queries.map((query) => lookup(query, maxDistance)),
      );
      asked += got.length;
    }
    assert.ok(asked > 1000);
  });

  test("shares out by itself when the work is large, and keeps it when it is small", async () => {
    const { queries, choices } = lists(300, 200);
    const small = { worker: () => new Here() };
    made = 0;
    await distanceTable(queries.slice(0, 3), choices.slice(0, 3), small);
    assert.equal(made, 0);
    // A clock on which every step takes a second.
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => (now += 1000));
    const table = await distanceTable(queries, choices, small);
    assert.ok(made > 0);
    assert.equal(table.distances[1], distance(queries[0], choices[1]));
    const found = await closestMany(queries, choices, small);
    const lookup = matcher(choices);
    assert.deepEqual(
      found,
      queries.map((query) => lookup(query)),
    );
    await distancePairs(queries.slice(0, 200), choices, small);
    // Long enough to be timed, and too little left to pay for starting workers.
    vi.spyOn(performance, "now").mockImplementation(() => (now += 5));
    stopWorkers();
    made = 0;
    const few = await distanceTable(queries.slice(0, 8), choices.slice(0, 8), small);
    assert.equal(made, 0);
    assert.equal(few.distances[9], distance(queries[1], choices[1]));
    // On a clock that stands still the work never looks large, and is done before it is asked.
    vi.spyOn(performance, "now").mockImplementation(() => 0);
    stopWorkers();
    made = 0;
    await distanceTable(queries.slice(0, 20), choices, small);
    assert.equal(made, 0);
  });

  test("ends its workers after ten seconds without work", async () => {
    vi.useFakeTimers();
    made = ended = 0;
    await distancePairs(["a", "b", "c"], ["a", "c", "c"], here);
    assert.ok(made > 0);
    assert.equal(ended, 0);
    vi.advanceTimersByTime(10_000);
    assert.equal(ended, made);
  });

  test("does the work itself where a worker fails or cannot be made", async () => {
    class Failing implements WorkerLike {
      onmessage: WorkerLike["onmessage"] = null;
      onerror: WorkerLike["onerror"] = null;
      postMessage() {
        queueMicrotask(() => this.onerror?.(new Error("no workers here")));
      }
      terminate() {
        // Nothing runs.
      }
    }
    const refused = () => {
      throw new Error("not allowed");
    };
    for (const worker of [() => new Failing(), refused]) {
      const got = await distancePairs(["ab", "cd"], ["ab", "dc"], { share: "always", worker });
      assert.deepEqual(Array.from(got), [0, 2]);
      stopWorkers();
    }
  });

  test("finishes a batch whose workers are stopped under it, and hears nothing more from them", async () => {
    let late: (() => void) | undefined;
    class Slow extends Here {
      override postMessage(order: unknown) {
        if (!("job" in (order as Order))) late = () => this.onmessage?.({ data: { error: new Error("late") } });
      }
    }
    const asked = distancePairs(["ab", "cd"], ["ab", "dc"], { share: "always", worker: () => new Slow() });
    await new Promise((resolve) => setImmediate(resolve));
    stopWorkers();
    late?.();
    assert.deepEqual(Array.from(await asked), [0, 2]);
    assert.deepEqual(Array.from(await distancePairs(["ab", "cd"], ["ab", "dc"], here)), [0, 2]);
  });

  test("an error inside a worker comes back as the same work on one thread", async () => {
    const answers: Done[] = [];
    const answer = answering((done) => answers.push(done));
    answer({ from: 0, to: 1, lists: [] });
    assert.ok("error" in answers[0]);
  });

  test("uses a Web Worker where there are no threads of Node, and one thread where there is neither", async () => {
    vi.stubGlobal("process", undefined);
    vi.stubGlobal("navigator", { hardwareConcurrency: 2 });
    vi.stubGlobal("Worker", Here);
    made = 0;
    const got = await distancePairs(["ab", "cd", "e"], ["ab", "dc", ""], { share: "always" });
    assert.deepEqual(Array.from(got), [0, 2, 1]);
    assert.equal(made, 2);
    stopWorkers();
    vi.stubGlobal("Worker", undefined);
    made = 0;
    assert.deepEqual(Array.from(await distancePairs(["ab", "cd"], ["ab", "dc"], { share: "always" })), [0, 2]);
    assert.equal(made, 0);
  });

  test("uses the threads of Node where there are some, and does not take their end for a failure", async () => {
    const events: string[] = [];
    const threads: Thread[] = [];
    class Thread {
      heard: Record<string, (value: unknown) => void> = {};
      private answer = answering((done: Done) => queueMicrotask(() => this.heard.message?.(done)));
      constructor() {
        threads.push(this);
      }
      on(event: string, listener: (value: unknown) => void) {
        this.heard[event] = listener;
      }
      postMessage(order: Order) {
        this.answer(structuredClone(order));
      }
      ref() {
        events.push("ref");
      }
      unref() {
        events.push("unref");
      }
      terminate() {
        events.push("end");
        this.heard.exit?.(0);
      }
    }
    const modules: Record<string, unknown> = { "node:worker_threads": { Worker: Thread } };
    vi.stubGlobal("process", { getBuiltinModule: (name: string) => modules[name] });
    vi.stubGlobal("navigator", { hardwareConcurrency: 2 });
    const got = await distancePairs(["ab", "cd", "e"], ["ab", "dc", ""], { share: "always" });
    assert.deepEqual(Array.from(got), [0, 2, 1]);
    stopWorkers();
    assert.deepEqual(events, ["ref", "ref", "unref", "unref", "end", "end"]);
    // What was still on its way from an ended worker is dropped.
    threads[0].heard.message({ from: 0, to: 1, out: new Int32Array(1) });
    threads[0].heard.error(new Error("late"));
  });

  test("throws for arguments of the wrong kind", async () => {
    const wrong = 5 as unknown as string[];
    await assert.rejects(distanceTable(wrong, []), TypeError);
    await assert.rejects(distanceTable([], [], { limit: -1 }), RangeError);
    await assert.rejects(distancePairs(["a"], []), {
      name: "TypeError",
      message: "distancePairs takes two arrays of the same length",
    });
    await assert.rejects(closestMany(["a"], ["b"], { counts: [] }), TypeError);
    await assert.rejects(closestMany(["a"], ["b"], { maxDistance: Number.NaN }), RangeError);
    await assert.rejects(distancePairs(["a"], ["b"], { threads: -1 }), RangeError);
    await assert.rejects(distancePairs(["a"], ["b"], { share: "sometimes" as "auto" }), TypeError);
  });

  // With the built package, whose workers are real threads.
  test("gives the same with real threads", async () => {
    const built: typeof import("../src/parallel.js") = await import("../dist/parallel.js" as string);
    const { queries, choices } = lists(1500, 400);
    const table = await built.distanceTable(queries, choices, { share: "always" });
    assert.deepEqual(table, await built.distanceTable(queries, choices, { threads: 1 }));
    const found = await built.closestMany(queries, choices, { share: "always", maxDistance: 2 });
    const lookup = matcher(choices);
    assert.deepEqual(
      found,
      queries.map((query) => lookup(query, 2)),
    );
    const [first, second] = await Promise.all([
      built.distancePairs(queries, queries, { share: "always" }),
      built.distancePairs(queries, queries, { share: "always", limit: 1 }),
    ]);
    assert.deepEqual(first, second);
    built.stopWorkers();
  });
});
