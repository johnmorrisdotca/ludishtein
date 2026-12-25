// Many strings against one, side by side in the 128-bit registers of WebAssembly: each has a lane to itself, as narrow
// as its length lets it be, 16 of 8 bits, 8 of 16, 4 of 32 or 2 of 64. The method is that of lanes.hpp in the C++
// version. Only /parallel uses it.
import { LANES_WASM } from "./lanes-wasm.js";

type Run = (table: number, all: number, stride: number, groups: number, text: number, end: number, out: number) => void;
type Exports = { memory: { buffer: ArrayBuffer; grow(pages: number): number } } & Record<string, unknown>;

declare const WebAssembly: {
  Module: new (bytes: Uint8Array) => object;
  Instance: new (module: object) => { exports: unknown };
};
declare function atob(text: string): string;

// The longest string that has a lane. A longer one is compared by itself.
export const LONGEST = 64;
// The bytes of a register.
const BYTES = 16;
const PAGE = 0x10000;
// A table has a row for every character of its strings, so with many kinds of them it costs more than it saves.
const KINDS = 256;
// The tables of one block of groups are about this large at most: a row for each character that its strings have.
const BLOCK = 1 << 24;

// Groups of one width, one after another in memory, each a table of `stride` bytes.
interface Stretch {
  bits: number;
  table: number;
  groups: number;
  // Where the first of its strings is in `order`, and the lengths of its shortest and longest.
  first: number;
  shortest: number;
  longest: number;
}

interface Block {
  runs: Stretch[];
  // The number of each character, from 1, and 0 for every other one.
  numbers: Uint16Array;
  // How many bytes the rows for the characters and the row of all places take in one group.
  stride: number;
  groups: number;
}

/** Puts the distances from each string that has a lane to `text` at `at + place * step`, none above `most`. */
export type Against = (text: string, swaps: boolean, most: number, out: Int32Array, at: number, step: number) => void;

export interface Lanes {
  against: Against;
  /** The places of the strings with no lane: the empty ones and those longer than `LONGEST`. */
  rest: number[];
}

let module: object | null | undefined;

function instance(): Exports | null {
  try {
    module ??= new WebAssembly.Module(Uint8Array.from(atob(LANES_WASM), (letter) => letter.charCodeAt(0)));
    return new WebAssembly.Instance(module as object).exports as Exports;
  } catch {
    module = null;
    return null;
  }
}

const bitsFor = (length: number) => (length <= 8 ? 8 : length <= 16 ? 16 : length <= 32 ? 32 : 64);

