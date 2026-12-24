import { ones } from "./bits.js";
import { LONGEST, lettersOf, numberOf, read, swapAt, textNumber, units } from "./typed.js";

// Making the index and searching it are in one file, because `slot` is in the innermost loop of both: imported from
// another file it makes a lookup 2% slower.

/**
 * An index for finding every word within `most` edits. A word cut into `most + 1` pieces keeps at least one of them
 * whole however `most` edits fall, so only the words that share a piece need comparing (Li et al., "Pass-Join", 2011).
 * A swap can break two pieces at once, so with swaps it takes `2 * most + 1` of them, or `searchAcrossCuts`. A word
 * with fewer units than that is cut into single ones.
 *
 * Where the cuts are makes no difference to what is found. The pieces are of even size, or where that serves badly,
 * placed so that each tells words apart about as well as the next: order numbers that all begin with INV-2026- are cut
 * in the digits after that.
 *
 * The words with a piece of number `h` are at entries[heads[h]] up to entries[heads[h + 1]], in list order. Two pieces
 * that get the same number only add words to compare.
 */
export interface Pieces {
  most: number;
  parts: number;
  /**
   * For each length, where its pieces start, and its end. Lengths without them are gone through word by word, because
   * they have few words or because too many share a piece.
   */
  cuts: (Int32Array | undefined)[];
  heads: Int32Array;
  entries: Int32Array;
  shift: number;
}

/** A list made ready to search. */
export interface Prepared {
  words: readonly string[];
  /** Which kinds of letter each word has, as `read` gives them. */
  letters: Int32Array;
  /** The kinds that every word has, and those that some word has. */
  every: number;
  some: number;
  /** The words from the shortest to the longest, those of one length in list order: their places in the list. */
  byLength: Int32Array;
  /** The words of length `l` are at byLength[starts[l]] up to byLength[starts[l + 1]]. */
  starts: Int32Array;
  /** How many units those that have pieces all start with. */
  shared: Int32Array;
  longest: number;
  /** The first place of each word, plus one, at the slot that its number gives or the next free one. */
  exact: Int32Array;
  pieces: Pieces[];
}

/** With fewer words of one length than this, going through them is as quick as looking up pieces. */
const FEW = 24;

// Which of the words of one length are looked at to place its cuts: far apart, and at no regular distance, because
// lists are often regular themselves.
const SAMPLE = Float64Array.from({ length: 48 }, (_, i) => ((i + 1) * 0.6180339887498949) % 1);
const seen = new Uint8Array(0x10000);

/**
 * Sets weights[i] to how well the first `i` places of the words of one length tell them apart: the sum of what each
 * place adds, which is nothing where all have the same unit and one more each time half as many pairs do.
 */
function weigh(
  weights: Float64Array,
  words: readonly string[],
  places: Int32Array,
  from: number,
  size: number,
  length: number,
): void {
  const sample = Array.from(SAMPLE, (part) => words[places[from + Math.floor(part * size)]]);
  const pairs = (sample.length * (sample.length - 1)) / 2;
  let sum = 0;
  for (let i = 0; i < length; i++) {
    let same = 0;
    for (const word of sample) same += seen[word.charCodeAt(i)]++;
    for (const word of sample) seen[word.charCodeAt(i)] = 0;
    weights[i] = sum;
    sum += Math.log2((pairs + 0.5) / (same + 0.5));
  }
  weights[length] = sum;
}

/** The share of the words that the pieces of a word pick out, at every place each may have moved to. */
function shareOf(cuts: Int32Array, weights: Float64Array): number {
  const parts = cuts.length - 1;
  let share = 0;
  for (let piece = 0; piece < parts; piece++)
    share += (Math.min(piece, parts - 1 - piece) * 2 + 1) * 2 ** (weights[cuts[piece]] - weights[cuts[piece + 1]]);
  return share;
}

