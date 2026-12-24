// The right answers, worked out the slow textbook way. Nothing in this file comes from any package, and speed does not matter.

let row = new Int32Array(256);

/** The edits between two texts: every cell of the table, filled in one by one. */
export function levenshtein(first, second) {
  const m = second.length;
  if (row.length <= m) row = new Int32Array(m * 2);
  for (let column = 0; column <= m; column++) row[column] = column;
  for (let line = 1; line <= first.length; line++) {
    const unit = first.charCodeAt(line - 1);
    let corner = row[0];
    row[0] = line;
    for (let column = 1; column <= m; column++) {
      const above = row[column];
      row[column] = unit === second.charCodeAt(column - 1) ? corner : Math.min(corner, above, row[column - 1]) + 1;
      corner = above;
    }
  }
  return row[m];
}

/** Whether there are at most `limit` edits between two texts. A cell further than that from the diagonal needs more of them, so only the ones near it are filled in. */
export function within(first, second, limit) {
  const m = second.length;
  if (Math.abs(first.length - m) > limit) return false;
  const cells = new Int32Array(m + 1).fill(1e9);
  for (let column = 0; column <= Math.min(m, limit); column++) cells[column] = column;
  for (let line = 1; line <= first.length; line++) {
    const from = Math.max(1, line - limit);
    let corner = cells[from - 1];
    cells[from - 1] = line <= limit ? line : 1e9;
    let least = cells[from - 1];
    for (let column = from; column <= Math.min(m, line + limit); column++) {
      const above = cells[column];
      cells[column] = first[line - 1] === second[column - 1] ? corner : Math.min(corner, above, cells[column - 1]) + 1;
      least = Math.min(least, cells[column]);
      corner = above;
    }
    if (least > limit) return false;
  }
  return cells[m] <= limit;
}

/** The same with a swap of two neighbours as one edit, no letter edited twice ("optimal string alignment"). */
export function osa(first, second) {
  const m = second.length;
  let before = [];
  let previous = Array.from({ length: m + 1 }, (_, column) => column);
  for (let line = 1; line <= first.length; line++) {
    const current = [line];
    for (let column = 1; column <= m; column++) {
      let edits = Math.min(
        previous[column] + 1,
        current[column - 1] + 1,
        previous[column - 1] + (first[line - 1] === second[column - 1] ? 0 : 1),
      );
      if (line > 1 && column > 1 && first[line - 1] === second[column - 2] && first[line - 2] === second[column - 1])
        edits = Math.min(edits, before[column - 2] + 1);
      current[column] = edits;
    }
    before = previous;
    previous = current;
  }
  return previous[m];
}

/** The same with swapped letters free to be edited again ("unrestricted" Damerau-Levenshtein): ca to abc is 2, not 3. */
export function damerau(first, second) {
  const n = first.length;
  const m = second.length;
  const table = Array.from({ length: n + 2 }, () => new Array(m + 2).fill(n + m));
  for (let line = 0; line <= n; line++) table[line + 1][1] = line;
  for (let column = 0; column <= m; column++) table[1][column + 1] = column;
  const last = new Map();
  for (let line = 1; line <= n; line++) {
    let match = 0;
    for (let column = 1; column <= m; column++) {
      const from = last.get(second[column - 1]) ?? 0;
      const to = match;
      const same = first[line - 1] === second[column - 1];
      if (same) match = column;
      table[line + 1][column + 1] = Math.min(
        table[line][column] + (same ? 0 : 1),
        table[line + 1][column] + 1,
        table[line][column + 1] + 1,
        table[from][to] + (line - from - 1) + 1 + (column - to - 1),
      );
    }
    last.set(first[line - 1], line);
  }
  return table[n + 1][m + 1];
}

/** The most letters two texts have in common, in the same order but not always side by side. */
export function lcs(first, second) {
  const m = second.length;
  if (row.length <= m) row = new Int32Array(m * 2);
  row.fill(0, 0, m + 1);
  for (let line = 1; line <= first.length; line++) {
    const unit = first.charCodeAt(line - 1);
    let corner = 0;
    for (let column = 1; column <= m; column++) {
      const above = row[column];
      row[column] = unit === second.charCodeAt(column - 1) ? corner + 1 : Math.max(above, row[column - 1]);
      corner = above;
    }
  }
  return row[m];
}

