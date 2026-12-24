/** The most numbers a buffer holds from one call to the next. */
export const KEPT = 0x10000;

/**
 * How long to make a buffer that has to hold `length` numbers: with some to spare, so that it seldom has to grow. One
 * of more than 65,536 is for the code that is running now, and `drop` lets go of it after that, so that no process
 * keeps room for the longest text it ever saw. Of buffers that grow together, make the one whose length is looked at
 * last: there may be no room for one of them.
 */
export function room(length: number, drop: () => void): number {
  if (length <= KEPT) return Math.min(length * 2, KEPT);
  Promise.resolve().then(drop);
  return length;
}
