// How common each word is, for the lookups that give the commoner of two equally close words.

/** Throws unless there is one number of 0 or more for each word. */
export function checkCounts(counts: unknown, words: readonly string[]): asserts counts is readonly number[] {
  if (!Array.isArray(counts) || counts.length !== words.length)
    throw new TypeError("counts takes an array of numbers, one for each word");
  for (let i = 0; i < counts.length; i++) {
    if (typeof counts[i] !== "number") throw new TypeError(`counts[${i}] is not a number`);
    if (!(counts[i] >= 0)) throw new RangeError(`counts[${i}] must be zero or more`);
  }
}
