// Whole jobs on a small computer, the index included: how long each package keeps you waiting.
import { isOurs, OURS, packageOf } from "../../compare/figures.mjs";
import { computerName } from "../../compare/labels.mjs";
import { comparisonAt, smallest } from "../../compare/results.mjs";
import { strips } from "./strips.mjs";
import { thousands } from "./style.mjs";

const BESIDE = "fastest-levenshtein";
/** Milliseconds. A shorter wait is not noticed. */
const INSTANT = 100;

/** The jobs of two benchmarks as one, which both have the time of the whole job. Ours has one time for each: that of the faster way to call it. */
function jobsOf({ "break-even": lookups, duplicates }) {
  const both = [lookups, duplicates];
  const names = [...new Set(both.flatMap(({ packages }) => Object.keys(packages)))];
  const each = (name) => both.flatMap(({ tasks, packages }) => packages[name] ?? tasks.map(() => ({ none: "" })));
  const ours = names.filter(isOurs).map(each);
  return {
    unit: "milliseconds for the whole job",
    date: duplicates.date,
    busy: Math.max(...both.map(({ busy }) => busy ?? 1)),
    tasks: both.flatMap(({ tasks }) => tasks),
    packages: {
      [OURS]: ours[0].map(
        (_, at) => ours.map((all) => all[at]).sort((a, b) => (a.time ?? 1 / 0) - (b.time ?? 1 / 0))[0],
      ),
      ...Object.fromEntries(names.filter((name) => !isOurs(name)).map((name) => [name, each(name)])),
    },
  };
}
const label = ({ does, size, questions, kind }, t) =>
  does === "questions"
    ? t(
        `${thousands(questions)} lookup${questions === 1 ? "" : "s"} in ${thousands(size)} words`,
        `${thousands(size)}語のリストを${thousands(questions)}回検索`,
      )
    : t(
        `Near-duplicates in ${thousands(size)} ${kind === "made-up" ? "made-up " : ""}names`,
        `${kind === "made-up" ? "架空の" : ""}名前${thousands(size)}件から、よく似た組を探す`,
      );

export const waitCharts = {
  wait(results, t) {
    const small = smallest(results);
    if (!small?.benchmarks["break-even"] || !small.benchmarks.duplicates) return undefined;
    const benchmark = jobsOf(small.benchmarks);
    const own = { ...small, facts: results.facts, benchmarks: { wait: benchmark } };
    const items = benchmark.tasks.map((task, at) => ({ benchmark, at, label: [label(task, t)], group: "" }));
    const all = items.map(({ at }) => comparisonAt(benchmark, at));
    const instant = all.filter(({ ours }) => ours.time < INSTANT).length;
    const lost = all.filter(({ kind }) => kind === "slower");
    const behind = Math.ceil(Math.max(...lost.map(({ ours, other }) => ours.time - other.time)) * 100) / 100;
    const winners = [...new Set(lost.map(({ other }) => packageOf(other.name)))];
    const computer = computerName(small.cpu, t);
    const line = { value: INSTANT, label: t("instant, under 0.1 seconds", "一瞬（0.1秒未満）") };
    const about = [
      t(
        `Whole jobs on ${computer}, building the index included. All searches are within 2 edits.`,
        `${computer} で測った、処理全体の時間（索引を作る時間も含む）。検索は、どれも2文字違いまで。`,
      ),
      ...(lost.length
        ? [
            t(
              `In ${lost.length} of the jobs, ${winners.join(" or ")} is faster, by ${behind} ms at most.`,
              `${lost.length}件の処理では、${winners.join("、")} のほうが速い。差は、大きくても${behind}ミリ秒。`,
            ),
          ]
        : []),
    ];
    return strips(own, t, {
      items,
      title: `${t("How long you wait", "処理が終わるまでの待ち時間")}${t(":", "：")}\n${t(
        `${instant === all.length ? `All ${instant}` : `${instant} of ${all.length}`} jobs take less than 0.1 seconds`,
        `${all.length}件の処理${instant === all.length ? "すべて" : `のうち${instant}件`}が0.1秒未満`,
      )}`,
      says: about,
      benchmarks: ["wait"],
      line,
      follow: BESIDE,
      figures: { own, items, line, follow: BESIDE },
      notes: [
        t(
          `${OURS} has the time of closest() or matcher(), whichever is faster for the job.`,
          `${OURS} の時間は、closest() と matcher() のうち、その処理で速いほうの値。`,
        ),
        t(
          `RapidFuzz (all cores) uses all ${small.cores} cores, and ${OURS} one.`,
          `RapidFuzz（全コア）は${small.cores}コアすべてを使い、${OURS} は1コアだけを使う。`,
        ),
      ],
    });
  },
};
