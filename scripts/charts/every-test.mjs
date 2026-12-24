// Every timed test as a dot, by how many times faster or slower ours is than the fastest of the others.
import {
  compare,
  counted,
  isOurs,
  nameOf,
  OURS,
  pileOf,
  RAPID_ALL,
  SAME,
  said,
  UNITS,
} from "../../compare/figures.mjs";
import { benchmarkName, testName } from "../../compare/labels.mjs";
import { JOBS } from "../../compare/overall.mjs";
import { fastestFirst } from "../../compare/results.mjs";
import { timed } from "../../compare/slower.mjs";
import { frame, rule, sources, TENFOLD } from "./marks.mjs";
import { EDGE, INSIDE, round, SIZE, SLOWER, thousands, WIDTH, widthOf, write } from "./style.mjs";

/** The kinds of task of the overall ranking, and what does not count there. */
const kindsIn = (t) => [
  ...JOBS.map(({ id, short, tests }) => ({
    name: t(short.en, short.ja),
    has: (name) => tests.includes(name) || (id === "list" && name === "prepare"),
  })),
  { name: t("Extra measures", "追加の計算方法"), has: (name) => name === "extra" },
  {
    name: t("Other packages' benchmarks", "ほかのライブラリのベンチマーク"),
    has: (name) => name.startsWith("their-benchmark"),
  },
];

/** Every test with our time and those of the others, the fastest first, among those whose answers were all right. */
function testsOf(results, t, kinds) {
  return timed(results.benchmarks).flatMap(([name, benchmark]) =>
    benchmark.tasks.map((task, at) => {
      const right = fastestFirst(benchmark, at).filter(({ wrong }) => !wrong);
      return {
        benchmark: name,
        title: benchmarkName(name, t),
        label: testName(task, t, name),
        kind: kinds.findIndex(({ has }) => has(name)),
        symbol: UNITS[benchmark.unit].symbol,
        does: task.does,
        ours: right.find((one) => isOurs(one.name)).time,
        others: right.filter((one) => !isOurs(one.name)),
      };
    }),
  );
}
/** Ours against the fastest of the chosen others, from the slowest to the fastest of us. */
const against = (tests, chosen = () => true) =>
  tests
    .flatMap((test) => {
      const other = test.others.find(({ name }) => chosen(name));
      return other ? [{ ...test, other, ratio: other.time / test.ours, ...compare(test.ours, other.time) }] : [];
    })
    .sort((one, next) => one.ratio - next.ratio);
const named = (one, t) => ({ ...one, other: nameOf(one.other.name, t) });
const countsOf = (all) =>
  Object.fromEntries(["faster", "same", "slower"].map((kind) => [kind, all.filter((one) => one.kind === kind).length]));

/** The dots piled up in columns. The middle one is as wide as what counts as the same. */
function piles(all, top) {
  const [low, high] = [Math.min(pileOf(all[0].ratio), -13), Math.max(pileOf(all.at(-1).ratio), 13)];
  const width = INSIDE / (high - low + 1);
  const cell = width / 2;
  const count = (at) => all.filter(({ ratio }) => pileOf(ratio) === at).length;
  const highest = Math.ceil(Math.max(...Array.from({ length: high - low + 1 }, (_, i) => count(low + i))) / 2);
  const bottom = top + 30 + highest * cell;
  const x = (by) => EDGE + (Math.log(by) / (2 * Math.log(SAME)) - low + 0.5) * width;
  const place = new Map();
  let out = `<rect x="${round(x(1) - cell)}" y="${top + 22}" width="${round(width)}" height="${round(bottom - top - 22)}" class="tile"/>`;
  for (let power = -4; power <= 5; power++) {
    const at = x(10 ** power);
    if (at < EDGE || at > EDGE + INSIDE) continue;
    out += rule(at, top + 22, at, bottom);
  }
  for (const one of all) {
    const at = pileOf(one.ratio);
    const n = place.get(at) ?? 0;
    place.set(at, n + 1);
    const [cx, cy] = [EDGE + (at - low) * width + ((n % 2) + 0.5) * cell, bottom - (Math.floor(n / 2) + 0.5) * cell];
    out +=
      one.kind === "slower"
        ? `<circle cx="${round(cx)}" cy="${round(cy)}" r="${round(cell * 0.36)}" class="ring-slower" stroke-width="1.3"/>`
        : `<circle cx="${round(cx)}" cy="${round(cy)}" r="${round(cell * 0.43)}" class="${one.kind === "same" ? "other" : "one"}"/>`;
  }
  return { out: `${out}${rule(EDGE, bottom, EDGE + INSIDE, bottom, "edge")}`, x, bottom };
}

