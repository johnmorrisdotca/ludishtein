// What speed costs: the time of one lookup against the memory of the index, the download, and the time to prepare the list.
import { figure, isOurs, nameOf, OURS, packageOf, RAPID, UNITS } from "../../compare/figures.mjs";
import { within } from "../../compare/labels.mjs";
import { front, placed } from "../../compare/places.mjs";
import { dot, frame, legend, logScale, rule, sources, tick } from "./marks.mjs";
import { indexOf } from "./strips.mjs";
import { EDGE, round, SIZE, thousands, WIDTH, widthOf, write } from "./style.mjs";

const WHOLE = `${OURS}, everything`;
const [HEIGHT, LANE] = [340, 34];

/** The time of every package for one lookup in the largest list, and the views: each has columns of costs, and one of them is drawn. */
function costOf({ benchmarks: { list, memory }, facts: { packages: made } }, t) {
  const { size } = memory.tasks.at(-1);
  const at = indexOf(list, { size, limit: 2 });
  const right = ({ time, wrong } = {}) => (wrong ? null : (time ?? null));
  const names = [
    ...new Set([
      ...Object.keys(list.packages),
      ...Object.keys(made).filter(
        (name) => made[name].gzipped && packageOf(name) !== packageOf(RAPID) && name !== "RapidFuzz",
      ),
      WHOLE,
    ]),
  ];
  // RapidFuzz keeps the same words and is the same download, however it is called.
  const same = (name) => (packageOf(name) === packageOf(RAPID) ? RAPID : name);
  const words = (count) => t(`${thousands(count)} words`, `${thousands(count)}語`);
  const kilobytes = (name) => {
    const { gzipped, parts } = made[packageOf(same(name))] ?? {};
    return (name === OURS ? parts.matcher.gzipped : gzipped) / 1000;
  };
  // Some can build an index and are faster without it.
  const without = Object.keys(memory.packages).filter((name) => !list.packages[name]?.[at].prepare);
  const views = [
    {
      id: "memory",
      name: t("Memory", "メモリー"),
      title: t("What a fast lookup costs in memory", "検索の速さと、使うメモリー"),
      axis: t("memory of the index", "索引のメモリー"),
      symbol: UNITS[memory.unit].symbol,
      none: t("No index", "索引なし"),
      note: [
        t(
          `The memory of an index of ${words(size)}, for lookups within 2 edits, not counting the words themselves.`,
          `${words(size)}のリストで、2文字違いまでの検索に使う索引のメモリー。単語そのものは含まない。`,
        ),
        ...without.map((name) =>
          t(
            `${name} is faster without its index: the time is without it, and the memory is that of the index.`,
            `${name} は索引を使わないほうが速い。時間は索引なし、メモリーは索引を作った場合のもの。`,
          ),
        ),
      ].join(t(" ", "")),
      drawn: memory.tasks.length - 1,
      columns: memory.tasks.map((task, i) => ({
        label: words(task.size),
        values: names.map((name) => right(memory.packages[same(name)]?.[i])),
      })),
    },
    {
      id: "download",
      name: t("Download", "ダウンロード"),
      title: t("What a fast lookup costs to download", "検索の速さと、ダウンロードの大きさ"),
      axis: t("size, minified and gzipped", "圧縮後の大きさ"),
      symbol: UNITS.kilobytes.symbol,
      note: t(
        "What the benchmarks use of each package, minified and gzipped, with its WebAssembly or native code. RapidFuzz is the whole package.",
        "測定で使った部分の、圧縮後の大きさ。WebAssembly やネイティブのコードを含む。RapidFuzz はパッケージ全体。",
      ),
      drawn: 0,
      columns: [{ label: t("Size", "大きさ"), values: names.map((name) => kilobytes(name) || null) }],
    },
    {
      id: "build",
      name: t("Time to prepare", "下準備の時間"),
      title: t("What a fast lookup costs to prepare", "検索の速さと、下準備の時間"),
      axis: t("time to prepare the list", "リストの下準備の時間"),
      symbol: "ms",
      none: t("Nothing", "なし"),
      note: t(
        `The time to prepare a list of ${words(size)}, once, before the first lookup. RapidFuzz only prepares the words, and each lookup still compares all of them.`,
        `${words(size)}のリストを、最初の検索の前に一度だけ準備する時間。RapidFuzz は単語を準備するだけで、検索のたびに全部の単語と比べる。`,
      ),
      drawn: at,
      columns: list.tasks.map((task, i) => ({
        label: `${words(task.size)}${t(", ", "、")}${within(task.limit, t)}`,
        values: names.map((name) => {
          const { prepare = null, wrong } = list.packages[name]?.[i] ?? {};
          return wrong ? null : prepare;
        }),
      })),
    },
  ];
  return { size, names, times: names.map((name) => right(list.packages[name]?.[at])), views };
}