/** The letters to add and drop, with none replaced. */
export const indel = (first, second) => first.length + second.length - 2 * lcs(first, second);

/** The places at which two texts of one length differ. */
export function hamming(first, second) {
  let differ = 0;
  for (let i = 0; i < first.length; i++) if (first[i] !== second[i]) differ++;
  return differ;
}

export function jaro(first, second) {
  if (first === second) return 1;
  const reach = Math.max(0, Math.floor(Math.max(first.length, second.length) / 2) - 1);
  const taken = new Set();
  const mine = [];
  for (let i = 0; i < first.length; i++) {
    for (let j = Math.max(0, i - reach); j <= Math.min(second.length - 1, i + reach); j++) {
      if (taken.has(j) || first[i] !== second[j]) continue;
      taken.add(j);
      mine.push(first[i]);
      break;
    }
  }
  const same = mine.length;
  if (same === 0) return 0;
  const theirs = [...taken].sort((one, other) => one - other).map((j) => second[j]);
  const moved = Math.floor(mine.filter((letter, i) => letter !== theirs[i]).length / 2);
  return (same / first.length + same / second.length + (same - moved) / same) / 3;
}

/** Winkler's version, in which a shared start raises a score that is above 0.7. */
export function jaroWinkler(first, second) {
  const plain = jaro(first, second);
  if (plain <= 0.7) return plain;
  let start = 0;
  while (start < 4 && start < first.length && first[start] === second[start]) start++;
  return plain + start * 0.1 * (1 - plain);
}

// ---- The ratios, 0 to 100, as RapidFuzz defines them ----

const tokens = (text) => text.split(/\s+/).filter(Boolean);
const joined = (words) => [...words].sort().join(" ");

export const ratio = (first, second) =>
  first.length + second.length === 0 ? 100 : (200 * lcs(first, second)) / (first.length + second.length);
export const quickRatio = (first, second) => (first.length === 0 || second.length === 0 ? 0 : ratio(first, second));

/** The shorter text against every stretch of the longer one of its own length, and the shorter stretches at both ends. */
export function partialRatio(first, second) {
  const sides =
    first.length === second.length
      ? [
          [first, second],
          [second, first],
        ]
      : [first.length < second.length ? [first, second] : [second, first]];
  let best = 0;
  for (const [short, long] of sides) {
    if (short.length === 0) return long.length === 0 ? 100 : 0;
    for (let from = 1 - short.length; from < long.length; from++)
      best = Math.max(best, ratio(short, long.slice(Math.max(0, from), from + short.length)));
  }
  return best;
}

export const tokenSortRatio = (first, second) => ratio(joined(tokens(first)), joined(tokens(second)));
export const partialTokenSortRatio = (first, second) => partialRatio(joined(tokens(first)), joined(tokens(second)));

function sets(first, second) {
  const mine = new Set(tokens(first));
  const theirs = new Set(tokens(second));
  const both = [...mine].filter((word) => theirs.has(word));
  return {
    mine,
    theirs,
    both,
    onlyMine: [...mine].filter((word) => !theirs.has(word)),
    onlyTheirs: [...theirs].filter((word) => !mine.has(word)),
  };
}

export function tokenSetRatio(first, second) {
  const { mine, theirs, both, onlyMine, onlyTheirs } = sets(first, second);
  if (mine.size === 0 || theirs.size === 0) return 0;
  if (both.length > 0 && (onlyMine.length === 0 || onlyTheirs.length === 0)) return 100;
  const shared = joined(both);
  const [one, other] = [onlyMine, onlyTheirs].map((only) => [shared, joined(only)].filter(Boolean).join(" "));
  return Math.max(ratio(one, other), shared ? ratio(shared, one) : 0, shared ? ratio(shared, other) : 0);
}

export function partialTokenSetRatio(first, second) {
  const { mine, theirs, both, onlyMine, onlyTheirs } = sets(first, second);
  if (mine.size === 0 || theirs.size === 0) return 0;
  return both.length > 0 ? 100 : partialRatio(joined(onlyMine), joined(onlyTheirs));
}

export const tokenRatio = (first, second) => Math.max(tokenSortRatio(first, second), tokenSetRatio(first, second));
export const partialTokenRatio = (first, second) =>
  Math.max(partialTokenSortRatio(first, second), partialTokenSetRatio(first, second));

