import { type GapScoring, gotoh, needlemanWunsch, type Scoring, smithWaterman } from "./alignment.js";
import { lettersShared, ratcliffObershelp } from "./blocks.js";
import { checkTexts } from "./checks.js";
import { damerauDistance } from "./damerau.js";
import { osaDistance, similarity } from "./distance.js";
import { commonPrefixLength, commonSuffixLength, lengthSimilarity } from "./ends.js";
import { hammingDistance } from "./hamming.js";
import { jaro, jaroWinkler } from "./jaro.js";
import { indelDistance, lcsLength } from "./lcs.js";
import { mongeElkan, type WordOptions } from "./monge-elkan.js";
import { ratingOf } from "./names.js";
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
import { bagDistance, cosine, dice, type GramOptions, jaccard, overlap, tversky } from "./sets.js";
import { sift4 } from "./sift.js";

/** The choices of every measure in one place. Each measure takes the ones it knows.
 *
 * @example
 * ```ts
 * import { compare, type CompareOptions } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * const pairs: CompareOptions = { size: 2 };
 * console.log(compare("night", "nacht", "dice", pairs));
 * // 0.25
 * ```
 */
export interface CompareOptions extends Scoring, GapScoring, GramOptions, WordOptions {
  /** For `tversky`. */
  alpha?: number;
  /** For `tversky`. */
  beta?: number;
  /** For `sift4`. */
  maxOffset?: number;
  /** For `jaroWinkler`. */
  prefixWeight?: number;
}

type Likeness = (first: string, second: string, options?: CompareOptions) => number;

// Texts that are both empty are the same.
const share = (part: number, whole: number): number => (whole === 0 ? 1 : part / whole);
const longer = (first: string, second: string): number => Math.max(first.length, second.length);
// No alignment can score more than a match for each letter of the longer text, but the rounding of many small costs
// can. One with many gaps can score below 0.
const aligned = (score: number, first: string, second: string, match = 1): number =>
  first === second ? 1 : Math.min(1, Math.max(0, score / (longer(first, second) * match)));

const MEASURES = {
  distance: similarity,
  similarity,
  osaDistance: (first, second) => 1 - share(osaDistance(first, second), longer(first, second) || 1),
  damerauDistance: (first, second) => 1 - share(damerauDistance(first, second), longer(first, second) || 1),
  indelDistance: (first, second) => 1 - share(indelDistance(first, second), first.length + second.length || 1),
  hammingDistance: (first, second) => 1 - share(hammingDistance(first, second), longer(first, second) || 1),
  lcsLength: (first, second) => share(lcsLength(first, second), longer(first, second)),
  jaro,
  jaroWinkler: (first, second, options) => jaroWinkler(first, second, options?.prefixWeight),
  ratio: (first, second) => ratio(first, second) / 100,
  quickRatio: (first, second) => quickRatio(first, second) / 100,
  partialRatio: (first, second) => partialRatio(first, second) / 100,
  tokenRatio: (first, second) => tokenRatio(first, second) / 100,
  tokenSortRatio: (first, second) => tokenSortRatio(first, second) / 100,
  tokenSetRatio: (first, second) => tokenSetRatio(first, second) / 100,
  partialTokenRatio: (first, second) => partialTokenRatio(first, second) / 100,
  partialTokenSortRatio: (first, second) => partialTokenSortRatio(first, second) / 100,
  partialTokenSetRatio: (first, second) => partialTokenSetRatio(first, second) / 100,
  weightedRatio: (first, second) => weightedRatio(first, second) / 100,
  commonSubstring: (first, second) => share(lettersShared(first, second), longer(first, second)),
  ratcliffObershelp,
  smithWaterman: (first, second, options) =>
    aligned(smithWaterman(first, second, options), first, second, options?.match),
  needlemanWunsch: (first, second, options) =>
    aligned(needlemanWunsch(first, second, options), first, second, options?.match),
  gotoh: (first, second, options) => aligned(gotoh(first, second, options), first, second, options?.match),
  dice,
  jaccard,
  cosine,
  overlap,
  tversky: (first, second, options) => tversky(first, second, options?.alpha, options?.beta, options),
  bagDistance: (first, second, options) => {
    const apart = bagDistance(first, second, options);
    const most = longer(first, second) - (options?.size ?? 1) + 1;
    return most > 0 ? 1 - apart / most : Number(first === second);
  },
  mongeElkan,
  matchRating: (first, second) => ratingOf(first, second) / 6,
  commonPrefixLength: (first, second) => share(commonPrefixLength(first, second), longer(first, second)),
  commonSuffixLength: (first, second) => share(commonSuffixLength(first, second), longer(first, second)),
  lengthSimilarity,
  sift4: (first, second, options) => 1 - share(sift4(first, second, options?.maxOffset), longer(first, second) || 1),
} satisfies Record<string, Likeness>;
const byName = new Map<string, Likeness>(Object.entries(MEASURES));

/** The name of a measure, for `compare`: the name of its function.
 *
 * @example
 * ```ts
 * import { compare, type Measure } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * const tried: Measure[] = ["distance", "jaro", "dice"];
 * console.log(tried.map((name) => compare("night", "nacht", name).toFixed(2)));
 * // [ '0.60', '0.73', '0.60' ]
 * ```
 */
export type Measure = keyof typeof MEASURES;

/**
 * How alike two texts are by any measure of this package, always from 0 to 1, whatever the function of that name
 * returns.
 *
 * A distance is taken from 1 after dividing it by the longer length (`indelDistance`: by both lengths). A length or a
 * score is divided by the longer length, times what a match adds. A score below 0 gives 0, a ratio is divided by 100
 * and a match rating by 6.
 *
 * @param first One text.
 * @param second The other.
 * @param name The name of the measure.
 * @param options What that measure can be told.
 * @returns 0 for nothing alike to 1 for the same text. The ratios give 0 when there is nothing to compare, so two empty
 * texts score 0 with "quickRatio", "weightedRatio" and the token set ratios.
 * @throws {TypeError} When either is not a string, or an option is not a number.
 * @throws {RangeError} When there is no measure of that name, or an option is out of its range.
 *
 * @example
 * ```ts
 * import { compare } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * console.log(compare("Quebec", "Quebeck", "distance").toFixed(3), compare("Quebec", "Quebeck", "smithWaterman").toFixed(3));
 * // 0.857 0.857
 * console.log(compare("Lake Louise", "Louise Lake", "mongeElkan"));
 * // 1
 * ```
 */
export function compare(first: string, second: string, name: Measure, options?: CompareOptions): number {
  checkTexts(first, second, "compare");
  const measure = byName.get(name);
  if (measure === undefined) throw new RangeError(`there is no measure named ${String(name)}`);
  return measure(first, second, options);
}
