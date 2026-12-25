import { ones } from "./bits.js";
import { checkWords, countFrom, keyFrom, wholeFrom } from "./checks.js";
import { checkCounts } from "./counts.js";
import { atMost } from "./distance.js";
import { needed, placeOf, prepare, search, searchAcrossCuts } from "./pieces.js";
import {
  hold,
  LONGEST,
  letGo,
  letGoOfAll,
  lettersOf,
  oneEdit,
  passStart,
  read,
  sumOf,
  textNumber,
  within,
  withinAfter,
  withinSwaps,
} from "./typed.js";

/** A word that was found.
 *
 * @example
 * ```ts
 * import { closest, type Match } from "@johnmorrisdotca/ludishtein";
 *
 * const found: Match | undefined = closest("comit", ["add", "commit", "push"]);
 * console.log(found);
 * // { word: 'commit', index: 1, distance: 1 }
 * ```
 */
export interface Match {
  /** The word, as it is in the list. */
  word: string;
  /** Its place in the list. */
  index: number;
  /** How many edits away it is. 0 is an exact match. */
  distance: number;
}

/** How words are compared.
 *
 * @example
 * ```ts
 * import { closest, fold, type MatchOptions } from "@johnmorrisdotca/ludishtein";
 *
 * const forgiving: MatchOptions = { swaps: true, normalize: fold };
 * console.log(closest("QUEBCE", ["Montréal", "Québec"], 1, forgiving));
 * // { word: 'Québec', index: 1, distance: 1 }
 * ```
 */
export interface MatchOptions {
  /** Count two neighbouring letters that changed places as one edit. Without it they are two. */
  swaps?: boolean;
  /**
   * Changes every text before it is compared, in the list and in the query, such as `fold` or `sortWords`. The answer
   * still has the word as it is in the list.
   */
  normalize?: (text: string) => string;
  /**
   * For `matcher`: up to how many edits the list is prepared for at once, 2 when left out and 5 at the most. Give 3 or
   * more when the first lookups that go that far must be as quick as the later ones. The answers are the same. With
   * `swaps` the most is 2, or 3 for 4,000 words or more. `closest` and `nearDuplicates` have no use for it.
   */
  prepareFor?: number;
  /**
   * How often each word is used: one number of 0 or more for each word of the list, larger for a commoner one. Of words
   * equally close, the commonest comes first, then the first in the list. The distance still decides first.
   * `nearDuplicates` has no use for it.
   */
  counts?: readonly number[];
}

/** What `matcher` returns. Call it to get the word closest to the query, or `undefined` when none is close enough.
 *
 * @example
 * ```ts
 * import { matcher, type Matcher } from "@johnmorrisdotca/ludishtein";
 *
 * const didYouMean: Matcher = matcher(["add", "commit", "comment", "push"]);
 * console.log(didYouMean("commt")?.word);
 * // commit
 * console.log(didYouMean.search("commt", 2).map(({ word }) => word));
 * // [ 'commit', 'comment' ]
 * ```
 */
export interface Matcher {
  /** The closest word within `maxDistance` edits, or at any distance when that is left out. */
  (query: string, maxDistance?: number): Match | undefined;
  /**
   * The closest `count` words, closest first and then in list order. For every word within a distance, give `Infinity`
   * as the count.
   */
  search(query: string, count: number, maxDistance?: number): Match[];
}

/** The limit when none is given. */
export const ANY = Number.POSITIVE_INFINITY;

// `matcher` starts with an index for one edit and one for two. The next is made when this many lookups have needed it:
// before that, going through the list costs less than making it.
const ENOUGH = 32;
// And no index for more edits than this: the pieces get smaller each time, and more words share them.
const DEEPEST = 5;
/**
 * With swaps there is so much more to look up that an index for three edits pays only for a list of this many words.
 */
export const MANY = 4000;

/** The limit as a whole number no larger than any distance could be, so that a huge limit costs no more than none. */
export const limitFrom = (maxDistance: number, n: number, longest: number): number =>
  Math.min(wholeFrom(maxDistance, "maxDistance"), Math.max(n, longest));

