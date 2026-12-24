// The packages in the benchmarks. Each is loaded only when it runs, and used the fastest way its own documentation gives.
import { type Measure, OURS } from "./tests.js";

type Distance = (first: string, second: string) => number;
// Above the limit, any answer above it will do: packages differ in what they give then.
type Limited = (first: string, second: string, limit: number) => number;
type Pair = [first: number, second: number];

export type Package = {
  measures: Partial<Record<Measure, Distance>>;
  limited?: Limited;
  /** Builds an index of a list, and returns the closest word within the limit. */
  closest?: (words: string[], limit: number) => (typed: string) => string | undefined;
  /** Every pair of entries within the limit. */
  duplicates?: (words: string[], limit: number) => Pair[];
};

// What a careful person writes with a distance function that has no list search.
function nearest(distance: Distance, typed: string, words: Iterable<string>, limit: number): string | undefined {
  let best: string | undefined;
  let most = limit;
  for (const word of words) {
    if (Math.abs(word.length - typed.length) > most) continue;
    const edits = distance(typed, word);
    if (edits <= most) {
      best = word;
      most = edits - 1;
    }
  }
  return best;
}

function everyPair(distance: Limited, words: string[], limit: number): Pair[] {
  const pairs: Pair[] = [];
  for (const [first, one] of words.entries()) {
    for (let second = first + 1; second < words.length; second++) {
      const other = words[second] as string;
      if (Math.abs(one.length - other.length) <= limit && distance(one, other, limit) <= limit)
        pairs.push([first, second]);
    }
  }
  return pairs;
}

// The pairs of a list with no word twice, from an index that gives the words near one word.
function indexedPairs(
  distance: Distance,
  words: string[],
  near: (typed: string) => Iterable<string>,
  limit: number,
): Pair[] {
  const place = new Map(words.map((word, at) => [word, at]));
  const pairs: Pair[] = [];
  for (const [first, word] of words.entries()) {
    for (const other of near(word)) {
      const second = place.get(other) as number;
      if (second > first && distance(word, other) <= limit) pairs.push([first, second]);
    }
  }
  return pairs;
}

const simple = (distance: Distance, limited: Limited = distance): Package => ({
  measures: { levenshtein: distance },
  limited,
  closest: (words, limit) => (typed) => nearest(distance, typed, words, limit),
  duplicates: (words, limit) => everyPair(limited, words, limit),
});

const indexed = (
  distance: Distance,
  prepare: (words: string[], limit: number) => (typed: string) => Iterable<string>,
): Package => ({
  measures: {},
  closest: (words, limit) => {
    const near = prepare(words, limit);
    return (typed) => nearest(distance, typed, near(typed), limit);
  },
  duplicates: (words, limit) => indexedPairs(distance, words, prepare(words, limit), limit),
});