/** What the fastest lookup costs, and how many of the others cost less. */
function found({ names, times }, { id, symbol, none, columns, drawn }, t) {
  const { values } = columns[drawn];
  const all = names.flatMap((name, i) => (times[i] === null ? [] : [{ name, time: times[i], cost: values[i] }]));
  const [first] = all.toSorted((one, other) => one.time - other.time);
  const ours = all.find(({ name }) => name === OURS);
  const others = new Map(
    all.filter(({ name, cost }) => !isOurs(name) && cost !== null).map((one) => [packageOf(one.name), one]),
  );
  const less = [...others.values()].filter(({ cost }) => cost < ours.cost).length;
  const amount = `${figure(ours.cost)} ${symbol}`;
  const lead = isOurs(first.name)
    ? t(`${OURS} has the fastest lookup and`, `検索がいちばん速い ${OURS} は、`)
    : t(
        `${nameOf(first.name, t)} has the fastest lookup. ${OURS}`,
        `検索がいちばん速いのは ${nameOf(first.name, t)}。${OURS} は、`,
      );
  const of = none
    ? { memory: t(" with an index", "索引を持つ"), build: t(" that prepare the list", "下準備をする") }[id]
    : "";
  const verb = less === 1 ? "s" : "";
  const [en, ja] = {
    memory: [
      `needs ${amount}. Of ${others.size} others${of}, ${less} need${verb} less`,
      `${amount} を使う。${of}ほかの${others.size}ライブラリのうち、${less}ライブラリはこれより少ない`,
    ],
    download: [
      `is ${amount}. Of ${others.size} others, ${less} ${less === 1 ? "is" : "are"} smaller`,
      `${amount}。ほかの${others.size}ライブラリのうち、${less}ライブラリはこれより小さい`,
    ],
    build: [
      `takes ${amount} to prepare. Of ${others.size} others${of}, ${less} take${verb} less`,
      `下準備に ${amount} かかる。${of}ほかの${others.size}ライブラリのうち、${less}ライブラリはこれより短い`,
    ],
  }[id];
  return t(`${lead} ${en}`, `${lead}${ja}`);
}

