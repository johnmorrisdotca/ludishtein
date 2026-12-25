import { commonMost, LEVELS, lettersInto, type Sizes, SLACK, sharedWordsBound } from "./bounds.js";
import { type Choices, choicesOf, distinctWords } from "./choices.js";
import { percent } from "./partial.js";
import { LANE, rankLanes, type Together } from "./rank-lanes.js";
import type { Scorer } from "./score.js";
import { Held, type Known } from "./scorers.js";

interface Found {
  index: number;
  score: number;
}

// Up to this many best words, each one is put in its place as it comes. More of them are sorted now and then.
const FEW = 32;

/** The best words so far. */
export class Best {
  private found: Found[] = [];
  private most: number;

  /** `needed` is the score a word must have to be among the `wanted` best. */
  constructor(
    readonly wanted: number,
    public needed: number,
  ) {
    this.most = wanted;
  }

  take(index: number, score: number): void {
    if (!(score >= this.needed)) return;
    const { found, wanted } = this;
    if (wanted > FEW) {
      found.push({ index, score });
      if (found.length >= this.most) this.sort();
      return;
    }
    let place = found.length;
    while (
      place > 0 &&
      (found[place - 1].score < score || (found[place - 1].score === score && found[place - 1].index > index))
    )
      place--;
    if (place >= wanted) return;
    found.splice(place, 0, { index, score });
    if (found.length > wanted) found.pop();
    if (found.length === wanted) this.needed = found[wanted - 1].score;
  }

  /** The highest score first, and words with the same score in list order. */
  sorted(): Found[] {
    if (this.wanted > FEW) this.sort();
    return this.found;
  }

  private sort(): void {
    this.found.sort((one, other) => other.score - one.score || one.index - other.index);
    if (this.found.length < this.wanted) return;
    this.found.length = this.wanted;
    this.needed = this.found[this.wanted - 1].score;
    this.most = this.wanted * 2;
  }
}

/** Words made ready to be looked through together. */
export interface Part {
  choices: Choices;
  /** The place in the whole list of its first word. */
  from: number;
  common: Int32Array;
  shared: Int32Array;
  /** How often the lanes were wanted for it. */
  asked: number;
  /** Its words ready for the lanes, or null where they cannot be, and what the lanes gave for each. */
  together: Together | null | undefined;
  found: Int32Array | undefined;
}

export function partOf(texts: readonly string[], from: number, known?: Known): Part {
  const total = texts.length;
  return {
    choices: choicesOf(texts, known?.byWords === true),
    from,
    common: new Int32Array(total),
    shared: new Int32Array(known?.sharing ? total : 0),
    asked: 0,
    // Set here too, so that every part has one shape, whether its lanes were ever made or not.
    together: undefined,
    found: undefined,
  };
}

// `similarity` and `ratio` can also score every word of a part at once, in the lanes of WebAssembly. That is much faster
// where few words can be left out, and much slower where nearly all of them can. So it is done for short words in a part
// of no more than `SMALL`, and where several words are wanted with no minimum, unless the typed text is so much shorter
// than the words that their lengths rule them out. One word of a long list, or one that has to reach a minimum, is
// looked for word by word.
// A part of fewer words than this has no use for the lanes.
const MANY = 64;
// The lanes are made ready the time they are wanted this often, so that a list that is asked a few times never is.
const AFTER = 32;
// Words up to this long are short, when three in four of a part are.
const SHORT = 32;

// In a part of up to this many words, comparing each one takes less time than finding out which need no look.
const SMALL = 1000;

const typedLetters = new Int32Array(LEVELS);
const heldText = new Held();
const heldWords = new Held();

/** Puts the words of `parts` that score highest into `best`, with as few of them scored as can be. */
export function search(parts: readonly Part[], typed: string, score: Scorer, known: Known, best: Best): void {
  const { byTexts, byWords } = known;
  const n = typed.length;
  const typedList = byWords ? distinctWords(typed) : { words: [], repeats: false };
  const typedInOrder = byWords ? typedList.words.join(" ") : typed;
  // The longest common subsequence takes much less time than most scores, and either gives the score or says that it is
  // too low.
  const held = (byTexts || byWords) === true && n <= 32 && typedInOrder.length > 0 && !typedList.repeats;
  if (held && byTexts) heldText.hold(typed);
  if (held && byWords) heldWords.hold(typedInOrder);
  const small = held && !byWords;
  if (!small || parts[0]?.common.length > SMALL) lettersInto(typed, typedLetters, 0);
  const kernel = n > 0 && n <= LANE ? known.lanes : undefined;
  // Several words and no minimum, which no score is below 0: asked before any part raises what is needed.
  const open = best.wanted > 1 && best.needed <= 0;
  for (const part of parts) {
    const words = part.common.length;
    if (kernel !== undefined && words >= MANY) {
      // The length that three words in four are no longer than.
      const usual = part.choices.keys[(words * 3) >> 2].length;
      if (((usual <= SHORT && words <= SMALL) || (open && n * 4 >= usual)) && ready(part)) {
        searchTogether(part, typed, score, kernel, best);
        continue;
      }
    }
    if (small && words <= SMALL) searchSmall(part, typed, score, known, best);
    else searchPart(part, typed, typedList.words, typedInOrder, held, score, known, best);
  }
  if (held && byTexts) heldText.letGo();
  if (held && byWords) heldWords.letGo();
}

