// Strings longer than a word. The longer one is cut into stripes, each two blocks of units high, and a stripe is walked
// along the other string with its two blocks a letter apart, so that the processor can work on both at once. What a
// stripe's bottom edge does from one letter to the next is carried to the stripe below (Myers, 1999).
//
// Blocks are of 64 units in WebAssembly (long.wat). Where there is none, or a page's Content-Security-Policy refuses
// it, the same is done here with blocks of 32, and only takes longer.
import { KEPT } from "./room.js";
import { type Room, TEXT, wasmRoom } from "./wasm.js";

let plain: Room | undefined;

function plainRoom(m: number): Room {
  if (plain === undefined || plain.busy)
    plain = { busy: false, places: new Int32Array(0x20000), rises: new Int32Array(2), carry: new Uint8Array(256) };
  const room = plain;
  if (room.carry.length < m) room.carry = new Uint8Array(m > KEPT ? m : Math.min(m * 2, KEPT));
  if (m > KEPT) plain = undefined;
  return room;
}

// The units of the stripe being worked on, kept so that the table can be cleared without reading the string again.
const units = new Uint16Array(128);

/** From this many units on, WebAssembly is quicker than two words here, copying the text into its memory included. */
export const LONG = 65;

/**
 * The distance between `a` from `start` for `n` units and `b` from `start` for `m`, when it is at most `most`;
 * otherwise some number above `most`. Only the letters that `most` edits can bring together are compared (Ukkonen,
 * 1985).
 */
export function stripes(
  a: string,
  b: string,
  start: number,
  n: number,
  m: number,
  most: number,
  swaps: boolean,
): number {
  // It takes that many edits to make up for the lengths alone, and with fewer there would be nothing to compare.
  if (n - m > most) return n - m;
  if (n < LONG && !swaps) return twoWords(a, b, start, n, m);
  const room = (n < LONG ? null : wasmRoom(m)) ?? plainRoom(m);
  const { places, rises, carry, text, made } = room;
  // Two bits of a table index for the four 32-bit halves of two 64-bit blocks, one for two blocks of 32.
  const shift = made ? 2 : 1;
  const height = 32 << shift;
  // A path of `most` edits never strays further than this from the line where both strings are at the same letter.
  const lowest = (m - n - most) >> 1;
  const highest = (m - n + most + 1) >> 1;
  // The first stripe is the one that is not full. Its rows above the string match nothing and rise by nothing.
  let empty = -n & (height - 1);
  for (let word = 0; word < rises.length; word++)
    rises[word] = empty >= word * 32 + 32 ? 0 : empty > word * 32 ? -1 << (empty & 31) : -1;
  let score = 0;
  let from = 0;
  let filled = 0;
  for (let top = 0; ; ) {
    const size = height - empty;
    // The score is that of the stripe's top left corner, and moves along the top edge with it.
    for (; from < top + lowest; from++) score += (carry[from] & 1) - ((carry[from] >> 1) & 1);
    const to = Math.min(m, top + size + highest);
    for (; filled < to; filled++) {
      carry[filled] = 1;
      if (text) text[filled] = b.charCodeAt(start + filled);
    }
    let along: number;
    // A stack overflow in here leaves the room busy, and then it is not used again. With `try` and `finally` in place
    // of that, long strings take up to 12% longer.
    room.busy = true;
    for (let i = 0; i < size; i++) {
      const unit = a.charCodeAt(start + top + i);
      const row = empty + i;
      units[i] = unit;
      places[(unit << shift) + (row >> 5)] |= 1 << (row & 31);
    }
    if (made) along = made[swaps ? "swaps" : "plain"](TEXT + from * 2, carry.byteOffset + from, carry.byteOffset + to);
    else along = (swaps ? twoBlocksSwaps : twoBlocks)(b, start, room, from, to);
    for (let i = 0; i < size; i++) {
      const at = units[i] << shift;
      places[at] = 0;
      places[at + 1] = 0;
      if (made) {
        places[at + 2] = 0;
        places[at + 3] = 0;
      }
    }
    room.busy = false;
    score += size;
    top += size;
    if (top === n) return score + along;
    // The table never falls along a diagonal, so the end is no closer than where this edge meets the diagonal to it.
    if (most < n) {
      let least = score + along;
      for (let j = Math.max(from, top - (n - m)); j < to; j++) least -= (carry[j] & 1) - ((carry[j] >> 1) & 1);
      if (least > most) return least;
    }
    if (empty > 0) {
      empty = 0;
      rises.fill(-1);
    }
  }
}

