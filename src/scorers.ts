import { ones } from "./bits.js";
import {
  type Bound,
  jaroBound,
  partBound,
  partWordsBound,
  ratioBound,
  type Sizes,
  similarityBound,
  weightedBound,
  winklerBound,
  wordsBound,
} from "./bounds.js";
import { similarity } from "./distance.js";
import { jaro, jaroWinkler } from "./jaro.js";
import {
  partialRatio,
  partialTokenRatio,
  partialTokenSetRatio,
  partialTokenSortRatio,
  quickRatio,
  ratio,
  tokenRatio,
  tokenSetRatio,
  tokenSortRatio,
  weightedRatio,
} from "./ratios.js";

/** What `ranker` knows of a scorer beforehand. */
export interface Known {
  bound: Bound;
  /**
   * The highest score of two texts that share a word, from the highest `tokenSetRatio` they can have and their `bound`.
   */
  sharing?: (set: number, bound: number, sizes: Sizes) => number;
  /** Whether a text scores 100 with itself and with no other. */
  onlyItself?: boolean;
  /** Whether it goes by the words of a text, whatever their order. */
  byWords?: boolean;
  /** Whether it goes by the longest common subsequence of the texts as they are. */
  byTexts?: boolean;
  /**
   * The score of two texts that share no word and have none twice, from the `ratio` of the texts and that of their
   * words in order.
   */
  quick?: (plain: number, words: number) => number;
  /** Whether `quick` holds for texts of these lengths. Always, when left out. */
  quickFor?: (n: number, m: number) => boolean;
  /**
   * What the lanes of WebAssembly work out for it, where many words are scored at once: the distance for `similarity`,
   * and the longest common subsequence for `ratio`.
   */
  lanes?: "edits" | "lcs";
}

// Whether `weightedRatio` compares two texts as a whole, and not a part of the longer one.
const alike = (n: number, m: number): boolean => Math.max(n, m) < Math.min(n, m) * 1.5;

const inWords = { byWords: true, quick: (_: number, words: number) => words };

export const KNOWN = new Map<unknown, Known>([
  [ratio, { bound: ratioBound, byTexts: true, onlyItself: true, quick: (plain) => plain, lanes: "lcs" }],
  [quickRatio, { bound: ratioBound, byTexts: true, onlyItself: true, quick: (plain) => plain, lanes: "lcs" }],
  [tokenSortRatio, { bound: wordsBound, ...inWords }],
  [tokenSetRatio, { bound: wordsBound, sharing: (set) => set, ...inWords }],
  [tokenRatio, { bound: wordsBound, sharing: (set, bound) => Math.max(set, bound), ...inWords }],
  [partialRatio, { bound: partBound, byTexts: true }],
  [partialTokenSortRatio, { bound: partWordsBound, byWords: true }],
  [partialTokenSetRatio, { bound: partWordsBound, byWords: true, sharing: () => 100 }],
  [partialTokenRatio, { bound: partWordsBound, byWords: true, sharing: () => 100 }],
  [
    weightedRatio,
    {
      bound: weightedBound,
      byTexts: true,
      byWords: true,
      onlyItself: true,
      quick: (plain, words) => Math.max(plain, words * 0.95),
      quickFor: alike,
      sharing: (set, bound, { typed, length }) =>
        Math.max(
          bound,
          alike(typed, length) ? set * 0.95 : Math.max(typed, length) <= Math.min(typed, length) * 8 ? 85.5 : 57,
        ),
    },
  ],
  [similarity, { bound: similarityBound, byTexts: true, lanes: "edits" }],
  [jaro, { bound: jaroBound }],
  [jaroWinkler, { bound: winklerBound }],
]);

/** A text of 1 to 32 units held ready to be compared with many, until it is let go or another is held. */
export class Held {
  private readonly places = new Int32Array(0x10000);
  private text = "";

  hold(text: string): void {
    this.letGo();
    this.text = text;
    for (let i = 0; i < text.length; i++) this.places[text.charCodeAt(i)] |= 1 << i;
  }

  letGo(): void {
    for (let i = 0; i < this.text.length; i++) this.places[this.text.charCodeAt(i)] = 0;
    this.text = "";
  }

  /** The length of the longest common subsequence of the held text and another. */
  common(other: string): number {
    const { places } = this;
    let rest = -1;
    for (let j = 0; j < other.length; j++) {
      const same = places[other.charCodeAt(j)] & rest;
      rest = (rest + same) | (rest - same);
    }
    return ones(~rest);
  }
}
