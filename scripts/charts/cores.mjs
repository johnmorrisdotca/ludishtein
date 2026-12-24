// What more cores give, and what an index gives on one: the Python versions of three packages, on one core and on all.
import { compare, counted, factor, figure, OURS, UNITS } from "../../compare/figures.mjs";
import { capital, within } from "../../compare/labels.mjs";
import { dateIn, systemOf } from "../../compare/results.mjs";
import { frame, LOWER, logScale, rule, scaleLabels, TENFOLD } from "./marks.mjs";
import { EDGE, INSIDE, round, SIZE, SLOWER, WIDTH, widthOf, write } from "./style.mjs";

/** The groups of tests with their times, and on the right of each test how ours compares: with an index, one core of ours against all of RapidFuzz's. */
function groupsOf({ cores, lookups, pairs }, t) {
  const compared = (one, ours, theirs) => {
    const [other, time] = Object.entries(theirs)
      .filter(([name]) => name !== OURS)
      .sort(([, a], [, b]) => a - b)[0];
    return { label: t(...one.label), one: one.one, all: one.all, other, ...compare(ours[OURS], time) };
  };
  const count = (rows, kind) => rows.filter((row) => row.kind === kind).length;
  const searches = [1, 2, undefined].map((limit) => {
    const rows = lookups.filter((one) => one.limit === limit).map((one) => compared(one, one.one, one.all));
    return {
      name: capital(within(limit, t)),
      unit: "microseconds per word",
      column: t(`On 1 core, against RapidFuzz on ${cores}`, `1コアで、${cores}コアの RapidFuzz と比べて`),
      finding: t(
        `${OURS} on 1 core is faster than RapidFuzz on ${cores} in ${count(rows, "faster")} of ${rows.length} lists`,
        `${rows.length}件のリストのうち${count(rows, "faster")}件で、1コアの ${OURS} が、${cores}コアの RapidFuzz より速い`,
      ),
      rows,
    };
  });
  const rows = pairs.map((one) => compared(one, one.all, one.all));
  const alone = pairs.map((one) => compared(one, one.one, one.one));
  const counts = { faster: count(rows, "faster"), same: count(rows, "same"), slower: count(rows, "slower") };
  return [
    ...searches,
    {
      name: t("Every pair, no index", "総当たり（索引なし）"),
      unit: "nanoseconds per call",
      column: t(`All on ${cores} cores, against the fastest other`, `どれも${cores}コアで、ほかの最速のものと比べて`),
      finding: t(
        `On ${cores} cores: ${counted(counts, t).replace("F", "f")}. On 1 core: faster in ${count(alone, "faster")}`,
        `${cores}コア：${counted(counts, t)}。1コア：速いのが${count(alone, "faster")}件`,
      ),
      rows,
    },
  ];
}

/** The computer, and the versions of the given packages. */
export const madeWith = (measured, names, t) => {
  const { cpu, date, versions } = measured;
  const where = [cpu, systemOf(measured, t), `Python ${versions.Python}`, dateIn(date, t)].join(t(", ", "、"));
  return `${where}${t(". ", "。")}${names.map((name) => `${name} ${versions[name]}`).join(t(", ", "、"))}${t(".", "。")}`;
};

/** A round mark for ours and a diamond for RapidFuzz, open on one core and filled on all. */
const mark = (x, y, name, filled) => {
  const look = filled
    ? `class="${name === OURS ? "one" : "two"} halo"`
    : `class="ring-${name === OURS ? "one" : "two"}" stroke-width="2.5"`;
  return name === OURS
    ? `<circle cx="${round(x)}" cy="${round(y)}" r="${filled ? 7 : 6}" ${look}/>`
    : `<path d="M${round(x)} ${round(y - 7)}l7 7l-7 7l-7 -7z" ${look}/>`;
};

export const coresCharts = {
  cores(results, t) {
    const measured = results["by-cores"];
    if (!measured) return undefined;
    const { cores } = measured;
    const groups = groupsOf(measured, t);
    const shown = groups[1];
    const { symbol } = UNITS[shown.unit];
    const names = Object.keys(shown.rows[0].one);
    const scale = logScale(
      shown.rows.flatMap(({ one, all }) => [...Object.values(one), ...Object.values(all)]),
      EDGE + 8,
      WIDTH - EDGE - 8,
      { spare: 1.05 },
    );
    const about = [
      t(
        "The Python versions of the packages, with many words in one call. Open marks: 1 core. Filled marks: all of them.",
        "どれも Python 版で、たくさんの単語を1回の呼び出しで調べた時間。白抜きの印は1コア、塗りつぶした印は全コア。",
      ),
    ];
    return frame({ benchmarks: { "by-cores": measured } }, t, {
      title: `${t("1 core or all of them", "1コアと全コア")}${t(":", "：")}\n${shown.finding}`,
      about,
      says: [
        `${shown.name}${t(". ", "。")}${about[0]}`,
        `${t("Shown", "表示")}${t(": ", "：")}${t(UNITS[shown.unit].en, UNITS[shown.unit].ja)}${t(". ", "。")}${LOWER(t)}${t(" ", "")}${TENFOLD(t)}`,
        t(
          `On the right: ${OURS} on 1 core against RapidFuzz on all ${cores}. Under each line: the time on 1 core → on all ${cores}.`,
          `右の数字は、1コアの ${OURS} を、${cores}コアの RapidFuzz と比べたもの。線の下は、1コア→${cores}コアの時間。`,
        ),
      ],
      figures: { measured, groups },
      benchmarks: ["by-cores"],
      legend: names.flatMap((name) => [
        [mark(0, 0, name, false), t(`${name}, 1 core`, `${name}（1コア）`)],
        [mark(0, 0, name, true), t(`${name}, ${cores} cores`, `${name}（${cores}コア）`)],
      ]),
      body: (top) => {
        let out = SLOWER + scaleLabels(scale, top + 14, symbol);
        let line = top + 24;
        for (const row of shown.rows) {
          const beside = factor(row, t);
          out +=
            write(EDGE, line + 20, row.label, { bold: true }) +
            write(WIDTH - EDGE, line + 20, beside, {
              bold: true,
              at: "end",
              ink: row.kind === "slower" ? "slower" : "",
            });
          for (const value of scale.ticks) out += rule(scale.at(value), line + 28, scale.at(value), line + 64);
          for (const [i, name] of names.entries()) {
            const [from, to] = [scale.at(row.all[name]), scale.at(row.one[name])];
            const middle = line + 37 + i * 18;
            out += `<line x1="${round(from)}" y1="${middle}" x2="${round(to)}" y2="${middle}" class="line-${name === OURS ? "one" : "two"}" stroke-width="2"/>`;
            out += mark(to, middle, name, false) + mark(from, middle, name, true);
          }
          const under = names
            .map((name) => `${name} ${figure(row.one[name])} → ${figure(row.all[name])}`)
            .join(t(", ", "、"));
          out += write(EDGE, line + 84, under, {
            ink: "muted",
            size: round(Math.min(1, (INSIDE - 4) / widthOf(under, SIZE.small)) * SIZE.small),
          });
          line += 102;
        }
        return { out, next: line - 8 };
      },
      source: madeWith(measured, names, t),
      desc: shown.rows.map((row) => `${row.label}${t(": ", "：")}${factor(row, t)}${t(".", "。")}`),
    });
  },
};
