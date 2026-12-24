// The parts graphs are made of: marks, scales, legends, the frame, and the finding that makes the title.
import {
  figure,
  isOurs,
  isRapid,
  nameOf,
  OURS,
  RAPID,
  RAPID_ALL,
  RAPID_ONE,
  times,
  UNITS,
  versionOf,
} from "../../compare/figures.mjs";
import { machineOf, provisional } from "../../compare/results.mjs";
import { EDGE, paragraph, round, SIZE, WIDTH, widthOf, write } from "./style.mjs";

// ---- Marks ----

export const roleOf = (name) =>
  isOurs(name) || name === OURS ? "one" : isRapid(name) || /^rapidfuzz(-cpp)?$/i.test(name) ? "two" : "other";

/** A dot for one package: ours is the largest, and the ways of calling RapidFuzz differ in shape. */
export function dot(x, y, name, { hollow = false, solid = false, square = false } = {}) {
  const role = roleOf(name);
  const [cx, cy] = [round(x), round(y)];
  if (name === RAPID_ALL) return `<path d="M${cx} ${cy - 8}l8 8l-8 8l-8 -8z" class="two halo"/>`;
  if (square) return `<rect x="${cx - 6}" y="${cy - 6}" width="12" height="12" class="${role} halo"/>`;
  if (hollow || name === RAPID_ONE)
    return `<circle cx="${cx}" cy="${cy}" r="5" class="ring-${role}" stroke-width="2.5"/>`;
  return `<circle cx="${cx}" cy="${cy}" r="${role === "one" ? 8 : 6}" class="${role} ${role === "other" && !solid ? "clear" : "halo"}"/>`;
}
export const bar = (x, y, width, height, role) => {
  const corner = Math.min(4, width);
  return `<path d="M${round(x)} ${round(y)}h${round(width - corner)}q${corner} 0 ${corner} ${corner}v${round(height - 2 * corner)}q0 ${corner} -${corner} ${corner}h-${round(width - corner)}z" class="${role}"/>`;
};
export const rule = (x1, y1, x2, y2, name = "rule") =>
  `<line x1="${round(x1)}" y1="${round(y1)}" x2="${round(x2)}" y2="${round(y2)}" class="${name}"/>`;

/** Places on a logarithmic scale, with the powers of ten that lie within it. */
export function logScale(values, from, to, { spare = 1.25 } = {}) {
  const [low, high] = [Math.log10(Math.min(...values) / spare), Math.log10(Math.max(...values) * spare)];
  // At least two lines to read a value from.
  const [start, end] = Math.floor(high) - Math.ceil(low) < 1 ? [Math.floor(low), Math.ceil(high)] : [low, high];
  const ticks = [];
  for (let power = Math.ceil(start); power <= end; power++) ticks.push(10 ** power);
  return { at: (value) => from + ((Math.log10(value) - start) / (end - start)) * (to - from), ticks };
}
export const tick = (value, symbol) =>
  `${value >= 1 ? value.toLocaleString("en") : String(value)}${symbol ? ` ${symbol}` : ""}`;

// Every line when there are few, and otherwise every other one.
export const labelled = (ticks) =>
  ticks.filter((_tick, at) => (ticks.length - 1 - at) % Math.ceil(ticks.length / 5) === 0);

/** The labels of a horizontal scale, the last with its unit. One that would touch the next is left out. */
export function scaleLabels({ at, ticks }, y, symbol) {
  let out = "";
  let edge = WIDTH;
  for (const [i, value] of labelled(ticks).toReversed().entries()) {
    const words = tick(value, i === 0 ? symbol : "");
    const wide = widthOf(words, SIZE.small);
    const middle = Math.min(Math.max(at(value), EDGE + wide / 2), WIDTH - EDGE - wide / 2);
    if (middle + wide / 2 + 10 > edge) continue;
    out += write(middle, y, words, { ink: "muted", at: "middle" });
    edge = middle - wide / 2;
  }
  return out;
}

// ---- The frame of every graph ----

export function legend(names, t, extra = []) {
  const parts = [];
  if (names.some(isOurs)) parts.push([dot(0, 0, "ludishtein-match"), OURS]);
  for (const [name, label] of [
    [RAPID, t("RapidFuzz (many at once)", "RapidFuzz（まとめて計算）")],
    [RAPID_ONE, t("RapidFuzz (one at a time)", "RapidFuzz（1組ずつ）")],
    [RAPID_ALL, t("RapidFuzz (all cores)", "RapidFuzz（全コア）")],
  ])
    if (names.includes(name)) parts.push([dot(0, 0, name), label]);
  if (names.some((name) => roleOf(name) === "other"))
    parts.push([dot(0, 0, ""), t("Other packages", "ほかのライブラリ")]);
  return [...parts, ...extra];
}
function drawLegend(y, parts) {
  let [x, line, out] = [EDGE, y, ""];
  for (const [mark, label] of parts) {
    const width = 22 + widthOf(label, SIZE.small) + 14;
    if (x > EDGE && x + width - 14 > WIDTH - EDGE) [x, line] = [EDGE, line + 26];
    out += `<g transform="translate(${round(x + 8)} ${line - 5.5})">${mark}</g>${write(x + 22, line, label)}`;
    x += width;
  }
  return { out, next: line + 26 };
}