/** The cuts for words of `length` units; undefined when the pieces would pick out as many words as there are. */
function cutsFor(length: number, parts: number, weights: Float64Array): Int32Array | undefined {
  const even = new Int32Array(parts + 1);
  const weighed = new Int32Array(parts + 1);
  for (let piece = 1, at = 0; piece <= parts; piece++) {
    even[piece] = Math.floor((piece * length) / parts);
    const wanted = (weights[length] * piece) / parts;
    at++;
    // On to the place nearest the wanted weight, leaving a unit for each piece to come.
    while (at < length - (parts - piece) && weights[at + 1] - wanted < wanted - weights[at]) at++;
    weighed[piece] = piece === parts ? length : at;
  }
  // Even cuts unless the others are clearly better: the weights are only an estimate.
  const share = shareOf(even, weights);
  const other = shareOf(weighed, weights);
  if (Math.min(share, other) >= 1) return undefined;
  return other < share / 2 ? weighed : even;
}

/** How many units the words at places[from] up to places[to] all start with. */
function sharedStart(words: readonly string[], places: Int32Array, from: number, to: number): number {
  const first = words[places[from]];
  let shared = first.length;
  for (let at = from + 1; at < to && shared > 0; at++) {
    const word = words[places[at]];
    let same = 0;
    while (same < shared && word.charCodeAt(same) === first.charCodeAt(same)) same++;
    shared = same;
  }
  return shared;
}

/** Where a piece goes in the index: 0 up to the size of the table. */
const slot = (number: number, length: number, piece: number, shift: number): number =>
  Math.imul(number + Math.imul(length * 16 + piece, 0x5bd1e995), 0x9e3779b1) >>> shift;

/** Prepares a list, with an index for each `[most, parts]`, and with the table of exact words when `whole` is true. */
export function prepare(
  words: readonly string[],
  indexes: readonly (readonly [most: number, parts: number])[],
  whole: boolean,
): Prepared {
  const total = words.length;
  // Every pass below asks for them, and a look at a word costs more than a look at a number.
  const lengths = new Int32Array(total);
  let longest = 0;
  for (let i = 0; i < total; i++) {
    lengths[i] = words[i].length;
    if (lengths[i] > longest) longest = lengths[i];
  }
  const starts = new Int32Array(longest + 2);
  for (let i = 0; i < total; i++) starts[lengths[i] + 1]++;
  for (let length = 0; length <= longest; length++) starts[length + 1] += starts[length];
  const byLength = new Int32Array(total);
  const next = starts.slice();
  for (let i = 0; i < total; i++) byLength[next[lengths[i]]++] = i;

  const cuts = indexes.map((): (Int32Array | undefined)[] => []);
  const sizes = indexes.map(() => 0);
  const shared = new Int32Array(longest + 1);
  const weights = new Float64Array(Math.min(longest, LONGEST) + 1);
  for (let length = 1; length <= longest && length <= LONGEST; length++) {
    const size = starts[length + 1] - starts[length];
    if (size < FEW) continue;
    shared[length] = sharedStart(words, byLength, starts[length], starts[length + 1]);
    weigh(weights, words, byLength, starts[length], size, length);
    for (let which = 0; which < indexes.length; which++) {
      const parts = Math.min(length, indexes[which][1]);
      cuts[which][length] = cutsFor(length, parts, weights);
      if (cuts[which][length]) sizes[which] += size * parts;
    }
  }
  const pieces = indexes.map(([most, parts], which): Pieces => {
    const bits = Math.max(1, 32 - Math.clz32(sizes[which]));
    return {
      most,
      parts,
      cuts: cuts[which],
      shift: 32 - bits,
      heads: new Int32Array((1 << bits) + 1),
      entries: new Int32Array(sizes[which]),
    };
  });
  const numbers = pieces.map(({ entries }) => new Int32Array(entries.length));

  const letters = new Int32Array(total);
  const slots = whole ? 1 << (33 - Math.clz32(total)) : 1;
  const exact = new Int32Array(slots);
  const filled = pieces.map(() => 0);
  let every = -1;
  let some = 0;
  for (let i = 0; i < total; i++) {
    const word = words[i];
    const length = lengths[i];
    letters[i] = length > LONGEST ? lettersOf(word) : read(word);
    every &= letters[i];
    some |= letters[i];
    if (length > LONGEST) continue;
    if (whole) {
      let at = slot(textNumber, 0, 0, 0) & (slots - 1);
      while (exact[at] !== 0 && words[exact[at] - 1] !== word) at = (at + 1) & (slots - 1);
      if (exact[at] === 0) exact[at] = i + 1;
    }
    for (let which = 0; which < pieces.length; which++) {
      const { heads, shift } = pieces[which];
      const cuts = pieces[which].cuts[length];
      if (cuts === undefined) continue;
      const mine = numbers[which];
      const parts = cuts.length - 1;
      let at = filled[which];
      for (let piece = 0, from = 0; piece < parts; piece++) {
        const to = cuts[piece + 1];
        const number = slot(numberOf(from, to), length, piece, shift);
        mine[at++] = number;
        heads[number]++;
        from = to;
      }
      filled[which] = at;
    }
  }
  for (let which = 0; which < pieces.length; which++) {
    const { heads, entries, cuts } = pieces[which];
    for (let number = 0, sum = 0; number < heads.length; number++) {
      sum += heads[number];
      heads[number] = sum;
    }
    // From the last word back, so that the words of each piece end up in list order and heads[h] at the first.
    const mine = numbers[which];
    let at = mine.length;
    for (let i = total - 1; i >= 0; i--) {
      const parts = (cuts[lengths[i]]?.length ?? 1) - 1;
      for (let piece = 0; piece < parts; piece++) entries[--heads[mine[--at]]] = i;
    }
  }
  return { words, letters, every, some, byLength, starts, shared, longest, exact, pieces };
}

