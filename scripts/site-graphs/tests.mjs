// Graphs of tests and packages: the figures of whole benchmarks, where a picture has room for a choice of the tests only.
import { languageOf, nameOf, RAPID_ALL, RAPID_ONE, UNITS, versionOf } from "../../compare/figures.mjs";
import { benchmarkName, testName, versionLabel } from "../../compare/labels.mjs";
import { comparisonAt, failed } from "../../compare/results.mjs";
import { roleOf, sources, tally, unitOf } from "../charts/marks.mjs";

const figures = 5;
export const short = (value) => Number(value.toPrecision(figures));

/** The sign of a package: a shape of its own for each way of calling RapidFuzz. */
export const signOf = (name) =>
  name === RAPID_ONE
    ? "one-at-a-time"
    : name === RAPID_ALL
      ? "all-cores"
      : ({ one: "ours", two: "rapidfuzz" }[roleOf(name)] ?? "other");

const matches = (task, want) => Object.entries(want).every(([key, value]) => task[key] === value);

/** What every graph has: its title, what was measured, and on which computer. */
export const heading = ({ title, about, source, provisional }) => ({
  title: title[0].replace(/[:：]$/, ""),
  about,
  source,
  provisional,
});

/** The packages of a benchmark with their values in the given tests, those without any left out. */
function packagesOf(results, t, benchmark, tests, convert) {
  return Object.entries(benchmark.packages).flatMap(([id, all]) => {
    const of = tests.map(({ at }) => all[at]);
    if (of.every(({ time }) => time === undefined)) return [];
    const wrong = of.flatMap((one, i) => (one.wrong && one.time !== undefined ? [i] : []));
    const prepare = of.map((one) => (one.prepare === undefined ? null : short(one.prepare)));
    return [
      {
        name: nameOf(id, t),
        version: versionOf(id, results),
        language: languageOf(id, results),
        sign: signOf(id),
        values: of.map(({ time }, i) =>
          time === undefined ? null : short(convert(time, benchmark.tasks[tests[i].at])),
        ),
        ...(wrong.length ? { wrong } : {}),
        ...(prepare.some((one) => one !== null) ? { prepare } : {}),
      },
    ];
  });
}

/**
 * A graph of one benchmark. `group` and `label` name a test, `across` gives its place where the tests differ in a number,
 * `first` is a test of the group that is shown first.
 */
export function ofBenchmark(
  name,
  {
    pick = () => true,
    group = () => "",
    label,
    across,
    first,
    title,
    about,
    convert = (time) => time,
    unit,
    higher = false,
  } = {},
) {
  return (results, t, words) => {
    const benchmark = results.benchmarks[name];
    if (!benchmark) return undefined;
    const called = (task) => (label ? [label(task, t)].flat().join(t(", ", "、")) : testName(task, t, name));
    const chosen = benchmark.tasks.flatMap((task, at) =>
      pick(task) && Object.values(benchmark.packages).some((all) => all[at].time !== undefined) ? [{ task, at }] : [],
    );
    const names = [...new Set(chosen.map(({ task }) => group(task, t)))];
    // In the order of their groups, and within a group along the axis.
    const tests = names.flatMap((one) =>
      chosen
        .filter(({ task }) => group(task, t) === one)
        .toSorted((a, b) => (across ? across.x(a.task) - across.x(b.task) : 0)),
    );
    const found = (some) => {
      const all = some.map(({ at }) => comparisonAt(benchmark, at)).filter(Boolean);
      return all.length ? tally(t, all) : "";
    };
    const start = first && tests.find(({ task }) => matches(task, first));
    return {
      kind: "tests",
      ...heading({
        ...words,
        title: [title ? title(t) : benchmarkName(name, t)],
      }),
      about: about ? about(t, benchmark) : words.about,
      source: sources(results, t, [], { date: benchmark.date, versions: false }),
      unit: unit ? unit(t, benchmark) : unitOf(benchmark, t),
      symbol: unit ? "" : UNITS[benchmark.unit].symbol,
      ...(higher ? { higher } : {}),
      ...(across ? { across: { label: across.label(t), log: across.log ?? false } } : {}),
      groups: names.map((one) => ({
        name: one,
        finding: found(tests.filter(({ task }) => group(task, t) === one)),
      })),
      tests: tests.map(({ task, at }) => ({
        label: called(task),
        group: names.indexOf(group(task, t)),
        ...(across ? { x: across.x(task), at: across.say?.(task, t) ?? across.x(task).toLocaleString("en") } : {}),
        finding: found([{ at }]),
      })),
      ...(start ? { first: names.indexOf(group(start.task, t)) } : {}),
      packages: packagesOf(results, t, benchmark, tests, convert),
      failed: tests.flatMap(({ at }, test) =>
        failed(benchmark, at).map((one) => ({ test, name: nameOf(one.name, t), why: one.failed })),
      ),
    };
  };
}

