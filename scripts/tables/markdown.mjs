// How the blocks are written in Markdown: tables, grids, lists of mistakes and the lines under them.

import { readFileSync } from "node:fs";
import { compare, factor, figure, isOurs, isRapid, languageOf, nameOf, OURS, UNITS } from "../../compare/figures.mjs";
import { capital, listName, testName } from "../../compare/labels.mjs";
import { comparisonAt, fastestFirst, fewPairs, provisional } from "../../compare/results.mjs";
import { LISTS } from "../../compare/words.mjs";

const PINNED = JSON.parse(readFileSync(new URL("../../compare/package.json", import.meta.url), "utf8")).dependencies;

export const thousands = (value) => value.toLocaleString("en");
export const SLOWER = "https://github.com/johnmorrisdotca/ludishtein-match/blob/main/compare/results/slower.json";
export const NOT_YET = (t) => t("Not measured yet.", "まだ測定していません。");

// ---- Tables ----

/** A Markdown table. Columns after the first \`left\` hold figures and are set to the right. */
export const table = (head, rows, left = 1) =>
  [head, head.map((_cell, at) => (at < left ? "---" : "---:")), ...rows]
    .map((cells) => `| ${cells.join(" | ")} |`)
    .join("\n");
export const heading = (label) => (label ? `**${capital(label)}**\n\n` : "");
export const bold = (name, words) => (isOurs(name) ? `**${words}**` : words);
export const unitOf = (benchmark, t) =>
  `${t(UNITS[benchmark.unit].en, UNITS[benchmark.unit].ja)}${t(". Lower is better.", "。小さいほど速いです。")}`.replace(
    /^./,
    (letter) => letter.toUpperCase(),
  );
/** What the figure after the dot says, in a table with one row for each package. */
export const afterDot = (t) =>
  t(
    `After the dot: how much faster or slower ${OURS} is than the package of that row.`,
    `「·」のあとは、その行のライブラリと比べて ${OURS} が何倍速いか、何倍遅いかです。`,
  );
export const beside = (ours, one, t) =>
  isOurs(one.name) || !ours ? "" : ` · ${factor(compare(ours.time, one.time), t)}`;

export function cell(benchmark, at, name, ours, t) {
  const one = benchmark.packages[name][at];
  if (one.failed) return t("could not", "計算できず");
  if (one.time === undefined) return "–";
  return bold(name, `${figure(one.time)}${one.wrong ? "\\*" : ""}${beside(ours, { ...one, name }, t)}`);
}
export const oursIn = (benchmark, at) => fastestFirst(benchmark, at).find(({ name }) => isOurs(name));

/** Everyone who did any of the tasks, from the fastest on the whole to the slowest. */
export function order(benchmark, ats) {
  const score = (name) => {
    const all = ats.flatMap((at) => {
      const [ours, one] = [oursIn(benchmark, at), benchmark.packages[name][at]];
      return ours && one.time !== undefined ? [Math.log(one.time / ours.time)] : [];
    });
    return all.length ? all.reduce((sum, value) => sum + value, 0) / all.length : Number.POSITIVE_INFINITY;
  };
  return Object.keys(benchmark.packages)
    .filter((name) =>
      ats.some((at) => benchmark.packages[name][at].time !== undefined || benchmark.packages[name][at].failed),
    )
    .map((name) => ({ name, score: score(name) }))
    .sort((one, other) => one.score - other.score)
    .map(({ name }) => name);
}

/** One line for each package and one column for each task. */
export function grid(results, benchmark, ats, t, head) {
  const lines = order(benchmark, ats).map((name) => [
    bold(name, nameOf(name, t)),
    languageOf(name, results),
    ...ats.map((at) => cell(benchmark, at, name, oursIn(benchmark, at), t)),
  ]);
  return table(
    [t("Package", "ライブラリ"), t("Written in", "言語"), ...ats.map((at) => head(benchmark.tasks[at], t))],
    lines,
    2,
  );
}