/** One dot for each package: lower is faster, and further left costs less. */
function scatter({ names, times }, { columns, drawn, none, symbol, axis }, t) {
  const { values } = columns[drawn];
  const points = names.flatMap((name, i) =>
    times[i] === null || (values[i] === null && !none) ? [] : [{ name, time: times[i], cost: values[i] ?? 0 }],
  );
  return (top) => {
    const [left, right, bottom] = [EDGE + 62, WIDTH - EDGE, top + 24 + HEIGHT];
    const start = left + (none ? 2 * LANE : 0);
    const across = logScale(points.map(({ cost }) => cost).filter(Boolean), start + 8, right - 8);
    const up = logScale(
      points.map(({ time }) => time),
      bottom - 8,
      top + 32,
    );
    const cost = (one) => (one.cost ? across.at(one.cost) : left + LANE);
    let out = write(EDGE, top + 14, t("Time for one lookup, µs", "1語を探す時間（µs）"), { bold: true });
    if (none)
      out += `<rect x="${left}" y="${top + 24}" width="${2 * LANE}" height="${HEIGHT}" class="tile"/>${write(left + LANE, bottom + 20, none, { ink: "muted", at: "middle" })}`;
    for (const value of up.ticks)
      out +=
        rule(left, up.at(value), right, up.at(value)) +
        write(left - 8, up.at(value) + 6, thousands(value), { ink: "muted", at: "end" });
    for (const value of across.ticks) {
      const words = tick(value, symbol);
      const half = widthOf(words, SIZE.small) / 2;
      out += rule(across.at(value), top + 24, across.at(value), bottom);
      if (across.at(value) - half > start)
        out += write(Math.min(across.at(value), right - half), bottom + 20, words, { ink: "muted", at: "middle" });
    }
    out += write(right, bottom + 44, `${axis} ▸`, { ink: "muted", at: "end" });
    const marks = points.map((one) => ({
      ...one,
      x: cost(one),
      y: up.at(one.time),
      wide: widthOf(nameOf(one.name, t), SIZE.small, isOurs(one.name)),
    }));
    const best = front(marks);
    const steps = best.map(({ x, y }, i) => `${i ? `H${round(x)}V` : `M${round(x)} `}${round(y)}`);
    out += `<path d="${steps.join("")}H${right}" class="dash" fill="none"/>`;
    const first = (one) =>
      isOurs(one.name) ? 0 : packageOf(one.name) === packageOf(RAPID) ? 1 : best.includes(one) ? 2 : 3;
    const sorted = marks.toSorted((one, other) => first(one) - first(other) || other.cost - one.cost);
    out += sorted
      .toReversed()
      .map((one) => dot(one.x, one.y, one.name, { solid: true }))
      .join("");
    for (const { name, at, line } of placed(sorted, { left, right, top: top + 24, bottom }, SIZE.small))
      out += write(at, line, nameOf(name, t), { bold: isOurs(name), ink: "over" });
    return { out, next: bottom + 48 };
  };
}

const drawing = (id) => (results, t) => {
  if (!results.benchmarks.memory || !results.benchmarks.list || !results.facts?.packages) return undefined;
  const cost = costOf(results, t);
  const view = cost.views.find((one) => one.id === id);
  const names = cost.names.filter((_, i) => cost.times[i] !== null);
  const about = [
    t(
      `Each mark is a package that finds the closest of ${thousands(cost.size)} words, within 2 edits. Lower is faster, and further left costs less. No package beats those on the dashed line in both.`,
      `印一つが、ライブラリ一つ。${thousands(cost.size)}語のリストから、2文字違いまでの範囲で、いちばん近い単語を探す。下にあるほど速く、左にあるほど負担が小さい。点線上のライブラリより速く、負担も小さいものはない。`,
    ),
  ];
  return frame(results, t, {
    title: `${view.title}${t(":", "：")}\n${found(cost, view, t)}`,
    about,
    figures: {
      ...cost,
      first: cost.views.indexOf(view),
      findings: cost.views.map((one) => found(cost, one, t)),
      whole: WHOLE,
    },
    says: [...about, view.note],
    benchmarks: ["memory", "list"],
    legend: legend(names, t),
    body: scatter(cost, view, t),
    notes: [
      t(
        "Both scales are log scales: each line is ten times the one before it.",
        "縦も横も対数目盛り：線1本ごとに10倍。",
      ),
      t(
        `RapidFuzz (all cores) uses all ${results.cores} cores, and the others one.`,
        `RapidFuzz（全コア）は${results.cores}コアすべてを使い、ほかは1コアだけを使う。`,
      ),
    ],
    source: sources(results, t, [], { date: results.benchmarks.list.date, versions: false }),
    desc: names.map((name) => {
      const value = view.columns[view.drawn].values[cost.names.indexOf(name)];
      return `${nameOf(name, t)}${t(": ", "：")}${figure(cost.times[cost.names.indexOf(name)])} µs${value === null ? "" : `${t(", ", "、")}${figure(value)} ${view.symbol}`}${t(".", "。")}`;
    }),
  });
};
export const costCharts = { cost: drawing("memory"), "cost-download": drawing("download") };
