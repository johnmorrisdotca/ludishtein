import { checkTexts } from "./checks.js";
import { commonOf } from "./lcs.js";
import { partInFirst, partial, partStart, partStop, percent } from "./partial.js";
import {
  anyOrderScore,
  anyPartScore,
  firstWords,
  partSetScore,
  ratioOf,
  readBoth,
  readWords,
  secondWords,
  setScore,
  weightedScore,
} from "./scores.js";
import { left, read, right } from "./units.js";
import { compareWords } from "./words.js";

/**
 * How alike two texts are, 0 to 100: twice the letters they have in common, in order, over all the letters of both.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @returns 100 for the same text, 0 for texts with no letter in common.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { ratio } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(ratio("this is a test", "this is a test!").toFixed(1));
 * // 96.6
 * ```
 */
export function ratio(first: string, second: string): number {
  checkTexts(first, second, "ratio");
  return percent(commonOf(first, second), first.length + second.length);
}

/**
 * As `ratio`, but an empty text is like nothing, not even another empty one.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @returns 0 to 100.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { quickRatio, ratio } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(ratio("", ""), quickRatio("", ""), quickRatio("abcd", "abxd"));
 * // 100 0 75
 * ```
 */
export function quickRatio(first: string, second: string): number {
  checkTexts(first, second, "quickRatio");
  return first.length === 0 || second.length === 0 ? 0 : percent(commonOf(first, second), first.length + second.length);
}

/**
 * The `ratio` of the shorter text and the part of the longer one that is most like it.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @returns 100 when one text is inside the other, 0 when they have no letter in common.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { partialRatio, ratio } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(partialRatio("Blue Jays", "Toronto Blue Jays"), ratio("Blue Jays", "Toronto Blue Jays").toFixed(1));
 * // 100 69.2
 * ```
 */
export function partialRatio(first: string, second: string): number {
  checkTexts(first, second, "partialRatio");
  // What is typed so far is often the start of the text it is compared with.
  if (
    first.charCodeAt(0) === second.charCodeAt(0) &&
    (first.length < second.length ? second.startsWith(first) : first.startsWith(second))
  )
    return 100;
  read(first, left);
  read(second, right);
  return partial(left, right);
}

/** The part of a text that `partialMatch` found.
 *
 * @example
 * ```ts
 * import { partialMatch, type PartialMatch } from "@johnmorrisdotca/ludishtein-match";
 *
 * const found: PartialMatch = partialMatch("Blue Jays", "Toronto Blue Jays");
 * console.log(found);
 * // { score: 100, within: 'second', start: 8, end: 17 }
 * ```
 */
export interface PartialMatch {
  /** The `partialRatio` of the two texts, 0 to 100. */
  score: number;
  /** Which text has the part: the longer one, or either of two that are as long as each other. */
  within: "first" | "second";
  /** Where the part starts in that text. */
  start: number;
  /** Where it stops, as `slice` takes it. */
  end: number;
}

/**
 * The part of the longer text that is most like the shorter one, and its score.
 *
 * @param first One text.
 * @param second The other. Of two texts as long as each other, the part is one of the second, unless only a part of the
 * first scores as high.
 * @returns The first of the best parts. An empty one when the texts have no letter in common.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { partialMatch } from "@johnmorrisdotca/ludishtein-match";
 *
 * const title = "The Hockey Sweater, by Roch Carrier";
 * const { score, start, end } = partialMatch("Hockey Swaeter", title);
 * console.log(score.toFixed(1), title.slice(start, end));
 * // 92.9 Hockey Sweater
 * ```
 */
export function partialMatch(first: string, second: string): PartialMatch {
  readBoth(first, second, "partialMatch");
  const score = partial(left, right, 0, true);
  return {
    score,
    within: first.length > second.length || partInFirst() ? "first" : "second",
    start: partStart(),
    end: partStop(),
  };
}

/**
 * The `ratio` of two texts with the words of each put in alphabetical order first, so that their order makes no
 * difference.
 *
 * @param first One text. Words are what white space separates.
 * @param second The other. The order makes no difference.
 * @returns 0 to 100.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { ratio, tokenSortRatio } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(tokenSortRatio("Margaret Atwood", "Atwood Margaret"), ratio("Margaret Atwood", "Atwood Margaret").toFixed(1));
 * // 100 53.3
 * ```
 */