/** One line for each task: ours, the fastest of the others, and RapidFuzz where that is not the same. */
export function comparisonTable(benchmark, ats, t, head) {
  const rapid = ats.some((at) => fastestFirst(benchmark, at).some(({ name }) => isRapid(name)));
  const lines = ats.map((at) => {
    const who = comparisonAt(benchmark, at);
    const label = head(benchmark.tasks[at], t);
    if (!who) return [label, t("could not", "計算できず"), "–", ...(rapid ? ["–"] : []), "–"];
    const near = fastestFirst(benchmark, at).find(({ name }) => isRapid(name));
    const timed = (one) => `${nameOf(one.name, t)} ${figure(one.time)}${one.wrong ? "\\*" : ""}`;
    return [
      label,
      `**${figure(who.ours.time)}**`,
      who.alone ? "–" : timed(who.other),
      ...(rapid ? [near ? `${timed(near)}${beside(who.ours, near, t)}` : "–"] : []),
      who.alone ? t("the only one", "ほかになし") : `**${factor(who, t)}**`,
    ];
  });
  return table(
    [
      t("Task", "内容"),
      OURS,
      t("Fastest of the others", "ほかで最速"),
      ...(rapid ? [t("RapidFuzz at its best", "RapidFuzz（最速の呼び方）")] : []),
      t(`${OURS} is`, `${OURS} は`),
    ],
    lines,
  );
}

/** One line for each task, with all the others in one cell: for tasks that few packages can do. */
export function listing(benchmark, ats, t, head) {
  const lines = ats.map((at) => {
    const ours = oursIn(benchmark, at);
    const others = fastestFirst(benchmark, at)
      .filter(({ name }) => !isOurs(name))
      .map(
        (one) =>
          `${nameOf(one.name, t)} ${figure(one.time)}${one.wrong ? "\\*" : ""} (${factor(compare(ours.time, one.time), t)})`,
      );
    return [
      head(benchmark.tasks[at], t),
      `**${figure(ours.time)}**`,
      others.join(t(", ", "、")) || t("nobody else", "ほかになし"),
    ];
  });
  return table(
    [
      t("Task", "内容"),
      OURS,
      t(`The others, and how ${OURS} compares`, `ほかのライブラリ（かっこ内は ${OURS} と比べた速さ）`),
    ],
    lines,
    1,
  )
    .replace("---:", "---:")
    .replace(/\| ---: \|$/m, "| --- |");
}

// ---- Notes under the tables ----

/** Whose answers were different or missing, in words. */
export function mistakes(benchmark, ats, t) {
  const by = new Map();
  for (const at of ats) {
    for (const [name, results] of Object.entries(benchmark.packages)) {
      const { wrong, failed: why } = results[at];
      if (!wrong && !why) continue;
      const found = by.get(name) ?? { wrong: 0, why: new Set() };
      if (wrong) found.wrong++;
      if (why) found.why.add(why);
      by.set(name, found);
    }
  }
  const different = [...by]
    .filter(([, { wrong }]) => wrong)
    .map(([name, { wrong }]) =>
      t(`${nameOf(name, t)} in ${wrong} of ${ats.length}`, `${nameOf(name, t)}（${ats.length}件中${wrong}件）`),
    );
  const idle = Object.entries(benchmark.packages)
    .filter(([, results]) => ats.some((at) => results[at].none?.startsWith("left out")))
    .map(([name]) => nameOf(name, t));
  const stopped = [...by]
    .filter(([, { why }]) => why.size)
    .map(
      ([name, { why }]) => `${nameOf(name, t)}${t(": ", "：")}${[...why].map((one) => `"${one}"`).join(t(", ", "、"))}`,
    );
  return [
    ...(different.length
      ? [
          t(
            `\\* Some results were different, so it is not counted as the fastest: ${different.join(", ")}.`,
            `\\* 答えの一部が違ったもの。最速には数えていません：${different.join("、")}。`,
          ),
        ]
      : []),
    ...(stopped.length
      ? [t(`Could not do some of it: ${stopped.join("; ")}.`, `一部を計算できなかったもの：${stopped.join("、")}。`)]
      : []),
    ...(idle.length
      ? [
          t(
            `Left out of the longer lists, because each would take more than half a minute, by its time for shorter ones: ${idle.join(", ")}.`,
            `長いリストで省いたもの（短いリストでの時間から見て、30秒を超えるため）：${idle.join("、")}。`,
          ),
        ]
      : []),
  ];
}
export const busyNote = (results, names, t) =>
  provisional(results, names)
    ? [
        t(
          "Provisional: the computer was busy with other work.",
          "仮の結果です。測定中、パソコンではほかの処理も動いていました。",
        ),
      ]
    : [];

