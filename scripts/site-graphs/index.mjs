// The data of the graphs on the site. Each stands where a page has the picture of the same name: that is for GitHub, npm and pages
// without scripts, and this has every test and every package of the benchmark.
import { spaced } from "../../compare/figures.mjs";
import { bestOf, capital, kind, letters, listName, matching, measure, within } from "../../compare/labels.mjs";
import { place, scoreText } from "../../compare/overall.mjs";
import { sources } from "../charts/marks.mjs";
import { typedWords } from "../charts/real-lists.mjs";
import { thousands } from "../charts/style.mjs";
import { CHARTS } from "../charts.mjs";
import { cores } from "./cores.mjs";
import { cost } from "./cost.mjs";
import { everyTest } from "./every-test.mjs";
import { features, headToHead } from "./grids.mjs";
import { indexWork } from "./index-work.mjs";
import { found, platforms } from "./rows.mjs";
import { ofBenchmark, ofComputers, ofLanguages, ofValues } from "./tests.mjs";

// ---- What a test is called, and which group it is in ----

const limits = ({ limit }, t) => capital(within(limit, t));
const texts = ({ kind: how }, t) => capital(kind(how, t));
const words = ({ size }, t) => t(`${thousands(size)} words`, `${thousands(size)}語`);
const inList = ({ list, size }, t) => `${listName(list, t)}${t(` (${thousands(size)})`, `（${thousands(size)}語）`)}`;
const byMeasure = ({ measure: by }, t) => measure(by, t);
const byLength = (label = (t) => t("characters in each string", "それぞれの文字数")) => ({
  x: ({ length }) => length,
  say: ({ length }, t) => letters(length, t),
  log: true,
  label,
});
const bySize = {
  x: ({ size }) => size,
  say: words,
  log: true,
  label: (t) => t("words in the list", "リストの単語数"),
};

// ---- The graphs of one benchmark ----

const realLists = (options) =>
  ofBenchmark("real-lists", {
    group: limits,
    label: inList,
    about: (t) => [
      t(
        "The time to find the closest word. Packages that can build an index do so first.",
        "いちばん近い単語を探す時間。索引を作れるライブラリは、作ってから測定。",
      ),
      typedWords(t),
    ],
    ...options,
  });
const JAPANESE = ["readings", "written", "names-kanji", "cities-japanese"];
const pairs = (name) =>
  ofBenchmark(name, { group: texts, label: ({ length }, t) => letters(length, t), across: byLength() });
const byStrings = (name, first = "names") =>
  ofBenchmark(name, { group: texts, label: byMeasure, first: { kind: first } });
const theirLengths = (name, options) =>
  ofBenchmark(name, { label: ({ length }, t) => letters(length, t), across: byLength(), ...options });

