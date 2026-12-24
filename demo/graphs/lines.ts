// Tests that differ in a number, such as the size of the list: a line for each package, along that number.
import { aboutPackage, fitted, logScale, oursLast, svg, tickText } from "./parts.js";
import type { Package, Tests } from "./types.js";
import type { View } from "./view.js";

const [HEIGHT, TOP, FOOT, NAMES] = [340, 26, 46, 210];
type Point = { x: number; y: number; test: number };

/** The names at the ends of the lines, moved apart where they would touch: each group of them stays around its own middle. */
function apart(ends: { y: number }[], step: number, bottom: number) {
  const groups: { ends: { y: number }[]; top: number }[] = [];
  for (const end of ends.sort((a, b) => a.y - b.y)) {
    let group = { ends: [end], top: end.y };
    for (let above = groups.at(-1); above && above.top + above.ends.length * step > group.top; above = groups.at(-1)) {
      groups.pop();
      const all = [...above.ends, ...group.ends];
      const middle = all.reduce((sum, { y }) => sum + y, 0) / all.length;
      group = { ends: all, top: middle - ((all.length - 1) * step) / 2 };
    }
    groups.push(group);
  }
  for (const { ends: all, top } of groups) {
    const first = Math.max(TOP, Math.min(top, bottom - (all.length - 1) * step));
    for (const [i, end] of all.entries()) end.y = first + i * step;
  }
}

/** The end of a line with the sign of its package, or a place on the way where some results differ. */
export function mark({ sign }: Pick<Package, "sign">, { x, y }: Omit<Point, "test">, differs: boolean) {
  const look = { class: differs || sign === "one-at-a-time" ? "lg-hollow" : "" };
  return sign === "all-cores"
    ? svg("path", { d: `M${x} ${y - 6}l6 6l-6 6l-6 -6z`, ...look })
    : svg("circle", { cx: x, cy: y, r: sign === "ours" ? 6 : 4, ...look });
}

/** Which lines have their name at the end: ours, RapidFuzz, the highlighted one, and the fastest of the others. */
function named(data: Tests, tests: number[], follow: string) {
  const end = (one: Package) => one.values[tests.at(-1) as number];
  const others = data.packages
    .filter((one) => one.sign === "other" && end(one) !== null)
    .sort((a, b) => ((end(a) as number) - (end(b) as number)) * (data.higher ? -1 : 1))
    .slice(0, 5);
  return data.packages.filter(
    (one) => end(one) !== null && (one.sign !== "other" || one.name === follow || others.includes(one)),
  );
}

