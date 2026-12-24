// The blocks of the benchmarks that other packages publish.
import { compare, factor, isOurs, languageOf, nameOf, OURS } from "../../compare/figures.mjs";
import { lettersHead, measureHead } from "./benchmarks.mjs";
import {
  block,
  bold,
  busyNote,
  join2,
  listing,
  mistakes,
  NOT_YET,
  order,
  oursIn,
  table,
  thousands,
  whose,
} from "./markdown.mjs";

export const theirBlocks = {
  "their-benchmark": (results, t) => {
    const benchmark = results.benchmarks["their-benchmark"];
    if (!benchmark) return NOT_YET(t);
    const ats = benchmark.tasks.map((_task, at) => at);
    const rate = (at, time) => Math.round(1e9 / (time * benchmark.tasks[at].calls)).toLocaleString("en");
    const range = (name) => {
      const by = ats
        .map((at) => compare(oursIn(benchmark, at).time, benchmark.packages[name][at].time))
        .map(({ kind, by: apart }) => (kind === "same" ? 0 : kind === "faster" ? apart : -apart));
      const [low, high] = [Math.min(...by), Math.max(...by)].map((one) =>
        factor(one === 0 ? { kind: "same" } : { kind: one > 0 ? "faster" : "slower", by: Math.abs(one) }, t),
      );
      return low === high ? low : t(`${low} to ${high}`, `${low}〜${high}`);
    };
    return join2(
      t(
        `Times a second through all ${thousands(benchmark.tasks[0].calls)} pairs, by the length of the strings. Higher is better.`,
        `${thousands(benchmark.tasks[0].calls)}組すべてを1秒に何回処理できるかを、文字列の長さごとに示します。大きいほど速いです。`,
      ),
      table(
        [
          t("Package", "ライブラリ"),
          t("Written in", "言語"),
          ...ats.map((at) => `N=${thousands(benchmark.tasks[at].length)}`),
          t(`${OURS} is`, `${OURS} は`),
        ],
        order(benchmark, ats).map((name) => [
          bold(name, nameOf(name, t)),
          languageOf(name, results),
          ...ats.map((at) => {
            const one = benchmark.packages[name][at];
            return one.time === undefined ? "–" : bold(name, `${rate(at, one.time)}${one.wrong ? "\\*" : ""}`);
          }),
          isOurs(name) || ats.some((at) => benchmark.packages[name][at].time === undefined) ? "" : range(name),
        ]),
        2,
      ),
      t(
        "RapidFuzz is C++, called through Python: that is part of its time.",
        "RapidFuzz は Python から呼ぶ C++ で、その呼び出しも時間に含まれます。",
      ),
      mistakes(benchmark, ats, t),
      whose(benchmark, t),
      busyNote(results, ["their-benchmark"], t),
    );
  },
  relative: (results, t) => {
    const benchmark = results.benchmarks["their-benchmark"];
    if (!benchmark) return NOT_YET(t);
    const ats = benchmark.tasks.map((_task, at) => at);
    const shown = (at, one) => {
      const by = one.time / oursIn(benchmark, at).time;
      return `${by >= 10 ? Math.floor(by).toLocaleString("en") : by >= 1 ? (Math.floor(by * 10) / 10).toFixed(1) : (Math.floor(by * 100) / 100).toFixed(2)}×${one.wrong ? "\\*" : ""}`;
    };
    return join2(
      t(
        `How many times as fast ${OURS} is, by the length of the strings. Under 1×, the other package is faster.`,
        "文字列の長さごとに、このライブラリの速さが相手の何倍かを示します。1倍より小さければ、相手のほうが速いという意味です。",
      ),
      table(
        [t("Compared with", "比較相手"), ...ats.map((at) => `N=${thousands(benchmark.tasks[at].length)}`)],
        order(benchmark, ats)
          .filter((name) => !isOurs(name))
          .map((name) => [
            nameOf(name, t),
            ...ats.map((at) => {
              const one = benchmark.packages[name][at];
              return one.time === undefined ? "–" : shown(at, one);
            }),
          ]),
      ),
      busyNote(results, ["their-benchmark"], t),
    );
  },
  "their-benchmark-js-levenshtein": block("their-benchmark-js-levenshtein"),
  "their-benchmark-leven": block("their-benchmark-leven"),
  "their-benchmark-levenjs": block("their-benchmark-levenjs", { wide: 4 }),
  "their-benchmark-ukkonen": block("their-benchmark-ukkonen", { wide: 4 }),
  "their-benchmark-rapid-fuzzy": block("their-benchmark-rapid-fuzzy", { groups: [{ head: measureHead }] }),
  "their-benchmark-rapidfuzz-js": block("their-benchmark-rapidfuzz-js", { groups: [{ head: lettersHead }] }),
  "their-benchmark-rapidfuzz": block("their-benchmark-rapidfuzz"),
  "their-benchmark-rapidfuzz-ratios": block("their-benchmark-rapidfuzz-ratios", { form: listing }),
  "their-benchmark-string-metrics-wasm": block("their-benchmark-string-metrics-wasm", {
    groups: [{ head: measureHead }],
    wide: 4,
  }),
  "their-benchmark-distance-wasm": block("their-benchmark-distance-wasm", { form: listing }),
  "their-benchmark-fastest-damerau-levenshtein": block("their-benchmark-fastest-damerau-levenshtein", {
    groups: [{ head: lettersHead }],
  }),
  "their-benchmark-symspell": block("their-benchmark-symspell"),
  "their-benchmark-mnemonist": block("their-benchmark-mnemonist"),
};