/** The same tests on several computers, a group for each test. `items` are { benchmark, at, group, label }. */
export function ofComputers(results, t, words, items) {
  const names = [...new Set(items.map(({ group }) => group))];
  const packages = [...new Set(items.flatMap(({ benchmark }) => Object.keys(benchmark.packages)))];
  const found = (some) => tally(t, some.map(({ benchmark, at }) => comparisonAt(benchmark, at)).filter(Boolean));
  const [{ benchmark }] = items;
  return {
    kind: "tests",
    ...heading(words),
    unit: unitOf(benchmark, t),
    symbol: UNITS[benchmark.unit].symbol,
    groups: names.map((name) => ({ name, finding: found(items.filter(({ group }) => group === name)) })),
    tests: items.map((item) => ({
      label: item.label.join(t(", ", "、")),
      group: names.indexOf(item.group),
      finding: found([item]),
    })),
    packages: packages.map((id) => {
      const of = items.map((item) => item.benchmark.packages[id]?.[item.at] ?? {});
      const wrong = of.flatMap((one, i) => (one.wrong && one.time !== undefined ? [i] : []));
      return {
        name: nameOf(id, t),
        version: versionOf(id, results),
        language: languageOf(id, results),
        sign: signOf(id),
        values: of.map(({ time }) => (time === undefined ? null : short(time))),
        ...(wrong.length ? { wrong } : {}),
      };
    }),
    failed: [],
  };
}

/** Each version beside the packages of its own language, a group for each. */
export function ofLanguages({ words, figures: { parts, versions } }, t) {
  const tests = parts.flatMap(({ benchmark }, group) => benchmark.tasks.map(({ label }, at) => ({ group, label, at })));
  const found = (some) =>
    tally(t, some.map(({ group, at }) => comparisonAt(parts[group].benchmark, at)).filter(Boolean));
  return {
    kind: "tests",
    ...heading({
      ...words,
      about: [
        t(
          "The time to find the closest word. Each version is compared with packages of its own language.",
          "いちばん近い単語を探す時間。それぞれの版を、同じ言語のライブラリと比較。",
        ),
      ],
    }),
    notes: words.notes,
    unit: unitOf(parts[0].benchmark, t),
    symbol: UNITS[parts[0].benchmark.unit].symbol,
    groups: parts.map(({ language }, group) => ({
      name: versionLabel(language, t),
      finding: found(tests.filter((one) => one.group === group)),
    })),
    tests: tests.map((one) => ({ label: t(...one.label), group: one.group, finding: found([one]) })),
    packages: parts.flatMap(({ language, benchmark }, group) =>
      Object.entries(benchmark.packages).map(([id, all]) => {
        const of = tests.map((one) => (one.group === group ? (all[one.at] ?? {}) : {}));
        const wrong = of.flatMap((one, i) => (one.wrong && one.time !== undefined ? [i] : []));
        return {
          name: nameOf(id, t),
          version: versions[language]?.[id] ?? "",
          language,
          sign: signOf(id),
          values: of.map(({ time }) => (time === undefined ? null : short(time))),
          ...(wrong.length ? { wrong } : {}),
        };
      }),
    ),
    failed: [],
  };
}

/** One row of values for named packages, such as a score, with a note of its own beside each. */
export function ofValues(words, { unit, symbol, label, packages, noted }) {
  const finding = words.title.at(-1);
  return {
    kind: "tests",
    ...heading(words),
    unit,
    symbol,
    amount: true,
    ...(noted ? { noted } : {}),
    groups: [{ name: "", finding }],
    tests: [{ label, group: 0, finding }],
    packages: packages.map(({ value, id = "", ...one }) => ({ ...one, sign: signOf(id), values: [short(value)] })),
    failed: [],
  };
}
