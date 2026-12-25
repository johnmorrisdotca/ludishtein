// What a worker does with a part of a batch, and what the calling thread does with the parts it keeps. Every string is
// already as it is to be compared: `normalize` has been applied.
import { type Lanes, lanes } from "./lanes.js";
import { begin, editsTo, end, type Matcher, matcher } from "./match.js";

/**
 * A batch of work. `across` says that a table is cut between its columns, not between its rows. `beside` names the list
 * of a table whose words are compared many at once, where that pays.
 */
export type Job =
  | {
      kind: "table";
      rows: string[];
      columns: string[];
      across: boolean;
      beside?: "rows" | "columns";
      limit: number;
      swaps: boolean;
    }
  | { kind: "pairs"; first: string[]; second: string[]; limit: number; swaps: boolean }
  | { kind: "closest"; queries: string[]; words: string[]; limit: number; swaps: boolean; counts?: number[] };

/** The fewest words that are compared many at once. */
export const FEW = 8;

/** What a job is cut into: the rows or columns of a table, the pairs, or the queries. */
export const sizeOf = (job: Job): number =>
  job.kind === "table"
    ? (job.across ? job.columns : job.rows).length
    : (job.kind === "pairs" ? job.first : job.queries).length;

/** The lists of a job that it is cut along. Each worker gets these a part at a time, and the rest once. */
export const cutLists = (job: Job): string[][] =>
  job.kind === "table"
    ? [job.across ? job.columns : job.rows]
    : job.kind === "pairs"
      ? [job.first, job.second]
      : [job.queries];

/** The job without them, as a worker first gets it. */
export const uncut = (job: Job): Job =>
  job.kind === "table"
    ? { ...job, [job.across ? "columns" : "rows"]: [] }
    : job.kind === "pairs"
      ? { ...job, first: [], second: [] }
      : { ...job, queries: [] };

/** Does the parts of one job. The index of the words is made once, when it is first needed. */
export function worker(job: Job): (from: number, to: number) => Int32Array {
  const { limit, swaps } = job;
  // The distance from the word of `begin`, or one more than the limit.
  const far = (query: string, word: string): number => {
    const n = query.length;
    const m = word.length;
    if (m - n > limit || n - m > limit) return limit + 1;
    if (word === query) return 0;
    const edits = editsTo(word, Math.min(limit, Math.max(n, m)));
    return edits > limit ? limit + 1 : edits;
  };

  if (job.kind === "table") {
    const { rows, columns, across, beside } = job;
    // The words made ready, and which they were: the whole list, unless the table is cut along it.
    let ready: Lanes | null = null;
    let made = "";
    // Between columns the result is still row by row, of the columns from `from` to `to`.
    return (from, to) => {
      const [top, bottom] = across ? [0, rows.length] : [from, to];
      const [left, right] = across ? [from, to] : [0, columns.length];
      const width = right - left;
      const out = new Int32Array((bottom - top) * width);
      if (beside !== undefined) {
        const down = beside === "rows";
        const [first, last] = down ? [top, bottom] : [left, right];
        // Fewer words than this are not worth making ready.
        if (last - first >= FEW) {
          const words = (down ? rows : columns).slice(first, last);
          if (made !== `${first} ${last}`) ready = lanes(words);
          made = `${first} ${last}`;
          if (ready !== null) {
            const texts = down ? columns : rows;
            const [begins, ends, step] = down ? [left, right, width] : [top, bottom, 1];
            for (let i = begins; i < ends; i++) {
              const at = down ? i - left : (i - top) * width;
              ready.against(texts[i], swaps, limit + 1, out, at, step);
              if (ready.rest.length > 0) {
                begin(texts[i], swaps);
                for (const place of ready.rest) out[at + place * step] = far(texts[i], words[place]);
                end();
              }
            }
            return out;
          }
        }
      }
      let at = 0;
      for (let row = top; row < bottom; row++) {
        begin(rows[row], swaps);
        for (let column = left; column < right; column++) out[at++] = far(rows[row], columns[column]);
        end();
      }
      return out;
    };
  }
  if (job.kind === "pairs") {
    const { first, second } = job;
    return (from, to) => {
      const out = new Int32Array(to - from);
      for (let at = from; at < to; at++) {
        begin(first[at], swaps);
        out[at - from] = far(first[at], second[at]);
        end();
      }
      return out;
    };
  }
  const { queries, words, counts } = job;
  let lookup: Matcher | undefined;
  // For each query the place of the word and its distance, or -1 where none is close enough.
  return (from, to) => {
    lookup ??= matcher(words, { swaps, counts });
    const out = new Int32Array(2 * (to - from));
    for (let at = from; at < to; at++) {
      const match = lookup(queries[at], limit);
      out[2 * (at - from)] = match === undefined ? -1 : match.index;
      out[2 * (at - from) + 1] = match === undefined ? 0 : match.distance;
    }
    return out;
  };
}

/** What the calling thread sends: a job to keep, or a part of the job it was sent last, with that part's strings. */
export type Order = { job: Job } | { from: number; to: number; lists: string[][] };

/** What comes back for a part. */
export type Done = { from: number; to: number; out: Int32Array } | { error: unknown };

/** Answers the orders that come to one worker. */
export function answering(reply: (done: Done, transfer: ArrayBuffer[]) => void): (order: Order) => void {
  let part: ((from: number, to: number) => Int32Array) | undefined;
  let lists: string[][] = [];
  return (order) => {
    try {
      if ("job" in order) {
        lists = cutLists(order.job);
        part = worker(order.job);
        return;
      }
      // Into their places in the lists, which are otherwise empty.
      for (const [which, list] of order.lists.entries())
        for (let at = 0; at < list.length; at++) lists[which][order.from + at] = list[at];
      const out = (part as (from: number, to: number) => Int32Array)(order.from, order.to);
      reply({ from: order.from, to: order.to, out }, [out.buffer as ArrayBuffer]);
    } catch (error) {
      reply({ error }, []);
    }
  };
}
