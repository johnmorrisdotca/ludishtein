// The parts that every graph is made of: scales, signs, rows of buttons, and the box with the details of one mark.
import { compare, factor, figure, spaced } from "../../compare/figures.mjs";
import { element } from "../dom.js";
import type { Package, Sign, Tests } from "./types.js";
import { say, t } from "./words.js";

// ---- Scales ----

export type Scale = { at: (value: number) => number; ticks: number[]; log: boolean };
/** Places from 0 to 1, with the powers of ten that lie between. */
export function logScale(values: number[], spare = 1.1): Scale {
  const [low, high] = [Math.log10(Math.min(...values) / spare), Math.log10(Math.max(...values) * spare)];
  // At least two lines to read a value from.
  const [start, end] = Math.floor(high) - Math.ceil(low) < 1 ? [Math.floor(low), Math.ceil(high)] : [low, high];
  const ticks: number[] = [];
  for (let power = Math.ceil(start); power <= end; power++) ticks.push(10 ** power);
  return { at: (value) => (Math.log10(value) - start) / (end - start), ticks, log: true };
}
/** Places from zero, with up to five round numbers. */
export function plainScale(values: number[], most = Math.max(...values)): Scale {
  const rough = most / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 5].find((one) => one * power >= rough) ?? 10) * power;
  const ticks: number[] = [];
  for (let value = 0; value <= most * 1.0001; value += step) ticks.push(Number(value.toPrecision(12)));
  return { at: (value) => value / most, ticks, log: false };
}
/** Bars are only honest from zero, and then a value thirty times as large as another leaves nothing of that one to see. */
export const farApart = (values: number[]) => Math.max(...values) / Math.min(...values) > 30;
export const tickText = (value: number) => (value >= 1 || value === 0 ? value.toLocaleString("en") : String(value));

/** The lines behind a mark, as elements placed across their parent. */
export const gridLines = ({ at, ticks }: Scale) =>
  ticks.map((value) => {
    const line = element("i");
    line.className = "lg-tick";
    line.style.setProperty("--at", String(at(value)));
    return line;
  });
/** The numbers over those lines, the unit after the last one. A number that would touch the next one is not shown. */
export function axis({ at, ticks }: Scale, symbol: string) {
  const unit = element("i", symbol === "×" ? symbol : `\u00a0${symbol}`);
  const words = ticks.map((value) => element("span", tickText(value)));
  if (symbol) words.at(-1)?.append(unit);
  const row = element("div", ...words);
  row.className = "lg-axis";
  row.setAttribute("aria-hidden", "true");
  const place = () => {
    const width = row.offsetWidth;
    let edge = Number.POSITIVE_INFINITY;
    for (const [i, word] of [...words.entries()].reverse()) {
      const full = word.offsetWidth;
      const middle = (full - (word.contains(unit) ? unit.offsetWidth : 0)) / 2;
      const left = Math.max(-8, Math.min(at(ticks[i]) * width - middle, width + 8 - full));
      const fits = left + full + 10 <= edge;
      word.style.visibility = fits ? "" : "hidden";
      word.style.left = `${left}px`;
      if (fits) edge = left;
    }
  };
  new ResizeObserver(place).observe(row);
  return row;
}

// ---- Values ----

