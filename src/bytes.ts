import { encoder } from "./encoder.js";
import { room } from "./room.js";

// Two texts of ASCII letters as bytes, of any length.

// From this many letters on, in both texts together, the encoder makes up for the call to it.
const LONG = 64;

export let firstBytes = new Uint8Array(1024);
export let secondBytes = new Uint8Array(1024);

/**
 * Fills `firstBytes` and `secondBytes`, which have room for 4 more after each text. False when the texts are short, or
 * one has a letter that is not ASCII.
 */
export function toBytes(first: string, second: string): boolean {
  const n = first.length;
  const m = second.length;
  if (encoder === undefined || n + m < LONG) return false;
  if (firstBytes.length < n + 4) {
    const size = room(n + 4, () => {
      firstBytes = new Uint8Array(1024);
    });
    firstBytes = new Uint8Array(size);
  }
  if (secondBytes.length < m + 4) {
    const size = room(m + 4, () => {
      secondBytes = new Uint8Array(1024);
    });
    secondBytes = new Uint8Array(size);
  }
  // As many bytes as units means that every letter is ASCII.
  const one = encoder.encodeInto(first, firstBytes);
  if (one.read !== n || one.written !== n) return false;
  const other = encoder.encodeInto(second, secondBytes);
  return other.read === m && other.written === m;
}
