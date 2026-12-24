// Graphs with one line for each package.
import { figure, isOurs, isRapid, nameOf, RAPID_ALL, RAPID_ONE, UNITS } from "../../compare/figures.mjs";
import { dot, frame, LOWER, labelled, logScale, roleOf, rule, sources, TENFOLD, tick, unitOf } from "./marks.mjs";
import { EDGE, round, SIZE, WIDTH, widthOf, wrap, write } from "./style.mjs";

// ---- Lines ----

/** Names at the ends of lines, moved apart so that none lies over another, each joined to its line. */
function endNames(ends, bottom, roof) {
  const placed = ends
    .toSorted((one, other) => one.y - other.y)
    .map((end) => ({ ...end, height: end.lines.length * 19 }));
  const own = placed.findIndex(({ name }) => isOurs(name));
  const down = (all, from) => {
    let last = from;
    for (const end of all) {
      end.at = Math.max(end.y - end.height / 2, last);
      last = end.at + end.height + 3;
    }
  };
  const up = (all, from) => {
    let limit = from;
    for (const end of all.toReversed()) {
      end.at = Math.min(end.at ?? end.y - end.height / 2, limit - end.height);
      limit = end.at - 3;
    }
  };
  if (own < 0 || placed.filter(({ name }) => isOurs(name)).length > 1) {
    down(placed, roof);
    up(placed, bottom + 10);
    return placed;
  }
  // Ours goes beside its line, as near as the names above and below leave room for, and those give way.
  const [above, ours, below] = [placed.slice(0, own), placed[own], placed.slice(own + 1)];
  const tall = (all) => all.reduce((sum, { height }) => sum + height + 3, 0);
  ours.at = Math.max(roof + tall(above), Math.min(ours.y - ours.height / 2, bottom + 10 - tall(below) - ours.height));
  down(above, roof);
  up(above, ours.at - 3);
  down(below, ours.at + ours.height + 3);
  up(below, bottom + 10);
  return placed;
}

// The room for the names at the ends of the lines: most of them fit in one line.
const NAMES = 165;
/**
 * `series` are { name, points: [[x, y], ...] }. With `few`, only that many of the others are drawn: the fastest at the end.
 * `across` is { ticks, label, log } for the x axis.
 */
function plot(t, { series, across, symbol, top, height = 260, few = 6, names = true, roof = top - 30 }) {
  const last = ({ points }) => points.at(-1)[1];
  const reach = Math.max(...series.map(({ points }) => points.at(-1)[0]));
  const others = series
    .filter(({ name }) => roleOf(name) === "other")
    .toSorted(
      (one, other) =>
        Number(other.points.at(-1)[0] === reach) - Number(one.points.at(-1)[0] === reach) || last(one) - last(other),
    )
    .slice(0, few);
  const drawn = [
    ...others,
    ...series.filter(({ name }) => isRapid(name)),
    ...series.filter(({ name }) => isOurs(name)),
  ];
  const values = drawn.flatMap(({ points }) => points.map(([, y]) => y));
  const labels = drawn.map(({ name }) =>
    names ? wrap(nameOf(name, t), NAMES, SIZE.small, isOurs(name)).slice(0, 3) : [""],
  );
  // At least as high as the names at its side need.
  const bottom = Math.max(top + height, roof + labels.reduce((sum, lines) => sum + lines.length * 19 + 3, 0) - 10);
  const upright = logScale(values, bottom, top, { spare: 1.2 });
  const left = EDGE + Math.max(...labelled(upright.ticks).map((value) => widthOf(tick(value), SIZE.small))) + 8;
  const right = names
    ? WIDTH -
      EDGE -
      Math.min(
        NAMES,
        Math.max(
          ...labels.flatMap((lines, at) => lines.map((line) => widthOf(line, SIZE.small, isOurs(drawn[at].name)))),
        ),
      ) -
      24
    : WIDTH - EDGE - 6;
  const [start, end] = [across.ticks[0], across.ticks.at(-1)].map((value) => (across.log ? Math.log(value) : value));
  const place = (x) => left + (((across.log ? Math.log(x) : x) - start) / (end - start)) * (right - left);
  let out = "";
  for (const value of upright.ticks) out += rule(left, upright.at(value), right, upright.at(value));
  for (const value of labelled(upright.ticks))
    out += write(left - 8, upright.at(value) + 6, tick(value), { ink: "muted", at: "end" });
  out += write(EDGE, top - 18, symbol, { ink: "muted" });
  let edge = Number.NEGATIVE_INFINITY;
  for (const [i, value] of across.ticks.entries()) {
    const words = across.names?.[i] ?? value.toLocaleString("en");
    const half = widthOf(words, SIZE.small) / 2;
    if (place(value) - half < edge + 8) continue;
    out += write(place(value), bottom + 22, words, { ink: "muted", at: "middle" });
    edge = place(value) + half;
  }
  out += write((left + right) / 2, bottom + 46, across.label, { ink: "muted", at: "middle" });
  for (const { name, points } of drawn)
    out += `<polyline points="${points.map(([x, y]) => `${round(place(x))},${round(upright.at(y))}`).join(" ")}" class="line-${roleOf(name)}"${name === RAPID_ONE ? ` stroke-dasharray="2 5"` : name === RAPID_ALL ? ` stroke-dasharray="9 5"` : ""}/>`;
  const ends = drawn.map(({ name, points }, at) => ({
    name,
    lines: labels[at],
    x: place(points.at(-1)[0]),
    y: upright.at(points.at(-1)[1]),
  }));
  for (const end of ends) out += dot(end.x, end.y, end.name);
  if (names) {
    for (const { name, lines, x, y, at, height: tall } of endNames(ends, bottom, roof)) {
      const middle = at + tall / 2;
      if (Math.abs(middle - y) > 4 || x < right - 1)
        out += `<path d="M${round(x + 9)} ${round(y)}L${round(right + 16)} ${round(middle)}" class="rule" fill="none"/>`;
      out += lines.map((line, i) => write(right + 20, at + 15 + i * 19, line, { bold: isOurs(name) })).join("");
    }
  }
  return { out, next: bottom + 54, drawn, left: series.length - drawn.length };
}

