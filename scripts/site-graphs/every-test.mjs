// The graph of every test: for each, our time and those of all the others, so that a reader can choose which of them to compare with.
import { isRapid, nameOf, RAPID_ALL } from "../../compare/figures.mjs";
import { heading, short, signOf } from "./tests.mjs";

export function everyTest({ words, figures: { tests, kinds, like } }, t) {
  const names = [...new Set(tests.flatMap(({ others }) => others.map(({ name }) => name)))].sort((one, other) =>
    one.localeCompare(other),
  );
  const benchmarks = [...new Map(tests.map((one) => [one.benchmark, one])).values()];
  const among = (of) => names.flatMap((name, at) => (of(name) ? [at] : []));
  return {
    kind: "every",
    ...heading(words),
    title: t("Every test", "全テスト"),
    notes: like,
    kinds: kinds.map(({ name }) => name),
    rivals: [
      { name: t("The fastest of all the others", "ほかで最も速いもの"), of: among(() => true) },
      {
        name: t("The fastest on one core", "1コアで最も速いもの"),
        of: among((name) => name !== RAPID_ALL),
      },
      { name: t("The fastest npm package", "npm の中で最も速いもの"), of: among((name) => !isRapid(name)) },
      ...names.map((name, at) => ({ name: nameOf(name, t), of: [at] })),
    ],
    packages: names.map((name) => ({ name: nameOf(name, t), sign: signOf(name) })),
    benchmarks: benchmarks.map(({ title, kind, symbol }) => ({ name: title, kind, symbol })),
    tests: tests.map(({ benchmark, label, ours, others }) => ({
      of: benchmarks.findIndex((one) => one.benchmark === benchmark),
      label,
      ours: short(ours),
      others: others.map(({ name, time }) => [names.indexOf(name), short(time)]),
    })),
  };
}