/** What has to be known to compare like with like. */
const conditions = (tests, cores, t) => {
  const onOneCore = counted(countsOf(against(tests, (name) => name !== RAPID_ALL)), t);
  return [
    t(
      `RapidFuzz (all cores) uses all ${cores} cores, and ${OURS} one. Without it, every package on one core: ${onOneCore.replace("F", "f")}.`,
      `RapidFuzz（全コア）は${cores}コアすべてを使い、${OURS} は1コアだけを使う。これを除いて、どれも1コアで比べると、${onOneCore}。`,
    ),
    t(
      `Where one word is compared with a whole list, ${OURS} is called once for each word, and RapidFuzz once for all of them.`,
      `1語をリスト全体と比べるテストでは、${OURS} は単語ごとに1回ずつ呼び出し、RapidFuzz は全部の単語をまとめて1回だけ呼び出す。`,
    ),
  ];
};

export const everyTestCharts = {
  "every-test": (results, t) => {
    const kinds = kindsIn(t);
    const tests = testsOf(results, t, kinds);
    const all = against(tests);
    const [first, last] = [all[0], all[all.length - 1]].map((one) => said(named(one, t), t));
    const counts = countsOf(all);
    const alone = tests.length - all.length;
    const like = conditions(tests, results.cores, t);
    return frame(results, t, {
      title: `${t("Every test, against the fastest of the others:", "ほかで最も速いものと、全テストで比べた結果：")}\n${counted(counts, t)}`,
      about: [
        t(
          `Each dot is one test. Further right, ${OURS} is more times faster. The open rings on the left are the tests in which another package is faster. In the band between them, the two are within 10%.`,
          `点一つが、一つのテスト。右にあるほど ${OURS} が速い。左の白抜きの丸は、ほかのライブラリのほうが速いテスト。中央の帯の中は、差が10%未満のテスト。`,
        ),
      ],
      says: [
        t(
          `Each dot is one test. Further right, ${OURS} is more times faster. In the band, the two are within 10%.`,
          `点一つが、一つのテスト。右にあるほど ${OURS} が速い。帯の中は、差が10%未満。`,
        ),
      ],
      figures: { tests, kinds, like },
      benchmarks: Object.keys(results.benchmarks).filter((name) => name !== "memory"),
      legend: [
        [
          `<circle r="4.5" class="ring-slower" stroke-width="2"/>`,
          t(`Slower: ${counts.slower}`, `遅い：${counts.slower}件`),
        ],
        [`<circle r="5.5" class="other"/>`, t(`About the same: ${counts.same}`, `ほぼ同じ：${counts.same}件`)],
        [`<circle r="5.5" class="one"/>`, t(`Faster: ${counts.faster}`, `速い：${counts.faster}件`)],
      ],
      body: (top) => {
        const { out, x, bottom } = piles(all, top);
        const scale = [
          ...[1000, 100, 10].map((by) => [x(1 / by), t(`${thousands(by)}× slower`, `${thousands(by)}倍遅い`)]),
          [x(1), t("Same", "同じ")],
          ...[10, 100, 1000].map((by) => [x(by), t(`${thousands(by)}× faster`, `${thousands(by)}倍速い`)]),
        ];
        return {
          out: [
            SLOWER,
            out,
            write(x(1) - 14, top + 14, t("◂ slower", "◂ 遅い"), { bold: true, ink: "slower", at: "end" }),
            write(x(1) + 14, top + 14, t("faster ▸", "速い ▸"), { bold: true, ink: "one" }),
            ...scale.flatMap(([at, words]) => {
              if (at < EDGE || at > WIDTH - EDGE) return [];
              const half = widthOf(words, SIZE.small) / 2;
              const middle = Math.min(Math.max(at, EDGE + half), WIDTH - EDGE - half);
              return [write(middle, bottom + 22, words, { ink: "muted", at: "middle" })];
            }),
          ].join(""),
          next: bottom + 28,
        };
      },
      notes: [
        TENFOLD(t),
        ...like,
        `${t("Furthest left", "いちばん左")}${t(": ", "：")}${first}${t(".", "。")}`,
        `${t("Furthest right", "いちばん右")}${t(": ", "：")}${last}${t(".", "。")}`,
        ...(alone
          ? [
              t(
                `Tests left out, because no other package gave a right answer: ${alone}.`,
                `ほかに正しい答えを出したライブラリがないテスト${alone}件は、載せていない。`,
              ),
            ]
          : []),
      ],
      source: sources(results, t, [], { versions: false }),
    });
  },
};