const ONE_BENCHMARK = {
  "real-lists": realLists({ first: { limit: 2 } }),
  japanese: realLists({
    title: (t) => t("The closest word in Japanese lists", "日本語のリストから、いちばん近い単語"),
    pick: ({ list }) => JAPANESE.includes(list),
    first: { limit: 2 },
    about: (t) => [
      t(
        "The typos are those of Japanese input: a missing voiced mark, a small letter for a large one, a っ or ー too many or too few.",
        "間違いは日本語入力でよくあるもの：濁点の抜け、大きい文字と小さい文字の間違い、「っ」や「ー」の過不足。",
      ),
    ],
  }),
  growth: ofBenchmark("list", {
    group: limits,
    label: words,
    across: bySize,
    first: { limit: 2 },
    about: (t) => [
      t(
        "The words are made up, because those can be made in any number.",
        "好きな数だけ用意できるように、架空の単語を使用。",
      ),
      typedWords(t),
    ],
  }),
  "word-length": ofBenchmark("word-length", {
    label: ({ length }, t) => letters(length, t),
    across: byLength((t) => t("characters in the query", "入力の文字数")),
  }),
  edits: ofBenchmark("edits", {
    label: limits,
    across: {
      x: ({ limit }) => limit ?? 4,
      say: limits,
      label: (t) => t("edits allowed", "何文字違いまで許すか"),
    },
  }),
  unlucky: ofBenchmark("unlucky", {
    group: ({ kind: how }, t) => matching(how, t, true),
    label: ({ list, size, limit }, t) => [
      t(
        `${thousands(size)} ${listName(list, t)}`,
        `${thousands(size)}${list === "order numbers" ? "件の" : "語の"}${listName(list, t)}`,
      ),
      within(limit, t),
    ],
  }),
  modes: ofBenchmark("modes"),
  duplicates: ofBenchmark("duplicates", {
    label: ({ size, kind: names }, t) =>
      t(
        `${thousands(size)} ${names} names`,
        `${names === "Japanese" ? "日本人の名前" : "架空の名前"}${thousands(size)}件`,
      ),
  }),
  short: pairs("short"),
  long: pairs("long"),
  limit: ofBenchmark("limit", {
    group: texts,
    label: ({ length, limit }, t) => `${letters(length, t)}${t(", limit ", "、上限")}${limit}`,
  }),
  batches: ofBenchmark("batches"),
  measures: byStrings("measures"),
  ratios: byStrings("ratios"),
  extra: byStrings("extra"),
  ranking: ofBenchmark("ranking", {
    group: (task, t) => capital(bestOf(task, t)),
    label: byMeasure,
  }),
  records: ofBenchmark("records"),
  "edit-operations": ofBenchmark("edit-operations"),
  "break-even": ofBenchmark("break-even", {
    label: ({ questions }, t) =>
      t(`${thousands(questions)} lookup${questions === 1 ? "" : "s"}`, `${thousands(questions)}回`),
    across: {
      x: ({ questions }) => questions,
      say: ({ questions }, t) =>
        t(`${thousands(questions)} lookup${questions === 1 ? "" : "s"}`, `${thousands(questions)}回`),
      log: true,
      label: (t) => t("lookups", "検索の回数"),
    },
  }),
  "their-benchmark": theirLengths("their-benchmark", {
    higher: true,
    convert: (time, { calls }) => 1e9 / (time * calls),
    unit: (t, { tasks: [{ calls }] }) =>
      t(`times a second through all ${calls} pairs`, `${calls}組すべてを1秒に何回処理できるか`),
  }),
  "their-benchmark-js-levenshtein": ofBenchmark("their-benchmark-js-levenshtein"),
  "their-benchmark-levenjs": ofBenchmark("their-benchmark-levenjs"),
  "their-benchmark-ukkonen": ofBenchmark("their-benchmark-ukkonen"),
  "their-benchmark-rapid-fuzzy": ofBenchmark("their-benchmark-rapid-fuzzy", { label: byMeasure }),
  "their-benchmark-rapidfuzz-js": theirLengths("their-benchmark-rapidfuzz-js"),
  "their-benchmark-rapidfuzz-ratios": theirLengths("their-benchmark-rapidfuzz-ratios", { group: byMeasure }),
  "their-benchmark-string-metrics-wasm": ofBenchmark("their-benchmark-string-metrics-wasm"),
  "their-benchmark-distance-wasm": byStrings("their-benchmark-distance-wasm", "medium"),
  "their-benchmark-fastest-damerau-levenshtein": theirLengths("their-benchmark-fastest-damerau-levenshtein"),
  "their-benchmark-symspell": ofBenchmark("their-benchmark-symspell", { group: words, label: limits }),
  "their-benchmark-mnemonist": ofBenchmark("their-benchmark-mnemonist", {
    group: words,
    label: ({ limit }, t) => t(`Every one ${within(limit, t)}`, `${within(limit, t)}の単語すべて`),
  }),
};

// ---- The others, from what their pictures are drawn from ----

const ranked = ({ words, figures: { packages, share } }, t) => ({
  ...ofValues(words, {
    unit: t("score, 1.0 is the fastest in every test", "スコア（どのテストでも最速なら1.0）"),
    symbol: "",
    label: t("Score", "スコア"),
    noted: t("Tasks", "対応している処理"),
    packages: packages.map((each) => ({
      id: each.name,
      name: each.name,
      version: each.version,
      language: each.written,
      value: each.score,
      shown: scoreText(each.score),
      rank: place(each.rank, t),
      note: share(each),
    })),
  }),
  notes: words.notes,
});

const machines = ({ words, figures: { items } }, t, results) => ({
  ...ofComputers(results, t, words, items),
  notes: words.notes,
});

const wait = ({ words, figures: { own, items, line, follow } }, t) => ({
  ...ofComputers(own, t, words, items),
  source: sources(own, t, [], { versions: false }),
  groups: [{ name: "", finding: words.title[1] }],
  notes: words.notes,
  line,
  follow,
});

const FROM_PICTURES = {
  "every-test": everyTest,
  wait,
  cores,
  cost,
  "cost-download": cost,
  "index-work": indexWork,
  languages: ofLanguages,
  machines,
  found,
  platforms,
  features,
};
for (const id of ["javascript", "python", "cpp", "rust"]) {
  FROM_PICTURES[`overall-${id}`] = ranked;
  FROM_PICTURES[`head-to-head-${id}`] = headToHead;
}

const inJapanese = (data) =>
  JSON.parse(JSON.stringify(data), (_key, value) => (typeof value === "string" ? spaced(value) : value));

/** Every graph there are figures for, as { growth: { en, ja }, ... }. */
export function siteGraphs(results) {
  const all = {};
  for (const name of [...Object.keys(ONE_BENCHMARK), ...Object.keys(FROM_PICTURES)])
    for (const language of ["en", "ja"]) {
      const t = (en, ja) => (language === "ja" ? ja : en);
      const picture = CHARTS[name](results, t);
      if (!picture) continue;
      const data = ONE_BENCHMARK[name]
        ? ONE_BENCHMARK[name](results, t, picture.words)
        : FROM_PICTURES[name](picture, t, results);
      all[name] = { ...all[name], [language]: language === "ja" ? inJapanese(data) : data };
    }
  return all;
}
