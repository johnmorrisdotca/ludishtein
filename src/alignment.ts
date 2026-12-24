import { affine, usualAffine } from "./affine.js";
import { checkNumber, checkTexts } from "./checks.js";
import { lines, linesLocal } from "./gaps.js";

/** What each part of an alignment adds to its score.
 *
 * @example
 * ```ts
 * import { type Scoring, smithWaterman } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * const strict: Scoring = { match: 2, mismatch: -1, gap: -2 };
 * console.log(smithWaterman("ACACACTA", "AGCACACA", strict));
 * // 10
 * ```
 */
export interface Scoring {
  /** Two letters that are the same. 1 when left out. Above 0. */
  match?: number;
  /** Two letters that are not. 0 when left out. No higher than `match`. */
  mismatch?: number;
  /** A letter that stands against nothing. -1 when left out. 0 or below. */
  gap?: number;
}

/** What each part of an alignment adds to its score, when the first letter of a gap costs more than the rest.
 *
 * @example
 * ```ts
 * import { gotoh, type GapScoring } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * const longGaps: GapScoring = { gapOpen: -2, gapExtend: 0 };
 * console.log(gotoh("Port Moody", "Port of Moody", longGaps));
 * // 8
 * ```
 */
export interface GapScoring {
  /** Two letters that are the same. 1 when left out. Above 0. */
  match?: number;
  /** Two letters that are not. 0 when left out. No higher than `match`. */
  mismatch?: number;
  /** The first letter of a gap. -1 when left out. No higher than `gapExtend`. */
  gapOpen?: number;
  /** Each letter after it. -0.5 when left out. 0 or below. */
  gapExtend?: number;
}

function checkScores(match: number, mismatch: number, ...gaps: number[]): void {
  checkNumber(match, "match");
  checkNumber(mismatch, "mismatch");
  for (const gap of gaps) checkNumber(gap, "a gap");
  if (!(match > 0 && match < Number.POSITIVE_INFINITY)) throw new RangeError("match must be above 0");
  if (!(mismatch <= match && mismatch > Number.NEGATIVE_INFINITY))
    throw new RangeError("mismatch must be no higher than match");
  for (const gap of gaps)
    if (!(gap <= 0 && gap > Number.NEGATIVE_INFINITY)) throw new RangeError("a gap must be 0 or below");
}

/**
 * The Smith-Waterman score: how well the best part of one text lines up with the best part of the other. What stands
 * before and after those parts costs nothing, so it finds a passage inside a longer text.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @param scoring What a match, a mismatch and a gap add: 1, 0 and -1 when left out.
 * @returns 0 or more. For a likeness from 0 to 1, use `compare` with "smithWaterman".
 * @throws {TypeError} When either is not a string, or a score is not a number.
 * @throws {RangeError} When a score is out of its range.
 *
 * @example
 * ```ts
 * import { smithWaterman } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * console.log(smithWaterman("maple", "a maple leaf"), smithWaterman("maple", "staple"));
 * // 5 4
 * ```
 */
export function smithWaterman(first: string, second: string, scoring?: Scoring): number {
  checkTexts(first, second, "smithWaterman");
  if (scoring === undefined) return lines(first, second, true);
  const { match = 1, mismatch = 0, gap = -1 } = scoring;
  checkScores(match, mismatch, gap);
  return mismatch === 0 && gap === -match
    ? match * lines(first, second, true)
    : linesLocal(first, second, match, mismatch, gap);
}

/**
 * The Needleman-Wunsch score: how well two whole texts line up, from their first letter to their last.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @param scoring What a match, a mismatch and a gap add: 1, 0 and -1 when left out.
 * @returns The score. It is below 0 when the gaps cost more than the matches bring. For a likeness from 0 to 1, use
 * `compare` with "needlemanWunsch".
 * @throws {TypeError} When either is not a string, or a score is not a number.
 * @throws {RangeError} When a score is out of its range.
 *
 * @example
 * ```ts
 * import { needlemanWunsch } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * console.log(needlemanWunsch("GATTACA", "GCATGCU", { match: 1, mismatch: -1, gap: -1 }));
 * // 0
 * console.log(needlemanWunsch("kitten", "sitting"), needlemanWunsch("a", "maple"));
 * // 3 -3
 * ```
 */
export function needlemanWunsch(first: string, second: string, scoring?: Scoring): number {
  checkTexts(first, second, "needlemanWunsch");
  if (scoring === undefined) return lines(first, second, false);
  const { match = 1, mismatch = 0, gap = -1 } = scoring;
  checkScores(match, mismatch, gap);
  return mismatch === 0 && gap === -match
    ? match * lines(first, second, false)
    : affine(first, second, match, mismatch, gap, gap);
}

/**
 * The Gotoh score: as `needlemanWunsch`, but the first letter of a gap costs more than the ones after it, so that one
 * long gap is better than many short ones. Good for texts where whole words were added or left out.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @param scoring What a match, a mismatch, the first letter of a gap and each letter after it add: 1, 0, -1 and -0.5
 * when left out.
 * @returns The score, which can be below 0. For a likeness from 0 to 1, use `compare` with "gotoh".
 * @throws {TypeError} When either is not a string, or a score is not a number.
 * @throws {RangeError} When a score is out of its range.
 *
 * @example
 * ```ts
 * import { gotoh, needlemanWunsch } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * console.log(gotoh("Anne Shirley", "Anne of Green Gables Shirley"));
 * // 3.5
 * console.log(needlemanWunsch("Anne Shirley", "Anne of Green Gables Shirley"));
 * // -4
 * ```
 */
export function gotoh(first: string, second: string, scoring?: GapScoring): number {
  checkTexts(first, second, "gotoh");
  if (scoring === undefined) return usualAffine(first, second);
  const { match = 1, mismatch = 0, gapOpen = -1, gapExtend = -0.5 } = scoring;
  checkScores(match, mismatch, gapOpen, gapExtend);
  if (gapOpen > gapExtend) throw new RangeError("gapOpen must be no higher than gapExtend");
  return affine(first, second, match, mismatch, gapOpen, gapExtend);
}
