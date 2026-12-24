import type { Match, Pair } from "../src/index.js";

/** The textbook table, every cell filled in. It shares nothing with the code under test, which is held to it. */
export function reference(first: string, second: string): number {
  let previous = Array.from({ length: second.length + 1 }, (_, column) => column);
  for (let line = 1; line <= first.length; line++) {
    const current = [line];
    for (let column = 1; column <= second.length; column++) {
      current[column] =
        first.charCodeAt(line - 1) === second.charCodeAt(column - 1)
          ? previous[column - 1]
          : Math.min(previous[column - 1], previous[column], current[column - 1]) + 1;
    }
    previous = current;
  }
  return previous[second.length];
}

/** The closest word by the rule the matcher promises, found the slow way. */
export function slowClosest(
  words: readonly string[],
  typed: string,
  maxDistance = Number.POSITIVE_INFINITY,
): Match | undefined {
  let best: Match | undefined;
  for (let index = 0; index < words.length; index++) {
    if (Math.abs(words[index].length - typed.length) > maxDistance) continue;
    const edits = reference(typed, words[index]);
    if (edits <= maxDistance && (best === undefined || edits < best.distance))
      best = { word: words[index], index, distance: edits };
  }
  return best;
}

/** Every close pair, found by comparing every pair. */
export function slowPairs(words: readonly string[], limit: number, measure = reference): Pair[] {
  const pairs: Pair[] = [];
  for (let first = 0; first < words.length; first++) {
    for (let second = first + 1; second < words.length; second++) {
      if (Math.abs(words[first].length - words[second].length) > limit) continue;
      const edits = measure(words[first], words[second]);
      if (edits <= limit) pairs.push({ first, second, distance: edits });
    }
  }
  return pairs;
}

/** The same "random" text on every run. */
export function seeded(seed: number) {
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const text = (length: number, alphabet: string) => {
    let out = "";
    for (let i = 0; i < length; i++) out += alphabet[Math.floor(next() * alphabet.length)];
    return out;
  };
  const edit = (word: string, edits: number, alphabet: string) => {
    let out = word;
    for (let i = 0; i < edits; i++) {
      const at = Math.floor(next() * (out.length + 1));
      const kind = next();
      if (kind < 0.33) out = out.slice(0, at) + out.slice(at + 1);
      else if (kind < 0.66) out = out.slice(0, at) + text(1, alphabet) + out.slice(at);
      else out = out.slice(0, at) + text(1, alphabet) + out.slice(at + 1);
    }
    return out;
  };
  return { next, text, edit };
}

export const LATIN = "abcdefghijklmnopqrstuvwxyz";
export const ALPHABETS = { two: "ab", four: "abcd", latin: `${LATIN} `, mixed: "東京都大阪府éèîôαβγ😀🎉" };

/** The textbook table for the distance in which swapping two neighbours is one edit. */
export function referenceSwaps(first: string, second: string): number {
  const table = Array.from({ length: first.length + 1 }, (_, line) =>
    Array.from({ length: second.length + 1 }, (_, column) => (line === 0 ? column : line)),
  );
  for (let line = 1; line <= first.length; line++) {
    for (let column = 1; column <= second.length; column++) {
      const same = first.charCodeAt(line - 1) === second.charCodeAt(column - 1);
      let edits = Math.min(
        table[line - 1][column] + 1,
        table[line][column - 1] + 1,
        table[line - 1][column - 1] + (same ? 0 : 1),
      );
      if (
        line > 1 &&
        column > 1 &&
        first.charCodeAt(line - 1) === second.charCodeAt(column - 2) &&
        first.charCodeAt(line - 2) === second.charCodeAt(column - 1)
      ) {
        edits = Math.min(edits, table[line - 2][column - 2] + 1);
      }
      table[line][column] = edits;
    }
  }
  return table[first.length][second.length];
}

/** Every word within a distance, closest first and then in list order, found the slow way. */
export function slowSeveral(
  words: readonly string[],
  typed: string,
  count: number,
  maxDistance = Number.POSITIVE_INFINITY,
  measure = reference,
): Match[] {
  return words
    .map((word, index) => ({ word, index, distance: measure(typed, word) }))
    .filter((found) => found.distance <= maxDistance)
    .sort((one, other) => one.distance - other.distance || one.index - other.index)
    .slice(0, count);
}
