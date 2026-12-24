import { firstBytes, secondBytes, toBytes } from "./bytes.js";
import { checkNumber, checkTexts } from "./checks.js";

/**
 * The Sift4 distance, a quick guess at how many letters are different. It walks along both texts once and looks a few
 * letters ahead where they part. **It is approximate**: it can be above or below the true number of edits. `distance`
 * is exact, and for single words it is as fast.
 *
 * @param first One text.
 * @param second The other. The order can make a difference.
 * @param maxOffset How many letters to look at from where the texts part. 5 when left out.
 * @returns 0 for the same text, otherwise a whole number.
 * @throws {TypeError} When either is not a string, or `maxOffset` is not a number.
 * @throws {RangeError} When `maxOffset` is not a whole number, 0 or more.
 *
 * @example
 * ```ts
 * import { sift4 } from "@johnmorrisdotca/ludishtein-match/extra";
 *
 * console.log(sift4("kitten", "sitting"), sift4("Winnipeg", "Winipeg"));
 * // 3 1
 * ```
 */
export function sift4(first: string, second: string, maxOffset = 5): number {
  checkTexts(first, second, "sift4");
  if (!(Number.isInteger(maxOffset) && maxOffset >= 0)) {
    checkNumber(maxOffset, "maxOffset");
    throw new RangeError("maxOffset must be a whole number, 0 or more");
  }
  const n = first.length;
  const m = second.length;
  if (maxOffset === 5 && toBytes(first, second)) return Math.max(n, m) - fiveAhead(n, m);
  let same = 0;
  for (let i = 0, j = 0; i < n && j < m; i++, j++) {
    let one = first.charCodeAt(i);
    let other = second.charCodeAt(j);
    if (one === other) {
      same++;
      continue;
    }
    if (i !== j) {
      // Both go on from the place that is further along.
      if (i < j) i = j;
      else j = i;
      if (i >= n || j >= m) break;
      one = first.charCodeAt(i);
      other = second.charCodeAt(j);
      if (one === other) {
        if (maxOffset > 0) same++;
        continue;
      }
    }
    for (let at = i + 1, stop = Math.min(i + maxOffset, Math.max(n, m)); at < stop; at++) {
      if (at < n && first.charCodeAt(at) === other) {
        i = at;
        same++;
        break;
      }
      if (at < m && second.charCodeAt(at) === one) {
        j = at;
        same++;
        break;
      }
    }
  }
  return Math.max(n, m) - same;
}

// The same for bytes and the usual offset, with the look ahead written out.
function fiveAhead(n: number, m: number): number {
  const a = firstBytes;
  const b = secondBytes;
  // What no letter is, for looking past the end.
  a.fill(0xff, n, n + 4);
  b.fill(0xff, m, m + 4);
  let same = 0;
  for (let i = 0, j = 0; i < n && j < m; i++, j++) {
    let one = a[i];
    let other = b[j];
    if (one !== other && i !== j) {
      if (i < j) i = j;
      else j = i;
      if (i >= n || j >= m) break;
      one = a[i];
      other = b[j];
    }
    if (one === other) same++;
    else if (a[i + 1] === other) {
      i += 1;
      same++;
    } else if (b[j + 1] === one) {
      j += 1;
      same++;
    } else if (a[i + 2] === other) {
      i += 2;
      same++;
    } else if (b[j + 2] === one) {
      j += 2;
      same++;
    } else if (a[i + 3] === other) {
      i += 3;
      same++;
    } else if (b[j + 3] === one) {
      j += 3;
      same++;
    } else if (a[i + 4] === other) {
      i += 4;
      same++;
    } else if (b[j + 4] === one) {
      j += 4;
      same++;
    }
  }
  return same;
}
