import { isSpace } from "./words.js";

const ASCII = /^[ -~]*$/;

// Letters that Unicode does not take apart into a plain letter and a mark, so NFKD leaves them as they are.
const PLAIN: Record<string, string> = {
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ø: "o",
  ł: "l",
  đ: "d",
  ð: "d",
  þ: "th",
  ħ: "h",
  ŧ: "t",
  ı: "i",
};

/**
 * Lower-cases a text and takes off its accents, for matching that ignores both. Full-width letters become ordinary ones
 * and half-width kana full-width. The marks of Japanese kana stay, because か and が are different letters.
 * ß becomes ss, æ ae, œ oe and þ th; ø, ł, đ, ð, ħ, ŧ and ı become o, l, d, d, h, t and i. So the result can be longer
 * than the text.
 *
 * @param text Any text.
 * @returns The folded text.
 * @throws {TypeError} When `text` is not a string.
 *
 * @example
 * ```ts
 * import { fold, matcher } from "@johnmorrisdotca/ludishtein";
 *
 * console.log(fold("Québec"), fold("ＴＯＫＹＯ"));
 * // quebec tokyo
 * console.log(matcher(["Montréal", "Québec"], { normalize: fold })("QUEBEC"));
 * // { word: 'Québec', index: 1, distance: 0 }
 * ```
 */
export function fold(text: string): string {
  if (typeof text !== "string") throw new TypeError("fold takes a string");
  if (ASCII.test(text)) return text.toLowerCase();
  const unmarked = text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  if (ASCII.test(unmarked)) return unmarked.toLowerCase();
  return unmarked
    .normalize("NFC")
    .toLowerCase()
    .replace(/[ßæœøłđðþħŧı]/g, (letter) => PLAIN[letter]);
}

/**
 * Puts the words of a text in alphabetical order, for matching in which their order makes no difference.
 *
 * @param text Any text. Words are what white space separates.
 * @returns The words in order, with one space between them.
 * @throws {TypeError} When `text` is not a string.
 *
 * @example
 * ```ts
 * import { matcher, sortWords } from "@johnmorrisdotca/ludishtein";
 *
 * const people = matcher(["Ann Lee", "John Smith"], { normalize: sortWords });
 * console.log(people("Smith Jon", 1)?.word);
 * // John Smith
 * ```
 */
export function sortWords(text: string): string {
  if (typeof text !== "string") throw new TypeError("sortWords takes a string");
  const words: string[] = [];
  for (let i = 0; i < text.length; i++) {
    const start = i;
    while (i < text.length && !isSpace(text.charCodeAt(i))) i++;
    if (i > start) words.push(text.slice(start, i));
  }
  return words.sort().join(" ");
}