export function weightedRatio(first, second) {
  if (first.length === 0 || second.length === 0) return 0;
  const longer = Math.max(first.length, second.length) / Math.min(first.length, second.length);
  const whole = ratio(first, second);
  if (longer < 1.5) return Math.max(whole, tokenRatio(first, second) * 0.95);
  const part = longer <= 8 ? 0.9 : 0.6;
  return Math.max(whole, partialRatio(first, second) * part, partialTokenRatio(first, second) * 0.95 * part);
}

/** The distance as a likeness from 0 to 1. */
export const similarity = (first, second) =>
  1 - levenshtein(first, second) / (Math.max(first.length, second.length) || 1);

// ---- The measures of @johnmorrisdotca/ludishtein-match/extra ----

const tally = (text, size = 1) => {
  const counts = new Map();
  for (let i = 0; i + size <= text.length; i++)
    counts.set(text.slice(i, i + size), (counts.get(text.slice(i, i + size)) ?? 0) + 1);
  return counts;
};
// The letters two texts share, counted as often as both have them, and how many each has.
const overlapOf = (first, second, size) => {
  const [one, other] = [tally(first, size), tally(second, size)];
  const total = (counts) => [...counts.values()].reduce((sum, count) => sum + count, 0);
  let both = 0;
  for (const [letter, count] of one) both += Math.min(count, other.get(letter) ?? 0);
  return { both, n: total(one), m: total(other), one, other };
};
const alike = (work) => (first, second) => {
  const parts = overlapOf(first, second, work.size);
  return parts.n === 0 || parts.m === 0 ? Number(first === second) : work(parts);
};
const cosineOf = ({ one, other }) => {
  const square = (counts) => [...counts.values()].reduce((sum, count) => sum + count * count, 0);
  let product = 0;
  for (const [letter, count] of one) product += count * (other.get(letter) ?? 0);
  return product / Math.sqrt(square(one) * square(other));
};
const pairsOf = (work) => Object.assign((parts) => work(parts), { size: 2 });
const jaccardOf = ({ both, n, m }) => both / (n + m - both);

export const dice = alike(({ both, n, m }) => (2 * both) / (n + m));
export const dicePairs = alike(pairsOf(({ both, n, m }) => (2 * both) / (n + m)));
export const jaccard = alike(jaccardOf);
export const jaccardPairs = alike(pairsOf(jaccardOf));
export const cosine = alike(cosineOf);
export const cosinePairs = alike(pairsOf(cosineOf));
export const overlap = alike(({ both, n, m }) => both / Math.min(n, m));
export const tversky = jaccard;
export const bagDistance = (first, second) => {
  const { both, n, m } = overlapOf(first, second);
  return Math.max(n, m) - both;
};

// The longest text that stands in both, the first of them where there are several.
function longest(first, second) {
  let best = { length: 0, one: 0, other: 0 };
  let above = [];
  for (let line = 0; line < first.length; line++) {
    const current = [];
    for (let column = 0; column < second.length; column++) {
      const length = first[line] === second[column] ? (above[column - 1] ?? 0) + 1 : 0;
      current[column] = length;
      if (length > best.length) best = { length, one: line - length + 1, other: column - length + 1 };
    }
    above = current;
  }
  return best;
}
export const commonSubstring = (first, second) => longest(first, second).length;
export function ratcliffObershelp(first, second) {
  const shared = (one, other) => {
    const found = longest(one, other);
    if (!found.length) return 0;
    return (
      found.length +
      shared(one.slice(0, found.one), other.slice(0, found.other)) +
      shared(one.slice(found.one + found.length), other.slice(found.other + found.length))
    );
  };
  return first.length + second.length ? (2 * shared(first, second)) / (first.length + second.length) : 1;
}

