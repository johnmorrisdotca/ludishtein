// Graphs with one row for each package and a strip of marks across it.
import { compare, factor, figure, isOurs, isRapid, nameOf, OURS, UNITS } from "../../compare/figures.mjs";
import { benchmarkName, testName } from "../../compare/labels.mjs";
import { comparisonAt, fastestFirst } from "../../compare/results.mjs";
import {
  bar,
  dot,
  frame,
  LOWER,
  legend,
  logScale,
  roleOf,
  rule,
  scaleLabels,
  sources,
  TENFOLD,
  tally,
  timeOf,
  unitOf,
} from "./marks.mjs";
import { EDGE, INSIDE, round, SIZE, SLOWER, WIDTH, widthOf, write } from "./style.mjs";

// ---- One task, one line for each package ----

/** The lines themselves, for a graph with one or more such parts. `about` says what is written after a name. */
export function rowPart(t, { benchmark, at, shown = () => true, about }) {
  const all = fastestFirst(benchmark, at).filter(({ name }) => shown(name));
  const ours = all.find(({ name }) => isOurs(name));
  const values = all.map(({ time }) => time);
  const log = Math.max(...values) / Math.min(...values) > 30;
  const right = Math.max(
    ...all.map((one) => (isOurs(one.name) ? 0 : widthOf(factor(compare(ours.time, one.time), t), SIZE.small, true))),
  );
  const room = Math.max(...values.map((value) => widthOf(timeOf(value, benchmark), SIZE.small)));
  const from = EDGE + (log ? 8 : 0);
  const to = WIDTH - EDGE - right - room - (log ? 30 : 22);
  const scale = log
    ? logScale(values, from, to, { spare: 1.05 })
    : { at: (value) => from + (value / Math.max(...values)) * (to - from), ticks: [] };
  const step = 52;
  const wrong = all.some((one) => one.wrong);
  const body = (top) => {
    const header = t(`${OURS} is`, `${OURS} は`);
    let y = top + 14;
    let out = write(WIDTH - EDGE, y, header, { ink: "muted", at: "end" });
    y += 10;
    const bottom = y + all.length * step;
    if (!log) out += rule(from, y, from, bottom, "edge");
    for (const [i, one] of all.entries()) {
      const line = y + i * step;
      const name = nameOf(one.name, t);
      const [version, language] = about(one.name);
      const more = [version, language].filter(Boolean).join(" · ");
      const bold = isOurs(one.name);
      const taken = widthOf(name, SIZE.small, bold);
      out += write(EDGE + (log ? 0 : 5), line + 19, name, { bold });
      const note = [more, language ?? ""].find((words) => taken + widthOf(words, SIZE.small) + 14 < INSIDE);
      if (note) out += write(EDGE + taken + (log ? 10 : 15), line + 19, note, { ink: "muted" });
      const middle = line + 36;
      const place = scale.at(one.time);
      for (const value of scale.ticks) out += rule(scale.at(value), middle - 9, scale.at(value), middle + 9);
      out += log
        ? dot(place, middle, one.name, { hollow: one.wrong > 0, solid: true })
        : bar(from, middle - 9, Math.max(2, place - from), 18, roleOf(one.name));
      out += write(place + (log ? 14 : 8), middle + 6, `${timeOf(one.time, benchmark)}${one.wrong ? " *" : ""}`, {
        bold,
        ink: "over",
      });
      if (!bold)
        out += write(WIDTH - EDGE, middle + 6, factor(compare(ours.time, one.time), t), { bold: true, at: "end" });
    }
    if (log) out += scaleLabels(scale, bottom + 18, UNITS[benchmark.unit].symbol);
    return { out, next: bottom + (log ? 24 : 4) };
  };
  return { all, log, wrong, body };
}

// ---- Several tasks, one strip of dots for each ----

/**
 * `items` are { label, benchmark, at, group }, and `picked` says which of the tests they are, if not all. Each strip has a dot for
 * every package, and names the fastest of the others. `line` is a value to compare with, across all strips, and `follow` a package
 * with a mark of its own.
 */
