// Words written without spaces, with typing mistakes allowed: every way of cutting the text into words has a price, and
// the cheapest is found from left to right. A word's price is that of its share of all the words and a fixed one for
// each edit, after Peter Norvig, "Natural Language Corpus Data" (2009), with a noisy channel for the mistakes.
import { checkWords, wholeFrom } from "./checks.js";
import { checkCounts } from "./counts.js";
import { type MatchOptions, matcher } from "./match.js";

/** One word of a split text.
 *
 * @example
 * ```ts
 * import { splitter, type SplitWord } from "@johnmorrisdotca/ludishtein";
 *
 * const [first]: SplitWord[] = splitter(["the", "quick"])("thequick").words;
 * console.log(first);
 * // { word: 'the', index: 0, distance: 0, start: 0, end: 3 }
 * ```
 */
export interface SplitWord {
  /** The word as it is in the list, or the part as typed where no word explains it. */
  word: string;
  /** Its place in the list, or -1 where no word explains the part. */
  index: number;
  /** How many edits the typed part is from the word. */
  distance: number;
  /** Where the part starts in the text. */
  start: number;
  /** Where it ends. */
  end: number;
}

/** What splitting a text gives.
 *
 * @example
 * ```ts
 * import { splitter, type Split } from "@johnmorrisdotca/ludishtein";
 *
 * const split: Split = splitter(["the", "quick"], { swaps: true })("thequikc");
 * console.log(split.text, split.distance);
 * // the quick 1
 * ```
 */
export interface Split {
  /** The words with a space between each. */
  text: string;
  /** The edits of all the words together. */
  distance: number;
  words: SplitWord[];
}

/** How a text is split.
 *
 * @example
 * ```ts
 * import { splitter, type SplitOptions } from "@johnmorrisdotca/ludishtein";
 *
 * const options: SplitOptions = { maxDistance: 0 };
 * console.log(splitter(["the", "quick"], options)("thequik").text);
 * // the quik
 * ```
 */
export interface SplitOptions extends Omit<MatchOptions, "prepareFor"> {
  /** The most edits in one word, 1 when left out. Parts of one letter get none, and parts of two or three at most one. */
  maxDistance?: number;
}

// The price of one edit, of a letter that no word explains, and of a run of such letters, in the same unit as the price
// of a word, which is the natural logarithm of how rare it is.
const EDIT = 8;
const LETTER = 9;
const RUN = 8;

/**
 * Prepares a list of words, and returns a function that splits a text written without spaces into them, such as
 * "thequickbrownfox" into "the quick brown fox". Typing mistakes are allowed. Spaces already in the text are kept. A part
 * longer than the longest word by more than `maxDistance` is not tried, so where `normalize` makes a text shorter, do
 * that to the text before it is split.
 *
 * The words that are used more often should have larger `counts`. Without them every word is as likely as another, and
 * the fewest edits and then the fewest words win.
 *
 * @param words The words that the text may be made of.
 * @param options How common each word is, the most edits in one word, whether a swap of two letters is one edit, and how
 * to change the words before they are compared.
 * @returns The split.
 * @throws {TypeError} When `words` is not an array of strings, the text is not a string, or `counts` or `maxDistance`
 * is of the wrong type.
 * @throws {RangeError} When `maxDistance` or one of `counts` is below zero or `NaN`, or the sum of `counts` is not finite.
 *
 * @example
 * ```ts
 * import { splitter } from "@johnmorrisdotca/ludishtein";
 *
 * const split = splitter(["the", "quick", "brown", "fox"]);
 * console.log(split("thequikbrownfox").text);
 * // the quick brown fox
 * ```
 */
export function splitter(words: readonly string[], options: SplitOptions = {}): (text: string) => Split {
  checkWords(words, "splitter");
  const { counts, swaps, normalize, maxDistance = 1 } = options;
  const most = wholeFrom(maxDistance, "maxDistance");
  if (counts !== undefined) checkCounts(counts, words);
  const list = words.slice();
  const lookup = matcher(list, { counts, swaps, normalize });
  let longest = 0;
  let all = 0;
  let largest = 0;
  for (let i = 0; i < list.length; i++) {
    longest = Math.max(longest, list[i].length);
    const count = counts === undefined ? 1 : counts[i];
    largest = Math.max(largest, count);
    all += count;
  }
  if (!Number.isFinite(all)) throw new RangeError("splitter needs finite counts");
  // One more than each count, so that a word never used still has a price.
  const total = all + list.length + 1;
  const priceOf = (index: number): number => Math.log(total / ((counts === undefined ? 1 : counts[index]) + 1));
  const least = Math.log(total / (largest + 1));
  // The price of each word, by place, taken now so that later changes to `counts` are not seen.
  const prices = Float64Array.from(list, (_word, index) => priceOf(index));

  // The cheapest cut of a part without spaces, added to `found`.
  function cut(text: string, from: number, to: number, found: SplitWord[]): void {
    const length = to - from;
    // For each end: the price of the cheapest way there, where its last part starts, and that part's word and edits.
    const price = new Float64Array(length + 1).fill(Number.POSITIVE_INFINITY);
    const back = new Int32Array(length + 1);
    const word = new Int32Array(length + 1);
    const edits = new Int32Array(length + 1);
    price[0] = 0;
    // The same for the cheapest way that ends in letters no word explains, and where those letters start.
    const open = new Float64Array(length + 1).fill(Number.POSITIVE_INFINITY);
    const since = new Int32Array(length + 1);
    let before = 0;
    for (let end = 1; end <= length; end++) {
      // Not between the two halves of a character outside Unicode's first plane.
      const last = text.charCodeAt(from + end - 1);
      if (end < length && last >= 0xd800 && last < 0xdc00) continue;
      // One more letter in the run before, or the first of a new run.
      const goesOn = open[before] <= price[before] + RUN;
      open[end] = (goesOn ? open[before] : price[before] + RUN) + LETTER * (end - before);
      since[end] = goesOn ? since[before] : before;
      price[end] = open[end];
      back[end] = since[end];
      word[end] = -1;
      before = end;
      for (let start = end - 1; start >= 0 && end - start <= longest + most; start--) {
        // Even the commonest word would not make this way cheaper.
        if (!(price[start] + least < price[end])) continue;
        const size = end - start;
        const limit = Math.min(
          most,
          size < 2 ? 0 : size < 4 ? 1 : most,
          Math.floor((price[end] - price[start] - least) / EDIT),
        );
        const match = lookup(text.slice(from + start, from + end), limit);
        if (match === undefined) continue;
        const here = price[start] + prices[match.index] + EDIT * match.distance;
        if (here < price[end]) {
          price[end] = here;
          back[end] = start;
          word[end] = match.index;
          edits[end] = match.distance;
        }
      }
    }
    const parts: SplitWord[] = [];
    for (let end = length; end > 0; end = back[end]) {
      const start = from + back[end];
      const index = word[end];
      parts.push({
        word: index === -1 ? text.slice(start, from + end) : list[index],
        index,
        distance: edits[end],
        start,
        end: from + end,
      });
    }
    for (let i = parts.length - 1; i >= 0; i--) found.push(parts[i]);
  }

  return (text) => {
    if (typeof text !== "string") throw new TypeError("the text must be a string");
    const found: SplitWord[] = [];
    for (const { 0: part, index } of text.matchAll(/\S+/g)) cut(text, index, index + part.length, found);
    let distance = 0;
    for (const part of found) distance += part.distance;
    return { text: found.map((part) => part.word).join(" "), distance, words: found };
  };
}