// A match is worth 1, two different letters 0, and a letter against nothing -1, or -1 and then -0.5 for the rest of a gap.
export function smithWaterman(first, second) {
  let above = new Array(second.length + 1).fill(0);
  let best = 0;
  for (const letter of first) {
    const current = [0];
    for (let column = 1; column <= second.length; column++) {
      current[column] = Math.max(
        0,
        above[column - 1] + (letter === second[column - 1] ? 1 : 0),
        above[column] - 1,
        current[column - 1] - 1,
      );
      best = Math.max(best, current[column]);
    }
    above = current;
  }
  return best;
}
export function needlemanWunsch(first, second) {
  let above = Array.from({ length: second.length + 1 }, (_, column) => -column);
  for (const letter of first) {
    const current = [above[0] - 1];
    for (let column = 1; column <= second.length; column++)
      current[column] = Math.max(
        above[column - 1] + (letter === second[column - 1] ? 1 : 0),
        above[column] - 1,
        current[column - 1] - 1,
      );
    above = current;
  }
  return above[second.length];
}
export function gotoh(first, second) {
  const none = Number.NEGATIVE_INFINITY;
  const gap = (length) => (length ? -1 - 0.5 * (length - 1) : 0);
  // The best score that ends with two letters against each other, with a gap in the first text, and with one in the second.
  let above = Array.from({ length: second.length + 1 }, (_, column) => [
    column ? none : 0,
    column ? gap(column) : none,
    none,
  ]);
  for (let line = 1; line <= first.length; line++) {
    const current = [[none, none, gap(line)]];
    for (let column = 1; column <= second.length; column++) {
      const [left, over] = [current[column - 1], above[column]];
      current[column] = [
        Math.max(...above[column - 1]) + (first[line - 1] === second[column - 1] ? 1 : 0),
        Math.max(left[0] - 1, left[1] - 0.5, left[2] - 1),
        Math.max(over[0] - 1, over[1] - 1, over[2] - 0.5),
      ];
    }
    above = current;
  }
  return Math.max(...above[second.length]);
}

export function mongeElkan(first, second) {
  const [mine, theirs] = [first, second].map((text) => text.split(/\s+/).filter(Boolean));
  if (!mine.length || !theirs.length) return Number(mine.length === theirs.length);
  const likeness = (one, other) => 1 - levenshtein(one, other) / Math.max(one.length, other.length);
  return mine.reduce((sum, one) => sum + Math.max(...theirs.map((other) => likeness(one, other))), 0) / mine.length;
}

// The Match Rating Approach (Moore and others, 1977): codes without vowels, and then what is left of both when the letters
// that agree from the left, and then from the right, are taken away.
export function matchRating(first, second) {
  const code = (text) => {
    const letters = text.toUpperCase().replace(/[^A-Z]/g, "");
    const kept = (letters.slice(0, 1) + letters.slice(1).replace(/[AEIOU]/g, "")).replace(/(.)\1+/g, "$1");
    return kept.length > 6 ? kept.slice(0, 3) + kept.slice(-3) : kept;
  };
  let [one, other] = [[...code(first)], [...code(second)]];
  if (Math.abs(one.length - other.length) > 2) return 0;
  for (let turn = 0; turn < 2; turn++) {
    const agree = one.map((letter, at) => letter === other[at]);
    [one, other] = [one, other].map((letters) => letters.filter((_letter, at) => !agree[at]).reverse());
  }
  return 6 - Math.max(one.length, other.length);
}

const shared = (first, second) => {
  let length = 0;
  while (length < Math.min(first.length, second.length) && first[length] === second[length]) length++;
  return length;
};
export const commonPrefix = shared;
export const commonSuffix = (first, second) => shared([...first].reverse(), [...second].reverse());
export const lengthSimilarity = (first, second) =>
  first.length + second.length ? Math.min(first.length, second.length) / Math.max(first.length, second.length) : 1;

// The simplest of the three forms its author published (https://siderite.dev/blog/super-fast-and-accurate-string-distance.html).
export function sift4(first, second, most = 5) {
  let [one, other, same, run] = [0, 0, 0, 0];
  while (one < first.length && other < second.length) {
    if (first[one] === second[other]) run++;
    else {
      same += run;
      run = 0;
      if (one !== other) one = other = Math.max(one, other);
      for (let ahead = 0; ahead < most && (one + ahead < first.length || other + ahead < second.length); ahead++) {
        if (one + ahead < first.length && first[one + ahead] === second[other]) {
          one += ahead;
          run++;
          break;
        }
        if (other + ahead < second.length && first[one] === second[other + ahead]) {
          other += ahead;
          run++;
          break;
        }
      }
    }
    one++;
    other++;
  }
  return Math.max(first.length, second.length) - same - run;
}