/** The first place in the list of `word`, which has this number unless it is too long to be read, or -1. */
export function placeOf({ words, exact, longest }: Prepared, word: string, number: number): number {
  if (word.length > longest) return -1;
  if (word.length > LONGEST) return words.indexOf(word);
  let at = slot(number, 0, 0, 0) & (exact.length - 1);
  while (exact[at] !== 0 && words[exact[at] - 1] !== word) at = (at + 1) & (exact.length - 1);
  return exact[at] - 1;
}

/** Called with the place of a word that may be near enough. Gives how many places at most are still of interest. */
type Visit = (place: number) => number;

/**
 * Calls `visit` with the place of every word of `length` units that can be within `most` edits of the one read last,
 * which has `n` units and the kinds of letter `mine`. A word can come up more than once. Of places from `end` on, which
 * is what `visit` gave last, none is visited any more.
 */
export function search(
  list: Prepared,
  pieces: Pieces,
  length: number,
  n: number,
  mine: number,
  most: number,
  end: number,
  visit: Visit,
): number {
  const { letters } = list;
  const cuts = pieces.cuts[length];
  // When neither has more units than there are edits, every word is near enough. A text that was too long to be read
  // has no pieces to look up.
  if (cuts === undefined || n > LONGEST || Math.max(n, length) <= most) {
    // The letters of a word are 32 bits, and with that many edits any of them can go.
    // biome-ignore lint/complexity/useMathMinMax: Math.min makes a lookup in a short list 2% slower
    const spare = most > 32 ? 32 : most;
    for (let at = list.starts[length], stop = list.starts[length + 1]; at < stop; at++) {
      const place = list.byLength[at];
      if (place >= end) break;
      if (near(mine, letters[place], spare)) end = visit(place);
    }
    return end;
  }
  const { heads, entries, shift } = pieces;
  const parts = cuts.length - 1;
  const edits = pieces.most;
  const longer = n - length;
  // Where in the typed word a piece can be. With one piece more than there are edits (the paper's multi-match-aware
  // selection): let f(p) be the edits before piece p, minus p. It starts at 0, ends below 0 and falls by at most 1 a
  // step, so at the last p with f(p) >= 0 that piece is whole, with exactly p edits before it and at most `edits - p`
  // after. With more pieces (position-aware selection): what is added before a piece and after it comes to `longer`, in
  // `edits` edits at the very most. That does for single units and swaps as well: the two units of a swap move one each
  // way, and from two edits on, one of them is within that.
  const exact = length >= pieces.parts && parts === edits + 1;
  const back = Math.ceil((longer - edits) / 2);
  const forth = Math.floor((longer + edits) / 2);
  const shared = list.shared[length];
  for (let piece = 0; piece < parts; piece++) {
    const start = cuts[piece];
    const size = cuts[piece + 1] - start;
    const low = Math.max(0, start + (exact ? Math.max(-piece, longer - (edits - piece)) : back));
    const high = Math.min(n - size, start + (exact ? Math.min(piece, longer + (edits - piece)) : forth));
    for (let from = low; from <= high; from++) {
      const number = slot(numberOf(from, from + size), length, piece, shift);
      let entry = heads[number];
      const stop = heads[number + 1];
      // Many words, and all of this length start alike: when the typed word starts too differently, none of them is of
      // use. Words of another length can have the same slot, so the start is that of the first word of this length, not
      // of the first one here.
      if (
        exact &&
        shared > 0 &&
        stop - entry > FEW &&
        !startsLike(0, list.words[list.byLength[list.starts[length]]], 0, Math.min(shared, start), piece)
      )
        continue;
      for (; entry < stop; entry++) {
        const place = entries[entry];
        if (place >= end) break;
        if (near(mine, letters[place], most)) end = visit(place);
      }
    }
  }
  return end;
}