/** Whose test it is, with a link, and what was changed in it. */
export const whose = (benchmark, t) => [
  t(
    `The benchmark published by [${benchmark.of}](${benchmark.url}). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.${benchmark.changed ? ` Changed: ${benchmark.changed[0]}` : ""}`,
    `[${benchmark.of}](${benchmark.url}) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。${benchmark.changed ? `変えたところ：${benchmark.changed[1]}` : ""}`,
  ),
  ...(fewPairs(benchmark, t)
    ? [
        t(
          `Its tests have only ${fewPairs(benchmark, t)} of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.`,
          `テストで使う文字列は${fewPairs(benchmark, t)}だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。`,
        ),
      ]
    : []),
  ...(benchmark.packages["fast-levenshtein"]
    ? [
        t(
          "fast-levenshtein 3 calls fastest-levenshtein inside.",
          "fast-levenshtein 3 は、中で fastest-levenshtein を呼んでいます。",
        ),
      ]
    : []),
  ...(Object.values(benchmark.packages).some((all) => all.some(({ unsure }) => unsure))
    ? [
        t(
          `${Object.entries(benchmark.packages)
            .filter(([, all]) => all.some(({ unsure }) => unsure))
            .map(([name]) => name)
            .join(
              ", ",
            )} return the limit itself when the distance is over it, so the result does not say which of the two it is.`,
          `${Object.entries(benchmark.packages)
            .filter(([, all]) => all.some(({ unsure }) => unsure))
            .map(([name]) => name)
            .join("、")} は、上限を超えると上限の値を返します。そのため、ちょうど上限の距離と区別できません。`,
        ),
      ]
    : []),
];

/** Where the words come from: list, source, licence and package. */
export const sources = (lists, t) =>
  `${t("Words: ", "単語の出典：")}${lists
    .map((name) => {
      const { package: from, source, licence, licenceJa = licence } = LISTS[name];
      return `${listName(name, t)}${t(": ", "：")}${source}${t(` (${licence})`, `（${licenceJa}）`)}${from ? t(`, from \`${from}\` ${PINNED[from]}`, `、\`${from}\` ${PINNED[from]}`) : ""}`;
    })
    .join(t("; ", "。"))}${t(".", "。")}`;

export const join2 = (...parts) => parts.flat().filter(Boolean).join("\n\n");

/** The usual block. `groups` are { label, pick, head }, and `form` says how each is laid out. */
export function block(
  name,
  { groups = [{}], form = grid, wide = 6, summary = false, says = () => [], after = () => [] } = {},
) {
  return (results, t) => {
    const benchmark = results.benchmarks[name];
    if (!benchmark) return NOT_YET(t);
    const usual = (task) => testName(task, t, name);
    const parts = [];
    const every = benchmark.tasks.map((_task, at) => at);
    if (summary) parts.push(comparisonTable(benchmark, every, t, usual));
    for (const { label, pick = () => true, head = usual } of groups) {
      const ats = every.filter((at) => pick(benchmark.tasks[at]));
      if (!ats.length) continue;
      if (form !== grid) parts.push(heading(label?.(t)) + form(benchmark, ats, t, head));
      else
        for (let from = 0; from < ats.length; from += wide)
          parts.push(
            (from ? "" : heading(label?.(t))) + grid(results, benchmark, ats.slice(from, from + wide), t, head),
          );
    }
    return join2(
      ...says(results, t, benchmark),
      form === grid ? `${unitOf(benchmark, t)}${t(" ", "")}${afterDot(t)}` : unitOf(benchmark, t),
      parts,
      mistakes(benchmark, every, t),
      ...after(results, t, benchmark),
      benchmark.of ? whose(benchmark, t) : [],
      busyNote(results, [name], t),
    );
  };
}