function draw(data: Tests, tests: number[], width: number, { state, tip }: View) {
  const { across } = data;
  const values = data.packages.flatMap((one) => tests.flatMap((test) => one.values[test] ?? []));
  const upright = logScale(values, 1.15);
  const side = width > 640 ? NAMES : 12;
  const labels = upright.ticks.map((value) => tickText(value));
  const left = 14 + Math.max(...labels.map((label) => label.length)) * 8;
  const [right, bottom] = [width - side, HEIGHT - FOOT];
  const place = (test: number) => {
    const at = data.tests[test].x as number;
    return across?.log ? Math.log(at) : at;
  };
  const [start, end] = [place(tests[0]), place(tests.at(-1) as number)];
  const x = (test: number) => left + ((place(test) - start) / (end - start || 1)) * (right - left);
  const y = (value: number) => bottom - upright.at(value) * (bottom - TOP);

  const picture = svg("svg", { width, height: HEIGHT, viewBox: `0 0 ${width} ${HEIGHT}`, "aria-hidden": "true" });
  for (const [i, value] of upright.ticks.entries())
    picture.append(
      svg("line", { x1: left, x2: right, y1: y(value), y2: y(value), class: "lg-rule" }),
      svg("text", { x: left - 8, y: y(value) + 4, "text-anchor": "end" }, labels[i]),
    );
  picture.append(svg("text", { x: 0, y: 12 }, data.symbol || data.unit));
  // From the right, so that the end of the scale always has its number.
  let edge = Number.POSITIVE_INFINITY;
  for (const test of tests.toReversed()) {
    const words = (data.tests[test].x as number).toLocaleString("en");
    const shown = across?.log ? words : ((data.tests[test].at?.replace(/\D+/g, "") || data.tests[test].at) ?? words);
    const half = shown.length * (/[ぁ-鿿]/.test(shown) ? 6.5 : 4.2);
    const middle = Math.min(x(test), width - half);
    if (middle + half > edge - 8) continue;
    edge = middle - half;
    picture.append(svg("text", { x: middle, y: bottom + 20, "text-anchor": "middle" }, shown));
  }
  picture.append(svg("text", { x: (left + right) / 2, y: bottom + 40, "text-anchor": "middle" }, across?.label));

  const lines = oursLast(data.packages).map((one) => {
    const points: Point[] = tests.flatMap((test) => {
      const value = one.values[test];
      return value === null ? [] : [{ x: x(test), y: y(value), test }];
    });
    const line = svg("g", { "data-sign": one.sign, class: "lg-line" });
    if (one.name === state.follow) line.dataset.lit = "";
    line.append(svg("polyline", { points: points.map((point) => `${point.x},${point.y}`).join(" ") }));
    for (const point of points) {
      const differs = one.wrong?.includes(point.test) ?? false;
      if (differs || point === points.at(-1)) line.append(mark(one, point, differs));
    }
    picture.append(line);
    return { one, points, line };
  });
  if (side === NAMES) {
    const ends = named(data, tests, state.follow).map((one) => {
      const at = y(one.values[tests.at(-1) as number] as number);
      return { one, from: at, y: at };
    });
    apart(ends, 17, bottom + 8);
    for (const { one, from, y: at } of ends)
      picture.append(
        svg("path", { d: `M${right + 8} ${from}L${right + 20} ${at}`, class: "lg-rule" }),
        svg("text", { x: right + 24, y: at + 4, class: "lg-name", "data-sign": one.sign }, one.name),
      );
  }

  const cross = svg("line", { y1: TOP, y2: bottom, class: "lg-cross", visibility: "hidden" });
  const spot = svg("circle", { r: 6, class: "lg-spot", visibility: "hidden" });
  picture.append(cross, spot);
  const leave = () => {
    for (const { line, one } of lines) line.toggleAttribute("data-lit", one.name === state.follow);
    for (const mark of [cross, spot]) mark.setAttribute("visibility", "hidden");
    tip.hide();
  };
  picture.addEventListener("pointermove", ({ clientX, clientY }) => {
    const box = picture.getBoundingClientRect();
    const [atX, atY] = [clientX - box.left, clientY - box.top];
    if (atX > right + 10) return leave();
    // The nearest test first, and then the nearest line at it.
    const [test] = tests.toSorted((a, b) => Math.abs(x(a) - atX) - Math.abs(x(b) - atX));
    const [near] = lines
      .flatMap((all) => all.points.filter((point) => point.test === test).map((point) => ({ ...all, point })))
      .sort((a, b) => Math.abs(a.point.y - atY) - Math.abs(b.point.y - atY));
    if (!near) return leave();
    for (const { line } of lines) line.toggleAttribute("data-lit", line === near.line);
    for (const [name, value] of Object.entries({ x1: near.point.x, x2: near.point.x, visibility: "visible" }))
      cross.setAttribute(name, String(value));
    for (const [name, value] of Object.entries({ cx: near.point.x, cy: near.point.y, visibility: "visible" }))
      spot.setAttribute(name, String(value));
    spot.setAttribute("data-sign", near.one.sign);
    tip.show(aboutPackage(data, near.one, test), clientX, clientY);
  });
  picture.addEventListener("pointerleave", leave);
  return picture;
}

export const lines = (data: Tests, tests: number[], view: View) => fitted((width) => draw(data, tests, width, view));
