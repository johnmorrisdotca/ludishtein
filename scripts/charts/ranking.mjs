// The overall ranking, head to head, and the languages beside one another.
import { nameOf, OURS } from "../../compare/figures.mjs";
import { notesOf, remark, versionLabel } from "../../compare/labels.mjs";
import { FEW, overall, place as placeOf, scoreText } from "../../compare/overall.mjs";
import { comparisonAt, dateIn } from "../../compare/results.mjs";
import {
  bar,
  dot,
  frame,
  LOWER,
  list,
  logScale,
  roleOf,
  rule,
  scaleLabels,
  TENFOLD,
  timeOf,
  unitOf,
} from "./marks.mjs";
import { rowPart } from "./strips.mjs";
import { EDGE, INSIDE, round, SIZE, SLOWER, WIDTH, widthOf, wrap, write } from "./style.mjs";

export const rankingCharts = {};

// ---- Every package of a language against every other ----

const headToHead = (id) => (results, t) => {
  const one = results.benchmarks["real-lists"] && overall(results).languages.find((language) => language.id === id);
  if (!one) return undefined;
  const { title, packages, pairs, machine, system, runtime, date } = one;
  // The ranked packages, or all of them where few have a rank.
  const names = pairs.names.slice(0, packages.length < 5 ? 11 : Math.min(11, packages.length));
  const letters = 14;
  const left = EDGE + 22 + Math.max(...names.map((name) => widthOf(name, letters, name === OURS))) + 8;
  const side = (WIDTH - EDGE - left) / names.length;
  const percent = ([faster, shared]) =>
    faster === 0 || faster === shared
      ? (faster / shared) * 100
      : Math.min(99, Math.max(1, Math.round((faster / shared) * 100)));
  const ours = names.indexOf(OURS);
  const won = ours < 0 ? [] : pairs.rows[ours].slice(0, names.length).filter(Boolean);
  const all = won.every(([faster, tests]) => faster === tests);
  const least = Math.min(...won.map(percent));
  const body = (top) => {
    const step = 30;
    let out = SLOWER;
    for (const at of names.keys())
      out += write(left + (at + 0.5) * side, top + 14, at + 1, { size: letters, ink: "muted", at: "middle" });
    for (const [row, name] of names.entries()) {
      const line = top + 22 + row * step;
      out +=
        rule(EDGE, line, WIDTH - EDGE, line) +
        write(EDGE + 14, line + 20, row + 1, { size: letters, ink: "muted", at: "end" }) +
        write(EDGE + 22, line + 20, name, { size: letters, bold: name === OURS });
      for (const [column, pair] of pairs.rows[row].slice(0, names.length).entries()) {
        if (row === column) continue;
        const [x, middle] = [left + column * side, left + (column + 0.5) * side];
        const share = pair && pair[0] / pair[1];
        if (pair && share !== 0.5)
          out += `<rect x="${round(x + 1)}" y="${line + 1}" width="${round(side - 2)}" height="${step - 2}" class="${share > 0.5 ? "one" : "slower"}" fill-opacity="${(Math.abs(share - 0.5) * 0.7).toFixed(2)}"/>`;
        if (pair && share < 0.5) out += `<path d="M${round(x + side - 1)} ${line + 1}v6l-6 -6z" class="slower"/>`;
        const few = pair && pair[1] < FEW;
        out += write(middle, line + 20, pair ? (few ? `(${percent(pair)})` : percent(pair)) : "–", {
          size: pair && percent(pair) === 100 ? 12 : letters,
          bold: share > 0.5 && !few,
          ink: few ? "muted" : undefined,
          at: "middle",
        });
      }
    }
    return { out, next: top + 22 + names.length * step + 6 };
  };
  return frame({ ...results, quick: one.provisional, benchmarks: {} }, t, {
    figures: { pairs, percent },
    title: `${t(`Head to head, ${title}`, `${title} の一対一の比較`)}${t(":", "：")}\n${ours < 0 ? names[0] : t(`${OURS} is faster than every other package in ${all ? "every test" : `at least ${least}% of the tests`}`, `${OURS} は、どのライブラリと比べても、${all ? "すべての" : `${least}%以上の`}テストで速い`)}`,
    says: [
      t(
        "Each number is a percentage: in how many of the tests that both packages can do the package of the row was faster than the package of the column.",
        "数字は、両方が対応しているテストのうち、行のライブラリが列のライブラリより速かったものの割合（%）。",
      ),
      t(
        "Green: more than half of them. Red, with a marked corner: fewer than half.",
        "緑は半分より多く、角に印のある赤は半分より少ないことを表す。",
      ),
      ...(pairs.rows.slice(0, names.length).some((row) => row.slice(0, names.length).some((pair) => pair?.[1] < FEW))
        ? [t(`In brackets and grey: fewer than ${FEW} tests.`, `かっこ付きの灰色は、テストが${FEW}件未満。`)]
        : []),
    ],
    benchmarks: [],
    body,
    notes: [],
    source: `${[machine, system, runtime, dateIn(date, t)].filter(Boolean).join(t(", ", "、"))}${t(".", "。")}`,
    desc: names.map(
      (name, row) =>
        `${name}${t(": ", "：")}${names.flatMap((other, column) => (pairs.rows[row][column] ? [t(`${percent(pairs.rows[row][column])}% against ${other}`, `${other} に対して${percent(pairs.rows[row][column])}%`)] : [])).join(t(", ", "、"))}${t(".", "。")}`,
    ),
  });
};
for (const id of ["javascript", "python", "cpp", "rust"]) rankingCharts[`head-to-head-${id}`] = headToHead(id);

