// What the figures show the working of: the table of distances, and the matching letters of Jaro.
import { lcs, levenshtein } from "../../compare/plain.mjs";

// What the figures show the working of. The measures themselves are the reference ones of the benchmarks.

export function table(a, b) {
  const cells = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++)
      cells[i][j] = Math.min(
        cells[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
        cells[i - 1][j] + 1,
        cells[i][j - 1] + 1,
      );
  }
  return cells;
}

export const similarity = (a, b) => 1 - levenshtein(a, b) / Math.max(a.length, b.length);
export const indelRatio = (a, b) => (2 * lcs(a, b)) / (a.length + b.length);
export const sorted = (text) => text.split(" ").sort().join(" ");

// The pairs of places that match, from 0, when a letter may look `reach` places either way.
export function matches(a, b, reach) {
  const taken = new Set();
  const found = [];
  for (let i = 0; i < a.length; i++) {
    for (let j = Math.max(0, i - reach); j <= Math.min(b.length - 1, i + reach); j++) {
      if (taken.has(j) || a[i] !== b[j]) continue;
      taken.add(j);
      found.push([i, j]);
      break;
    }
  }
  return found;
}

export const reachOf = (a, b) => Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);

export function jaroParts(a, b) {
  const pairs = matches(a, b, reachOf(a, b));
  const second = pairs.map(([, j]) => j).sort((x, y) => x - y);
  const misplaced = pairs.filter(([i], at) => a[i] !== b[second[at]]).length;
  return { pairs, count: pairs.length, misplaced, transpositions: Math.floor(misplaced / 2) };
}