/** The length of the longest of some words. */
export function longestOf(words: readonly string[]): number {
  let longest = 0;
  for (let i = 0; i < words.length; i++) if (words[i].length > longest) longest = words[i].length;
  return longest;
}

// The word of the lookup going on. Between `begin` and `end` nothing throws but a stack overflow: everything is checked
// before.
let typedWord = "";
let typedLetters = 0;
let swapping = false;
let held = false;
// The length of the words whose shared start the typed word was compared with last, or -1.
let passed = -1;
// A shared start shorter than this is compared again with every word, which costs less than keeping count of it.
const LONG_START = 8;

/**
 * The kinds of letter it has, as `read` gives them. A function, because with the variable itself exported
 * `nearDuplicates` takes 5% longer.
 */
export const lettersTyped = (): number => typedLetters;

/** Makes a word the one that `editsTo` compares others with. */
export function begin(typed: string, swaps: boolean): void {
  // A stack overflow that the caller caught broke off the lookup before this one.
  if (held) letGoOfAll();
  held = false;
  passed = -1;
  typedWord = typed;
  typedLetters = typed.length <= LONGEST ? read(typed) : lettersOf(typed);
  swapping = swaps;
  // Without swaps it is held once there is a word to compare it with. With them, what was read changes for a while
  // during the search.
  if (swaps) take();
}

function take(): void {
  if (typedWord.length === 0 || typedWord.length > 32) return;
  held = true;
  hold(typedWord.length);
}

/** Lets it go. */
export function end(): void {
  if (held) letGo(typedWord.length);
  held = false;
  typedWord = "";
}

/** The typed word's distance to a word, or anything above `limit` when it is above it. */
export function editsTo(word: string, limit: number): number {
  const n = typedWord.length;
  if (swapping) return held ? withinSwaps(word, n, limit) : atMost(typedWord, word, limit, true);
  if (limit === 1 && n <= LONGEST) return oneEdit(word, n);
  if (!held) take();
  return held ? within(word, n, limit) : atMost(typedWord, word, limit, false);
}

// As `editsTo`, for a word of a list in which all words of its length start with the same `shared` units, as order
// numbers do. That start is compared once for the typed word, and each word from there on.
function editsAfter(word: string, limit: number, shared: number): number {
  const n = typedWord.length;
  if (shared < LONG_START || swapping || limit === 1) return editsTo(word, limit);
  if (!held) take();
  if (!held) return atMost(typedWord, word, limit, false);
  if (passed !== word.length) {
    passStart(word, n, shared);
    passed = word.length;
  }
  return withinAfter(word, n, limit);
}

/**
 * Prepares a list of words, and returns a function that finds the one closest to a query.
 *
 * Use it when the same list is asked more than a few times. For a single question, use `closest`.
 *
 * The list is prepared for one and for two edits. When 32 lookups have had to look further than two, the next one
 * prepares it for three as well, and in the same way later for four and for five. That one lookup takes longer: about a
 * tenth of a second for 500,000 words, a few milliseconds for 20,000. With `swaps` it stops at three, and only does
 * that for 4,000 words or more. `prepareFor` has all of it done at once.
 *
 * @param words The words to choose from. The list is copied, so later changes to it are not seen.
 * @param options Whether a swap of two letters is one edit, how to change the words before they are compared, how
 * many edits to prepare for, and how common each word is.
 * @returns The lookup. Of two words equally close, it gives the commoner one where `counts` is given, and otherwise the
 * first in the list.
 * @throws {TypeError} When `words` is not an array of strings, the query is not a string, or `maxDistance`, `count`,
 * `prepareFor` or `counts` is of the wrong type.
 * @throws {RangeError} When `maxDistance`, `prepareFor` or one of `counts` is below zero or `NaN`, or `count` is below 1.
 *
 * @example
 * ```ts
 * import { matcher } from "@johnmorrisdotca/ludishtein";
 *
 * const didYouMean = matcher(["add", "commit", "push", "pull"]);
 * console.log(didYouMean("comit"));
 * // { word: 'commit', index: 1, distance: 1 }
 * console.log(didYouMean("xyzzy", 2));
 * // undefined
 * ```
 */
