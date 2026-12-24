// Every test as a dot, by how many times faster or slower ours is than the chosen one of the others.
import { compare, counted, factor, figure, pileOf, SAME, said, spaced } from "../../compare/figures.mjs";
import { element } from "../dom.js";
import { fitted, isBefore, legend, picker, reader, svg } from "./parts.js";
import type { Every } from "./types.js";
import type { Drawing, View } from "./view.js";
import { capital, say, t } from "./words.js";

const NANOSECONDS: Record<string, number> = { ns: 1, µs: 1e3, ms: 1e6 };

/** The tests that both sides have, from the one where ours is the slowest to the one where it is the fastest. */
function against({ tests, benchmarks, packages, rivals }: Every, rival: number) {
  return tests
    .flatMap(({ of, label, ours, others }) => {
      const other = others.find(([name]) => rivals[rival].of.includes(name));
      if (!other) return [];
      const { name: title, kind: group, symbol } = benchmarks[of];
      const time = (value: number) => ({ words: `${figure(value)} ${symbol}`, value: value * NANOSECONDS[symbol] });
      const found = compare(ours, other[1]);
      return [
        {
          ...found,
          title,
          group,
          label,
          other: packages[other[0]].name,
          times: [time(ours), time(other[1])],
          ratio: other[1] / ours,
          words: spaced(factor(found, t)),
        },
      ];
    })
    .sort((one, next) => one.ratio - next.ratio);
}
type Pair = ReturnType<typeof against>[number];

const [TOP, FOOT] = [24, 26];
/** `every` has the tests of the other kinds too, so that the scale stays when another kind is chosen. */
function draw(all: Pair[], every: Pair[], width: number, tip: View["tip"]) {
  const [low, high] = [Math.min(pileOf(every[0].ratio), -13), Math.max(pileOf(every[every.length - 1].ratio), 13)];
  const pile = width / (high - low + 1);
  const across = Math.max(1, Math.min(3, Math.floor(pile / 6)));
  const cell = pile / across;
  const count = new Map<number, number>();
  const places = all.map(({ ratio }) => {
    const at = pileOf(ratio);
    const n = count.get(at) ?? 0;
    count.set(at, n + 1);
    return { x: (at - low) * pile + ((n % across) + 0.5) * cell, up: (Math.floor(n / across) + 0.5) * cell };
  });
  const bottom = TOP + 8 + Math.ceil(Math.max(...count.values()) / across) * cell;
  const x = (by: number) => (Math.log(by) / (2 * Math.log(SAME)) - low + 0.5) * pile;

  const height = bottom + FOOT;
  const picture = svg("svg", { width, height, viewBox: `0 0 ${width} ${height}`, "aria-hidden": "true" });
  picture.append(
    svg("rect", { x: x(1) - pile / 2, y: TOP, width: pile, height: bottom - TOP, class: "lg-band" }),
    svg("text", { x: x(1) - 10, y: 13, "text-anchor": "end", class: "lg-to-slower" }, `◂ ${say("slower")}`),
    svg("text", { x: x(1) + 10, y: 13, class: "lg-to-faster" }, `${say("faster")} ▸`),
  );
  for (let power = -4; power <= 4; power++) {
    const at = x(10 ** power);
    if (at < 0 || at > width) continue;
    const words = power ? spaced(`${(10 ** Math.abs(power)).toLocaleString("en")}${t("×", "倍")}`) : say("same");
    const half = words.length * 5;
    picture.append(
      svg("line", { x1: at, x2: at, y1: TOP, y2: bottom, class: "lg-rule" }),
      svg("text", { x: Math.max(half, Math.min(at, width - half)), y: bottom + 18, "text-anchor": "middle" }, words),
    );
  }
  const spots = all.map((one, i) => {
    const [cx, cy] = [places[i].x, bottom - places[i].up];
    const r = cell * (one.kind === "slower" ? 0.34 : 0.43);
    picture.append(svg("circle", { cx, cy, r, class: `lg-${one.kind}` }));
    const about = [
      `${one.title}${t(": ", "：")}${one.label}`,
      ...["ludishtein-match", one.other].map((name, side) => `${name}${t(": ", "：")}${one.times[side].words}`),
      `${isBefore(one.words)}${one.words}`,
    ];
    return { x: cx, y: cy, about };
  });
  picture.append(svg("line", { x1: 0, x2: width, y1: bottom, y2: bottom, class: "lg-edge" }));
  return reader(picture, say("dots"), spots, tip);
}

export function everyTest(data: Every, { state, tip, change }: View): Drawing {
  const every = against(data, state.test ?? 0);
  // 0 is every kind, and the others come after it.
  const isShown = (kind: number) => state.group === 0 || kind === state.group - 1;
  const all = every.filter(({ group }) => isShown(group));
  const counts = { faster: 0, same: 0, slower: 0 };
  for (const { kind } of all) counts[kind]++;
  const missing = data.tests.filter(({ of }) => isShown(data.benchmarks[of].kind)).length - all.length;
  const list = (names: string[]) => names.map((label, value) => ({ value, label }));
  const isGraph = state.view === "graph" && all.length > 0;
  return {
    finding: spaced(counted(counts, t)),
    above: [
      element(
        "div",
        picker(say("rival"), list(data.rivals.map(({ name }) => name)), state.test ?? 0, (test) => change({ test })),
        picker(say("group"), list([say("every"), ...data.kinds]), state.group, (group) => change({ group })),
      ),
    ],
    beside: [],
    graph: () =>
      isGraph
        ? [
            legend([
              { kind: "slower", words: capital(say("slower")), hollow: true },
              { kind: "other", words: capital(factor({ kind: "same", by: 1 }, t)) },
              { kind: "ours", words: capital(say("faster")) },
            ]),
            fitted((width) => draw(all, every, width, tip)),
          ]
        : [],
    notes: [
      ...(isGraph
        ? [
            say("tenfold"),
            say("left", { test: spaced(said(all[0], t)) }),
            say("right", { test: spaced(said(all[all.length - 1], t)) }),
          ]
        : []),
      ...(missing ? [say("unanswered", { n: missing })] : []),
    ],
    table: () => ({
      heads: [say("test"), say("is"), say("benchmark"), "ludishtein-match", say("other"), say("time")],
      rows: all.map(({ title, label, times: [ours, theirs], other, ratio, kind, words }) => ({
        cells: [
          { words: label, value: label },
          { words, value: ratio, slower: kind === "slower" },
          { words: title, value: title },
          ours,
          { words: other, value: other },
          theirs,
        ],
      })),
    }),
  };
}