export function tokenSortRatio(first: string, second: string): number {
  readWords(first, second, "tokenSortRatio");
  return ratioOf(firstWords, secondWords);
}

/**
 * How alike two texts are by the words they have: the words of both, against those words with the rest of each text.
 * When every word of one text is in the other, that is 100. A word that comes twice counts once.
 *
 * @param first One text. Words are what white space separates.
 * @param second The other. The order makes no difference.
 * @returns 0 to 100. A text with no words gives 0.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { tokenSetRatio } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(tokenSetRatio("University of Toronto", "Toronto University of of"));
 * // 100
 * console.log(tokenSetRatio("Montreal Canadiens", "Canadiens de Montreal"));
 * // 100
 * ```
 */
export function tokenSetRatio(first: string, second: string): number {
  readWords(first, second, "tokenSetRatio");
  return setScore(compareWords(firstWords, secondWords));
}

/**
 * The higher of `tokenSortRatio` and `tokenSetRatio`, faster than asking for both.
 *
 * @param first One text. Words are what white space separates.
 * @param second The other. The order makes no difference.
 * @returns 0 to 100.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { tokenRatio } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(tokenRatio("Banff National Park", "National Park Banff Alberta"));
 * // 100
 * ```
 */
export function tokenRatio(first: string, second: string): number {
  readWords(first, second, "tokenRatio");
  return anyOrderScore();
}

/**
 * The `partialRatio` of two texts with the words of each put in alphabetical order first.
 *
 * @param first One text. Words are what white space separates.
 * @param second The other. The order makes no difference.
 * @returns 0 to 100.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { partialRatio, partialTokenSortRatio } from "@johnmorrisdotca/ludishtein-match";
 *
 * const [name, title] = ["Ontario Lake", "map of Lake Ontario"];
 * console.log(partialTokenSortRatio(name, title), partialRatio(name, title).toFixed(1));
 * // 100 73.7
 * ```
 */
export function partialTokenSortRatio(first: string, second: string): number {
  readWords(first, second, "partialTokenSortRatio");
  return partial(firstWords, secondWords);
}

/**
 * 100 when two texts have a word in common, otherwise the `partialRatio` of their words in alphabetical order, each
 * once.
 *
 * @param first One text. Words are what white space separates.
 * @param second The other. The order makes no difference.
 * @returns 0 to 100. A text with no words gives 0.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { partialTokenSetRatio } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(partialTokenSetRatio("Port Moody", "Moody Blues"), partialTokenSetRatio("Regina", "Virginia Woolf").toFixed(1));
 * // 100 66.7
 * ```
 */
export function partialTokenSetRatio(first: string, second: string): number {
  readWords(first, second, "partialTokenSetRatio");
  return partSetScore(compareWords(firstWords, secondWords));
}

/**
 * The higher of `partialTokenSortRatio` and `partialTokenSetRatio`, faster than asking for both.
 *
 * @param first One text. Words are what white space separates.
 * @param second The other. The order makes no difference.
 * @returns 0 to 100.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { partialTokenRatio } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(partialTokenRatio("Port Moody", "Moody Blues"));
 * // 100
 * ```
 */
export function partialTokenRatio(first: string, second: string): number {
  readWords(first, second, "partialTokenRatio");
  return anyPartScore(0);
}

/**
 * The best all-round score for two texts. It takes the highest of `ratio`, `tokenRatio` and, when one text is at least
 * one and a half times as long as the other, `partialRatio` and `partialTokenRatio`, with the less strict ones counting
 * for less.
 *
 * @param first One text.
 * @param second The other. The order makes no difference.
 * @returns 0 to 100. An empty text gives 0.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { ratio, weightedRatio } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(weightedRatio("Atwood Margaret", "Margaret Atwood"), ratio("Atwood Margaret", "Margaret Atwood").toFixed(1));
 * // 95 53.3
 * console.log(weightedRatio("Blue Jays", "Toronto Blue Jays"));
 * // 90
 * ```
 */
export function weightedRatio(first: string, second: string): number {
  readBoth(first, second, "weightedRatio");
  return weightedScore();
}