export function matcher(
  words: readonly string[],
  { swaps = false, normalize, prepareFor = 2, counts }: MatchOptions = {},
): Matcher {
  checkWords(words, "matcher");
  if (counts !== undefined) return byCounts(words, counts, { swaps, normalize, prepareFor });
  const originals = words.slice();
  const keys = normalize === undefined ? originals : originals.map((word) => keyFrom(word, "a word", normalize));
  const total = keys.length;
  // The most edits there will be an index for.
  const deepest = !swaps ? DEEPEST : total < MANY ? 2 : 3;
  const indexes: [number, number][] = [
    [1, 2],
    [2, 3],
  ];
  for (let edits = 3, last = Math.min(wholeFrom(prepareFor, "prepareFor"), deepest); edits <= last; edits++)
    indexes.push([edits, edits + 1]);
  const list = prepare(keys, indexes, true);

  // Whether the words of some length all start alike for long enough, as order numbers do.
  // A length with one word does too, so most lists with long words come this way: measured, it costs them nothing.
  const starts = list.shared.some((shared) => shared >= LONG_START);

  // How many lookups have needed the next index.
  let missed = 0;

  // Not to be called during a lookup: reading the words of the list overwrites the typed one.
  function deepen(): void {
    missed = 0;
    const edits = list.pieces.length + 1;
    list.pieces.push(...prepare(keys, [[edits, edits + 1]], false).pieces);
  }

  // The first word found, and the most edits it may take. No word is closer, or an earlier search would have found it.
  let best = total;
  let limit = 0;
  // How many words it was compared with so far.
  let met = 0;
  const first = (place: number) => {
    met++;
    const key = keys[place];
    if ((starts ? editsAfter(key, limit, list.shared[key.length]) : editsTo(key, limit)) <= limit) best = place;
    return best;
  };

  function lookup(query: string, maxDistance = ANY): Match | undefined {
    const key = keyFrom(query, "the query", normalize);
    const n = key.length;
    const most = limitFrom(maxDistance, n, list.longest);
    // For an exact match the query is not needed letter by letter.
    if (most > 0) {
      if (missed === ENOUGH) deepen();
      begin(key, swaps);
    }
    limit = 0;
    best = placeOf(list, key, most > 0 ? textNumber : sumOf(key));
    if (best === -1 && most > 0) {
      met = 0;
      best = total;
      // Everything within one edit, then within two, and so on. Where there is no index, every word. Also when that is
      // what it may come to in the end, and many words shared a piece already: with one edit more, there will be more
      // of them.
      const last = list.pieces.length;
      for (
        let edits = Math.min(Math.max(1, needed(list, typedLetters)), last + 1);
        edits <= most && best === total;
        edits++
      ) {
        if (edits > last || (most > last && met > total >> 3)) {
          if (edits > last && edits <= deepest) missed++;
          limit = most;
          farther(n, closer);
          break;
        }
        limit = edits;
        for (let length = Math.max(0, n - limit); length <= Math.min(list.longest, n + limit); length++) {
          search(list, list.pieces[edits - 1], length, n, typedLetters, limit, best, first);
          if (swaps) searchAcrossCuts(list, edits, length, n, typedLetters, limit, best, first);
        }
      }
    }
    end();
    return best === -1 || best === total ? undefined : { word: originals[best], index: best, distance: limit };
  }

  function closer(place: number): void {
    const key = keys[place];
    const edits = starts ? editsAfter(key, limit, list.shared[key.length]) : editsTo(key, limit);
    if (edits < limit || (edits === limit && place < best)) {
      best = place;
      limit = edits;
    }
  }

  // Goes through the list and calls `visit` with every word that may be within `limit` edits. Lengths nearest the typed
  // word's come first, so that a close word lowers the limit early.
  function farther(n: number, visit: (place: number) => void): void {
    const { letters, byLength, starts, longest } = list;
    for (let gap = 0; gap <= limit; gap++) {
      for (let length = n - gap; length <= n + gap; length += gap === 0 ? 1 : gap * 2) {
        if (length < 0 || length > longest) continue;
        for (let at = starts[length], stop = starts[length + 1]; at < stop; at++) {
          const place = byLength[at];
          const theirs = letters[place];
          if (ones(typedLetters & ~theirs) <= limit && ones(theirs & ~typedLetters) <= limit) visit(place);
        }
      }
    }
  }

  function closestFew(query: string, count: number, maxDistance = ANY): Match[] {
    const key = keyFrom(query, "the query", normalize);
    const n = key.length;
    const most = limitFrom(maxDistance, n, list.longest);
    const wanted = countFrom(count);

    // The words found, each with its distance, and how many there are at each distance.
    const found = new Map<number, number>();
    const tally: number[] = [];
    let inside = 0;
    const take = (place: number) => {
      const key = keys[place];
      const edits = starts ? editsAfter(key, limit, list.shared[key.length]) : editsTo(key, limit);
      if (edits > limit || found.has(place)) return total;
      found.set(place, edits);
      tally[edits] = (tally[edits] ?? 0) + 1;
      inside++;
      return total;
    };
    if (missed === ENOUGH) deepen();
    begin(key, swaps);
    let searched = -1;
    // When all are wanted, there is no need to begin with the closest.
    for (
      let edits = wanted < total ? 1 : Math.max(most, 1);
      edits <= most && edits <= list.pieces.length && found.size < wanted;
      edits++
    ) {
      const pieces = list.pieces[edits - 1];
      limit = edits;
      for (let length = Math.max(0, n - limit), last = Math.min(list.longest, n + limit); length <= last; length++) {
        search(list, pieces, length, n, typedLetters, limit, total, take);
        if (swaps) searchAcrossCuts(list, edits, length, n, typedLetters, limit, total, take);
      }
      searched = edits;
    }
    if (found.size < wanted && most > searched) {
      if (list.pieces.length < deepest && (wanted < total || most <= deepest)) missed++;
      limit = most;
      farther(n, (place) => {
        take(place);
        // Once enough words are closer than the limit, words at the limit cannot be among those wanted.
        while (limit > 0 && inside - (tally[limit] ?? 0) >= wanted) inside -= tally[limit--] ?? 0;
      });
    }
    end();
    // Closest first, then in list order. As one number each they are quicker to sort than as matches.
    const order = new Float64Array(found.size);
    let at = 0;
    found.forEach((edits, place) => {
      order[at++] = edits * total + place;
    });
    order.sort();
    const matches: Match[] = [];
    for (let i = 0; i < order.length && i < wanted; i++) {
      const distance = Math.floor(order[i] / total);
      const index = order[i] - distance * total;
      matches.push({ word: originals[index], index, distance });
    }
    return matches;
  }

  return Object.assign(lookup, { search: closestFew });
}

// The same lookup over the list put in order of count, where the first of equally close words is the commonest. The
// places are turned back in what is returned.
function byCounts(words: readonly string[], counts: readonly number[], options: MatchOptions): Matcher {
  checkCounts(counts, words);
  // Not by subtraction: Infinity less Infinity is not a number. The sort keeps the order of equal counts.
  const places = Array.from(words.keys()).sort((one, other) =>
    counts[one] === counts[other] ? 0 : counts[one] < counts[other] ? 1 : -1,
  );
  const lookup = matcher(
    places.map((place) => words[place]),
    options,
  );
  const back = (match: Match): Match => {
    match.index = places[match.index];
    return match;
  };
  return Object.assign(
    (query: string, maxDistance?: number) => {
      const match = lookup(query, maxDistance);
      return match && back(match);
    },
    {
      search: (query: string, count: number, maxDistance?: number) =>
        lookup.search(query, count, maxDistance).map(back),
    },
  );
}