// As `twoBlocks` for 33 to 64 units, which need no other stripe: nothing to carry from one to the next.
function twoWords(a: string, b: string, start: number, n: number, m: number): number {
  const { places } = plainRoom(0);
  for (let i = 0; i < n; i++) {
    const unit = a.charCodeAt(start + i);
    units[i] = unit;
    places[(unit << 1) + (i >> 5)] |= 1 << i;
  }
  const top = n - 33;
  let rises = -1;
  let falls = 0;
  let rises2 = -1;
  let falls2 = 0;
  let up2 = 0;
  let down2 = 0;
  let same2 = 0;
  let score = n;
  for (let j = 0; ; j++) {
    // The lower word, at the letter before.
    if (j !== 0) {
      const across = same2 | falls2;
      const seen = same2 | down2;
      const sum = (seen & rises2) + rises2;
      const plus = falls2 | ~(sum | (rises2 | seen));
      const minus = rises2 & (seen | ~sum);
      score += ((plus >>> top) & 1) - ((minus >>> top) & 1);
      const right = (plus << 1) | up2;
      rises2 = (minus << 1) | down2 | ~(across | right);
      falls2 = right & across;
      if (j === m) break;
    }
    const at = b.charCodeAt(start + j) << 1;
    const same = places[at];
    same2 = places[at + 1];
    const across = same | falls;
    const sum = (same & rises) + rises;
    const plus = falls | ~(sum | (rises | same));
    const minus = rises & (same | ~sum);
    up2 = plus >>> 31;
    down2 = minus >>> 31;
    const right = (plus << 1) | 1;
    rises = (minus << 1) | ~(across | right);
    falls = right & across;
  }
  for (let i = 0; i < n; i++) places[(units[i] << 1) + (i >> 5)] = 0;
  return score;
}

function twoBlocks(b: string, start: number, { places, rises: starts, carry }: Room, from: number, to: number): number {
  let rises = starts[0];
  let falls = 0;
  let rises2 = starts[1];
  let falls2 = 0;
  let up2 = 0;
  let down2 = 0;
  let same2 = 0;
  let score = 0;
  for (let j = from; ; j++) {
    // The lower block, at the letter before.
    if (j !== from) {
      const across = same2 | falls2;
      const seen = same2 | down2;
      const sum = (seen & rises2) + rises2;
      const plus = falls2 | ~(sum | (rises2 | seen));
      const minus = rises2 & (seen | ~sum);
      const up = plus >>> 31;
      const down = minus >>> 31;
      score += up - down;
      carry[j - 1] = up | (down << 1);
      const right = (plus << 1) | up2;
      rises2 = (minus << 1) | down2 | ~(across | right);
      falls2 = right & across;
    }
    if (j === to) return score;
    // The upper block.
    const unit = b.charCodeAt(start + j) * 2;
    const same = places[unit];
    same2 = places[unit + 1];
    const enters = carry[j];
    const down = enters >> 1;
    const across = same | falls;
    const seen = same | down;
    const sum = (seen & rises) + rises;
    const plus = falls | ~(sum | (rises | seen));
    const minus = rises & (seen | ~sum);
    up2 = plus >>> 31;
    down2 = minus >>> 31;
    const right = (plus << 1) | (enters & 1);
    rises = (minus << 1) | down | ~(across | right);
    falls = right & across;
  }
}

// The same with a swap of neighbours as one edit. The third bit of what is carried says that a swap can begin there.
function twoBlocksSwaps(
  b: string,
  start: number,
  { places, rises: starts, carry }: Room,
  from: number,
  to: number,
): number {
  let rises = starts[0];
  let falls = 0;
  let across = 0;
  let before = 0;
  let rises2 = starts[1];
  let falls2 = 0;
  let across2 = 0;
  let before2 = 0;
  let same2 = 0;
  let leaves = 0;
  let score = 0;
  for (let j = from; ; j++) {
    if (j !== from) {
      const down = (leaves >> 1) & 1;
      const open = ~across2 & same2;
      const seen = same2 | down;
      across2 = (((seen & rises2) + rises2) ^ rises2) | seen | falls2 | (((open << 1) | (leaves >> 2)) & before2);
      const plus = falls2 | ~(across2 | rises2);
      const minus = across2 & rises2;
      score += (plus >>> 31) - (minus >>> 31);
      carry[j - 1] = (plus >>> 31) | ((minus >>> 31) << 1) | ((open >>> 31) << 2);
      const right = (plus << 1) | (leaves & 1);
      rises2 = (minus << 1) | down | ~(across2 | right);
      falls2 = right & across2;
      before2 = same2;
    }
    if (j === to) return score;
    const unit = b.charCodeAt(start + j) * 2;
    const same = places[unit];
    same2 = places[unit + 1];
    const enters = carry[j];
    const down = (enters >> 1) & 1;
    const open = ~across & same;
    const seen = same | down;
    across = (((seen & rises) + rises) ^ rises) | seen | falls | (((open << 1) | (enters >> 2)) & before);
    const plus = falls | ~(across | rises);
    const minus = across & rises;
    leaves = (plus >>> 31) | ((minus >>> 31) << 1) | ((open >>> 31) << 2);
    const right = (plus << 1) | (enters & 1);
    rises = (minus << 1) | down | ~(across | right);
    falls = right & across;
    before = same;
  }
}