// ---- The overall ranking of each language ----

const ranked = (id) => (results, t) => {
  const one = results.benchmarks["real-lists"] && overall(results).languages.find((language) => language.id === id);
  if (!one) return undefined;
  const { title, packages, machine, system, runtime, date } = one;
  const used = overall(results).jobs.filter(({ id }) => packages.some(({ jobs }) => id in jobs));
  const [first, second] = packages;
  const ours = packages.find((each) => each.ours);
  const worst = Math.max(...packages.map(({ score }) => score));
  const log = worst > 30;
  const share = ({ covers }) => t(`${covers}% of tasks`, `処理の${covers}%`);
  const right = Math.max(...packages.map((each) => widthOf(share(each), SIZE.small)));
  const room = Math.max(...packages.map(({ score }) => widthOf(scoreText(score), SIZE.small, true)));
  const from = EDGE + (log ? 8 : 0);
  const to = WIDTH - EDGE - right - room - 30;
  const scale = log
    ? logScale([1, worst], from, to, { spare: 1.05 })
    : { at: (value) => from + (value / worst) * (to - from), ticks: [] };
  const step = 52;
  const body = (top) => {
    const bottom = top + packages.length * step;
    let out = log ? "" : rule(from, top, from, bottom, "edge");
    for (const [i, each] of packages.entries()) {
      const line = top + i * step;
      const name = `${each.rank}. ${each.name}`;
      const taken = widthOf(name, SIZE.small, each.ours);
      const [middle, mark] = [line + 36, scale.at(each.score)];
      out += write(EDGE + (log ? 0 : 5), line + 19, name, { bold: each.ours });
      const note = [`${each.version} · ${each.written}`, each.version].find(
        (words) => taken + widthOf(words, SIZE.small) + 14 < INSIDE,
      );
      if (note) out += write(EDGE + taken + (log ? 10 : 15), line + 19, note.replace(/ · $/, ""), { ink: "muted" });
      for (const value of scale.ticks) out += rule(scale.at(value), middle - 9, scale.at(value), middle + 9);
      out += log
        ? dot(mark, middle, each.name, { solid: true })
        : bar(from, middle - 9, Math.max(2, mark - from), 18, roleOf(each.name));
      out +=
        write(mark + (log ? 14 : 8), middle + 6, scoreText(each.score), { bold: true, ink: "over" }) +
        write(WIDTH - EDGE, middle + 6, share(each), { ink: "muted", at: "end" });
    }
    if (log) out += scaleLabels(scale, bottom + 18, "");
    return { out, next: bottom + (log ? 24 : 4) };
  };
  const called = (each) => `${each.name}${t(" (", "（")}${scoreText(each.score)}${t(")", "）")}`;
  const found = !ours
    ? called(first)
    : ours === first
      ? t(
          `${called(first)} ranks first${second ? `, then ${called(second)}` : ""}`,
          `1位は ${called(first)}${second ? `、2位は ${called(second)}` : ""}`,
        )
      : t(
          `${called(first)} ranks first, ${called(ours)} ${placeOf(ours.rank, t)}`,
          `1位は ${called(first)}、${called(ours)}は${placeOf(ours.rank, t)}`,
        );
  const about = [
    t(
      "1.0 would be the fastest in every test, and 2.0 takes twice as long as the fastest, on average.",
      "どのテストでも最速なら1.0。平均して最速の2倍の時間がかかるなら2.0。",
    ),
    ...(one.counted.length < used.length
      ? [
          t(
            "Only the kinds of task that every ranked package can do count.",
            "順位を付けた全ライブラリが対応している種類の処理だけで計算。",
          ),
        ]
      : []),
  ];
  return frame({ ...results, quick: one.provisional, benchmarks: {} }, t, {
    figures: { packages, share },
    about: [
      ...about,
      t(
        "On the right: how many of the tasks the package can do, by weight.",
        "右は、対応している処理の割合（重みを付けて計算）。",
      ),
    ],
    title: `${t(`Overall ranking, ${title}`, `総合順位（${title}）`)}${t(":", "：")}\n${found}`,
    says: [
      ...about,
      t(
        `Lower is better. On the right: how many of the tasks the package can do, by weight.${log ? ` ${TENFOLD(t)}` : ""}`,
        `小さいほどよい。右は、対応している処理の割合（重みを付けて計算）。${log ? TENFOLD(t) : ""}`,
      ),
    ],
    benchmarks: [],
    body,
    notes: notesOf(packages, t),
    source: `${[machine, system, runtime, dateIn(date, t)].filter(Boolean).join(t(", ", "、"))}${t(".", "。")}`,
    desc: [
      `${packages.map((each) => `${placeOf(each.rank, t)}${t(": ", "：")}${called(each)}`).join(t(", ", "、"))}${t(".", "。")}`,
    ],
  });
};
for (const id of ["javascript", "python", "cpp", "rust"]) rankingCharts[`overall-${id}`] = ranked(id);

