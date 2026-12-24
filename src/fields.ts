import {
  type Bound,
  commonMost,
  jaroBound,
  LEVELS,
  lettersInto,
  ratioBound,
  SLACK,
  similarityBound,
  winklerBound,
} from "./bounds.js";
import { similarity } from "./distance.js";
import { jaro, jaroWinkler } from "./jaro.js";
import { quickRatio, ratio } from "./ratios.js";
import type { Scorer } from "./score.js";

// The scorers for which the letters two texts have in common say enough about the highest score they can have.
const BOUNDS = new Map<Scorer, Bound>([
  [similarity, similarityBound],
  [ratio, ratioBound],
  [quickRatio, ratioBound],
  [jaro, jaroBound],
  [jaroWinkler, winklerBound],
]);

const PARTS = 64;

/** Calls `look` with the place of every record that can have the score `needed` asks for, the likely ones first. */
type Search = (typed: string, look: (index: number) => void, needed: () => number) => void;

/** Prepares the fields of a list of records. `undefined` for a scorer that nothing is known of. */
export function highestOf(
  fields: readonly string[][],
  score: Scorer,
  mean: (scores: readonly number[]) => number,
): Search | undefined {
  const bound = BOUNDS.get(score);
  if (bound === undefined) return undefined;
  const total = fields[0].length;
  const letters = fields.map((texts) => {
    const into = new Int32Array(total * LEVELS);
    texts.forEach((text, i) => {
      lettersInto(text, into, i * LEVELS);
    });
    return into;
  });
  const typedLetters = new Int32Array(LEVELS);
  const common = fields.map(() => new Int32Array(total));
  const highest = new Float64Array(total);
  const parts = new Uint8Array(total);
  const order = new Int32Array(total);

  return (typed, look, needed) => {
    lettersInto(typed, typedLetters, 0);
    letters.forEach((each, field) => {
      commonMost(typedLetters, each, total, common[field]);
    });
    const sizes = { typed: typed.length, typedWords: typed.length, length: 0, lengthWords: 0 };
    const scores = fields.map(() => 0);
    let top = 0;
    for (let i = 0; i < total; i++) {
      for (let field = 0; field < fields.length; field++) {
        sizes.length = fields[field][i].length;
        scores[field] = bound(common[field][i], sizes);
      }
      highest[i] = mean(scores);
      if (highest[i] > top) top = highest[i];
    }
    // From the highest to the lowest, roughly: it is only the order to look in.
    const starts = new Int32Array(PARTS + 1);
    for (let i = 0; i < total; i++) {
      parts[i] = top === 0 ? 0 : Math.min(PARTS - 1, ((1 - highest[i] / top) * PARTS) | 0);
      starts[parts[i] + 1]++;
    }
    for (let part = 0; part < PARTS; part++) starts[part + 1] += starts[part];
    for (let i = 0; i < total; i++) order[starts[parts[i]]++] = i;
    for (let i = 0; i < total; i++) if (highest[order[i]] + SLACK >= needed()) look(order[i]);
  };
}
