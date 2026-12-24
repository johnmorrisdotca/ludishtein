// The graph of what speed costs: one lookup of every package, and what it needs for that, in three views.
import { languageOf, nameOf, versionOf } from "../../compare/figures.mjs";
import { heading, short, signOf } from "./tests.mjs";

const rounded = (values) => values.map((value) => (value === null ? null : short(value)));

export function cost({ words, figures: { names, times, views, first, findings, whole } }, t, results) {
  return {
    kind: "cost",
    ...heading({ ...words, title: [t("What a fast lookup costs", "速い検索に必要なもの")] }),
    notes: words.notes,
    first,
    packages: names.map((id) => ({
      name: id === whole ? t("ludishtein-match, everything", "ludishtein-match（全部）") : nameOf(id, t),
      version: versionOf(id, results),
      language: languageOf(id, results),
      sign: signOf(id),
    })),
    times: rounded(times),
    views: views.map(({ name, axis, symbol, none, note, drawn, columns }, i) => ({
      name,
      finding: findings[i],
      axis,
      symbol,
      ...(none ? { none } : {}),
      note,
      drawn,
      columns: columns.map(({ label, values }) => ({ label, values: rounded(values) })),
    })),
  };
}
