import { room } from "./room.js";

const FIRST = 512;
let starts = new Int32Array(FIRST);
let changes = new Int32Array(FIRST);

/**
 * How long the longest common subsequence is of `a` and each `n` units of `b` side by side, for every place in `b` from
 * `at` up to `stop - n`. `n` is the length of `a`, and `found` is asked for each place in turn.
 *
 * It takes a step for each cell of the table and no more, whatever the texts are (Alves, Cáceres and Song, 2008). A
 * line starts at the top of each column and goes down. Two lines that meet for the first time in a cell without a match
 * cross, and otherwise they turn away from each other. In any stretch of `b`, the units in common are as many as the
 * lines that start in the stretch and do not end in it.
 */
export function everyPart(
  a: Uint16Array,
  n: number,
  b: Uint16Array,
  at: number,
  stop: number,
  found: (common: number, place: number) => void,
): void {
  const m = stop - at;
  if (starts.length <= m) {
    const size = room(m + 1, () => {
      starts = new Int32Array(FIRST);
      changes = new Int32Array(FIRST);
    });
    changes = new Int32Array(size);
    starts = new Int32Array(size);
  }
  // For each column, where the line that comes down it started. The lines from the left are not counted, and are all
  // -1.
  for (let j = 0; j < m; j++) starts[j] = j;
  for (let i = 0; i < n; i++) {
    const unit = a[i];
    let across = -1;
    for (let j = 0; j < m; j++) {
      const down = starts[j];
      // Without a branch, because no processor can guess this one.
      const turned = (down ^ across) & -Number(unit === b[at + j] || down < across);
      starts[j] = down ^ turned;
      across ^= turned;
    }
  }
  // The line that ends in column j lies in the parts that start after j - n and not after the line does.
  changes.fill(0, 0, m + 1);
  for (let j = 0; j < m; j++) {
    const from = Math.max(0, j - n + 1);
    if (starts[j] < from) continue;
    changes[from]++;
    changes[starts[j] + 1]--;
  }
  for (let place = 0, inside = 0; place + n <= m; place++) {
    inside += changes[place];
    found(n - inside, at + place);
  }
}
