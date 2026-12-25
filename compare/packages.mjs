// The packages that are benchmarked, and how each one is used. The rules are in compare/README.md.
//
// `benchmarks` names the benchmarks a package is in, by their names in tasks.mjs or by the `like` they have there.
// `load` gives what a package has of its own:
//   pairs.<measure>(a, b)              a measure of two texts, by the names in plain.mjs
//   bounded(a, b, most)                the Levenshtein distance, allowed to give up above `most` and return anything larger
//   isWithin(a, b, most)               whether the distance is at most `most`, where the package has a function for just that
//   limited(a, b, most)                the same as its documentation has it: some answer with `most` itself for anything above
//   every(typed, words)                the distance to every word of a list, in one call
//   batch(pairs)                       the distance of every pair, in one call
//   closest(typed, words, limit)       the closest word, without an index
//   prepare(words, limit)              the same with an index of the list: returns (typed, limit) => word
//   within(words, limit)               an index that needs a limit: returns (typed) => every word within it
//   measure(a, b)                      the distance with which an index's finds are measured
//   duplicates(words, limit)           every close pair, as [i, j] with i < j
//   several(words, limit, count)       returns (typed) => the closest words, closest first
//   swaps(words, limit)                the closest word, a swap of two letters as one edit: returns (typed) => word
//   folded(words, limit)               the closest word, capitals and accents ignored: returns (typed) => word
//   ranking(words, measure, count)     the best words by a score: returns (typed) => words
//   best(words, measure)               the one best word by a score, without an index: returns (typed) => [word]
//   records(rows, weights)             the record whose fields have the best mean score: returns (typed) => its place
//   operations(a, b), blocks(a, b)     the edits themselves; `steps` turns either into one form, to be checked
// A function that cannot do what it is asked, such as an index with no limit, returns undefined.
// Where a package has a distance and no function for a job, bench.mjs puts a loop round the distance. Where it has both, both
// are tried and the faster one counts.

import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { OURS } from "./figures.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
export const load = createRequire(join(here, "package.json"));
export const installed = (path) => join(here, "node_modules", path);
export const esm = (path) => import(pathToFileURL(installed(path)).href);

// SymSpell counts a swap as one edit, so a word it finds can be further away than the limit in plain edits, but none within it
// is missed. bench.mjs measures again what an index found, for every index alike.
const symSpell = (SymSpell, { Top, All }) => {
  const build = (words, limit) => {
    const index = new SymSpell(words.length, limit, 7);
    for (const word of words) index.createDictionaryEntry(word, 1);
    return index;
  };
  return {
    measure: load("fastest-levenshtein").distance,
    within: (words, limit) => {
      const index = build(words, limit);
      return (typed) => index.lookup(typed, All, limit).map(({ term }) => term);
    },
    swaps: (words, limit) => {
      const index = build(words, limit);
      return (typed) => index.lookup(typed, Top, limit)[0]?.term;
    },
  };
};

const PAIRS = { size: 2 };

// Some packages answer with the limit itself for anything beyond it, so that nobody can tell that from an answer that is just
// the limit. To know whether a text is within it, they are asked for one more.
const upTo = (limited) => ({ limited, bounded: (one, other, most) => limited(one, other, most + 1) });

const DISTANCE = ["short", "list", "duplicates", "modes", "measures", "extra", "ranking", "records"];
const INDEX = ["list", "duplicates", "modes", "memory", "indexes", "break-even"];

