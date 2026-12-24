// The longest common subsequence, many cells of its table at a time. Bit i of `rest` is 0 where the subsequence gets
// one longer at place i of the pattern (Hyyrö, 2004), so the number of zeros is its length. For each unit of the text:
//   same = rest & places of the unit;  rest = (rest + same) | (rest - same)
//
// Longer patterns are cut into words of 31 bits and not 32: the top bit of a sum is then what it carries to the next
// word.

export const BITS = 31;
export const ALL = 0x7fffffff;

/**
 * Takes up to four words of the pattern through `count` units of a text, from `at` on and forward or back. The words
 * are `column[word]` and those after it, and the places of unit `u` start at rows[u * stride + word]. `carry` has what
 * the words before these carried with each unit, and gets what these do.
 */
export function run(
  rows: Int32Array,
  stride: number,
  word: number,
  wide: number,
  units: Uint16Array,
  at: number,
  way: 1 | -1,
  count: number,
  carry: Uint8Array,
  column: Int32Array,
): void {
  let one = column[word];
  // Written out for four words, three, two and one, because a loop over the words takes twice as long.
  if (wide === 1) {
    for (let j = 0, i = at; j < count; j++, i += way) {
      const same = rows[Math.imul(units[i], stride) + word] & one;
      const sum = (one + same + carry[j]) | 0;
      one = (sum | (one - same)) & ALL;
      carry[j] = sum >>> BITS;
    }
    column[word] = one;
    return;
  }
  let two = column[word + 1];
  if (wide === 2) {
    for (let j = 0, i = at; j < count; j++, i += way) {
      const row = Math.imul(units[i], stride) + word;
      let same = rows[row] & one;
      let sum = (one + same + carry[j]) | 0;
      one = (sum | (one - same)) & ALL;
      same = rows[row + 1] & two;
      sum = (two + same + (sum >>> BITS)) | 0;
      two = (sum | (two - same)) & ALL;
      carry[j] = sum >>> BITS;
    }
    column[word] = one;
    column[word + 1] = two;
    return;
  }
  let three = column[word + 2];
  if (wide === 3) {
    for (let j = 0, i = at; j < count; j++, i += way) {
      const row = Math.imul(units[i], stride) + word;
      let same = rows[row] & one;
      let sum = (one + same + carry[j]) | 0;
      one = (sum | (one - same)) & ALL;
      same = rows[row + 1] & two;
      sum = (two + same + (sum >>> BITS)) | 0;
      two = (sum | (two - same)) & ALL;
      same = rows[row + 2] & three;
      sum = (three + same + (sum >>> BITS)) | 0;
      three = (sum | (three - same)) & ALL;
      carry[j] = sum >>> BITS;
    }
    column[word] = one;
    column[word + 1] = two;
    column[word + 2] = three;
    return;
  }
  let four = column[word + 3];
  for (let j = 0, i = at; j < count; j++, i += way) {
    const row = Math.imul(units[i], stride) + word;
    let same = rows[row] & one;
    let sum = (one + same + carry[j]) | 0;
    one = (sum | (one - same)) & ALL;
    same = rows[row + 1] & two;
    sum = (two + same + (sum >>> BITS)) | 0;
    two = (sum | (two - same)) & ALL;
    same = rows[row + 2] & three;
    sum = (three + same + (sum >>> BITS)) | 0;
    three = (sum | (three - same)) & ALL;
    same = rows[row + 3] & four;
    sum = (four + same + (sum >>> BITS)) | 0;
    four = (sum | (four - same)) & ALL;
    carry[j] = sum >>> BITS;
  }
  column[word] = one;
  column[word + 1] = two;
  column[word + 2] = three;
  column[word + 3] = four;
}
