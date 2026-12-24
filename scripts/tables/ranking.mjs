// The blocks of the overall ranking.
import { OURS } from "../../compare/figures.mjs";
import { notesOf } from "../../compare/labels.mjs";
import { FEW, overall, place, scoreText } from "../../compare/overall.mjs";
import { dateIn } from "../../compare/results.mjs";
import { busyNote, join2, NOT_YET, table, thousands } from "./markdown.mjs";

// ---- The overall ranking ----

export const both = ({ en, ja }, t) => t(en, ja);
const ranking = (results, id) =>
  results.benchmarks["real-lists"] ? overall(results).languages.find((one) => one.id === id) : undefined;
const strong = (one, words) => (one.ours ? `**${words}**` : words);

/** The first table of a language: the packages with a rank. `whole` adds the columns that the README has no room for. */
function ranks({ packages }, t, whole) {
  const has = (key) => whole && packages.some((one) => one[key]);
  const columns = [
    [t("Package", "ライブラリ"), (one) => strong(one, one.name)],
    ...(has("version") ? [[t("Version", "バージョン"), ({ version }) => version]] : []),
    ...(packages.some(({ written }) => written) ? [[t("Written in", "言語"), ({ written }) => written]] : []),
    [t("Score", "スコア"), (one) => strong(one, scoreText(one.score))],
    [t("Tasks covered", "対応している処理"), ({ covers }) => `${covers}%`],
    [
      t("Fastest in", "最速だったテスト数"),
      ({ fastest, tests }) =>
        t(`${thousands(fastest)} of ${thousands(tests)}`, `${thousands(tests)}件中${thousands(fastest)}件`),
    ],
    ...(has("memory") ? [[t("Index, MB", "索引（MB）"), ({ memory }) => memory?.toLocaleString("en") ?? "–"]] : []),
    ...(has("size") ? [[t("Size, kB", "サイズ（kB）"), ({ size }) => size?.toLocaleString("en") ?? "–"]] : []),
  ];
  const left = 1 + columns.findIndex(([head]) => head === t("Score", "スコア"));
  return table(
    [t("Rank", "順位"), ...columns.map(([head]) => head)],
    packages.map((one) => [one.rank, ...columns.map(([, cell]) => cell(one))]),
    left,
  );
}

/** What a package must be able to do to have a rank: the kinds of task in MAIN. */
const needed = (t) =>
  t(
    "search a list, compare two strings and compare them with a limit",
    "リストの検索、二つの文字列の比較、上限を決めた比較",
  );
