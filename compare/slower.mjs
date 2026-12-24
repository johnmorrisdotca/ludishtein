// Every timed test in which another package was faster than ours: in every benchmark, on every computer, runtime and browser, and in the
// versions in other languages. Nothing here is chosen by hand, so no such test can be left out.

import { isOurs, isRapid, languageOf, nameOf, OURS, RAPID_ALL, roundedUp, spaced, UNITS } from "./figures.mjs";
import { benchmarkName, testName } from "./labels.mjs";
import { fastestFirst, shortSystemOf } from "./results.mjs";

const both = (make) => ({ en: make((en) => en), ja: spaced(make((_en, ja) => ja)) });
// Closer than this is the computer, and not the code. Such a test is in the list all the same, and marked as level.
const LEVEL = 1.05;

const computer = (one) =>
  both(
    (t) =>
      `${one.cpu}${t(" (", "（")}${shortSystemOf({ ...one, virtual: false }, t)}${one.virtual ? t(", virtual machine", "、仮想マシン") : ""}${t(")", "）")}`,
  );
/** The time to prepare the lists of a benchmark for lookups within two edits, as a benchmark. Where ours does best with no preparing, that is no time. RapidFuzz prepares on one core, however many it looks up on. */
const preparing = (benchmark) => {
  const ats = benchmark.tasks.flatMap(({ limit }, at) => (limit === 2 ? [at] : []));
  const time = (name, { time, prepare = isOurs(name) && time !== undefined ? 0 : undefined }) =>
    prepare === undefined ? {} : { time: prepare };
  return {
    unit: "milliseconds",
    tasks: ats.map((at) => benchmark.tasks[at]),
    packages: Object.fromEntries(
      Object.entries(benchmark.packages)
        .filter(([name]) => name !== RAPID_ALL)
        .map(([name, all]) => [name, ats.map((at) => ({ ...time(name, all[at]), wrong: all[at].wrong }))]),
    ),
  };
};
/** The benchmarks of a computer, and the time to prepare the lists as one of them. What is not a time, the memory, is not in it. */
export const timed = (benchmarks) => [
  ...Object.entries(benchmarks).filter(([, { unit }]) => unit !== "megabytes"),
  ...(benchmarks.list ? [["prepare", preparing(benchmarks.list)]] : []),
];

/** Where the tests were run, each with its benchmarks. */
function places(results) {
  const { platforms, languages } = results;
  const written = (name) => languageOf(name, results);
  return [
    ...results.machines.map((one) => ({
      where: computer(one),
      cores: one.cores,
      written,
      benchmarks: timed(one.benchmarks).map(([name, benchmark]) => ({
        name,
        benchmark,
        title: both((t) => benchmarkName(name, t)),
        label: (task) => both((t) => testName(task, t, name)),
      })),
    })),
    ...(platforms?.platforms ?? [])
      .filter((one) => one.results)
      .map((one) => ({
        where: both((t) => `${platforms.cpu}${t(" (", "（")}${one.name} ${one.version.split(".")[0]}${t(")", "）")}`),
        group: both((t) => t("the runtimes and browsers", "いろいろな実行環境とブラウザー")),
        cores: 1,
        written,
        benchmarks: [
          {
            name: "platforms",
            benchmark: { tasks: platforms.tasks, packages: one.results },
            title: both((t) =>
              t("Two tests on every runtime and browser", "いろいろな実行環境とブラウザーで同じ2件のテスト"),
            ),
            label: (task) => both((t) => testName(task, t)),
          },
        ],
      })),
    ...[...new Set(languages?.benchmarks.map(({ language }) => language))].map((language) => {
      const title = both((t) => t(`The ${language} version`, `${language} 版`));
      return {
        where: computer(languages),
        group: title,
        version: language,
        cores: languages.cores,
        written: () => language,
        benchmarks: languages.benchmarks
          .filter((benchmark) => benchmark.language === language)
          .map((benchmark) => ({
            name: `languages ${language}`,
            benchmark,
            title,
            label: ({ label: [en, ja] }) => ({ en, ja }),
          })),
      };
    }),
  ];
}

