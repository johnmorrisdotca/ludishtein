// Graphs of one or two values for each row, where the rows are not packages.
import { factor, figure, UNITS } from "../../compare/figures.mjs";
import { listName, testName } from "../../compare/labels.mjs";
import { thousands } from "../charts/style.mjs";
import { heading } from "./tests.mjs";

const percent = (value) =>
  `${value >= 1 || value === 0 ? Math.round(value * 100) : (value * 100).toPrecision(value < 0.1 ? 2 : 3)}%`;

/** How often the intended word ranks first, with a swap as two edits and as one. */
export function found({ words, figures: { rows } }, t) {
  const lists = [...new Set(rows.map(({ list }) => list))];
  return {
    kind: "rows",
    ...heading({
      ...words,
      title: [t("How often the intended word ranks first", "入力したかった単語が1位になる割合")],
    }),
    finding: words.title[0],
    unit: t("share of the queries, higher is better", "入力のうち1位になった割合（高いほどよい）"),
    series: [
      { name: t("A swap as two edits", "入れ替えは2文字違い"), sign: "other" },
      { name: t("A swap as one edit", "入れ替えは1文字違い"), sign: "ours" },
    ],
    groups: lists.map((name) => {
      const { size } = rows.find(({ list }) => list === name);
      return `${listName(name, t)}${t(` (${thousands(size)})`, `（${thousands(size)}語）`)}`;
    }),
    rows: rows.map(({ list, mistakes, limit, plain, swaps }) => ({
      group: lists.indexOf(list),
      label: t(`${mistakes} typo${mistakes === 1 ? "" : "s"}, limit ${limit}`, `間違い${mistakes}か所、上限${limit}`),
      values: [plain, swaps],
      shown: [percent(plain), percent(swaps)],
    })),
    most: 1,
  };
}

/** The same two tests in every runtime and browser. */
export function platforms({ words, figures: { tasks, here, called, ours, other, against } }, t) {
  return {
    kind: "rows",
    ...heading({ ...words, title: [t("The same tests in every runtime and browser", "いろいろな環境での同じテスト")] }),
    finding: words.title[0],
    unit: t("time, lower is better", "かかった時間（短いほど速い）"),
    series: [
      { name: other, sign: "other" },
      { name: ours, sign: "ours" },
    ],
    log: true,
    groups: tasks.map((task) => testName(task, t)),
    rows: tasks.flatMap((task, group) =>
      here.map((one) => {
        const [mine, theirs] = [one.results[ours][group].time, one.results[other][group].time];
        const { symbol } = UNITS[task.unit];
        return {
          group,
          label: called(one),
          values: [theirs, mine],
          shown: [`${figure(theirs)} ${symbol}`, `${figure(mine)} ${symbol}`],
          beside: factor(against(one, group), t),
        };
      }),
    ),
  };
}
