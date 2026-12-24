import { checkTexts } from "./checks.js";
import { fold } from "./text.js";

/** What the Match Rating Approach says of two names.
 *
 * @example
 * ```ts
 * import { matchRating, type MatchRating } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * const rating: MatchRating = matchRating("Catherine", "Kathryn");
 * console.log(rating);
 * // { codes: [ 'CTHRN', 'KTHRYN' ], rating: 4, minimum: 3, match: true }
 * ```
 */
export interface MatchRating {
  /** The code of each name: its first letter and its consonants, at most the first three and the last three of them. */
  codes: [string, string];
  /** How alike the codes are, 0 to 6. */
  rating: number;
  /** The lowest rating that counts as a match for codes as long as these. */
  minimum: number;
  /** Whether the two names are likely to sound the same. */
  match: boolean;
}

const VOWELS = (1 << 1) | (1 << 5) | (1 << 9) | (1 << 15) | (1 << 21);
const firstCode = new Uint16Array(6);
const secondCode = new Uint16Array(6);
const firstRest = new Uint16Array(6);
const secondRest = new Uint16Array(6);

// Fills in the code and returns its length: no vowels but a first one, then no letter twice in a row, and then only the
// first three and the last three. The rules do not say whether letters that only meet once the vowels are out count as
// twice in a row. Here they do, as in most packages: Bob is B.
function codeOf(text: string, code: Uint16Array, folded = false): number {
  let length = 0;
  let last = 0;
  for (let i = 0; i < text.length; i++) {
    let unit = text.charCodeAt(i);
    if (unit < 0x80) {
      unit &= ~0x20;
      if (unit < 0x41 || unit > 0x5a) continue;
      if (length > 0 && ((VOWELS >>> (unit & 31)) & 1) === 1) continue;
    } else if (!folded) {
      return codeOf(
        fold(text)
          .toUpperCase()
          .replace(/[^\p{L}]/gu, ""),
        code,
        true,
      );
    }
    if (unit === last) continue;
    last = unit;
    if (length === 6) {
      code[3] = code[4];
      code[4] = code[5];
      length = 5;
    }
    code[length++] = unit;
  }
  return length;
}

// Letters that are the same are taken out from the left, and then from the right of what remains.
function rate(n: number, m: number): number {
  if (Math.abs(n - m) >= 3) return 0;
  let x = 0;
  let y = 0;
  for (let i = 0; i < 6; i++) {
    if (i < n && i < m && firstCode[i] === secondCode[i]) continue;
    if (i < n) firstRest[x++] = firstCode[i];
    if (i < m) secondRest[y++] = secondCode[i];
  }
  let unlike = Math.max(x, y);
  while (x > 0 && y > 0) if (firstRest[--x] === secondRest[--y]) unlike--;
  return 6 - unlike;
}

const leastFor = (letters: number): number => (letters <= 4 ? 5 : letters <= 7 ? 4 : letters <= 11 ? 3 : 2);

let firstLength = 0;
let secondLength = 0;

/** The rating alone, 0 to 6. The codes stay in `firstCode` and `secondCode`. */
export function ratingOf(first: string, second: string): number {
  firstLength = codeOf(first, firstCode);
  secondLength = codeOf(second, secondCode);
  // Without a letter there is nothing to rate.
  if (firstLength === 0 || secondLength === 0) return first === second ? 6 : 0;
  return rate(firstLength, secondLength);
}

const write = (code: Uint16Array, length: number): string => {
  let text = "";
  for (let i = 0; i < length; i++) text += String.fromCharCode(code[i]);
  return text;
};

/**
 * The Match Rating Approach, made by an airline in 1977 to find names that sound alike. Each name gets a short code,
 * and the codes are rated against each other. It is for names in English spelling. Accents, spaces and anything that is
 * not a letter are left out.
 *
 * @param first One name.
 * @param second The other. The order makes no difference.
 * @returns The two codes, their rating, the lowest rating that would do, and whether the names match. For a likeness
 * from 0 to 1, use `compare` with "matchRating".
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { matchRating } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * console.log(matchRating("Smith", "Smyth"));
 * // { codes: [ 'SMTH', 'SMYTH' ], rating: 5, minimum: 3, match: true }
 * console.log(matchRating("Tremblay", "Gagnon").match);
 * // false
 * ```
 */
export function matchRating(first: string, second: string): MatchRating {
  checkTexts(first, second, "matchRating");
  const rating = ratingOf(first, second);
  const minimum = leastFor(firstLength + secondLength);
  return {
    codes: [write(firstCode, firstLength), write(secondCode, secondLength)],
    rating,
    minimum,
    match: rating >= minimum,
  };
}