// Whether the word read last, from `i` on, can start like `word` from `j` up to `stop` in `most` edits or fewer, swaps
// included.
function startsLike(i: number, word: string, j: number, stop: number, most: number): boolean {
  while (j < stop && units[i] === word.charCodeAt(j)) {
    i++;
    j++;
  }
  if (j >= stop) return true;
  if (most === 0) return false;
  return (
    startsLike(i + 1, word, j + 1, stop, most - 1) ||
    startsLike(i + 1, word, j, stop, most - 1) ||
    startsLike(i, word, j + 1, stop, most - 1) ||
    (units[i] === word.charCodeAt(j + 1) &&
      units[i + 1] === word.charCodeAt(j) &&
      startsLike(i + 2, word, j + 2, stop, most - 1))
  );
}

/**
 * As `search` in the index for `edits`, for the words it misses when a swap counts as one edit and a word is cut into
 * only one piece more than there are edits. A swap across the cut between two pieces breaks both of them. Undone in the
 * word that was read, it leaves one edit fewer to find, for the index before this one. The list has them all, from one
 * edit on.
 */
export function searchAcrossCuts(
  list: Prepared,
  edits: number,
  length: number,
  n: number,
  mine: number,
  most: number,
  end: number,
  visit: Visit,
): number {
  const cuts = list.pieces[edits - 1].cuts[length];
  const longer = n - length;
  const spare = edits - 1 - Math.abs(longer);
  if (cuts === undefined || spare < 0 || n > LONGEST || length <= edits || Math.max(n, length) <= most) return end;
  const fewer = list.pieces[Math.max(edits - 2, 0)];
  // What is added before the swap moves it on, and what is added after it has to come to `longer` together with that.
  const back = Math.min(0, longer) - (spare >> 1);
  const forth = Math.max(0, longer) + (spare >> 1);
  for (let piece = 1; piece <= edits; piece++) {
    for (
      let place = Math.max(1, cuts[piece] + back), last = Math.min(n - 1, cuts[piece] + forth);
      place <= last;
      place++
    ) {
      if (units[place - 1] === units[place]) continue;
      swapAt(place, n);
      end = search(list, fewer, length, n, mine, most, end, visit);
      if (edits > 1) end = searchAcrossCuts(list, edits - 1, length, n, mine, most, end, visit);
      swapAt(place, n);
    }
  }
  return end;
}

// Whether two words with these kinds of letter can be within `most` edits.
const near = (mine: number, theirs: number, most: number): boolean => reachable(mine & ~theirs, theirs & ~mine, most);

/** So many edits at the least from a word with the kinds of letter `mine` to any word of the list. */
export const needed = ({ every, some }: Prepared, mine: number): number =>
  Math.max(ones(mine & ~some), ones(every & ~mine));

// Whether so many kinds of letter can go and come in `most` edits: each takes away one kind at most, and brings in one
// at most.
function reachable(gone: number, come: number, most: number): boolean {
  for (let edits = most; edits > 0; edits--) {
    gone &= gone - 1;
    come &= come - 1;
  }
  return (gone | come) === 0;
}
