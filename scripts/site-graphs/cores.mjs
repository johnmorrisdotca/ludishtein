// The graph of one core and all cores: every group of tests, with the times of each package on both.
import { factor, UNITS } from "../../compare/figures.mjs";
import { madeWith } from "../charts/cores.mjs";
import { LOWER, TENFOLD } from "../charts/marks.mjs";
import { heading, signOf } from "./tests.mjs";

const SIGNS = { RapidFuzz: "all-cores", StringZilla: "square" };

export function cores({ words, figures: { measured, groups } }, t) {
  const names = [...new Set(groups.flatMap(({ rows }) => rows.flatMap(({ one }) => Object.keys(one))))];
  const times = (of) => names.map((name) => of[name] ?? null);
  return {
    kind: "cores",
    ...heading(words),
    source: madeWith(measured, names, t),
    cores: measured.cores,
    first: 1,
    packages: names.map((name) => ({ name, sign: SIGNS[name] ?? signOf(name) })),
    groups: groups.map(({ name, unit, column, finding, rows }) => ({
      name,
      finding,
      column,
      symbol: UNITS[unit].symbol,
      note: `${t("Shown", "表示")}${t(": ", "：")}${t(UNITS[unit].en, UNITS[unit].ja)}${t(". ", "。")}${LOWER(t)}${t(" ", "")}${TENFOLD(t)}`,
      rows: rows.map((row) => ({
        label: row.label,
        one: times(row.one),
        all: times(row.all),
        beside: factor(row, t),
        ratio: row.kind === "slower" ? 1 / row.by : row.by,
        slower: row.kind === "slower",
      })),
    })),
  };
}
