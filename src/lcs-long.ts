import { TEXT, type WasmRoom } from "./wasm.js";

/** How many units of the pattern go along the other text at once. */
export const ONCE = 128;

/**
 * How long the longest common subsequence is of `a` from `aFrom` for `n` units and `b`, no shorter, from `bFrom` for
 * `m`, by WebAssembly, in room for ONCE + m units. -1 when more than `most` units of `a` have no partner in it.
 */
export function commonLong(
  { carry, text, made }: WasmRoom,
  a: Uint16Array,
  aFrom: number,
  n: number,
  b: Uint16Array,
  bFrom: number,
  m: number,
  most = n,
): number {
  // The units of the group at hand stand before the place in the other text that they start from.
  text.set(b.subarray(bFrom, bFrom + m), ONCE);
  carry.fill(0, 0, m);
  let total = 0;
  for (let from = 0; from < n; from += ONCE) {
    const to = Math.min(n, from + ONCE);
    // The way through the table goes from one corner to the other, and strays this far from it at most.
    const start = Math.max(0, from - most);
    const stop = Math.min(m, to + m - n + most);
    text.set(a.subarray(aFrom + from, aFrom + to), start);
    total += made.common(TEXT + start * 2, to - from, stop - start, carry.byteOffset + start);
    if (to - total > most) return -1;
  }
  return total;
}