export const PACKAGES: Record<string, () => Promise<Package>> = {
  [OURS]: async () => {
    const ours = await import("../src/index.js");
    return {
      measures: {
        levenshtein: ours.distance,
        swaps: ours.osaDistance,
        damerau: ours.damerauDistance,
        indel: ours.indelDistance,
        lcs: ours.lcsLength,
        hamming: ours.hammingDistance,
        jaro: ours.jaro,
        jaroWinkler: ours.jaroWinkler,
        operations: (first, second) => ours.editOperations(first, second).length,
        ratio: ours.ratio,
        partial: ours.partialRatio,
        tokenSort: ours.tokenSortRatio,
        tokenSet: ours.tokenSetRatio,
        weighted: ours.weightedRatio,
      },
      limited: ours.distance,
      closest: (words, limit) => {
        const find = ours.matcher(words);
        return (typed) => find(typed, limit)?.word;
      },
      duplicates: (words, limit) => ours.nearDuplicates(words, limit).map(({ first, second }) => [first, second]),
    };
  },
  "fastest-levenshtein": async () => simple((await import("fastest-levenshtein")).distance),
  "js-levenshtein": async () => simple((await import("js-levenshtein")).default),
  leven: async () => {
    const { closestMatch, default: leven } = await import("leven");
    return {
      ...simple(
        (first, second) => leven(first, second),
        (first, second, limit) => leven(first, second, { maxDistance: limit + 1 }),
      ),
      closest: (words, limit) => (typed) => closestMatch(typed, words, { maxDistance: limit }),
    };
  },
  levenjs: async () => {
    const levenjs = (await import("levenjs")).default;
    return simple(
      (first, second) => levenjs(first, second),
      (first, second, limit) => levenjs(first, second, limit + 1),
    );
  },
  ukkonen: async () => {
    const ukkonen = (await import("ukkonen")).default;
    return simple(
      (first, second) => ukkonen(first, second),
      (first, second, limit) => ukkonen(first, second, limit + 1),
    );
  },
  "rapidfuzz-js": async () => {
    const [{ createMatcher, createScorer }, levenshtein, osa, damerau, indel, lcs, hamming, jaro, jaroWinkler, fuzz] =
      await Promise.all([
        import("rapidfuzz-js"),
        import("rapidfuzz-js/levenshtein"),
        import("rapidfuzz-js/osa"),
        import("rapidfuzz-js/damerau-levenshtein"),
        import("rapidfuzz-js/indel"),
        import("rapidfuzz-js/lcs"),
        import("rapidfuzz-js/hamming"),
        import("rapidfuzz-js/jaro"),
        import("rapidfuzz-js/jaro-winkler"),
        import("rapidfuzz-js/fuzz"),
      ]);
    return {
      ...simple((first, second) => levenshtein.distance(first, second)),
      measures: {
        levenshtein: levenshtein.distance,
        swaps: osa.distance,
        damerau: damerau.distance,
        indel: indel.distance,
        lcs: lcs.similarity,
        hamming: hamming.distance,
        jaro: jaro.similarity,
        jaroWinkler: jaroWinkler.similarity,
        operations: (first, second) => levenshtein.editops(first, second).length,
        ratio: fuzz.ratio,
        partial: fuzz.partialRatio,
        tokenSort: fuzz.tokenSortRatio,
        tokenSet: fuzz.tokenSetRatio,
        weighted: fuzz.weightedRatio,
      },
      closest: (words, limit) => {
        const made = createMatcher(words, { scorer: createScorer(levenshtein.distance) });
        return (typed) => made.best(typed, { threshold: limit })?.item;
      },
    };
  },
  "string-metrics-wasm (Rust)": async () => {
    const rust = await import("@3leaps/string-metrics-wasm");
    return {
      ...simple(rust.levenshtein),
      measures: {
        levenshtein: rust.levenshtein,
        swaps: rust.osa_distance,
        damerau: rust.damerau_levenshtein,
        indel: rust.indel_distance,
        lcs: rust.lcs_seq_similarity,
        jaro: rust.jaro,
        jaroWinkler: rust.jaro_winkler,
        ratio: rust.ratio,
        tokenSort: rust.tokenSortRatio,
      },
    };
  },
  "mnemonist (SymSpell)": async () => {
    const [{ default: SymSpell }, { distance }] = await Promise.all([
      import("mnemonist/symspell"),
      import("fastest-levenshtein"),
    ]);
    return indexed(distance, (words, limit) => {
      const index = new SymSpell({ maxDistance: limit, verbosity: 2 });
      for (const word of words) index.add(word);
      // It counts two swapped letters as one edit, so what it finds is measured again.
      return (typed) => index.search(typed).map(({ term }: { term: string }) => term);
    });
  },
  "mnemonist (Pass-Join)": async () => {
    const [{ default: PassjoinIndex }, { distance }] = await Promise.all([
      import("mnemonist/passjoin-index"),
      import("fastest-levenshtein"),
    ]);
    return indexed(distance, (words, limit) => {
      const index = new PassjoinIndex(distance, limit);
      for (const word of words) index.add(word);
      return (typed) => index.search(typed);
    });
  },
};