/** What went into a graph, as one line: the computer, the date and the versions of the packages shown. */
export function sources(results, t, names, { date, versions = true } = {}) {
  const named = (name) => (isRapid(name) ? "RapidFuzz" : isOurs(name) ? OURS : name.replace(/ \(.*\)$/, ""));
  const shown = versions ? [...new Set(names.map((name) => `${named(name)} ${versionOf(name, results)}`))] : [];
  return `${machineOf(results, t, date)}${t(".", "。")}${shown.length ? `${t(" ", "")}${shown.join(t(", ", "、"))}${t(".", "。")}` : ""}`;
}

/**
 * `about` is what is measured, without how this picture shows it, and `figures` are what it is drawn from: the site has a graph
 * of its own for the same.
 */
export function frame(
  results,
  t,
  { title, says, about = says, figures, benchmarks, legend: parts, body, notes = [], source, desc },
) {
  let out = "";
  let y = 40;
  // A title is what was measured, and on a line of its own what came out.
  for (const part of title.split("\n")) {
    const head = paragraph(y, part, { size: SIZE.title, bold: true, step: 30 });
    out += head.out;
    y = head.next;
  }
  y += 2;
  if (benchmarks && provisional(results, benchmarks)) {
    const words = t("Provisional: the computer was busy", "仮の結果：ほかの処理が動く中で測定");
    out += `<rect x="${EDGE}" y="${y - 18}" width="${round(widthOf(words, SIZE.small, true) + 20)}" height="26" rx="6" class="tile"/>${write(EDGE + 10, y, words, { bold: true })}`;
    y += 30;
  }
  for (const line of says) {
    const drawn = paragraph(y, line, { ink: "muted" });
    out += drawn.out;
    y = drawn.next + 2;
  }
  if (parts?.length) {
    const drawn = drawLegend(y + 8, parts);
    out += drawn.out;
    y = drawn.next + 4;
  }
  const drawn = body(y + 4);
  out += drawn.out;
  y = drawn.next + 26;
  for (const line of [...notes, source].filter(Boolean)) {
    const drawn = paragraph(y, line, { ink: "muted" });
    out += drawn.out;
    y = drawn.next + 4;
  }
  return {
    title: title.replace(/([\u0080-\uffff])\n/g, "$1").replace(/\n/g, " "),
    desc: [...(desc ?? []), ...notes, source].filter(Boolean).join(" "),
    height: Math.ceil(y),
    out,
    words: {
      title: title.split("\n"),
      about,
      provisional: Boolean(benchmarks && provisional(results, benchmarks)),
      notes,
      source,
    },
    figures,
  };
}

export const LOWER = (t) => t("Lower is better.", "短いほど速い。");
export const TENFOLD = (t) =>
  t("Log scale: each line is ten times the one before it.", "対数目盛り：線1本ごとに10倍。");
export const unitOf = (benchmark, t) => t(UNITS[benchmark.unit].en, UNITS[benchmark.unit].ja);
export const list = (names, t) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(t(", ", "、"))}${t(" and ", "、")}${names.at(-1)}`;

// ---- Findings, for the titles and for those who cannot see the graph ----

export function finding(t, { kind, by, other, alone }) {
  if (alone) return t(`only ${OURS} can do this`, `できるのは ${OURS} だけ`);
  const name = nameOf(other.name, t);
  if (kind === "same") return t(`${OURS} and ${name} are tied`, `${OURS} と ${name} がほぼ同じ速さ`);
  if (kind === "faster")
    return t(
      `${OURS} is fastest, ${times(by)}× faster than ${name}`,
      `最速は ${OURS}、次の ${name} の${times(by)}倍の速さ`,
    );
  return t(
    `${name} is fastest, ${OURS} is ${times(by)}× slower`,
    `最速は ${name}、${OURS} は${times(by)}倍の時間がかかる`,
  );
}

/** The same for several tasks at once: in how many ours was faster, about the same and slower. */
export function tally(t, comparisons) {
  if (comparisons.length === 1) return finding(t, comparisons[0]);
  const count = (kind) => comparisons.filter((one) => one.kind === kind).length;
  const [faster, same, slower, all] = [count("faster"), count("same"), count("slower"), comparisons.length];
  if (faster === all)
    return t(`${OURS} is fastest in ${all === 2 ? "both" : `all ${all}`}`, `${all}件すべてで ${OURS} が最速`);
  if (faster === 0 && same === all)
    return t(
      `${OURS} is tied with the fastest in ${all === 2 ? "both" : `all ${all}`}`,
      `${all}件すべてで ${OURS} は最速とほぼ同じ`,
    );
  if (faster === 0 && same)
    return t(
      `${OURS} is tied in ${same} of ${all}, slower in ${slower}`,
      `${OURS} は${all}件中、${same}件で最速とほぼ同じ、${slower}件で遅い`,
    );
  if (faster === 0)
    return t(`${OURS} is not the fastest in any of ${all}`, `${OURS} が最速のテストはなし（全${all}件）`);
  const more = [
    same && t(`tied in ${same}`, `${same}件でほぼ同じ`),
    slower && t(`slower in ${slower}`, `${slower}件で遅い`),
  ].filter(Boolean);
  return t(
    `${OURS} is fastest in ${faster} of ${all}, ${list(more, t)}`,
    `${OURS} は${all}件中${faster}件で最速、${list(more, t)}`,
  );
}
export const timeOf = (value, benchmark) => `${figure(value)} ${UNITS[benchmark.unit].symbol}`;
