// The benchmarks that other packages publish, run here.
import { benchmarkName, capital, letters, measure, within } from "../../compare/labels.mjs";
import { comparisonAt, fewPairs } from "../../compare/results.mjs";
import { lines } from "./lines.mjs";
import { tally } from "./marks.mjs";
import { stripsOf } from "./strips.mjs";
import { thousands } from "./style.mjs";

export const theirCharts = {};

// ---- Other people's own tests ----

export const theirs = (t, benchmark) =>
  `${t("The strings and the work are its author's, run with every package.", "作者が公開しているベンチマークと同じ内容を、全ライブラリで実行。")}${fewPairs(benchmark, t) ? t(` Only ${fewPairs(benchmark, t)} of strings, so a processor can learn them.`, `文字列は${fewPairs(benchmark, t)}だけなので、プロセッサーが覚えてしまうことがある。`) : ""}`;
const perSecond = (benchmark) => (value, length) => {
  const { calls } = benchmark.tasks.find((task) => task.length === length);
  return 1e9 / (value * calls);
};
const theirLines =
  (name, { rate = false, label = (t) => t("characters in each string", "それぞれの文字数"), panels } = {}) =>
  (results, t) => {
    const benchmark = results.benchmarks[name];
    if (!benchmark) return undefined;
    const comparisons = benchmark.tasks.map((_task, at) => comparisonAt(benchmark, at)).filter(Boolean);
    return lines(results, t, {
      benchmark,
      benchmarks: [name],
      panels: panels ? panels(benchmark) : [{ pick: () => true }],
      across: { x: ({ length }) => length, log: true, label: label(t), say: (length) => letters(length, t) },
      title: `${benchmarkName(name, t)}${t(":", "：")}\n${tally(t, comparisons)}`,
      says: [theirs(t, benchmark)],
      ...(rate
        ? {
            convert: perSecond(benchmark),
            unit: t(
              `times a second through all ${benchmark.tasks[0].calls} pairs`,
              `${benchmark.tasks[0].calls}組すべてを1秒に何回処理できるか`,
            ),
            symbol: t("a second", "回/秒"),
          }
        : {}),
    });
  };
const inWords = ({ size }, t) => t(`${thousands(size)} words`, `${thousands(size)}語`);
const theirStrips = (name, options = {}) =>
  stripsOf(name, {
    ...options,
    says: (t, benchmark) => [theirs(t, benchmark), ...(options.says?.(t, benchmark) ?? [])],
  });

theirCharts["their-benchmark"] = theirLines("their-benchmark", { rate: true });
theirCharts["their-benchmark-js-levenshtein"] = theirStrips("their-benchmark-js-levenshtein");
theirCharts["their-benchmark-levenjs"] = theirStrips("their-benchmark-levenjs");
theirCharts["their-benchmark-ukkonen"] = theirStrips("their-benchmark-ukkonen");
theirCharts["their-benchmark-rapid-fuzzy"] = theirStrips("their-benchmark-rapid-fuzzy", {
  label: ({ measure: by }, t) => measure(by, t),
});
theirCharts["their-benchmark-rapidfuzz-js"] = theirLines("their-benchmark-rapidfuzz-js");
theirCharts["their-benchmark-rapidfuzz-ratios"] = theirStrips("their-benchmark-rapidfuzz-ratios", {
  pick: ({ length }) => [7, 63, 511].includes(length),
  says: (t) => [t("One string against 200 others of the same length.", "一つの文字列を、同じ長さの200個と比べる。")],
  picked: (t) => [t("At three of the lengths; the table has all of them.", "長さは3種類だけを載せ、全部は表にある。")],
});
theirCharts["their-benchmark-string-metrics-wasm"] = theirStrips("their-benchmark-string-metrics-wasm");
theirCharts["their-benchmark-distance-wasm"] = theirStrips("their-benchmark-distance-wasm", {
  pick: ({ kind }) => kind === "medium",
  label: ({ measure: by }, t) => measure(by, t),
  picked: (t) => [
    t(
      "Its medium strings; the table has the short and the long ones too.",
      "中くらいの文字列。短いものと長いものは表にある。",
    ),
  ],
});
theirCharts["their-benchmark-fastest-damerau-levenshtein"] = theirLines("their-benchmark-fastest-damerau-levenshtein");
theirCharts["their-benchmark-symspell"] = theirStrips("their-benchmark-symspell", {
  group: inWords,
  label: ({ limit }, t) => capital(within(limit, t)),
  says: (t) => [t("A swap counts as one edit.", "入れ替えは1文字違いと数える。")],
});
theirCharts["their-benchmark-mnemonist"] = theirStrips("their-benchmark-mnemonist", {
  group: inWords,
  label: ({ limit }, t) => t(`Every one ${within(limit, t)}`, `${within(limit, t)}の単語すべて`),
});