const andList = (items, t) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(t(", ", "、"))}${t(" and ", "と")}${items.at(-1)}`;

/** The weights of the kinds that count, as the smallest whole parts: "closest word in a list 6, ...". */
function parts(jobs, counted, t) {
  const used = jobs.filter(({ id }) => counted.includes(id));
  const by = used.reduce((found, { weight }) => {
    let [one, other] = [found, weight];
    while (other) [one, other] = [other, one % other];
    return one;
  }, 0);
  return used.map(({ name, weight }) => `${both(name, t).toLowerCase()} ${weight / by}`).join(t(", ", "、"));
}

/** Which neighbours in the ranking are too close to tell apart. */
function aboutTheSame({ packages }, t) {
  const close = packages.flatMap((one, at) => {
    const before = packages[at - 1];
    return before && one.score < before.score * 1.1 ? [`${before.name}${t(" and ", "と")}${one.name}`] : [];
  });
  return close.length
    ? t(
        `Where two scores differ by less than 10%, the two are about the same: ${close.join("; ")}.`,
        `スコアの差が10%未満の次の組は、ほぼ同じ速さです：${close.join("、")}。`,
      )
    : [];
}

/** The best and the worst place over random weights, in words. */
function underOtherWeights({ checks: { weights } }, t) {
  const { places, sets } = weights;
  if (places.length < 2) return [];
  const first = places.find(({ best, worst }) => best === 1 && worst === 1);
  const last = places.find(({ best, worst }) => best === places.length && worst === places.length);
  const ranges = [
    ...Map.groupBy(
      places.filter((one) => one !== first && one !== last),
      ({ best, worst }) => `${best} ${worst}`,
    ).values(),
  ].map((group) => {
    const [{ best, worst }] = group;
    const names = andList(
      group.map(({ name }) => name),
      t,
    );
    const were = group.length > 1 ? "were" : "was";
    return best === worst
      ? t(`${names} ${were} always ${place(best, t)}`, `${names}は常に${place(best, t)}`)
      : t(`${names} ${were} ${place(best, t)} to ${place(worst, t)}`, `${names}は${best}〜${worst}位`);
  });
  const sure =
    first &&
    t(
      `With every one, ${first.name} was first${last ? ` and ${last.name} last` : ""}.`,
      `どの場合も、${first.name} が1位${last ? `、${last.name} が最下位` : ""}でした。`,
    );
  return [
    t(
      `The weights are our choice, so we also tried ${thousands(sets)} random sets of them.`,
      `重みは私たちが決めたものなので、無作為に選んだ${thousands(sets)}通りの重みでも順位を計算しました。`,
    ),
    sure,
    ranges.length
      ? t(
          `The ${first ? "other places" : "places"}${first && ranges.length === 1 ? "" : " are less certain"}: ${ranges.join("; ")}.`,
          `${first ? "ほかの" : ""}順位は、重みによって変わります：${ranges.join("、")}。`,
        )
      : "",
  ]
    .filter(Boolean)
    .join(t(" ", ""));
}

/** Why the packages at the end have no overall score. */
const noRank = ({ partial }, t) =>
  partial.length
    ? t(
        `A package has an overall rank if it can ${needed(t)}. The others are at the end of this table, with no overall score: an average over other kinds of task could not be compared with the scores of the ranked ones.`,
        `総合順位を付けるのは、${needed(t)}のすべてに対応しているライブラリです。ほかはこの表の最後に載せ、総合スコアは付けていません。違う種類の処理を平均した値は、順位のあるライブラリのスコアと比べられないからです。`,
      )
    : [];

/** The score of every package in each kind of task, with its place there. */
function byJob({ packages, partial, counted }, jobs, t) {
  const all = [...packages, ...partial];
  const used = jobs.filter(({ id }) => all.some((one) => one.jobs[id]));
  const cell = (one, id) => {
    if (!one.jobs[id]) return "–";
    const at = 1 + all.filter(({ jobs: other }) => other[id] < one.jobs[id]).length;
    return strong(one, `${scoreText(one.jobs[id])} · ${place(at, t)}`);
  };
  return table(
    [
      t("Package", "ライブラリ"),
      ...used.map(
        ({ id, short }) => `${both(short, t)}${counted.includes(id) ? "" : t(" (not counted)", "（総合に含めない）")}`,
      ),
    ],
    all.map((one) => [strong(one, one.name), ...used.map(({ id }) => cell(one, id))]),
  );
}

/** The other packages against each other. */
const among = ({ packages, partial }, t) =>
  table(
    [t("Rank", "順位"), t("Package", "ライブラリ"), t("Score", "スコア"), t("Fastest in", "最速だったテスト数")],
    [...packages, ...partial].map(({ rank = "–", name, score, fastest, tests }) => [
      rank,
      name,
      score ? scoreText(score) : "–",
      t(`${thousands(fastest)} of ${thousands(tests)}`, `${thousands(tests)}件中${thousands(fastest)}件`),
    ]),
    2,
  );

/** Every package against every other: the share of the tests that both can do in which the row's package was faster. */
const pairs = ({ names, rows }, t) => {
  const percent = ([faster, shared]) => {
    const share =
      faster === 0 || faster === shared
        ? (faster / shared) * 100
        : Math.min(99, Math.max(1, Math.round((faster / shared) * 100)));
    return shared < FEW ? `(${share})` : `${share}`;
  };
  return table(
    ["", t("Package", "ライブラリ"), ...names.map((_, at) => at + 1)],
    rows.map((row, at) => [
      at + 1,
      names[at],
      ...row.map((pair, column) => (pair ? percent(pair) : at === column ? "" : "–")),
    ]),
    2,
  );
};

function pairsCaption({ pairs: { names, rows }, partial }, t) {
  const shared = rows.flatMap((row) => row.flatMap((pair) => (pair ? [pair[1]] : [])));
  const searching = names.flatMap((name, at) =>
    partial.some((one) => one.name === name && one.jobs.list && !one.jobs.strings) ? [at + 1] : [],
  );
  const run = searching.length > 1 && searching.at(-1) - searching[0] === searching.length - 1;
  const [few, most] = [Math.min(...shared), Math.max(...shared)];
  return [
    t(
      `Every package against every other. Each number is a percentage: the share of the tests that both packages can do in which the package of that row was faster than the package of the column. Every test counts the same, and every difference counts, however small. Two packages share between ${few} and ${thousands(most)} tests, and a percentage of only a few tests says little: a number in brackets is from fewer than ${FEW} tests.`,
      `すべてのライブラリを一対一で比べた表です。数字は、両方が対応しているテストのうち、行のライブラリが列のライブラリより速かったものの割合（%）です。どのテストも同じ重みで、差がどんなに小さくても数えます。二つのライブラリに共通するテストは${few}件から${thousands(most)}件で、テストが少ない組の割合は、あまり参考になりません。かっこ内の数字は、${FEW}件未満のテストによるものです。`,
    ),
    run
      ? t(
          `Packages ${searching[0]} to ${searching.at(-1)} mostly search lists, so their numbers are about that task.`,
          `${searching[0]}〜${searching.at(-1)}番のライブラリはおもにリストを検索するもので、数字はその処理についてのものです。`,
        )
      : "",
    t(
      "A dash means that they have no test in common. The demo also shows, for each pair, the number of tests and how much faster one was on average.",
      "「–」は、共通のテストがないことを表します。デモでは、組ごとのテスト数と、平均して何倍速いかも表示します。",
    ),
  ]
    .filter(Boolean)
    .join(t(" ", ""));
}

/** What the table without ludishtein-match leaves out, and why. */
function withoutUs({ packages, partial, others }, jobs, t) {
  const kindsOf = (rows) => new Set(rows.flatMap((one) => Object.keys(one.jobs)));
  const [had, has] = [kindsOf([...packages, ...partial]), kindsOf([...others.packages, ...others.partial])];
  const gone = jobs.filter(({ id }) => had.has(id) && !has.has(id)).map(({ name }) => both(name, t).toLowerCase());
  const best = Math.min(...others.packages.map((one) => one.jobs.list));
  const quicker = others.partial
    .filter((one) => one.jobs.list < best)
    .sort((one, other) => one.jobs.list - other.jobs.list);
  const names = [...new Set(quicker.map(({ name }) => name.replace(/ \(.*\)$/, "")))].slice(0, 2);
  return [
    t(
      `Without ${OURS}, each package is compared with the fastest of the others. Only the tests that at least two of them can do are counted${gone.length ? `, so ${andList(gone, t)} ${gone.length > 1 || /s$/.test(gone[0]) ? "are" : "is"} not in this table` : ""}.`,
      `次の表は、${OURS} を除き、残りのうち最速のライブラリを基準にした結果です。二つ以上のライブラリが対応しているテストだけを数えています。${gone.length ? `そのため、「${andList(gone, t)}」はこの表にありません。` : ""}`,
    ),
    others.partial.length
      ? t(
          `The packages with a dash have no overall score: to have one, a package must be able to ${needed(t)}.`,
          `「–」のライブラリは、${needed(t)}のすべてには対応していないため、総合スコアがありません。`,
        )
      : "",
    names.length
      ? t(
          `At searching a list, ${andList(names, t)} ${names.length > 1 ? "are" : "is"} the fastest of the others.`,
          `リストの検索で、残りのうち最も速いのは${andList(names, t)}です。`,
        )
      : "",
  ]
    .filter(Boolean)
    .join(t(" ", ""));
}

/** Whether another way to calculate the ranking gives the same order. */
function changes({ packages, checks: { equal, own } }, t) {
  // An order of a few of the packages confirms nothing about the others.
  const theirs = ({ order }) =>
    order.length >= packages.length
      ? undefined
      : t(
          `The benchmarks that the other packages publish give no ranking of all of them: only ${andList(order, t)} can do at least half of those tests${order.length > 1 ? `, and ${order[0]} is the ${order.length > 2 ? "fastest of them" : "faster of the two"}` : ""}.`,
          `ほかのライブラリが公開しているベンチマークからは、全体の順位は分かりません。その半分以上を実行できるのは${andList(order, t)}だけです${order.length > 1 ? `（この中で最速は${order[0]}）` : ""}。`,
        );
  const sameOrAnother = ({ same, order }, en, ja) =>
    same
      ? t(`${en}, the order is the same.`, `${ja}しても、順位は変わりません。`)
      : t(
          `${en}, the order is different: ${order.join(", ")}.`,
          `${ja}すると、順位が変わります：${order.join("、")}。`,
        );
  return [
    sameOrAnother(equal, "If every kind of task that counts has the same weight", "総合に含める処理をすべて同じ重みに"),
    ...(own
      ? [
          theirs(own) ??
            sameOrAnother(
              own,
              "By the other packages' own benchmarks alone",
              "ほかのライブラリが公開しているベンチマークだけで計算",
            ),
        ]
      : []),
  ].join(t(" ", ""));
}

const overallIn = (id) => (results, t) => {
  const one = ranking(results, id);
  if (!one) return NOT_YET(t);
  const { jobs } = overall(results);
  const { machine, system, runtime, date, partial, without = [] } = one;
  const missing = jobs.filter(({ id: job }) => ![...one.packages, ...partial].some(({ jobs: done }) => done[job]));
  const file = `overall-${id}`;
  return join2(
    ranks(one, t, true),
    aboutTheSame(one, t),
    pairsCaption(one, t),
    t(
      `![Graph: every ${one.title} package against every other, with the percentage of shared tests in which it was faster.](../images/head-to-head-${id}.svg)`,
      `![グラフ：${one.title} のライブラリを一対一で比べ、速かったテストの割合を示したもの。](../../images/head-to-head-${id}.ja.svg)`,
    ),
    pairs(one.pairs, t),
    t(
      `![Graph: the overall score of each ${one.title} package, one row for each.](../images/${file}.svg)`,
      `![グラフ：${one.title} のライブラリの総合スコアを、1行ずつ示したもの。](../../images/${file}.ja.svg)`,
    ),
    t(
      "The score for each kind of task, and the place there. A dash means that the package cannot do that kind of task, or can do less than half of its tests.",
      "処理の種類ごとのスコアと順位です。「–」は、その処理に対応していないか、テストの半分も実行できないことを表します。",
    ),
    byJob(one, jobs, t),
    noRank(one, t),
    missing.length
      ? t(
          `Not compared here: ${missing.map(({ name }) => both(name, t).toLowerCase()).join(", ")}.`,
          `ここで比べていない処理：${missing.map(({ name }) => both(name, t)).join("、")}。`,
        )
      : [],
    changes(one, t),
    underOtherWeights(one, t),
    one.others.packages.length ? join2(withoutUs(one, jobs, t), among(one.others, t)) : [],
    without.length
      ? t(
          `Not in the tables, because they can run fewer than half of the tests of every kind: ${without.join(", ")}.`,
          `どの種類の処理でも、実行できるテストが半分に満たないため、表に載せていないもの：${without.join("、")}。`,
        )
      : [],
    ...notesOf([...one.packages, ...partial], t),
    one.packages.some(({ memory }) => memory)
      ? t(
          `"Index" is the memory for an index of ${thousands(100000)} words, and "Size" is what the package adds to a web page, minified and gzipped. Neither is part of the score.`,
          `「索引」は${thousands(100000)}語の索引が使うメモリー、「サイズ」は、ミニファイして gzip で圧縮したときに、ウェブページに加わる大きさです。どちらもスコアには入れていません。`,
        )
      : [],
    `${[machine, system, runtime, dateIn(date, t)].filter(Boolean).join(t(", ", "、"))}${t(".", "。")}`,
    one.provisional ? busyNote({ quick: true }, [], t) : [],
  );
};

export const rankingBlocks = {
  overall(results, t) {
    const { jobs, languages } = results.benchmarks["real-lists"] ? overall(results) : { jobs: [], languages: [] };
    if (!languages.length) return NOT_YET(t);
    const same = [...Map.groupBy(languages, ({ counted }) => counted.join(" ")).values()];
    const kinds = same.map((group) => {
      const where = andList(
        group.map(({ title }) => title),
        t,
      );
      return t(
        `For ${where}, these are, in parts: ${parts(jobs, group[0].counted, t)}.`,
        `${where} の重み（比）は、次のとおりです：${parts(jobs, group[0].counted, t)}。`,
      );
    });
    return t(
      `In each test, a package's time is divided by the time of the fastest package, so 1.0 is the best possible score and 2.0 means twice as long. The score for a kind of task is the geometric mean of these numbers. That is the usual mean for ratios: twice as long in one test and half as long in another cancel out. It is given if the package can do at least half of the tests of that kind. The overall score is the weighted geometric mean of the kinds of task that every ranked package of a language can do, with weights that we chose. ${kinds.join(" ")} The other kinds are shown as well but do not count, because only some of the packages have them. Only packages that can ${needed(t)} have an overall rank. A test in which a package returned a different result does not count for that package. A test that only one package can do is left out. For ${OURS}, the faster of \`matcher\` and \`closest\` counts in each test.`,
      `テストごとに、かかった時間を、いちばん速かったライブラリの時間で割ります。1.0がいちばんよい値で、2.0は2倍の時間がかかったという意味です。処理の種類ごとのスコアは、この値の幾何平均です。比の平均にはふつうこれを使います。あるテストで2倍、別のテストで半分なら、打ち消し合います。その種類のテストを半分以上実行できる場合にだけ、スコアを付けます。総合スコアは、その言語で順位のあるライブラリがすべて対応している種類の処理を、重みを付けて平均した値（重み付きの幾何平均）です。重みは私たちが決めました。${kinds.join("")}ほかの種類の処理も表示しますが、一部のライブラリしか対応していないため、総合には含めません。総合順位を付けるのは、${needed(t)}のすべてに対応しているライブラリだけです。違う結果を返したテストは、そのライブラリのスコアに入れません。一つのライブラリしか実行できないテストは、数えません。${OURS} は、テストごとに \`matcher\` と \`closest\` の速いほうを使います。`,
    );
  },
  "overall-javascript": overallIn("javascript"),
  "overall-python": overallIn("python"),
  "overall-cpp": overallIn("cpp"),
  "overall-rust": overallIn("rust"),
  "overall-short": (results, t) => {
    const one = ranking(results, "javascript");
    if (!one) return NOT_YET(t);
    return join2(ranks(one, t), aboutTheSame(one, t), one.provisional ? busyNote({ quick: true }, [], t) : []);
  },
};
