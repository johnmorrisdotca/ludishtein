// Comparing two strings: the distances, the scores, many pairs at once, records and edit operations.
import { benchmarkName, bestOf, capital, kind as kindOf, letters, measure } from "../../compare/labels.mjs";
import { comparisonAt } from "../../compare/results.mjs";
import { lines } from "./lines.mjs";
import { tally } from "./marks.mjs";
import { stripsOf } from "./strips.mjs";

export const pairCharts = {};

const pairLines = (name) => (results, t) => {
  const benchmark = results.benchmarks[name];
  if (!benchmark) return undefined;
  const comparisons = benchmark.tasks.map((_task, at) => comparisonAt(benchmark, at));
  return lines(results, t, {
    benchmark,
    benchmarks: [name],
    panels: ["random", "typing mistakes"].map((kind) => ({
      label: capital(kindOf(kind, t)),
      pick: (task) => task.kind === kind,
    })),
    across: {
      x: ({ length }) => length,
      log: true,
      label: t("characters in each string", "それぞれの文字数"),
      say: (length) => letters(length, t),
    },
    title: `${benchmarkName(name, t)}${t(":", "：")}\n${tally(t, comparisons)}`,
    says: [t("The Levenshtein distance between two strings.", "二つの文字列のレーベンシュタイン距離。")],
  });
};
pairCharts.short = pairLines("short");
pairCharts.long = pairLines("long");

const CHOSEN = [
  [8, 1],
  [32, 3],
  [128, 10],
  [1000, 10],
  [10000, 100],
];
pairCharts.limit = stripsOf("limit", {
  pick: ({ length, limit }) => CHOSEN.some(([one, other]) => one === length && other === limit),
  group: ({ kind: how }, t) => capital(kindOf(how, t)),
  label: ({ length, limit }, t) => `${letters(length, t)}${t(", limit ", "、上限")}${limit}`,
  says: (t) => [t("A package that can give up early may do so.", "途中で打ち切れるものは、打ち切ってよい。")],
  picked: (t) => [
    t("Five of the lengths and limits; the table has all of them.", "長さと上限は代表の5組で、全部は表にある。"),
  ],
});
pairCharts.batches = stripsOf("batches", {
  says: (t) => [
    t(
      "The time for each distance. Where a package has a function for many at once, that is used.",
      "距離一つあたりの時間。まとめて計算する関数があれば、それを使う。",
    ),
  ],
});

const ON_NAMES = (t) => [
  t("On pairs of names; the table has the other texts too.", "名前どうしの結果。ほかの文字列の結果は表にある。"),
];
const measureStrips = (name, says) =>
  stripsOf(name, {
    pick: ({ kind }) => kind === "names",
    label: ({ measure: by }, t) => measure(by, t),
    says,
    picked: ON_NAMES,
  });
pairCharts.measures = measureStrips("measures");
pairCharts.ratios = measureStrips("ratios", (t) => [
  t("The same scores as the ratios of RapidFuzz.", "RapidFuzz の ratio と同じスコア。"),
]);
pairCharts.extra = measureStrips("extra", (t) => [
  t("The measures of ludishtein-match/extra.", "もう一つのエントリーポイント /extra にある計算方法。"),
]);
pairCharts.ranking = stripsOf("ranking", {
  group: (task, t) => capital(bestOf(task, t)),
  label: ({ measure: by }, t) => measure(by, t),
  says: (t) => [
    t(
      "Japanese names in Latin letters. In half of the searches, the family and given names are swapped.",
      "ローマ字の日本人の名前。半分は姓と名を逆にして入力。",
    ),
  ],
});
pairCharts.records = stripsOf("records", {
  says: (t) => [
    t(
      "Japanese names in Latin letters, family and given name in a field each. Each search has one of the two, with a typo.",
      "ローマ字の日本人の名前を、姓と名の2項目に分けたもの。どちらか一方を、1か所間違えて入力。",
    ),
  ],
});
pairCharts["edit-operations"] = stripsOf("edit-operations", {});