export const valueText = (data: Tests, one: Package, test: number) => {
  const value = one.values[test];
  if (value === null) return say("nothing");
  if (one.shown !== undefined) return one.shown;
  const words = data.symbol === "×" ? `${figure(value)}×` : [figure(value), data.symbol].filter(Boolean).join(" ");
  return one.wrong?.includes(test) ? `${words} *` : words;
};
/** The value of ours that counts in a test: the better one, where there are several ways to call it. */
function ourValue(data: Tests, test: number) {
  const values = data.packages.flatMap(({ sign, values }) =>
    sign === "ours" && values[test] !== null ? [values[test]] : [],
  );
  return values.length ? (data.higher ? Math.max(...values) : Math.min(...values)) : undefined;
}
/** "35× faster", said of ours next to the given package. */
export function besideText(data: Tests, one: Package, test: number) {
  const [ours, theirs] = [ourValue(data, test), one.values[test]];
  if (data.amount || one.sign === "ours" || ours === undefined || theirs === null) return undefined;
  const found = data.higher ? compare(theirs, ours) : compare(ours, theirs);
  return { words: spaced(factor(found, t)), slower: found.kind === "slower" };
}
/** "ludishtein-match is " before "35× faster". Japanese has a space there before a digit, and none before a word. */
export const isBefore = (words: string) => `${say("is")}${/^\d/.test(words) ? " " : t(" ", "")}`;
/** That as an element. The head of its column says who is faster, and those who hear the page have it in every row. */
export function besideOf(words = "", slower = false) {
  const said = element("span", isBefore(words));
  said.className = "lg-said";
  const cell = element("span", ...(words ? [said, words] : []));
  cell.className = "lg-beside";
  if (slower) cell.dataset.slower = "";
  return cell;
}
/** The packages that did a test, the best first. */
export const bestFirst = (data: Tests, test: number) =>
  data.packages
    .filter(({ values }) => values[test] !== null)
    .sort((a, b) => ((a.values[test] as number) - (b.values[test] as number)) * (data.higher ? -1 : 1));

// ---- Signs ----

export function sign(kind: Sign, { hollow = false } = {}) {
  const mark = element("i");
  mark.className = "lg-sign";
  mark.dataset.sign = kind;
  if (hollow) mark.dataset.hollow = "";
  return mark;
}
const ORDER: Sign[] = ["other", "all-cores", "one-at-a-time", "rapidfuzz", "ours"];
/** Ours is drawn last, so that nothing lies over it. */
export const oursLast = <T extends { sign: Sign }>(packages: T[]) =>
  packages.toSorted((a, b) => ORDER.indexOf(a.sign) - ORDER.indexOf(b.sign));
export function legend(parts: { kind: Sign; words: string; hollow?: boolean }[]) {
  const row = element("p", ...parts.map(({ kind, words, hollow }) => element("span", sign(kind, { hollow }), words)));
  row.className = "lg-legend";
  return row;
}
/** What the signs of these packages mean. */
export function legendOf(packages: { name: string; sign: Sign }[], differ = false) {
  // Ours and the others can be several packages, and each sign of RapidFuzz is one.
  const words: Partial<Record<Sign, string>> = { ours: "ludishtein-match", other: say("others") };
  const signs = ORDER.toReversed().flatMap((kind) => {
    const one = packages.find(({ sign }) => sign === kind);
    return one ? [{ kind, words: words[kind] ?? one.name }] : [];
  });
  return legend([...signs, ...(differ ? [{ kind: "other" as const, words: say("differ"), hollow: true }] : [])]);
}

// ---- Choices ----

export type Choice<T> = { value: T; label: string; title?: string };
/** A row of buttons, one of them pressed. */
export function choices<T>(name: string, all: Choice<T>[], chosen: T, choose: (value: T) => void) {
  const row = element(
    "div",
    ...all.map(({ value, label, title }) => {
      const button = element("button", label);
      button.type = "button";
      button.setAttribute("aria-pressed", String(value === chosen));
      if (title) button.title = title;
      button.addEventListener("click", () => choose(value));
      return button;
    }),
  );
  row.className = "fam-seg lg-choices";
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", name);
  return row;
}

/** The same as a list that opens, where there are too many for a row of buttons. */
export function picker<T>(name: string, all: Choice<T>[], chosen: T, choose: (value: T) => void) {
  const select = element("select");
  select.className = "fam-field";
  select.append(...all.map(({ value, label }, i) => new Option(label, String(i), false, value === chosen)));
  select.addEventListener("change", () => choose(all[select.selectedIndex].value));
  const label = element("label", name, " ", select);
  label.className = "lg-pick";
  return label;
}

// ---- Pictures ----

