import { LEVELS, lettersInto } from "./bounds.js";
import { left, read } from "./units.js";
import { emptyWords, wordsOf } from "./words.js";

/**
 * A list made ready for `ranker`. Its words are from the shortest to the longest, those of one length in list order.
 */
export interface Choices {
  keys: string[];
  /** Each word's place in the caller's list. */
  order: Int32Array;
  /** The words of length `l` are at starts[l] up to starts[l + 1]. */
  starts: Int32Array;
  longest: number;
  /** What `lettersInto` says of each word. */
  letters: Int32Array;
  /** The words of each text in alphabetical order, each once, and whether any came twice. */
  inOrder: string[];
  repeats: Uint8Array;
  /** For texts of each length, the length of the shortest of `inOrder`. */
  shortest: Int32Array;
  /** The places of the texts that have a word, for every word there is. */
  holders: Map<string, number[]>;
}

const scratch = emptyWords();

/** The words of a text in alphabetical order, each once, and whether any came twice. */
export function distinctWords(text: string): { words: string[]; repeats: boolean } {
  wordsOf({ units: read(text, left), length: text.length }, scratch);
  const { units, starts, stops, count } = scratch;
  const words: string[] = [];
  for (let i = 0; i < count; i++) {
    let word = "";
    for (let at = starts[i]; at < stops[i]; at++) word += String.fromCharCode(units[at]);
    if (word !== words[words.length - 1]) words.push(word);
  }
  return { words, repeats: words.length < count };
}

export function choicesOf(list: readonly string[], byWords: boolean): Choices {
  const total = list.length;
  const longest = list.reduce((most, { length }) => Math.max(most, length), 0);
  const starts = new Int32Array(longest + 2);
  for (const { length } of list) starts[length + 1]++;
  for (let length = 0; length <= longest; length++) starts[length + 1] += starts[length];
  const order = new Int32Array(total);
  const next = starts.slice(0, longest + 1);
  for (let i = 0; i < total; i++) order[next[list[i].length]++] = i;
  const keys = Array.from(order, (i) => list[i]);

  const letters = new Int32Array(total * LEVELS);
  for (let i = 0; i < total; i++) lettersInto(keys[i], letters, i * LEVELS);
  const shortest = Int32Array.from({ length: longest + 1 }, (_, length) => length);
  const holders = new Map<string, number[]>();
  if (!byWords)
    return { keys, order, starts, longest, letters, inOrder: keys, repeats: new Uint8Array(0), shortest, holders };

  const repeats = new Uint8Array(total);
  const inOrder = keys.map((key, i) => {
    const { words, repeats: twice } = distinctWords(key);
    const joined = words.join(" ");
    if (twice) repeats[i] = 1;
    if (joined.length < shortest[key.length]) shortest[key.length] = joined.length;
    for (const word of words) {
      const places = holders.get(word);
      if (places === undefined) holders.set(word, [i]);
      else places.push(i);
    }
    return joined;
  });
  return { keys, order, starts, longest, letters, inOrder, repeats, shortest, holders };
}
