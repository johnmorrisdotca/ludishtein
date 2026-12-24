// Graphs that are a table with a mark or a colour in each cell.

import { OURS } from "../../compare/figures.mjs";
import { measure as measureName } from "../../compare/labels.mjs";
import { FEW } from "../../compare/overall.mjs";
import { differs } from "../../compare/results.mjs";
import { heading, signOf } from "./tests.mjs";

/** Every package of a language against every other. */
export function headToHead({ words, figures: { pairs, percent } }, t) {
  // The picture has the ranked packages only, and says this where one of those has few tests.
  const brackets = t(`In brackets and grey: fewer than ${FEW} tests.`, `かっこ付きの灰色は、テストが${FEW}件未満。`);
  const few = pairs.rows.some((row) => row.some((pair) => pair?.[1] < FEW));
  const average = (by) =>
    Math.abs(by) === 1
      ? t("the same speed on average", "平均では同じ速さ")
      : by > 0
        ? t(`${by.toLocaleString("en")}× faster on average`, `平均${by.toLocaleString("en")}倍速い`)
        : t(`${(-by).toLocaleString("en")}× slower on average`, `平均${(-by).toLocaleString("en")}倍遅い`);
  return {
    kind: "grid",
    ...heading(words),
    about: few ? [...new Set([...words.about, brackets])] : words.about,
    finding: words.title.at(-1),
    corner: t("Package", "ライブラリ"),
    columns: pairs.names.map((name, at) => ({ label: String(at + 1), name })),
    rows: pairs.names.map((name, row) => ({
      number: row + 1,
      label: name,
      ...(name === OURS ? { ours: true } : {}),
      cells: pairs.rows[row].map((pair, column) => {
        if (!pair) return { text: row === column ? "" : "–" };
        const [faster, shared, by] = pair;
        const few = shared < FEW;
        return {
          text: few ? `(${percent(pair)})` : String(percent(pair)),
          ...(few ? { few } : { shade: Number((faster / shared - 0.5).toFixed(3)) }),
          about: `${t(`${name} is faster than ${pairs.names[column]} in ${faster} of ${shared} tests`, `${name} は ${pairs.names[column]} より${shared}件中${faster}件で速い`)}${t(", ", "、")}${average(by)}`,
        };
      }),
    })),
  };
}

/** Which package has which measure. */
export function features({ words, figures: { names, rows, called } }, t, results) {
  const { features: all } = results.facts;
  const marks = {
    has: { text: "●", name: t("Has it", "ある") },
    own: { text: "○", name: t("Has it, by a definition of its own", "あるが、定義が少し違う") },
  };
  return {
    kind: "grid",
    ...heading({ ...words, title: [t("Which package has which measure", "計算方法とライブラリの対応")] }),
    finding: words.title[0],
    corner: t("Measure", "計算方法"),
    columns: names.map((name) => ({ label: called(name), name: called(name), upright: true, sign: signOf(name) })),
    marks: Object.values(marks),
    rows: rows.map((measure) => ({
      label: measureName(measure, t),
      cells: names.map((name) => {
        const mark =
          all[name].own?.includes(measure) || differs(results, measure, name)
            ? marks.own
            : all[name].measures.includes(measure)
              ? marks.has
              : undefined;
        return mark ? { text: mark.text, about: `${called(name)}${t(": ", "：")}${mark.name}` } : { text: "" };
      }),
    })),
  };
}
