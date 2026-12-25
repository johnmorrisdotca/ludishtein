// The words of a ranker side by side in the 128-bit registers of WebAssembly, to be compared all at once with one text.
// The tables are those of lanes.ts, which /parallel uses. This has less: no swaps, no limit, and one set of tables,
// made once. It is apart so that neither import carries what only the other needs.
//
import { RANK_WASM } from "./rank-wasm.js";

type Run = (table: number, all: number, stride: number, groups: number, text: number, end: number, out: number) => void;
type Exports = { memory: { buffer: ArrayBuffer; grow(pages: number): number } } & Record<string, unknown>;

declare const WebAssembly: {
  Module: new (bytes: Uint8Array) => object;
  Instance: new (module: object) => { exports: unknown };
};
declare function atob(text: string): string;

/** The longest word that has a lane. */
export const LANE = 64;
// The bytes of a register.
const BYTES = 16;
const PAGE = 0x10000;
// A table has a row for every character of the words, so with many kinds of them it costs more than it saves.
const KINDS = 256;
// And no more bytes of tables than this.
const MOST = 1 << 24;

/**
 * Puts what `kernel` gives for `text` and each word of 1 to LANE units at the word's place in `out`: the Levenshtein
 * distance for "edits", and the length of the longest common subsequence for "lcs".
 */
export type Together = (text: string, kernel: "edits" | "lcs", out: Int32Array) => void;

// The first lists made ready have an instance each, so that lists used in turns keep their tables in place. All later
// ones share one, and copy their tables into it when another list's were there last: each instance reserves gigabytes of
// addresses, so that Node has room for some 16,000, and Bun takes a good part of a millisecond to make one.
const OWN = 64;

interface Machine {
  wasm: Exports;
  // Which list's tables are in its memory.
  loaded: number;
}

// null once it is known that there can be none.
let module: object | null | undefined;
let shared: Machine | undefined;
let lists = 0;

function machine(): Machine | null {
  if (module === null) return null;
  if (shared !== undefined) return shared;
  try {
    module ??= new WebAssembly.Module(Uint8Array.from(atob(RANK_WASM), (letter) => letter.charCodeAt(0)));
    const one = { wasm: new WebAssembly.Instance(module as object).exports as Exports, loaded: 0 };
    if (lists >= OWN) shared = one;
    return one;
  } catch {
    // Not for want of memory for one instance: only where the module itself is refused.
    module ??= null;
    return null;
  }
}

/**
 * The words made ready, or null where WebAssembly or its vectors cannot be had, or they would not save time. They have to
 * come from the shortest to the longest.
 */
export function rankLanes(words: readonly string[]): Together | null {
  if (module === null) return null;
  // The number of each character, from 1, and 0 for every other one.
  const numbers = new Uint16Array(0x10000);
  let kinds = 0;
  let highest = 0;
  let from = 0;
  while (from < words.length && words[from].length === 0) from++;
  let to = from;
  for (; to < words.length && words[to].length <= LANE; to++) {
    const word = words[to];
    for (let i = 0; i < word.length; i++) {
      const unit = word.charCodeAt(i);
      if (numbers[unit] === 0) {
        if (kinds === KINDS) return null;
        numbers[unit] = ++kinds;
        if (unit > highest) highest = unit;
      }
    }
  }

  // Kept only as far as the highest character of the words: any other is read as `undefined`, which gives row 0 too.
  const rowOf = numbers.slice(0, highest + 1);

  // The groups: as narrow as the shortest word left can have it, as long as that fills the lanes or nearly so.
  const groups: { bits: number; first: number; count: number }[] = [];
  for (let at = from; at < to; ) {
    let bits = 8;
    while (words[at].length > bits) bits *= 2;
    for (;;) {
      const free = Math.min(to - at, (BYTES * 8) / bits);
      let count = 0;
      while (count < free && words[at + count].length <= bits) count++;
      if (count * 4 >= free * 3 || bits === LANE || at + count === to) {
        groups.push({ bits, first: at, count });
        at += count;
        break;
      }
      bits *= 2;
    }
  }

  // For each group a row for each character and, first and last, one of no places and one of all places.
  const stride = (kinds + 2) * BYTES;
  const size = stride * groups.length;
  if (size > MOST) return null;
  const on = machine();
  if (on === null) return null;
  const { wasm } = on;
  // A list with an instance of its own drops its copy of the tables once they are in that instance's memory.
  const own = on !== shared;
  const filled = new Uint8Array(size);
  let tables: Uint8Array | null = filled;
  // Groups of one width lie one after another, and are run through together.
  const runs: { bits: number; table: number; first: number; groups: number }[] = [];
  for (let at = 0; at < groups.length; at++) {
    const { bits, first, count } = groups[at];
    const table = at * stride;
    for (let lane = 0; lane < count; lane++) {
      const word = words[first + lane];
      for (let i = 0; i < word.length; i++) {
        // The lanes are little-endian, so bit `i` of a lane is bit `i & 7` of its byte `i >> 3`.
        const byte = (lane * bits) / 8 + (i >> 3);
        filled[table + numbers[word.charCodeAt(i)] * BYTES + byte] |= 1 << (i & 7);
        filled[table + (kinds + 1) * BYTES + byte] |= 1 << (i & 7);
      }
    }
    const last = runs[runs.length - 1];
    if (last?.bits === bits) last.groups++;
    else runs.push({ bits, table, first, groups: 1 });
  }

  const mine = ++lists;
  // In the memory: the tables, after them the rows of the text, and then what comes out.
  return (text, kernel, out) => {
    const m = text.length;
    const results = size + m * 4;
    const { memory } = wasm;
    const short = results + groups.length * BYTES - memory.buffer.byteLength;
    if (short > 0) memory.grow(Math.ceil(short / PAGE));
    const { buffer } = memory;
    if (on.loaded !== mine) {
      new Uint8Array(buffer).set(tables as Uint8Array);
      on.loaded = mine;
      if (own) tables = null;
    }
    const rows = new Int32Array(buffer, size, m);
    for (let j = 0; j < m; j++) rows[j] = rowOf[text.charCodeAt(j)] * BYTES;
    for (const run of runs) {
      const { bits, table, first } = run;
      (wasm[`${kernel}${bits}`] as Run)(table, stride - BYTES, stride, run.groups, size, results, results);
      const found =
        bits === 8
          ? new Int8Array(buffer, results)
          : bits === 16
            ? new Int16Array(buffer, results)
            : new Int32Array(buffer, results);
      // A 64-bit lane is read as its lower half.
      const wide = bits === 64 ? 2 : 1;
      // What the distance is more than the length of the text, and the subsequence as it is.
      const more = kernel === "edits" ? m : 0;
      const end = Math.min(first + run.groups * ((BYTES * 8) / bits), to);
      for (let place = first; place < end; place++) out[place] = more + found[(place - first) * wide];
    }
  };
}
