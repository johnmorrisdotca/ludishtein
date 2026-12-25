// The tables of README.md that stand in for a graph: GitHub and npm take the scripts and the styles out of a README.
import {
  compare,
  factor,
  figure,
  isOurs,
  isRapid,
  nameOf,
  OURS,
  RAPID_ALL,
  times,
  UNITS,
} from "../../compare/figures.mjs";
import { capital, letters, within } from "../../compare/labels.mjs";
import { comparisonAt, fastestFirst } from "../../compare/results.mjs";
import { coresCharts } from "../charts/cores.mjs";
import { everyTestCharts } from "../charts/every-test.mjs";
import { join2, NOT_YET, table, thousands } from "./markdown.mjs";

const STEPS = 20;
/** A share as a bar made of characters. */
const bar = (some, all) => {
  const full = Math.round((some / all) * STEPS);
  return `\`${"█".repeat(full)}${"░".repeat(STEPS - full)}\` ${Math.round((some / all) * 100)}%`;
};
const verdict = (one, t) => (one.kind === "faster" ? `**${factor(one, t)}**` : factor(one, t));
const timeOf = (time, unit) => `${figure(time)} ${UNITS[unit].symbol}`;

export const readmeBlocks = {
  // One test for the top of the README, in both languages: the best known packages, and the fastest SymSpell, which has an index too.
  "at-a-glance"(results) {
    const benchmark = results.benchmarks["real-lists"];
    const at = benchmark.tasks.findIndex(({ list, limit }) => list === "english" && limit === 2);
    const size = thousands(benchmark.tasks[at].size);
    const all = fastestFirst(benchmark, at);
    const ours = all.find(({ name }) => isOurs(name));
    const symSpell = all.find(({ name }) => /symspell/i.test(name));
    const row = (name, cores, time) => {
      const { kind, by } = compare(ours.time, time);
      return [name, cores, `${figure(time)} µs`, kind === "faster" ? `**${times(by)}×**` : ""];
    };
    return join2(
      table(
        [
          "Package / ライブラリ",
          "Cores / コア数",
          "One lookup / 1 回の検索時間",
          `${OURS} is faster by / ${OURS} は何倍速いか`,
        ],
        [
          row(`**${OURS}**`, 1, ours.time),
          ...[RAPID_ALL, symSpell.name, "fastest-levenshtein", "leven"].map((name) => {
            const { time } = all.find((one) => one.name === name);
            return row(
              isRapid(name) ? "RapidFuzz (C++)" : nameOf(name, (en) => en),
              isRapid(name) ? results.cores : 1,
              time,
            );
          }),
        ],
        1,
      ),
      `Finding the closest of ${size} English words, within 2 edits. RapidFuzz, fastest-levenshtein and leven have no index, so each lookup goes through the whole list; ${OURS} and SymSpell make an index once and skip most of it. [Every package in this test](#benchmarks--ベンチマーク), and [the tests where another package is faster](docs/guides/comparison.md#where-other-packages-are-faster).`,
      `英単語 ${size} 語から、2 文字違いまでの範囲でいちばん近い単語を探す時間です。RapidFuzz、fastest-levenshtein、leven には索引がないので、毎回リスト全体を調べます。${OURS} と SymSpell は、最初に一度だけ索引を作り、リストの大部分を省きます。[このテストのすべてのライブラリ](#benchmarks--ベンチマーク)と、[ほかのライブラリのほうが速いテスト](docs/guides/ja/comparison.md#ほかのライブラリのほうが速いテスト)もご覧ください。`,
    );
  },

  // For each kind of task, in how many tests ours is faster than the fastest of the others.
  "every-test"(results, t) {
    const { tests, kinds } = everyTestCharts["every-test"](results, t).figures;
    const against = (of, chosen) =>
      of.flatMap(({ ours, others }) => {
        const other = others.find(({ name }) => chosen(name));
        return other ? [compare(ours, other.time).kind] : [];
      });
    const count = (all, kind) => all.filter((one) => one === kind).length;
    const npm = (name) => !isRapid(name);
    const every = () => true;
    const row = (name, of) => [
      name,
      ...[npm, every].map((chosen) => {
        const all = against(of, chosen);
        return all.length ? bar(count(all, "faster"), all.length) : "–";
      }),
    ];
    const says = (chosen) => {
      const all = against(tests, chosen);
      const [faster, same, slower] = ["faster", "same", "slower"].map((kind) => thousands(count(all, kind)));
      return t(
        `faster in ${faster} of ${thousands(all.length)} tests, about the same in ${same} and slower in ${slower}`,
        `${thousands(all.length)}件のテストのうち、速かったのが${faster}件、ほぼ同じだったのが${same}件、遅かったのが${slower}件`,
      );
    };
    return join2(
      table(
        [
          t("Task", "処理"),
          t("Faster than every other npm package", "npm のどのライブラリよりも速かったテスト"),
          t(
            `Faster than RapidFuzz's C++ on ${results.cores} cores as well`,
            `${results.cores}コアを使う C++ の RapidFuzz も加えた場合`,
          ),
        ],
        [
          ...kinds.map(({ name }, at) =>
            row(
              name,
              tests.filter(({ kind }) => kind === at),
            ),
          ),
          row(t("**All tests**", "**全テスト**"), tests),
        ],
        3,
      ),
      t(
        `Against the npm packages: ${says(npm)}. With RapidFuzz: ${says(every)}. A difference of less than 10% counts as about the same.`,
        `npm のライブラリとの比較：${says(npm)}。RapidFuzz も加えた比較：${says(every)}。差が10%未満なら「ほぼ同じ」に数えています。`,
      ),
    );
  },

  // Many words in one call of the Python version, on one core and on all of them.
  "one-core"(results, t) {
    const chart = coresCharts.cores(results, t);
    if (!chart) return NOT_YET(t);
    const { cores } = results["by-cores"];
    const { rows, unit } = chart.figures.groups[1];
    return table(
      [
        t("List", "リスト"),
        t(`${OURS}, 1 core`, `${OURS}、1コア`),
        t("RapidFuzz, 1 core", "RapidFuzz、1コア"),
        t(`RapidFuzz, ${cores} cores`, `RapidFuzz、${cores}コア`),
        t(`${OURS} on 1 core, against RapidFuzz on ${cores}`, `1コアの ${OURS} は、${cores}コアの RapidFuzz より`),
      ],
      rows.map((row) => [
        row.label,
        ...[row.one[OURS], row.one.RapidFuzz, row.all.RapidFuzz].map((time) => timeOf(time, unit)),
        verdict(row, t),
      ]),
    );
  },

  // From small to large: the size of a list, and the length of two strings.
  "by-size"(results, t) {
    const words = ({ size }) => t(`${thousands(size)} words`, `${thousands(size)}語`);
    const names = ({ size, kind }) =>
      t(
        `${thousands(size)} ${kind} names`,
        `${kind === "Japanese" ? "日本人の名前" : "架空の名前"}${thousands(size)}件`,
      );
    const jobs = [
      [
        "list",
        ({ limit }) => limit === 2,
        t(`Closest word, ${within(2, t)}`, `いちばん近い単語（${within(2, t)}）`),
        words,
      ],
      ["duplicates", () => true, t("Every near-duplicate", "よく似た組をすべて探す"), names],
      ...["short", "long"].map((name) => [
        name,
        ({ kind }) => kind === results.benchmarks[name]?.tasks[0].kind,
        t("Two unrelated strings", "共通点のない二つの文字列"),
        ({ length }) => capital(letters(length, t)),
      ]),
    ];
    const rows = jobs.flatMap(([name, pick, job, size]) => {
      const benchmark = results.benchmarks[name];
      return (benchmark?.tasks ?? []).flatMap((task, at) => {
        const one = pick(task) && comparisonAt(benchmark, at);
        if (!one || one.alone) return [];
        return [
          [
            job,
            size(task),
            timeOf(one.ours.time, benchmark.unit),
            `${nameOf(one.other.name, t)}${t(", ", "、")}${timeOf(one.other.time, benchmark.unit)}`,
            verdict(one, t),
          ],
        ];
      });
    });
    return rows.length
      ? table(
          [
            t("Task", "処理"),
            t("Size", "大きさ"),
            OURS,
            t("Fastest other package", "ほかで最も速いもの"),
            t(`${OURS} is`, `${OURS} は`),
          ],
          rows,
          2,
        )
      : NOT_YET(t);
  },
};