export function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | number>,
  text?: string,
) {
  const made = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, String(value));
  if (text !== undefined) made.textContent = text;
  return made;
}
/** A picture that is drawn again when the page gets wider or narrower, so that its text keeps its size. */
export function fitted(draw: (width: number) => Element) {
  const box = element("div");
  box.className = "lg-picture";
  let width = 0;
  new ResizeObserver(([{ contentRect }]) => {
    const now = Math.floor(contentRect.width);
    if (now === width || now === 0) return;
    width = now;
    box.replaceChildren(draw(width));
  }).observe(box);
  return box;
}
export type Spot = { x: number; y: number; about: string[] };
/** Lets a reader go through the marks of a picture: the nearest one to the pointer, or one after another with the arrow keys. */
export function reader(picture: SVGSVGElement, name: string, spots: Spot[], tip: Tip) {
  const ring = svg("circle", { r: 7, class: "lg-ring", visibility: "hidden" });
  picture.append(ring);
  const box = element("div", picture);
  box.className = "lg-reader";
  box.tabIndex = 0;
  const attributes = { role: "slider", "aria-label": name, "aria-valuemin": 1, "aria-valuemax": spots.length };
  for (const [key, value] of Object.entries(attributes)) box.setAttribute(key, String(value));
  let at = 0;
  const say = () => {
    box.setAttribute("aria-valuenow", String(at + 1));
    box.setAttribute("aria-valuetext", spots[at].about.join(", "));
  };
  const show = (to: number) => {
    at = Math.max(0, Math.min(to, spots.length - 1));
    const { x, y, about } = spots[at];
    for (const [key, value] of Object.entries({ cx: x, cy: y, visibility: "visible" }))
      ring.setAttribute(key, String(value));
    const { left, top } = picture.getBoundingClientRect();
    tip.show(about, left + x, top + y);
    say();
  };
  const hide = () => {
    ring.setAttribute("visibility", "hidden");
    tip.hide();
  };
  const near = ({ clientX, clientY }: PointerEvent) => {
    const { left, top } = picture.getBoundingClientRect();
    const far = spots.map(({ x, y }) => Math.hypot(x - clientX + left, y - clientY + top));
    show(far.indexOf(Math.min(...far)));
  };
  box.addEventListener("pointermove", near);
  box.addEventListener("pointerdown", near);
  // A finger is lifted to read, so what it touched stays until it touches something else.
  box.addEventListener("pointerleave", ({ pointerType }) => pointerType === "mouse" && hide());
  box.addEventListener("blur", hide);
  box.addEventListener("focus", () => box.matches(":focus-visible") && show(at));
  box.addEventListener("keydown", (event) => {
    const to = {
      ArrowLeft: at - 1,
      ArrowDown: at - 1,
      ArrowRight: at + 1,
      ArrowUp: at + 1,
      PageDown: at - 10,
      PageUp: at + 10,
      Home: 0,
      End: spots.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    show(to);
  });
  say();
  return box;
}

// ---- The details of one mark ----

export type Tip = { show: (lines: string[], x: number, y: number) => void; hide: () => void };
/** A box beside the pointer, inside the graph. */
export function tipIn(parent: HTMLElement): Tip {
  const box = element("div");
  box.className = "lg-tip";
  box.hidden = true;
  box.setAttribute("aria-hidden", "true");
  parent.append(box);
  return {
    show(lines, x, y) {
      box.replaceChildren(...lines.map((line, i) => element(i === 0 ? "b" : "span", line)));
      box.hidden = false;
      const outer = parent.getBoundingClientRect();
      const { width, height } = box.getBoundingClientRect();
      const left = Math.min(Math.max(4, x - outer.left + 14), outer.width - width - 4);
      const above = y - outer.top - height - 12;
      box.style.left = `${left}px`;
      box.style.top = `${above < 4 ? y - outer.top + 16 : above}px`;
    },
    hide() {
      box.hidden = true;
    },
  };
}
/** What the box says about a package in a test. */
export function aboutPackage(data: Tests, one: Package, test: number) {
  const beside = besideText(data, one, test);
  const prepare = one.prepare?.[test];
  return [
    one.name,
    [one.version, one.language].filter(Boolean).join(" · "),
    `${data.tests[test].label}${t(": ", "：")}${valueText(data, one, test)}`,
    beside ? `${isBefore(beside.words)}${beside.words}` : "",
    prepare ? say("index", { n: figure(prepare) }) : "",
    one.wrong?.includes(test) ? say("wrong") : "",
  ].filter(Boolean);
}
