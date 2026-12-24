// The words and texts every benchmark uses, all from a fixed seed, with the right answers from plain.mjs.
//
// Real words come from words.mjs. Made-up ones are used where an exact size or length is the point: there can be any number of
// them, they are the same on every computer, and they need no licence.
import {
  foldedTask,
  lengthTask,
  limitTask,
  listTask,
  realTasks,
  realWords,
  severalTask,
  swapsTask,
  unluckyTasks,
} from "./list-tasks.mjs";
import { EXTRA, editsTask, lettersTask, MEASURES, measureTask, RATIOS, swapPairsTask, TEXTS } from "./pair-tasks.mjs";
import { SEED, seeded } from "./random-texts.mjs";
import {
  batchTasks,
  duplicatesTask,
  LIMITS,
  memoryTask,
  questionsTask,
  rankingTask,
  recordsTask,
} from "./whole-tasks.mjs";
import { LISTS } from "./words.mjs";

/**
 * The benchmarks. `scale` turns milliseconds into the unit. `tasks` takes the dictionary's file, and whether to make small ones for
 * a quick look. `like` names another benchmark whose packages this one shares.
 */
export const BENCHMARKS = {
  "real-lists": {
    title: "The closest word in real lists",
    unit: "microseconds per lookup",
    scale: 1e3,
    like: "list",
    tasks: async (options) =>
      (
        await Promise.all(
          (options.quick ? ["english", "readings", "dictionary"] : Object.keys(LISTS)).map((list) =>
            realTasks(list, [1, 2], options),
          ),
        )
      ).flat(),
  },
  short: {
    title: "Two short strings, one call at a time",
    unit: "nanoseconds per call",
    scale: 1e6,
    rapid: ["one", "many"],
    tasks: ({ quick }) =>
      ["random", "typing mistakes"].flatMap((kind) => (quick ? [8] : [4, 8, 16, 31]).map((n) => lettersTask(n, kind))),
  },
  long: {
    title: "Two long strings",
    unit: "microseconds per call",
    scale: 1e3,
    like: "short",
    rapid: ["one", "many"],
    tasks: ({ quick }) =>
      ["random", "typing mistakes"].flatMap((kind) =>
        (quick ? [64] : [64, 256, 1024]).map((n) => lettersTask(n, kind)),
      ),
  },
  list: {
    title: "The closest word, by the size of the list",
    unit: "microseconds per lookup",
    scale: 1e3,
    tasks: ({ quick }) =>
      (quick ? [100, 1000] : [100, 1000, 10000, 100000]).flatMap((size) => [
        listTask(size, 1),
        listTask(size, 2),
        listTask(size),
      ]),
  },
  duplicates: {
    title: "Every pair of close entries in one list",
    unit: "milliseconds for the whole list",
    scale: 1,
    tasks: async ({ quick }) => {
      const { words } = await realWords("names");
      const real = (size) => duplicatesTask(size, (i) => words[i], "Japanese");
      return quick ? [real(300)] : [real(1000), real(10000), duplicatesTask(100000, seeded(SEED).name, "made-up")];
    },
  },
  modes: {
    title: "Several suggestions, swaps, case and accents",
    unit: "microseconds per lookup or pair",
    scale: 1e3,
    tasks: async ({ quick }) => {
      const { words, typed } = await realWords("english");
      const english = { words: quick ? words.slice(0, 1000) : words, typed };
      return [
        severalTask(english, 2),
        severalTask(english),
        swapsTask(english, 2),
        swapPairsTask(16),
        foldedTask(english, 2),
      ];
    },
  },
  "word-length": {
    title: "The closest word, by the length of the query",
    unit: "microseconds per lookup",
    scale: 1e3,
    like: "list",
    tasks: ({ quick }) =>
      (quick ? [3, 12] : [3, 4, 6, 8, 12, 16, 24, 32, 33, 48, 64]).map((length) =>
        lengthTask(quick ? 600 : 10000, length, 2),
      ),
  },
  edits: {
    title: "The closest word, by the number of edits allowed",
    unit: "microseconds per lookup",
    scale: 1e3,
    like: "list",
    tasks: (options) => realTasks("english", options.quick ? [0, 1] : [0, 1, 2, 3, undefined], options),
  },
  unlucky: {
    title: "The closest word, harder cases",
    unit: "microseconds per lookup",
    scale: 1e3,
    like: "list",
    tasks: unluckyTasks,
  },
  limit: {
    title: "Two strings: are they within a limit?",
    unit: "nanoseconds per call",
    scale: 1e6,
    like: "short",
    rapid: ["one", "many"],
    tasks: ({ quick }) =>
      Object.entries(LIMITS).flatMap(([length, limits]) =>
        quick && length !== "32"
          ? []
          : limits.flatMap((limit) => ["near", "far"].map((kind) => limitTask(Number(length), limit, kind))),
      ),
  },
  batches: {
    title: "Batch distances",
    unit: "nanoseconds per distance",
    scale: 1e6,
    like: "short",
    tasks: batchTasks,
  },
  "break-even": {
    title: "Many lookups in one list, building the index included",
    unit: "milliseconds for all of them",
    scale: 1,
    tasks: ({ quick }) =>
      (quick ? [1, 10] : [1, 3, 10, 100, 1000, 10000]).map((questions) =>
        questionsTask(quick ? 1000 : 10000, questions, 2),
      ),
  },
  memory: {
    title: "The memory of an index, not counting the words themselves",
    unit: "megabytes",
    scale: 1,
    tasks: ({ quick }) => (quick ? [1000] : [1000, 10000, 100000]).map(memoryTask),
  },
  measures: {
    title: "Every measure, two strings, one call",
    unit: "nanoseconds per call",
    scale: 1e6,
    rapid: ["one", "many"],
    tasks: ({ quick }) =>
      MEASURES.flatMap((measure) => (quick ? ["names"] : TEXTS).map((kind) => measureTask(measure, kind))),
  },
  ratios: {
    title: "Every ratio, two strings, one call",
    unit: "nanoseconds per call",
    scale: 1e6,
    like: "measures",
    rapid: ["one", "many"],
    tasks: ({ quick }) =>
      RATIOS.flatMap((measure) => (quick ? ["names"] : TEXTS.slice(1)).map((kind) => measureTask(measure, kind))),
  },
  ranking: {
    title: "The best matches in a list of names, by a score",
    unit: "microseconds per name",
    scale: 1e3,
    tasks: ({ quick }) =>
      Promise.all(
        (quick ? [100] : [1000, 10000]).flatMap((size) =>
          ["weightedRatio", "ratio", "similarity"].flatMap((measure) =>
            [1, 5].map((count) => rankingTask(size, measure, count)),
          ),
        ),
      ),
  },
  records: {
    title: "The best record by the scores of its fields",
    unit: "microseconds per name",
    scale: 1e3,
    tasks: ({ quick }) => Promise.all((quick ? [100] : [1000, 10000]).map(recordsTask)),
  },
  extra: {
    title: "The measures of ludishtein-match/extra, two strings, one call",
    unit: "nanoseconds per call",
    scale: 1e6,
    rapid: ["one", "many"],
    tasks: ({ quick }) =>
      EXTRA.flatMap((measure) =>
        (quick ? ["names"] : ["names", "sentences"]).map((kind) => measureTask(measure, kind)),
      ),
  },
  "edit-operations": {
    title: "The edits that turn one string into the other",
    unit: "nanoseconds per call",
    scale: 1e6,
    rapid: ["one"],
    tasks: ({ quick }) =>
      ["operations", "blocks"].flatMap((form) =>
        (quick ? ["names"] : TEXTS.filter((kind) => kind !== "paragraphs")).map((kind) => editsTask(form, kind)),
      ),
  },
};
