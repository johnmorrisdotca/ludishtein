import { LONG_WASM } from "./long-wasm.js";

// The WebAssembly module and its memory. Its source is long.wat, and scripts/wasm.mjs makes long-wasm.ts of it.

// The part of the WebAssembly interface that is used: the library is compiled without the types of a browser or of
// Node.
interface Exports {
  memory: { buffer: ArrayBuffer; grow(pages: number): number };
  plain(text: number, carry: number, end: number): number;
  swaps(text: number, carry: number, end: number): number;
  common(units: number, size: number, count: number, carry: number): number;
}
declare const WebAssembly: {
  Module: new (bytes: Uint8Array) => object;
  Instance: new (module: object) => { exports: unknown };
};
declare function atob(text: string): string;

// Where things are in its memory, as in long.wat. A text of up to KEPT units fits the memory it starts with.
const RISES = 0x100000;
export const TEXT = RISES + 16;
const KEPT = 0x10000;
const PAGE = 0x10000;

/** What a stripe is worked out in. */
export interface Room {
  // Whether `places` is in use. When a call broke off it stays so, and a new room is made.
  busy: boolean;
  // For each UTF-16 code unit, its places in the upper block and in the lower one. All zeros between calls.
  places: Int32Array;
  // What the columns of the two blocks start from.
  rises: Int32Array;
  carry: Uint8Array;
  text?: Uint16Array;
  made?: Exports;
}

/** The same in the memory of the WebAssembly module, with a copy of the other string, and the functions. */
export interface WasmRoom extends Room {
  text: Uint16Array;
  made: Exports;
}

let module: object | undefined;
let wasm: WasmRoom | null | undefined;

function viewsOf(made: Exports, m: number): WasmRoom {
  const { buffer } = made.memory;
  return {
    busy: false,
    made,
    places: new Int32Array(buffer, 0, RISES >> 2),
    rises: new Int32Array(buffer, RISES, 4),
    text: new Uint16Array(buffer, TEXT, m),
    carry: new Uint8Array(buffer, TEXT + m * 2, m),
  };
}

/**
 * The room with 64-bit blocks, made the first time it is asked for; null where WebAssembly or enough memory cannot be
 * had. For a text over KEPT the memory grows, and as it cannot shrink again, the room is made anew after that.
 */
export function wasmRoom(m: number): WasmRoom | null {
  if (wasm === undefined || wasm?.busy) {
    try {
      module ??= new WebAssembly.Module(Uint8Array.from(atob(LONG_WASM), (letter) => letter.charCodeAt(0)));
      wasm = viewsOf(new WebAssembly.Instance(module).exports as Exports, KEPT);
    } catch {
      wasm = null;
    }
  }
  if (m <= KEPT || wasm === null) return wasm;
  const { made } = wasm;
  try {
    made.memory.grow(Math.ceil((TEXT + m * 3 - made.memory.buffer.byteLength) / PAGE));
  } catch {
    return null;
  }
  wasm = undefined;
  return viewsOf(made, m);
}
