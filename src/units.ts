import { encoder, inNode } from "./encoder.js";
import { room } from "./room.js";

// Reading a string unit by unit costs more than reading an array, so a text that is gone through more than once is
// copied into one of these first.

// From this length on the encoder, which does many letters at once, makes up for the call to it.
const LONG = inNode ? 40 : 512;
let bytes = new Uint8Array(1024);

/** A text as numbers: the first `length` of `units` are its UTF-16 code units. */
export interface Units {
  units: Uint16Array;
  length: number;
}

const FIRST = 256;

export const emptyUnits = (): Units => ({ units: new Uint16Array(FIRST), length: 0 });

// Apart from `resize`, because a function that hands a parameter to another one makes an object for it at every call.
function grow(into: Units, length: number): void {
  const size = room(length, () => {
    into.units = new Uint16Array(FIRST);
  });
  into.units = new Uint16Array(size);
}

/** Makes room for `length` units, and says that there are that many. What was there is lost. */
export function resize(into: Units, length: number): Uint16Array {
  if (into.units.length < length) grow(into, length);
  into.length = length;
  return into.units;
}

export function read(text: string, into: Units): Uint16Array {
  const { length } = text;
  const units = resize(into, length);
  // The letter in the middle tells most texts that are not ASCII without encoding them.
  if (length >= LONG && encoder !== undefined && text.charCodeAt(length >> 1) < 0x80) {
    if (bytes.length < length) {
      const size = room(length, () => {
        bytes = new Uint8Array(1024);
      });
      bytes = new Uint8Array(size);
    }
    // As many bytes as units means that every letter is ASCII. A text that did not fit has filled 1,022 bytes or more,
    // so up to 1,020 units it cannot be taken for one. Any other text is read the plain way below.
    const { read: done, written } = encoder.encodeInto(text, bytes);
    if (done === length && written === length) {
      for (let i = 0; i < length; i++) units[i] = bytes[i];
      return units;
    }
  }
  for (let i = 0; i < length; i++) units[i] = text.charCodeAt(i);
  return units;
}

/** Two places to read a pair of texts into. */
export const left = emptyUnits();
export const right = emptyUnits();
