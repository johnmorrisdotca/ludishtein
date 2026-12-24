// What turns many letters into bytes at once. Bytes are quicker to read than the units of a string.

declare const process: object | undefined;
declare const TextEncoder:
  | (new () => { encodeInto(text: string, into: Uint8Array): { read: number; written: number } })
  | undefined;

export const encoder = typeof TextEncoder === "function" ? new TextEncoder() : undefined;

/**
 * The call to it takes a browser some five times as long as it takes Node, so there it needs longer texts to make up
 * for that.
 */
export const inNode = typeof process === "object";
