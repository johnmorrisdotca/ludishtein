// The one clock of every benchmark in JavaScript, in Node and in browsers alike. rapidfuzz.mjs has the same in Python.
//
// A run is repeated for a while to warm up, then timed in rounds, and the round in the middle counts. A run that takes long
// gets fewer rounds, and one over three seconds is timed once: by then what the warm-up saves is lost in the whole.
export const middle = (values) => values.toSorted((low, high) => low - high)[values.length >> 1];

export function clock(run, { scale = 1, quick = false } = {}) {
  const [warm, long] = quick ? [5, 3] : [40, 25];
  // Of a run shorter than a tenth of a millisecond, several are made before the clock is looked at: a look takes as long as a short call.
  const time = (least, many = 1) => {
    const started = performance.now();
    let runs = 0;
    let spent = 0;
    do {
      for (let i = 0; i < many; i++) run();
      runs += many;
      spent = performance.now() - started;
    } while (spent < least);
    return spent / runs;
  };
  const first = time(warm);
  const count = first > 3000 ? 0 : first > 1000 ? 1 : first > 150 ? 3 : 5;
  const rounds = count ? Array.from({ length: count }, () => time(long, Math.ceil(0.1 / first))) : [first];
  return {
    time: middle(rounds) * scale,
    low: Math.min(...rounds) * scale,
    high: Math.max(...rounds) * scale,
    rounds: rounds.length,
  };
}