/** Lines for one benchmark: `pick` chooses its tasks, and `x` gives each its place. */
const seriesOf = (benchmark, pick, x) => {
  const at = benchmark.tasks.flatMap((task, i) => (pick(task) ? [i] : []));
  return Object.entries(benchmark.packages)
    .map(([name, results]) => ({
      name,
      points: at
        .filter((i) => results[i].time !== undefined)
        .map((i) => [x(benchmark.tasks[i]), results[i].time])
        .sort(([one], [other]) => one - other),
    }))
    .filter(({ name, points }) => points.length > (isOurs(name) ? 0 : 1));
};
export const places = (benchmark, pick, x) =>
  [...new Set(benchmark.tasks.filter(pick).map(x))].sort((one, other) => one - other);

export function lines(
  results,
  t,
  { benchmark, panels, across, title, says, benchmarks, few = 3, height, convert, unit, symbol },
) {
  const shown = new Set();
  let more = 0;
  const all = panels.map((panel) => ({
    ...panel,
    series: seriesOf(benchmark, panel.pick, across.x).map(({ name, points }) => ({
      name,
      points: convert ? points.map(([x, y]) => [x, convert(y, x)]) : points,
    })),
  }));
  if (all.some(({ series }) => !series.length)) return undefined;
  const descriptions = [];
  const body = (top) => {
    let y = top;
    let out = "";
    for (const { label, series, pick } of all) {
      if (label) out += write(EDGE, y + 16, label, { size: SIZE.body, bold: true });
      const drawn = plot(t, {
        series,
        across: { ...across, ticks: across.ticks ?? places(benchmark, pick, across.x) },
        symbol: symbol ?? UNITS[benchmark.unit].symbol,
        top: y + (label ? 64 : 40),
        roof: y + (label ? 16 : 6),
        few,
        height,
      });
      out += drawn.out;
      y = drawn.next + (label ? 22 : 0);
      for (const { name, points } of drawn.drawn) {
        shown.add(name);
        descriptions.push(
          `${label ? `${label}${t(", ", "、")}` : ""}${nameOf(name, t)}${t(": ", "：")}${[points[0], points.at(-1)].map(([x, value]) => t(`${figure(value)} at ${across.say(x)}`, `${across.say(x)}で${figure(value)}`)).join(t(", ", "、"))}${t(".", "。")}`,
        );
      }
      more = Math.max(more, drawn.left);
    }
    return { out, next: y };
  };
  // Drawn once first, to know who is on it.
  body(0);
  descriptions.length = 0;
  return frame(results, t, {
    title,
    about: says,
    says: [
      ...says,
      `${t("Shown", "表示")}${t(": ", "：")}${unit ?? unitOf(benchmark, t)}${t(".", "。")}${t(" ", "")}${convert ? t("Higher is better.", "高いほど速い。") : LOWER(t)}${t(" ", "")}${TENFOLD(t)}`,
    ],
    benchmarks,
    body,
    notes: more
      ? [
          t(
            `Of the other packages, only the ${few} that are fastest at the right end are drawn. The table has all of them.`,
            `ほかのライブラリは、右端で速い順に${few}本だけを線にした。全部は表にある。`,
          ),
        ]
      : [],
    source: sources(results, t, [...shown], { date: benchmark.date }),
    desc: descriptions,
  });
}