// ---- The versions in other languages ----

rankingCharts.languages = (results, t) => {
  const { benchmarks, date, cpu, versions } = results.languages ?? {};
  if (!benchmarks) return undefined;
  const parts = benchmarks
    .filter(({ shown }) => shown !== undefined)
    .map((benchmark) => ({
      language: benchmark.language,
      benchmark,
      at: benchmark.shown,
      about: (name) => [versions[benchmark.language]?.[name] ?? "", ""],
    }));
  const drawn = parts.map((part) => ({ ...part, ...rowPart(t, part), who: comparisonAt(part.benchmark, part.at) }));
  const body = (top) => {
    let y = top;
    let out = "";
    for (const { language, benchmark, at, log, body: rowsIn } of drawn) {
      out += write(EDGE, y + 18, versionLabel(language, t), { size: SIZE.title, bold: true });
      for (const line of wrap(
        `${t(...benchmark.title)}${t(": ", "：")}${t(...benchmark.tasks[at].label)}${log ? `${t(". ", "。")}${TENFOLD(t)}` : ""}`,
        INSIDE,
        SIZE.small,
      )) {
        y += 20;
        out += write(EDGE, y + 22, line, { ink: "muted" });
      }
      const part = rowsIn(y + 28);
      out += part.out;
      y = part.next + 34;
    }
    return { out, next: y - 34 };
  };
  const fastestCount = drawn.filter(({ who }) => who?.kind === "faster").length;
  return frame({ ...results, quick: results.quick || !(results.languages.busy <= 0.15), benchmarks: {} }, t, {
    title: t(
      `Finding the closest word, the ${list(
        drawn.map(({ language }) => language),
        t,
      )} version${drawn.length > 1 ? "s" : ""} against packages of the same language: ${fastestCount === drawn.length ? (fastestCount === 2 ? "both are fastest" : "fastest") : `fastest in ${fastestCount} of ${drawn.length}`}`,
      `いちばん近い単語を探す速さを、${list(
        drawn.map(({ language }) => language),
        t,
      )} 版と同じ言語のライブラリで比較：${fastestCount === drawn.length ? (fastestCount === 2 ? "どちらも最速" : "最速") : `${drawn.length}種類のうち${fastestCount}種類で最速`}`,
    ),
    says: [`${t("Shown", "表示")}${t(": ", "：")}${unitOf(drawn[0].benchmark, t)}${t(". ", "。")}${LOWER(t)}`],
    figures: { parts, versions },
    benchmarks: [],
    body,
    notes: [
      ...(drawn.some(({ wrong }) => wrong)
        ? [t("* Some of its results were different.", "* 答えの一部が違ったもの。")]
        : []),
      ...drawn
        .flatMap(({ all }) => all)
        .filter(({ note }) => note)
        .map(({ name, note }) => `${nameOf(name, t)}${t(": ", "：")}${remark(note, t)}${t(".", "。")}`),
    ],
    source: t(`${cpu}, ${dateIn(date, t)}.`, `${cpu}、${dateIn(date, t)}。`),
    desc: drawn.map(
      ({ language, benchmark, all }) =>
        `${language}${t(": ", "：")}${all.map((one) => `${nameOf(one.name, t)} ${timeOf(one.time, benchmark)}`).join(t(", ", "、"))}${t(".", "。")}`,
    ),
  });
};