/** The strings made ready, or null where WebAssembly or its vectors cannot be had, or they would not save time. */
export function lanes(words: readonly string[]): Lanes | null {
  const made = module === null ? null : instance();
  if (made === null) return null;
  // From the shortest to the longest.
  const byLength: number[][] = Array.from({ length: LONGEST + 1 }, () => []);
  const rest: number[] = [];
  for (let at = 0; at < words.length; at++) {
    const { length } = words[at];
    if (length === 0 || length > LONGEST) rest.push(at);
    else byLength[length].push(at);
  }
  const order = Int32Array.from(byLength.flat());
  const known = new Uint8Array(0x10000);
  let kinds = 0;
  for (const at of order) {
    for (let i = 0; i < words[at].length; i++) {
      const unit = words[at].charCodeAt(i);
      if (known[unit] === 0) {
        known[unit] = 1;
        if (++kinds > KINDS) return null;
      }
    }
  }

  // The groups: as narrow as the shortest string left can have it, as long as that fills the lanes or nearly so.
  const groups: { bits: number; first: number; count: number }[] = [];
  for (let at = 0; at < order.length; ) {
    let bits = bitsFor(words[order[at]].length);
    for (;;) {
      const free = Math.min(order.length - at, (BYTES * 8) / bits);
      let count = 0;
      while (count < free && words[order[at + count]].length <= bits) count++;
      if (count * 4 >= free * 3 || bits === 64 || at + count === order.length) {
        groups.push({ bits, first: at, count });
        at += count;
        break;
      }
      bits *= 2;
    }
  }

  // Blocks of groups whose tables fit, each with its own numbers for the characters.
  const blocks: { from: number; to: number; size: number }[] = [];
  const seen = new Int32Array(0x10000).fill(-1);
  for (let from = 0; from < groups.length; ) {
    let size = 0;
    let to = from;
    while (to < groups.length && (to === from || (size + 2) * (to - from + 1) * BYTES <= BLOCK)) {
      const { first, count } = groups[to++];
      for (let place = first; place < first + count; place++) {
        const word = words[order[place]];
        for (let i = 0; i < word.length; i++) {
          const unit = word.charCodeAt(i);
          if (seen[unit] !== blocks.length) {
            seen[unit] = blocks.length;
            size++;
          }
        }
      }
    }
    blocks.push({ from, to, size });
    from = to;
  }

  let ready: Block | undefined;
  let built = -1;
  let memory = new Uint8Array(made.memory.buffer);
  const reach = (bytes: number) => {
    if (bytes > memory.length) {
      made.memory.grow(Math.ceil((bytes - memory.length) / PAGE));
      memory = new Uint8Array(made.memory.buffer);
    }
  };

  // The tables of one block, at the start of the memory.
  function build(which: number): Block {
    if (which === built) return ready as Block;
    const { from, to, size } = blocks[which];
    const stride = (size + 2) * BYTES;
    reach(stride * (to - from));
    memory.fill(0, 0, stride * (to - from));
    const numbers = new Uint16Array(0x10000);
    let characters = 0;
    const runs: Stretch[] = [];
    for (let at = from; at < to; at++) {
      const { bits, first, count } = groups[at];
      const table = (at - from) * stride;
      const all = table + (size + 1) * BYTES;
      for (let lane = 0; lane < count; lane++) {
        const word = words[order[first + lane]];
        const start = (lane * bits) / 8;
        for (let i = 0; i < word.length; i++) {
          const unit = word.charCodeAt(i);
          numbers[unit] ||= ++characters;
          // The lanes are little-endian, so bit `i` of a lane is bit `i & 7` of its byte `i >> 3`.
          const byte = start + (i >> 3);
          memory[table + numbers[unit] * BYTES + byte] |= 1 << (i & 7);
          memory[all + byte] |= 1 << (i & 7);
        }
      }
      const last = runs[runs.length - 1];
      const longest = words[order[first + count - 1]].length;
      if (last?.bits === bits) {
        last.groups++;
        last.longest = longest;
      } else runs.push({ bits, table, groups: 1, first, shortest: words[order[first]].length, longest });
    }
    built = which;
    ready = { runs, numbers, stride, groups: to - from };
    return ready;
  }

  const against: Against = (text, swaps, most, out, at, step) => {
    const m = text.length;
    for (let which = 0; which < blocks.length; which++) {
      const { runs, numbers, stride, groups: count } = build(which);
      const read = stride * count;
      const results = read + m * 4;
      reach(results + count * BYTES);
      const { buffer } = made.memory;
      const rows = new Int32Array(buffer, read, m);
      for (let j = 0; j < m; j++) rows[j] = numbers[text.charCodeAt(j)] * BYTES;
      for (const run of runs) {
        const { bits, table, first } = run;
        const size = (BYTES * 8) / bits;
        const end = Math.min(first + run.groups * size, order.length);
        // All of them are too long or too short to be within the limit.
        if (run.shortest - m >= most || m - run.longest >= most) {
          for (let place = first; place < end; place++) out[at + order[place] * step] = most;
          continue;
        }
        (made[`${swaps ? "swaps" : "edits"}${bits}`] as Run)(
          table,
          stride - BYTES,
          stride,
          run.groups,
          read,
          results,
          results,
        );
        const found =
          bits === 8
            ? new Int8Array(buffer, results)
            : bits === 16
              ? new Int16Array(buffer, results)
              : new Int32Array(buffer, results);
        const wide = bits === 64 ? 2 : 1;
        for (let place = first; place < end; place++) {
          const distance = m + found[(place - first) * wide];
          out[at + order[place] * step] = Math.min(distance, most);
        }
      }
    }
  };
  return { against, rest };
}
