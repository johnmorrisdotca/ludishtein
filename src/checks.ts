// What the public functions are given. Each of these throws for what cannot be used.

/** Throws unless both are strings. */
export function checkTexts(first: unknown, second: unknown, name: string): void {
  if (typeof first !== "string" || typeof second !== "string") throw new TypeError(`${name} takes two strings`);
}

/** Throws unless the value is an array of strings. */
export function checkWords(words: unknown, name: string): asserts words is readonly string[] {
  if (!Array.isArray(words)) throw new TypeError(`${name} takes an array of strings`);
  for (let i = 0; i < words.length; i++)
    if (typeof words[i] !== "string") throw new TypeError(`words[${i}] is not a string`);
}

/** Throws unless the value is a number. The caller checks its range. */
export function checkNumber(value: unknown, name: string): void {
  if (typeof value !== "number") throw new TypeError(`${name} must be a number`);
}

/** A limit as a whole number. Throws unless it is a number of 0 or more. */
export function wholeFrom(limit: unknown, name: string): number {
  if (typeof limit !== "number") throw new TypeError(`${name} must be a number`);
  if (!(limit >= 0)) throw new RangeError(`${name} must be zero or more`);
  return Math.floor(limit);
}

/** How many answers are wanted, as a whole number. Throws unless that is a number of 1 or more. */
export function countFrom(count: unknown): number {
  if (typeof count !== "number") throw new TypeError("count must be a number");
  if (!(count >= 1)) throw new RangeError("count must be one or more");
  return Math.floor(count);
}

/** A text the way it is compared: as `normalize` gives it, where there is one. */
export function keyFrom(text: unknown, name: string, normalize?: (text: string) => string): string {
  if (typeof text !== "string") throw new TypeError(`${name} must be a string`);
  if (normalize === undefined) return text;
  const key = normalize(text);
  if (typeof key !== "string") throw new TypeError("normalize must return a string");
  return key;
}