export function strips(
  results,
  t,
  { items, title, says, picked = [], benchmarks, notes, source, line: across, follow, figures = { items } },
) {
  const all = items
    .map((item) => ({
      ...item,
      everyone: fastestFirst(item.benchmark, item.at),
      comparison: comparisonAt(item.benchmark, item.at),
    }))
    .filter((item) => item.comparison);
  if (!all.length) return undefined;
  const [{ benchmark }] = all;
  const scale = logScale(
    all.flatMap(({ everyone }) => everyone.map(({ time }) => time)),
    EDGE + 8,
    WIDTH - EDGE - 8,
    { spare: 1.05 },
  );
  const names = [...new Set(all.flatMap(({ everyone }) => everyone.map(({ name }) => name)))];
  const wrong = all.some(({ everyone }) => everyone.some((one) => one.wrong));
  const step = 88;
  const body = (top) => {
    const start = across ? top + 22 : top;
    let out = SLOWER + scaleLabels(scale, start + 14, UNITS[benchmark.unit].symbol);
    let line = start + 24;
    let last;
    for (const { label, group, everyone, comparison: who } of all) {
      if (group !== last) {
        out += write(EDGE, line + 30, group, { size: SIZE.body, bold: true });
        line += 38;
        last = group;
      }
      const beside = who.alone ? "" : factor(who, t);
      const room = INSIDE - widthOf(beside, SIZE.small, true) - 12;
      const [first, second] = [label].flat();
      const needed = widthOf(first, SIZE.small, true) + (second ? 10 + widthOf(second, SIZE.small) : 0);
      // A name is never cut short: it is written a little smaller, and one that still does not fit needs fewer words.
      const size = round(Math.min(1, room / needed) * SIZE.small);
      if (size < SIZE.small * 0.85) throw new Error(`"${[label].flat().join(" ")}" does not fit beside "${beside}"`);
      out +=
        write(EDGE, line + 20, first, { size, bold: true }) +
        write(WIDTH - EDGE, line + 20, beside, { bold: true, ink: who.kind === "slower" ? "slower" : "", at: "end" });
      if (second) out += write(EDGE + widthOf(first, size, true) + 10, line + 20, second, { size, ink: "muted" });
      for (const value of scale.ticks) out += rule(scale.at(value), line + 29, scale.at(value), line + 51);
      out += rule(EDGE, line + 40, WIDTH - EDGE, line + 40);
      if (across) out += rule(scale.at(across.value), line + 29, scale.at(across.value), line + 51, "dash");
      // Ours last, so that nothing lies over it.
      for (const one of [...everyone].sort(
        (first, second) =>
          Number(isOurs(first.name)) - Number(isOurs(second.name)) ||
          Number(isRapid(first.name)) - Number(isRapid(second.name)),
      ))
        out += dot(scale.at(one.time), line + 40, one.name, {
          hollow: one.wrong > 0 && !isRapid(one.name),
          square: one.name === follow,
        });
      const next = who.alone
        ? t("no other package can do it", "ほかにできるものはない")
        : `${nameOf(who.other.name, t)} ${figure(who.other.time)}`;
      const both = `${OURS} ${figure(who.ours.time)}${t(", ", "、")}${next}`;
      out += write(EDGE, line + 70, both, {
        size: round(Math.min(1, (INSIDE - 4) / widthOf(both, SIZE.small)) * SIZE.small),
        ink: "muted",
      });
      line += step;
    }
    if (across) out += write(scale.at(across.value) + 4, top + 12, `◂ ${across.label}`, { bold: true, at: "end" });
    return { out, next: line - 8 };
  };
  return frame(results, t, {
    title,
    about: says,
    figures,
    says: [
      ...says,
      ...picked,
      `${t("Shown", "表示")}${t(": ", "：")}${unitOf(benchmark, t)}${t(".", "。")}${t(" ", "")}${LOWER(t)}${t(" ", "")}${TENFOLD(t)}`,
      t(
        "On the right: ludishtein-match against the fastest of the others, which is named under each line.",
        "右の数字は、ほかで最も速いもの（各行の下に名前）との比較。",
      ),
    ],
    benchmarks,
    legend: legend(names, t, [
      ...(follow ? [[dot(0, 0, follow, { square: true }), nameOf(follow, t)]] : []),
      ...(wrong
        ? [[`<circle r="5" class="ring-other" stroke-width="2.5"/>`, t("Some results differ", "答えの一部が違う")]]
        : []),
    ]),
    body,
    notes,
    source: source ?? sources(results, t, names, { date: benchmark.date }),
    desc: all.map(
      ({ label, group, comparison: who }) =>
        `${[group, label].flat().filter(Boolean).join(t(", ", "、"))}${t(": ", "：")}${OURS} ${timeOf(who.ours.time, benchmark)}${who.alone ? "" : `${t(", ", "、")}${nameOf(who.other.name, t)} ${timeOf(who.other.time, benchmark)}${t(", ", "、")}${factor(who, t)}`}${t(".", "。")}`,
    ),
  });
}
export const indexOf = (benchmark, want) =>
  benchmark.tasks.findIndex((task) =>
    Object.entries(want).every(([key, value]) => (key in task ? task[key] : undefined) === value),
  );

export const stripsOf =
  (
    name,
    {
      title: what = (t) => benchmarkName(name, t),
      pick = () => true,
      says = () => [],
      picked = () => [],
      label = testName,
      group,
    } = {},
  ) =>
  (results, t) => {
    const benchmark = results.benchmarks[name];
    if (!benchmark) return undefined;
    const items = benchmark.tasks.flatMap((task, at) =>
      pick(task)
        ? [
            {
              benchmark,
              at,
              label: label(task, t, name),
              ...(group ? { group: group(task, t) } : {}),
            },
          ]
        : [],
    );
    if (group)
      items.sort(
        (one, other) =>
          items.findIndex((item) => item.group === one.group) - items.findIndex((item) => item.group === other.group),
      );
    return strips(results, t, {
      items,
      benchmarks: [name],
      title: `${what(t)}${/[?？]$/.test(what(t)) ? "" : t(":", "：")}\n${tally(t, items.map(({ at }) => comparisonAt(benchmark, at)).filter(Boolean))}`,
      says: says(t, benchmark),
      picked: picked(t),
    });
  };