function ready(part: Part): boolean {
  if (part.together === undefined) {
    if (++part.asked < AFTER) return false;
    part.together = rankLanes(part.choices.keys);
    if (part.together) part.found = new Int32Array(part.choices.keys.length);
  }
  return part.together !== null;
}

// The answers are those of the scorer: what it divides is what the lanes work out.
function searchTogether(part: Part, typed: string, score: Scorer, kernel: "edits" | "lcs", best: Best): void {
  const { keys, order } = part.choices;
  const found = part.found as Int32Array;
  const { from } = part;
  const n = typed.length;
  (part.together as Together)(typed, kernel, found);
  for (let at = 0; at < keys.length; at++) {
    const length = keys[at].length;
    // Empty words and those too long for a lane are scored one by one.
    const value =
      length === 0 || length > LANE
        ? score(typed, keys[at])
        : kernel === "lcs"
          ? percent(found[at], n + length)
          : 1 - found[at] / Math.max(n, length);
    best.take(from + order[at], value);
  }
}

// Every word, one after the other, for scores that go by the texts as they are.
function searchSmall({ choices, from }: Part, typed: string, score: Scorer, { bound, quick }: Known, best: Best): void {
  const { keys, order } = choices;
  const n = typed.length;
  const sizes: Sizes = { typed: n, typedWords: n, length: 0, lengthWords: 0 };
  for (let at = 0; at < keys.length; at++) {
    const key = keys[at];
    const common = heldText.common(key);
    if (quick !== undefined) best.take(from + order[at], quick(percent(common, n + key.length), 0));
    else {
      sizes.length = key.length;
      sizes.lengthWords = key.length;
      if (bound(common, sizes) + SLACK >= best.needed) best.take(from + order[at], score(typed, key));
    }
  }
}

function searchPart(
  part: Part,
  typed: string,
  typedWords: readonly string[],
  typedInOrder: string,
  held: boolean,
  score: Scorer,
  known: Known,
  best: Best,
): void {
  const { bound, byTexts, byWords, sharing, quick, quickFor } = known;
  const { choices, from, common, shared } = part;
  const { keys, order, starts, longest, letters, inOrder, repeats, shortest, holders } = choices;
  const n = typed.length;
  const sizes: Sizes = { typed: n, typedWords: typedInOrder.length, length: 0, lengthWords: 0 };
  commonMost(typedLetters, letters, keys.length, common);

  // The words that share one with the typed text, those that can score highest first.
  if (sharing) {
    const places: number[] = [];
    for (const word of typedWords) {
      for (const at of holders.get(word) ?? []) {
        if (shared[at] === 0) places.push(at);
        shared[at] += word.length + 1;
      }
    }
    const most = places.map((at) => {
      const both = shared[at] - 1;
      shared[at] = 0;
      sizes.length = keys[at].length;
      sizes.lengthWords = inOrder[at].length;
      const set = sharedWordsBound(
        both,
        Math.max(0, sizes.typedWords - both - 1),
        Math.max(0, sizes.lengthWords - both - 1),
        Math.max(0, common[at] - both - 1),
      );
      const highest = sharing(set, bound(common[at], sizes), sizes);
      common[at] = -1;
      return highest;
    });
    const sorted = places.map((_, i) => i).sort((one, other) => most[other] - most[one]);
    for (const i of sorted) {
      if (most[i] + SLACK < best.needed) break;
      best.take(from + order[places[i]], score(typed, keys[places[i]]));
    }
  }

  const look = (at: number) => {
    const key = keys[at];
    if (held && !(byWords && (repeats[at] === 1 || inOrder[at] === ""))) {
      const inTexts = byTexts ? heldText.common(key) : 0;
      const inWords = byWords ? heldWords.common(inOrder[at]) : 0;
      if (quick !== undefined && quickFor?.(n, key.length) !== false) {
        return best.take(
          from + order[at],
          quick(percent(inTexts, n + key.length), percent(inWords, typedInOrder.length + inOrder[at].length)),
        );
      }
      if (bound(Math.max(inTexts, inWords), sizes) + SLACK < best.needed) return;
    }
    best.take(from + order[at], score(typed, key));
  };

  // For each length the most letters in common that any word of it has, and the highest score that allows.
  const lengths: { length: number; highest: number; most: number }[] = [];
  for (let length = 0; length <= longest; length++) {
    let most = -1;
    for (let at = starts[length], stop = starts[length + 1]; at < stop; at++) if (common[at] > most) most = common[at];
    if (most === -1) continue;
    sizes.length = length;
    sizes.lengthWords = shortest[length];
    lengths.push({ length, most, highest: bound(most, sizes) });
  }
  lengths.sort((one, other) => other.highest - one.highest);
  for (const { length, most, highest } of lengths) {
    if (highest + SLACK < best.needed) break;
    sizes.length = length;
    sizes.lengthWords = shortest[length];
    const stop = starts[length + 1];
    // First the words with the most letters in common, which raise the score needed, and then the others.
    for (let at = starts[length]; at < stop; at++) if (common[at] === most) look(at);
    let least = most;
    while (least > 0 && bound(least - 1, sizes) + SLACK >= best.needed) least--;
    for (let at = starts[length]; at < stop && least < most; at++) {
      if (common[at] < least || common[at] === most) continue;
      look(at);
      while (least < most && bound(least, sizes) + SLACK < best.needed) least++;
    }
  }
}