/** Every timed test: where, whose time was the best, and by how much another one was faster than ours. */
export function tested(results) {
  return places(results).flatMap(({ where, group = where, version, cores, written, benchmarks }) =>
    benchmarks.flatMap(({ name, benchmark, title, label }) =>
      benchmark.tasks.map((task, at) => {
        const others = fastestFirst(benchmark, at).filter((one) => !isOurs(one.name));
        const ours = fastestFirst(benchmark, at).find((one) => isOurs(one.name) && !one.wrong)?.time;
        const fasterThanOurs = (one) => one && (ours === undefined || one.time < ours);
        const [right, differing] = [others.find(({ wrong }) => !wrong), others.find(({ wrong }) => wrong)];
        const about = ({ name: who, time, wrong }) => ({
          fastest: both((t) => nameOf(who, t)),
          writtenIn: written(who, benchmark),
          cores: who === RAPID_ALL ? cores : (task.cores ?? 1),
          time,
          ours,
          unit: UNITS[benchmark.unit ?? task.unit].symbol,
          // Ours could not do it at all when there is no factor.
          ...(ours === undefined ? {} : ours / time < LEVEL ? { level: true } : { by: roundedUp(ours / time) }),
          ...(wrong ? { differentAnswers: wrong } : {}),
        });
        // Ours against the packages of npm, then with RapidFuzz on one core as well, and then on every core.
        const among = [(who) => !isRapid(who), (who) => who !== RAPID_ALL, () => true].map((pick) => {
          const one = others.find((other) => pick(other.name) && !other.wrong);
          // With no right answer of our own, nobody else having one does not make us first.
          return ours === undefined || fasterThanOurs(one) ? "slower" : one ? "first" : "alone";
        });
        // The same three apart: the fastest package of npm, RapidFuzz on one core and RapidFuzz on every core, where it is faster than ours.
        const faster = [
          (who) => !isRapid(who),
          (who) => isRapid(who) && who !== RAPID_ALL,
          (who) => who === RAPID_ALL,
        ].map((pick) => {
          const one = others.find((other) => pick(other.name) && !other.wrong);
          return fasterThanOurs(one) ? about(one) : undefined;
        });
        const test = {
          benchmark: name,
          title,
          test: label(task),
          where,
          group,
          ...(version ? { version } : {}),
          among,
          faster,
        };
        // One whose answers differ did not do the same work: it is listed, and not counted as the first.
        return fasterThanOurs(right)
          ? { ...test, slower: about(right) }
          : fasterThanOurs(differing)
            ? { ...test, differing: about(differing) }
            : test;
      }),
    ),
  );
}

export const worse = (one, other) =>
  (other.by ?? (other.level ? 1 : Number.POSITIVE_INFINITY)) - (one.by ?? (one.level ? 1 : Number.POSITIVE_INFINITY)) ||
  other.ours / other.time - one.ours / one.time ||
  0;
const flat = (key) => (all) =>
  all
    .flatMap(({ among: _among, faster: _faster, [key]: found, ...one }) => (found ? [{ ...one, ...found }] : []))
    .sort(worse);
export const slower = flat("slower");
export const differing = flat("differing");

/** The whole list, for results/slower.json. */
export function slowerText(results) {
  const all = tested(results);
  const plain = ({ title: _title, group: _group, version: _version, ...one }) => ({
    ...one,
    time: Number(one.time.toPrecision(4)),
    ...(one.ours === undefined ? {} : { ours: Number(one.ours.toPrecision(4)) }),
  });
  const computers = [...new Set(all.map(({ group }) => group.en))].map((en) => {
    const here = all.filter(({ group }) => group.en === en);
    return {
      where: here[0].group,
      tests: here.length,
      slower: slower(here).length,
      level: slower(here).filter(({ level }) => level).length,
    };
  });
  return `${JSON.stringify({ package: OURS, counts: computers, slower: slower(all).map(plain), fasterWithDifferentAnswers: differing(all).map(plain) }, null, 1)}\n`;
}