export const PACKAGES = {
  [OURS]: {
    benchmarks: [...DISTANCE, "memory", "indexes", "edit-operations"],
    load: async (build) => {
      const own = await import(pathToFileURL(build).href);
      const extra = existsSync(join(build, "../extra.js"))
        ? await import(pathToFileURL(join(build, "../extra.js")).href)
        : {};
      const {
        bagDistance,
        commonPrefixLength,
        commonSubstring,
        commonSuffixLength,
        cosine,
        dice,
        gotoh,
        jaccard,
        lengthSimilarity,
        matchRating,
        mongeElkan,
        needlemanWunsch,
        overlap,
        ratcliffObershelp,
        sift4,
        smithWaterman,
        tversky,
      } = extra;
      const { closest, distance, fold, matcher, nearDuplicates, osaDistance } = own;
      return {
        pairs: {
          levenshtein: distance,
          osa: osaDistance,
          damerau: own.damerauDistance,
          indel: own.indelDistance,
          lcs: own.lcsLength,
          hamming: own.hammingDistance,
          jaro: own.jaro,
          jaroWinkler: own.jaroWinkler,
          ratio: own.ratio,
          partialRatio: own.partialRatio,
          tokenSortRatio: own.tokenSortRatio,
          tokenSetRatio: own.tokenSetRatio,
          tokenRatio: own.tokenRatio,
          partialTokenSortRatio: own.partialTokenSortRatio,
          partialTokenSetRatio: own.partialTokenSetRatio,
          partialTokenRatio: own.partialTokenRatio,
          weightedRatio: own.weightedRatio,
          quickRatio: own.quickRatio,
          similarity: own.similarity,
          commonSubstring: commonSubstring && ((one, other) => commonSubstring(one, other).length),
          ratcliffObershelp,
          smithWaterman,
          needlemanWunsch,
          gotoh,
          dice,
          dicePairs: dice && ((one, other) => dice(one, other, PAIRS)),
          jaccard,
          jaccardPairs: jaccard && ((one, other) => jaccard(one, other, PAIRS)),
          cosine,
          cosinePairs: cosine && ((one, other) => cosine(one, other, PAIRS)),
          overlap,
          tversky,
          bagDistance,
          mongeElkan,
          matchRating: matchRating && ((one, other) => matchRating(one, other).rating),
          commonPrefix: commonPrefixLength,
          commonSuffix: commonSuffixLength,
          lengthSimilarity,
          sift4,
        },
        // A build from before the distance took a limit has only two parameters.
        ...(distance.length > 2 ? { limited: distance, bounded: distance } : {}),
        closest: (typed, words, limit) => closest(typed, words, limit)?.word,
        prepare: (words) => {
          const lookup = matcher(words);
          return (typed, limit) => lookup(typed, limit)?.word;
        },
        duplicates: (words, limit) => nearDuplicates(words, limit).map(({ first, second }) => [first, second]),
        several: (words, limit, count) => {
          const { search } = matcher(words);
          return (typed) => search(typed, count, limit).map(({ word }) => word);
        },
        swaps: (words, limit) => {
          const lookup = matcher(words, { swaps: true });
          return (typed) => lookup(typed, limit)?.word;
        },
        folded: (words, limit) => {
          const lookup = matcher(words, { normalize: fold });
          return (typed) => lookup(typed, limit)?.word;
        },
        ranking:
          own.ranker &&
          ((words, measure, count) => {
            const rank = own.ranker(words, { score: own[measure] });
            return count === 1
              ? (typed) => [rank(typed)?.word]
              : (typed) => rank.search(typed, count).map(({ word }) => word);
          }),
        records:
          extra.recordRanker &&
          ((rows, weights) => {
            const rank = extra.recordRanker(
              rows,
              weights.map((weight, key) => ({ get: (row) => row[key], weight })),
              { score: own.similarity },
            );
            return (typed) => rank(typed)?.index;
          }),
        operations: own.editOperations,
        blocks: own.editBlocks,
        steps: (edits) =>
          edits.map(({ kind: tag, fromIndex, toIndex, fromStart = fromIndex, fromEnd, toStart = toIndex, toEnd }) => ({
            tag,
            from: fromStart,
            fromEnd,
            to: toStart,
            toEnd,
          })),
      };
    },
  },
  "fastest-levenshtein": {
    package: "fastest-levenshtein",
    benchmarks: [...DISTANCE, "break-even"],
    load: async () => {
      const { closest, distance } = load("fastest-levenshtein");
      return { pairs: { levenshtein: distance }, closest, closestTakesNoLimit: true };
    },
  },
  "js-levenshtein": {
    package: "js-levenshtein",
    benchmarks: DISTANCE,
    load: async () => ({ pairs: { levenshtein: load("js-levenshtein") } }),
  },
  leven: {
    package: "leven",
    benchmarks: DISTANCE,
    load: async () => {
      const { closestMatch, default: leven } = await esm("leven/index.js");
      return {
        pairs: { levenshtein: leven },
        ...upTo((one, other, most) => leven(one, other, { maxDistance: most })),
        closest: (typed, words, limit) =>
          closestMatch(typed, words, limit === undefined ? undefined : { maxDistance: limit }),
      };
    },
  },
  levenjs: {
    package: "levenjs",
    benchmarks: DISTANCE,
    load: async () =>
      (({ default: levenjs }) => ({ pairs: { levenshtein: (one, other) => levenjs(one, other) }, ...upTo(levenjs) }))(
        await esm("levenjs/index.js"),
      ),
  },
  ukkonen: {
    package: "ukkonen",
    benchmarks: DISTANCE,
    load: async () => ({
      pairs: { levenshtein: (one, other) => load("ukkonen")(one, other) },
      ...upTo(load("ukkonen")),
    }),
  },
  talisman: {
    package: "talisman",
    benchmarks: DISTANCE,
    load: async () => {
      const metric = (name) => load(`talisman/metrics/${name}`);
      const [common, rating, prefix, suffix] = ["lcs", "mra", "prefix", "suffix"].map(metric);
      const pairs = {
        levenshtein: metric("levenshtein"),
        osa: metric("damerau-levenshtein"),
        hamming: metric("hamming"),
        jaro: metric("jaro"),
        jaroWinkler: metric("jaro-winkler"),
        commonSubstring: (one, other) => common.similarity(one, other) * Math.max(one.length, other.length),
        ratcliffObershelp: metric("ratcliff-obershelp").similarity,
        smithWaterman: metric("smith-waterman"),
        bagDistance: metric("bag"),
        matchRating: (one, other) => rating(one, other).similarity,
        commonPrefix: (one, other) => prefix.similarity(one, other) * Math.min(one.length, other.length),
        commonSuffix: (one, other) => suffix.similarity(one, other) * Math.min(one.length, other.length),
        lengthSimilarity: metric("length").similarity,
        sift4: metric("sift4"),
      };
      return { pairs };
    },
  },
  "rapidfuzz-js": {
    package: "rapidfuzz-js",
    benchmarks: [...DISTANCE, "memory", "edit-operations", "break-even"],
    load: async () => {
      const { bestMatch, createMatcher, createScorer, isMatch } = await esm("rapidfuzz-js/dist/index.js");
      const fuzz = await esm("rapidfuzz-js/dist/fuzz/index.js");
      const from = (name) => esm(`rapidfuzz-js/dist/algorithms/${name}/index.js`);
      const { distance, editops, normalizedSimilarity, opcodes } = await from("levenshtein");
      const { distance: osaDistance } = await from("osa");
      const [dice, cosine, tversky] = await Promise.all(
        ["dice", "cosine", "tversky"].map(async (name) => (await from(name)).similarity),
      );
      const LETTERS = { gramSize: 1 };
      const EVEN = { gramSize: 1, alpha: 1, beta: 1 };
      const scorer = createScorer(distance);
      const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
      return {
        pairs: {
          levenshtein: distance,
          osa: osaDistance,
          damerau: (await from("damerauLevenshtein")).distance,
          indel: (await from("indel")).distance,
          lcs: (await from("lcs")).similarity,
          hamming: (await from("hamming")).distance,
          jaro: (await from("jaro")).similarity,
          jaroWinkler: (await from("jaroWinkler")).similarity,
          ratio: fuzz.ratio,
          partialRatio: fuzz.partialRatio,
          tokenSortRatio: fuzz.tokenSortRatio,
          tokenSetRatio: fuzz.tokenSetRatio,
          tokenRatio: fuzz.tokenRatio,
          partialTokenSortRatio: fuzz.partialTokenSortRatio,
          partialTokenSetRatio: fuzz.partialTokenSetRatio,
          partialTokenRatio: fuzz.partialTokenRatio,
          weightedRatio: fuzz.weightedRatio,
          similarity: normalizedSimilarity,
          dice: (one, other) => dice(one, other, LETTERS),
          cosine: (one, other) => cosine(one, other, LETTERS),
          dicePairs: dice,
          cosinePairs: cosine,
          tversky: (one, other) => tversky(one, other, EVEN),
          commonPrefix: (await from("prefix")).similarity,
          commonSuffix: (await from("postfix")).similarity,
        },
        // Above the threshold its score is undefined.
        limited: (one, other, most) => scorer.score(one, other, { threshold: most }) ?? most + 1,
        bounded: (one, other, most) =>
          most === Number.POSITIVE_INFINITY
            ? distance(one, other)
            : (scorer.score(one, other, { threshold: most }) ?? most + 1),
        isWithin: (one, other, most) => isMatch(scorer, one, other, { threshold: most }),
        closest: (typed, words, limit) => bestMatch(typed, words, { scorer, threshold: limit })?.item,
        prepare: (words) => {
          const made = createMatcher(words, { scorer });
          return (typed, limit) => made.best(typed, { threshold: limit })?.item;
        },
        duplicates: (words, limit) => {
          const made = createMatcher(words, { scorer });
          const pairs = [];
          for (let i = 0; i < words.length; i++) {
            for (const { key } of made.search(words[i], { threshold: limit, limit: null }))
              if (key > i) pairs.push([i, key]);
          }
          return pairs;
        },
        several: (words, limit, count) => {
          const made = createMatcher(words, { scorer });
          return (typed) => made.search(typed, { threshold: limit, limit: count }).map(({ item }) => item);
        },
        swaps: (words, limit) => {
          const made = createMatcher(words, { scorer: createScorer(osaDistance) });
          return (typed) => made.best(typed, { threshold: limit })?.item;
        },
        folded: (words, limit) => {
          const made = createMatcher(words, { scorer, normalize: plain });
          return (typed) => made.best(typed, { threshold: limit })?.item;
        },
        ranking: (words, measure, count) => {
          const made = createMatcher(words, {
            scorer: createScorer(measure === "similarity" ? normalizedSimilarity : fuzz[measure]),
          });
          return count === 1
            ? (typed) => [made.best(typed)?.item]
            : (typed) => made.search(typed, { limit: count }).map(({ item }) => item);
        },
        operations: editops,
        blocks: opcodes,
        steps: ({ operations }) =>
          operations.map(({ tag, srcPos, destPos, srcStart, srcEnd, destStart, destEnd }) =>
            srcPos === undefined
              ? { tag, from: srcStart, fromEnd: srcEnd, to: destStart, toEnd: destEnd }
              : { tag, from: srcPos, to: destPos },
          ),
      };
    },
  },
  "rapid-fuzzy": {
    package: "rapid-fuzzy",
    benchmarks: DISTANCE,
    load: async () => {
      const rapid = load("rapid-fuzzy");
      const { levenshteinBatch, levenshteinManyU32, normalizedLevenshteinManyF64, weightedRatioManyF64 } = rapid;
      // Its ratios go from 0 to 1.
      const percent = (ratio) => (one, other) => ratio(one, other) * 100;
      const closest = (typed, words, limit) => {
        const far = levenshteinManyU32(typed, words, limit);
        let most = limit ?? Number.POSITIVE_INFINITY;
        let best;
        for (let i = 0; i < far.length; i++) {
          if (far[i] > most) continue;
          most = far[i] - 1;
          best = i;
        }
        return words[best];
      };
      const byScore = (many) => (words, count) => (typed) => {
        const scores = many(typed, words);
        const kept = [];
        for (let i = 0; i < scores.length; i++) {
          if (kept.length === count && scores[i] <= scores[kept.at(-1)]) continue;
          let at = kept.length;
          while (at > 0 && scores[kept[at - 1]] < scores[i]) at--;
          kept.splice(at, 0, i);
          if (kept.length > count) kept.pop();
        }
        return kept.map((i) => words[i]);
      };
      const ranked = {
        similarity: byScore(normalizedLevenshteinManyF64),
        ratio: byScore(rapid.normalizedIndelManyF64),
        weightedRatio: byScore(weightedRatioManyF64),
      };
      return {
        pairs: {
          levenshtein: rapid.levenshtein,
          damerau: rapid.damerauLevenshtein,
          indel: rapid.indel,
          hamming: rapid.hamming,
          jaro: rapid.jaro,
          jaroWinkler: rapid.jaroWinkler,
          similarity: rapid.normalizedLevenshtein,
          ratio: percent(rapid.normalizedIndel),
          partialRatio: percent(rapid.partialRatio),
          tokenSortRatio: percent(rapid.tokenSortRatio),
          tokenSetRatio: percent(rapid.tokenSetRatio),
          weightedRatio: percent(rapid.weightedRatio),
          dicePairs: rapid.sorensenDice,
        },
        closest,
        every: levenshteinManyU32,
        batch: levenshteinBatch,
        ranking: (words, measure, count) => ranked[measure](words, count),
      };
    },
  },
  "string-metrics-wasm": {
    package: "@3leaps/string-metrics-wasm",
    benchmarks: DISTANCE,
    load: async () => {
      const wasm = await esm("@3leaps/string-metrics-wasm/dist/index.js");
      const { extract, extractOne, levenshtein } = wasm;
      const scorer = (one, other) => -levenshtein(one, other);
      const cutoff = (limit) => (limit === undefined ? Number.NEGATIVE_INFINITY : -limit);
      return {
        pairs: {
          levenshtein,
          osa: wasm.osa_distance,
          damerau: wasm.damerau_levenshtein,
          indel: wasm.indel_distance,
          lcs: wasm.lcs_seq_similarity,
          jaro: wasm.jaro,
          jaroWinkler: wasm.jaro_winkler,
          ratio: wasm.ratio,
          partialRatio: wasm.partialRatio,
          tokenSortRatio: wasm.tokenSortRatio,
          tokenSetRatio: wasm.tokenSetRatio,
          similarity: wasm.normalized_levenshtein,
        },
        closest: (typed, words, limit) => extractOne(typed, words, { scorer, scoreCutoff: cutoff(limit) })?.choice,
        several: (words, limit, count) => (typed) =>
          extract(typed, words, { scorer, scoreCutoff: cutoff(limit), limit: count }).map(({ choice }) => choice),
        ranking: (words, measure, count) => {
          const scorer = { ratio: wasm.ratio, similarity: wasm.normalized_levenshtein }[measure];
          if (!scorer) return undefined;
          const options = { scorer, limit: count };
          return count === 1
            ? (typed) => [extractOne(typed, words, options)?.choice]
            : (typed) => extract(typed, words, options).map(({ choice }) => choice);
        },
      };
    },
  },
  "distance-wasm": {
    package: "@nlptools/distance-wasm",
    benchmarks: DISTANCE,
    load: async () => {
      const wasm = await esm("@nlptools/distance-wasm/distance_wasm.js");
      const { Algorithm, find_best_match: findBest, FuzzySearch, prefix, suffix } = wasm;
      return {
        pairs: {
          levenshtein: wasm.levenshtein,
          damerau: wasm.damerau_levenshtein,
          lcs: wasm.lcs_seq,
          hamming: wasm.hamming,
          jaro: wasm.jaro,
          jaroWinkler: wasm.jarowinkler,
          similarity: wasm.levenshtein_normalized,
          commonSubstring: wasm.lcs_str,
          ratcliffObershelp: wasm.ratcliff_obershelp,
          smithWaterman: wasm.smith_waterman,
          needlemanWunsch: wasm.needleman_wunsch,
          gotoh: wasm.gotoh,
          dice: wasm.sorensen,
          jaccard: wasm.jaccard,
          jaccardPairs: wasm.jaccard_bigram,
          cosine: wasm.cosine,
          cosinePairs: wasm.cosine_bigram,
          overlap: wasm.overlap,
          tversky: wasm.tversky,
          bagDistance: wasm.bag_distance,
          mongeElkan: wasm.monge_elkan,
          matchRating: wasm.mra,
          commonPrefix: (one, other) => prefix(one, other) * Math.max(one.length, other.length),
          commonSuffix: (one, other) => suffix(one, other) * Math.max(one.length, other.length),
          lengthSimilarity: wasm.length,
          sift4: wasm.sift4_simple,
        },
        // Its searches rank by a likeness from 0 to 1 and by nothing else.
        ranking: (words, measure, count) => {
          if (measure !== "similarity") return undefined;
          const search = new FuzzySearch(words, Algorithm.Levenshtein, 0, true);
          return (typed) => search.search(typed, count).map(({ index }) => words[index]);
        },
        best: (words, measure) =>
          measure === "similarity" &&
          ((typed) => [words[findBest(typed, words, Algorithm.Levenshtein, 0, true).index]]),
        records: (rows, weights) => {
          const search = new wasm.MultiKeyFuzzySearch(
            rows.flat(),
            weights.length,
            Float64Array.from(weights),
            Algorithm.Levenshtein,
            0,
            true,
          );
          return (typed) => search.search(typed, 1)[0]?.index;
        },
      };
    },
  },
  didyoumean2: {
    package: "didyoumean2",
    benchmarks: ["list", "modes"],
    load: async () => {
      const loaded = load("didyoumean2");
      const didYouMean = loaded.default ?? loaded;
      // It folds case and accents and trims by default. That is off, but for the task that asks for it.
      const plain = { caseSensitive: true, deburr: false, trimSpaces: false, thresholdType: "edit-distance" };
      return {
        closest: (typed, words, limit) => didYouMean(typed, words, { ...plain, threshold: limit ?? 1000 }) ?? undefined,
        several: (words, limit, count) => (typed) =>
          didYouMean(typed, words, { ...plain, threshold: limit ?? 1000, returnType: "all-sorted-matches" }).slice(
            0,
            count,
          ),
        folded: (words, limit) => (typed) =>
          didYouMean(typed, words, { thresholdType: "edit-distance", trimSpaces: false, threshold: limit }) ??
          undefined,
      };
    },
  },
  "symspell-ts": {
    package: "symspell-ts",
    benchmarks: INDEX,
    load: async () => {
      const { SymSpell, Verbosity } = await esm("symspell-ts/dist/index.js");
      return symSpell(SymSpell, Verbosity);
    },
  },
  "node-symspell": {
    package: "node-symspell",
    benchmarks: INDEX,
    load: async () => {
      const loaded = load("node-symspell");
      const Base = loaded.default ?? loaded;
      class SymSpell extends Base {
        constructor(_, limit, prefix) {
          super(limit, prefix);
        }
      }
      return symSpell(SymSpell, { Top: 0, All: 2 });
    },
  },
  "mnemonist (SymSpell)": {
    package: "mnemonist",
    benchmarks: INDEX,
    load: async () => {
      const SymSpell = load("mnemonist/symspell");
      const build = (words, limit, verbosity) => {
        const index = new SymSpell({ maxDistance: limit, verbosity });
        for (const word of words) index.add(word);
        return index;
      };
      return {
        measure: load("fastest-levenshtein").distance,
        within: (words, limit) => {
          const index = build(words, limit, 2);
          return (typed) => index.search(typed).map(({ term }) => term);
        },
        swaps: (words, limit) => {
          const index = build(words, limit, 0);
          return (typed) => index.search(typed)[0]?.term;
        },
      };
    },
  },
  "spellchecker-wasm": {
    package: "spellchecker-wasm",
    // Its list is split at spaces, so names of two words cannot be put in.
    benchmarks: ["list", "modes", "memory", "indexes", "break-even"],
    load: async () => {
      const { SpellcheckerWasm } = await esm("spellchecker-wasm/lib/esm/index.js");
      const build = async (words, limit) => {
        if (words.some((word) => /\s/.test(word)))
          throw new Error("its list is split at spaces, so it cannot hold these names");
        const folder = mkdtempSync(join(tmpdir(), "benchmark-words-"));
        try {
          writeFileSync(join(folder, "words.txt"), words.map((word) => `${word} 1\n`).join(""));
          const checker = new SpellcheckerWasm();
          await checker.prepareSpellchecker(
            installed("spellchecker-wasm/lib/spellchecker-wasm.wasm"),
            join(folder, "words.txt"),
            undefined,
            { dictionaryEditDistance: limit, countThreshold: 1 },
          );
          return checker;
        } finally {
          rmSync(folder, { recursive: true, force: true });
        }
      };
      // Its memory is WebAssembly's own, which Node does not count.
      const outside = (checker) => () => checker.wasmSymSpell.memory.buffer.byteLength;
      return {
        measure: load("fastest-levenshtein").distance,
        within: async (words, limit) => {
          const checker = await build(words, limit);
          const options = { verbosity: 2, maxEditDistance: limit, includeSelf: true };
          return Object.assign((typed) => checker.suggest(typed, options).map(({ term }) => term), {
            outside: outside(checker),
          });
        },
        swaps: async (words, limit) => {
          const checker = await build(words, limit);
          const options = { verbosity: 0, maxEditDistance: limit, includeSelf: true };
          return (typed) => checker.suggest(typed, options)[0]?.term;
        },
      };
    },
  },
  "mnemonist (Pass-Join)": {
    package: "mnemonist",
    benchmarks: INDEX,
    load: async () => {
      const Passjoin = load("mnemonist/passjoin-index");
      const { distance } = load("fastest-levenshtein");
      return {
        measure: distance,
        within: (words, limit) => {
          const index = new Passjoin(distance, limit);
          for (const word of words) index.add(word);
          return (typed) => [...index.search(typed)];
        },
      };
    },
  },
  "mnemonist (BK-tree)": {
    package: "mnemonist",
    benchmarks: INDEX,
    load: async () => {
      const BKTree = load("mnemonist/bk-tree");
      const { distance } = load("fastest-levenshtein");
      return {
        measure: distance,
        within: (words, limit) => {
          const index = new BKTree(distance);
          for (const word of words) index.add(word);
          return (typed) => index.search(limit, typed).map(({ item }) => item);
        },
      };
    },
  },
  liblevenshtein: {
    package: "liblevenshtein",
    benchmarks: INDEX,
    load: async () => {
      const { Builder } = load("liblevenshtein");
      const find = (words, limit, algorithm, most) => {
        if (limit === undefined) return undefined;
        const made = new Builder()
          .dictionary(words.slice(), false)
          .algorithm(algorithm)
          .include_distance(false)
          .case_insensitive_sort(false);
        const automaton = (
          most === undefined ? made.sort_candidates(false) : made.sort_candidates(true).maximum_candidates(most)
        ).build();
        return (typed) => automaton.transduce(typed, limit);
      };
      const one = (found) => found && ((typed) => found(typed)[0]);
      return {
        measure: load("fastest-levenshtein").distance,
        prepare: (words, limit) => one(find(words, limit, "standard", 1)),
        within: (words, limit) => find(words, limit, "standard"),
        several: (words, limit, count) => find(words, limit, "standard", count),
        swaps: (words, limit) => one(find(words, limit, "transposition", 1)),
      };
    },
  },
  "fastest-damerau-levenshtein": {
    package: "fastest-damerau-levenshtein",
    benchmarks: ["modes", "measures"],
    load: async () => {
      const { closest, compare } = load("fastest-damerau-levenshtein");
      return {
        pairs: { damerau: (one, other) => compare(one, other).distance },
        swaps: (words, limit) => (typed) => closest(typed, words, { cutoff: limit }).text ?? undefined,
      };
    },
  },
  "damerau-levenshtein": {
    package: "damerau-levenshtein",
    benchmarks: ["modes", "measures"],
    load: async () => {
      const compare = load("damerau-levenshtein");
      return { pairs: { osa: (one, other) => compare(one, other).steps } };
    },
  },
};
// Two packages from other authors' benchmarks, in those only.
const theirs = (name, distance) => ({
  package: name,
  benchmarks: ["their-benchmark", "their-benchmark-js-levenshtein", "their-benchmark-leven"],
  load: async () => ({ pairs: { levenshtein: await distance() } }),
});
PACKAGES["fast-levenshtein"] = theirs("fast-levenshtein", () => load("fast-levenshtein").get);
PACKAGES["levenshtein-edit-distance"] = theirs(
  "levenshtein-edit-distance",
  async () => (await esm("levenshtein-edit-distance/index.js")).levenshteinEditDistance,
);
// The benchmark of lookups with and without an index needs two of ours, so it is named there by what is called.
PACKAGES[`${OURS}, matcher`] = { ...PACKAGES[OURS], benchmarks: ["break-even"], ask: "prepare" };
PACKAGES[`${OURS}, closest`] = { ...PACKAGES[OURS], benchmarks: ["break-even"], ask: "closest" };
