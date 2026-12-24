// The time of one lookup against what it costs: lower is faster, and further left costs less.
import { figure } from "../../compare/figures.mjs";
import { front, placed } from "../../compare/places.mjs";
import { mark } from "./lines.js";
import { choices, fitted, legendOf, logScale, oursLast, reader, svg, tickText } from "./parts.js";
import type { Cost } from "./types.js";
import type { Drawing, View } from "./view.js";
import { say, t } from "./words.js";

const [HEIGHT, TOP, FOOT, LEFT] = [400, 26, 46, 50];

/** The packages that have a time, and a cost unless the view has a place for those with none. */
function pointsOf({ packages, times, views }: Cost, chosen: number) {
  const { columns, drawn, none } = views[chosen];
  return packages.flatMap((one, at) => {
    const [time, cost] = [times[at], columns[drawn].values[at]];
    return time === null || (cost === null && !none) ? [] : [{ ...one, time, cost: cost ?? 0 }];
  });
}

function draw(data: Cost, chosen: number, width: number, tip: View["tip"]) {
  const { none, symbol, axis } = data.views[chosen];
  const points = pointsOf(data, chosen);
  const [right, bottom] = [width, HEIGHT - FOOT];
  const start = LEFT + (none ? Math.min(90, width / 5) : 0);
  const across = logScale(
    points.flatMap(({ cost }) => cost || []),
    1.3,
  );
  const up = logScale(
    points.map(({ time }) => time),
    1.3,
  );
  const x = (cost: number) => (cost ? start + across.at(cost) * (right - start) : (LEFT + start) / 2);
  const y = (time: number) => bottom - up.at(time) * (bottom - TOP);

  const picture = svg("svg", { width, height: HEIGHT, viewBox: `0 0 ${width} ${HEIGHT}`, "aria-hidden": "true" });
  const words = (place: { x: number; y: number }, side: string, text: string) =>
    picture.append(svg("text", { ...place, "text-anchor": side }, text));
  words({ x: 0, y: 12 }, "start", say("lookup"));
  if (none) {
    picture.append(svg("rect", { x: LEFT, y: TOP, width: start - LEFT, height: bottom - TOP, class: "lg-band" }));
    words({ x: (LEFT + start) / 2, y: bottom + 18 }, "middle", none);
  }
  for (const value of up.ticks) {
    picture.append(svg("line", { x1: LEFT, x2: right, y1: y(value), y2: y(value), class: "lg-rule" }));
    words({ x: LEFT - 8, y: y(value) + 4 }, "end", tickText(value));
  }
  let edge = start + (none ? 12 : -12);
  for (const value of across.ticks) {
    const text = `${tickText(value)} ${symbol}`;
    const half = text.length * 4;
    const middle = Math.min(x(value), right - half);
    picture.append(svg("line", { x1: x(value), x2: x(value), y1: TOP, y2: bottom, class: "lg-rule" }));
    if (middle - half < edge) continue;
    edge = middle + half + 8;
    words({ x: middle, y: bottom + 18 }, "middle", text);
  }
  words({ x: right, y: bottom + 40 }, "end", `${axis} ▸`);

  const marks = oursLast(points).map((one) => ({
    ...one,
    x: x(one.cost),
    y: y(one.time),
    // Not on the page yet, so its width is that of its letters.
    wide: [...one.name].reduce((sum, letter) => sum + (letter > "\u2e7f" ? 13 : 7.4), 0),
  }));
  const best = front(marks);
  const steps = best.map((one, i) => `${i ? `H${one.x}V` : `M${one.x} `}${one.y}`);
  picture.append(svg("path", { d: `${steps.join("")}H${right}`, class: "lg-front", fill: "none" }));
  for (const one of marks) {
    const group = svg("g", { class: "lg-line", "data-sign": one.sign, "data-lit": "" });
    group.append(mark(one, one, false));
    picture.append(group);
  }
  const rank = (one: (typeof marks)[number]) =>
    one.sign === "ours" ? 0 : one.sign !== "other" ? 1 : best.includes(one) ? 2 : 3;
  const sorted = marks.toSorted((one, other) => rank(one) - rank(other) || other.cost - one.cost);
  for (const { name, sign, at, line } of placed(sorted, { left: LEFT, right, top: TOP, bottom }, 15))
    picture.append(svg("text", { x: at, y: line, class: "lg-name", "data-sign": sign }, name));
  const spots = marks
    .toSorted((one, other) => one.time - other.time)
    .map((one) => ({
      x: one.x,
      y: one.y,
      about: [
        one.name,
        [one.version, one.language].filter(Boolean).join(" · "),
        `${say("lookup")}${t(": ", "：")}${figure(one.time)}`,
        `${axis}${t(": ", "：")}${one.cost ? `${figure(one.cost)} ${symbol}` : none}`,
      ],
    }));
  return reader(picture, say("packages"), spots, tip);
}

export function cost(data: Cost, { state, tip, change }: View): Drawing {
  const { packages, times, views } = data;
  const { columns, finding, note, symbol } = views[state.group];
  const cell = (value: number | null) => ({
    words: value === null ? say("nothing") : figure(value),
    value: value ?? undefined,
  });
  const rows = packages
    .map(({ name, version, language, sign }, at) => ({
      ours: sign === "ours",
      values: [times[at], ...columns.map(({ values }) => values[at])],
      named: [
        { words: [name, version].filter(Boolean).join(" "), value: name },
        { words: language, value: language },
      ],
    }))
    .filter(({ values }) => values.some((value) => value !== null))
    .sort(({ values: [one] }, { values: [other] }) => (one ?? Number.MAX_VALUE) - (other ?? Number.MAX_VALUE));
  return {
    finding,
    above: [
      choices(
        say("costs"),
        views.map(({ name }, value) => ({ value, label: name })),
        state.group,
        (group) => change({ group, sort: undefined }),
      ),
    ],
    beside: [],
    graph: () => [legendOf(pointsOf(data, state.group)), fitted((width) => draw(data, state.group, width, tip))],
    notes: [note],
    table: () => ({
      heads: [
        say("package"),
        say("language"),
        say("lookup"),
        ...columns.map(({ label }) => `${label}${t(` (${symbol})`, `（${symbol}）`)}`),
      ],
      rows: rows.map(({ ours, named, values }) => ({ ours, cells: [...named, ...values.map(cell)] })),
    }),
  };
}
