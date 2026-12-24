// Each test on one core and on all: a line for each package, from an open mark to a filled one.
import { compare, factor, figure, spaced } from "../../compare/figures.mjs";
import { element } from "../dom.js";
import { axis, besideOf, choices, gridLines, legend, logScale, sign } from "./parts.js";
import type { Cores } from "./types.js";
import type { Drawing, View } from "./view.js";
import { say, t } from "./words.js";

const LANE = 18;

export function cores(data: Cores, { state, tip, change }: View): Drawing {
  const { packages, groups } = data;
  const group = groups[state.group];
  const { rows, symbol, column } = group;
  const [one, all] = [say("one"), say("cores", { n: data.cores })];
  const here = packages.flatMap((each, at) => (rows.some((row) => row.one[at] !== null) ? [{ ...each, at }] : []));

  const draw = () => {
    const scale = logScale(rows.flatMap((row) => [...row.one, ...row.all]).filter((time) => time !== null));
    const box = element("div");
    box.className = "lg-strips";
    const top = element("div", axis(scale, symbol));
    top.className = "lg-top";
    const beside = element("span", column);
    beside.className = "lg-beside";
    const head = element("div", element("span"), top, beside);
    head.className = "lg-head";
    box.append(head);
    for (const row of rows) {
      const track = element("div", ...gridLines(scale));
      track.className = "lg-track lg-lanes";
      track.style.height = `${here.length * LANE + 8}px`;
      track.setAttribute("aria-hidden", "true");
      for (const [lane, { name, sign: kind, at }] of here.entries()) {
        const [slow, fast] = [row.one[at] as number, row.all[at] as number];
        const [from, to] = [scale.at(slow), scale.at(fast)];
        const line = element("i");
        line.className = "lg-link";
        line.dataset.sign = kind;
        line.style.setProperty("--at", String(Math.min(from, to)));
        line.style.setProperty("--long", String(Math.abs(from - to)));
        const marks = [line, sign(kind, { hollow: true }), sign(kind)];
        marks[1].style.setProperty("--at", String(from));
        marks[2].style.setProperty("--at", String(to));
        for (const mark of marks) mark.style.top = `${lane * LANE + LANE / 2 + 4}px`;
        track.append(...marks);
        const gained = compare(fast, slow);
        const about = [
          `${name}${t(": ", "：")}${row.label}`,
          `${one}${t(": ", "：")}${figure(slow)} ${symbol}`,
          `${all}${t(": ", "：")}${figure(fast)} ${symbol}, ${spaced(factor(gained, t))}`,
        ];
        track.addEventListener("pointermove", ({ clientX, clientY }) => {
          const { top: edge } = track.getBoundingClientRect();
          const nearest = Math.max(0, Math.min(here.length - 1, Math.floor((clientY - edge - 4) / LANE)));
          if (nearest === lane) tip.show(about, clientX, clientY);
        });
      }
      track.addEventListener("pointerleave", tip.hide);
      const label = element("b", row.label);
      const under = element(
        "small",
        ...here.flatMap(({ name, at }, i) => [
          i ? t(", ", "、") : "",
          element("span", `${name} ${figure(row.one[at] as number)} → ${figure(row.all[at] as number)}`),
        ]),
      );
      const line = element("div", label, track, besideOf(row.beside, row.slower), under);
      line.className = "lg-strip";
      box.append(line);
    }
    return box;
  };
  return {
    finding: group.finding,
    above: [
      choices(
        say("group"),
        groups.map(({ name }, value) => ({ value, label: name })),
        state.group,
        (to) => change({ group: to, sort: undefined }),
      ),
    ],
    beside: [],
    graph: () => [
      legend([
        ...here.map(({ name, sign: kind }) => ({ kind, words: name })),
        { kind: "other", words: t(`Open: ${one}`, `白抜き：${one}`), hollow: true },
        { kind: "other", words: t(`Filled: ${all}`, `塗りつぶし：${all}`) },
      ]),
      draw(),
    ],
    notes: [group.note, say("arrow", { one, all })],
    table: () => ({
      heads: [
        say("test"),
        column,
        ...here.flatMap(({ name }) => [one, all].map((many) => `${name}, ${many} (${symbol})`)),
      ],
      rows: rows.map((row) => ({
        cells: [
          { words: row.label, value: row.label },
          { words: row.beside, value: row.ratio, slower: row.slower },
          ...here.flatMap(({ at }) =>
            [row.one[at] as number, row.all[at] as number].map((value) => ({ words: figure(value), value })),
          ),
        ],
      })),
    }),
  };
}
