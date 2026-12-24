import { encoder, inNode } from "./encoder.js";

// Two texts of up to 1,020 ASCII letters as bytes, compared four at a time. They have buffers of their own, which are
// never made anew as those of bytes.ts are: an engine reads a constant so much faster that these functions would take up
// to twice the time with those.

// From this many letters on the encoder makes up for the call to it. In a browser it never does.
const LONG = inNode ? 40 : Number.POSITIVE_INFINITY;
const MOST = 1020;

const firstBytes = new Uint8Array(MOST + 4);
const secondBytes = new Uint8Array(MOST + 4);
const firstFours = new Int32Array(firstBytes.buffer);
const secondFours = new Int32Array(secondBytes.buffer);
// For fours that do not begin at a multiple of four.
const firstAny = new DataView(firstBytes.buffer);
const secondAny = new DataView(secondBytes.buffer);

/**
 * Whether it may pay to pack a text and another of `n` units or more. The letter in the middle tells most that are not
 * ASCII.
 */
export const mayPack = (text: string, n: number): boolean =>
  n >= LONG && text.length <= MOST && text.charCodeAt(n >> 1) < 0x80;

/** Packs two texts of up to 1,020 units for the functions below. False when one has a letter that is not ASCII. */
export function pack(first: string, second: string): boolean {
  // As many bytes as units means that every letter is ASCII.
  return (
    encoder !== undefined &&
    encoder.encodeInto(first, firstBytes).written === first.length &&
    encoder.encodeInto(second, secondBytes).written === second.length
  );
}

/** How many letters from `i` on are the same in both, up to `most`. */
export function samePacked(i: number, most: number): number {
  let same = 0;
  while (same + 4 <= most && firstAny.getInt32(i + same) === secondAny.getInt32(i + same)) same += 4;
  while (same < most && firstBytes[i + same] === secondBytes[i + same]) same++;
  return same;
}

/** How many letters just before `n` in the first and before `m` in the second are the same, up to `most`. */
export function samePackedEnd(n: number, m: number, most: number): number {
  let same = 0;
  while (same + 4 <= most && firstAny.getInt32(n - same - 4) === secondAny.getInt32(m - same - 4)) same += 4;
  while (same < most && firstBytes[n - same - 1] === secondBytes[m - same - 1]) same++;
  return same;
}

/** How many of the first `n` letters of the two differ. */
export function packedApart(n: number): number {
  // The rest of the last four is made the same in both.
  firstBytes[n] = secondBytes[n];
  firstBytes[n + 1] = secondBytes[n + 1];
  firstBytes[n + 2] = secondBytes[n + 2];
  let apart = 0;
  for (let i = 0; i < (n + 3) >> 2; i++) {
    // Each byte is under 128, so adding 127 sets its top bit unless it is 0, and nothing is carried to the next byte.
    const bits = (((firstFours[i] ^ secondFours[i]) + 0x7f7f7f7f) >>> 7) & 0x01010101;
    apart += Math.imul(bits, 0x01010101) >>> 24;
  }
  return apart;
}
