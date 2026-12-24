// What was run and what was not: skipped tests, results found, platforms and features.
import { compare, factor, figure, isOurs, OURS, times, UNITS, versionOf } from "../../compare/figures.mjs";
import { labelOf, listName, measure, testName } from "../../compare/labels.mjs";
import { dateIn, differs } from "../../compare/results.mjs";
import { bar, dot, frame, labelled, legend, logScale, rule, tick } from "./marks.mjs";
import { EDGE, INSIDE, round, SIZE, safe, thousands, WIDTH, widthOf, write } from "./style.mjs";

export const coverageCharts = {};

// ---- How often the word meant is found ----

coverageCharts.found = (results, t) => {
  if (!results.found) return undefined;
  const { rows: all, typed } = results.found;
  const lists = [...new Set(all.map(({ list: name }) => name))];
  const percent = (value) => `${Math.round(value * 100)}%`;
  const best = all.find(({ list: name, mistakes, limit }) => name === lists[0] && mistakes === 1 && limit === 2);
  const [from, to] = [EDGE + 96, WIDTH - EDGE - 96];
  const at = (value) => from + value * (to - from);
  const mark = (x, y) => `<rect x="${round(x - 2)}" y="${round(y)}" width="4" height="22" rx="2" class="two halo"/>`;
  const body = (top) => {
    let y = top + 6;
    let out = "";
    for (const name of lists) {
      const rows = all.filter(({ list: one }) => one === name);
      out += write(
        EDGE,
        y + 14,
        `${listName(name, t)}${t(` (${thousands(rows[0].size)})`, `（${thousands(rows[0].size)}語）`)}`,
        { size: SIZE.body, bold: true },
      );
      y += 24;
      for (const mistakes of [1, 2, 3]) {
        out += write(EDGE, y + 20, t(`${mistakes} typo${mistakes === 1 ? "" : "s"}`, `間違い${mistakes}か所`), {
          bold: true,
        });
        y += 30;
        const some = rows.filter((row) => row.mistakes === mistakes);
        out += rule(from, y - 2, from, y + some.length * 26 - 4, "edge");
        for (const { limit, plain, swaps } of some) {
          out += `<rect x="${from}" y="${y}" width="${to - from}" height="18" class="tile"/>${bar(from, y, Math.max(2, at(plain) - from), 18, "one")}${mark(at(swaps), y - 2)}`;
          out +=
            write(from - 10, y + 15, t(`limit ${limit}`, `上限${limit}`), { ink: "muted", at: "end" }) +
            write(WIDTH - EDGE, y + 15, `${percent(plain)} · ${percent(swaps)}`, { bold: true, at: "end" });
          y += 26;
        }
        y += 6;
      }
      y += 18;
    }
    return { out, next: y - 20 };
  };
  return frame(results, t, {
    figures: { rows: all },
    title: t(
      `With one typo, the intended word ranks first ${percent(best.plain)} of the time, or ${percent(best.swaps)} with swaps`,
      `1か所の間違いなら、入力したかった単語が1位になるのは${percent(best.plain)}。入れ替えを1文字違いと数えると${percent(best.swaps)}`,
    ),
    says: [
      t(
        `${thousands(typed)} words with typos for each line. When another word is just as close, or closer, the intended word may not rank first. Higher is better.`,
        `各行とも、間違えて入力した${thousands(typed)}語。同じくらい近い単語や、もっと近い単語がほかにあると、1位にならない。高いほどよい。`,
      ),
    ],
    legend: [
      [
        '<rect x="-8" y="-6" width="16" height="12" rx="3" class="one"/>',
        t("A swap as two edits", "入れ替えは2文字違い"),
      ],
      [
        '<rect x="-2" y="-9" width="4" height="18" rx="2" class="two"/>',
        t("A swap as one edit", "入れ替えは1文字違い"),
      ],
    ],
    body,
    source: t(
      `Counted and not timed, so the figures are the same on every computer.`,
      "時間ではなく回数なので、どのパソコンでも同じ数字になる。",
    ),
    desc: all.map(({ list: name, mistakes, limit, plain, swaps }) =>
      t(
        `${listName(name, t)}, ${mistakes} typo${mistakes === 1 ? "" : "s"}, limit ${limit}: ${percent(plain)}, with swaps ${percent(swaps)}.`,
        `${listName(name, t)}、間違い${mistakes}か所、上限${limit}：${percent(plain)}、入れ替えを1文字違いとすると${percent(swaps)}。`,
      ),
    ),
  });
};

// ---- Every runtime and browser ----

coverageCharts.platforms = (results, t) => {
  if (!results.platforms) return undefined;
  const { tasks, platforms: all, cpu, date, versions, busy } = results.platforms;
  const here = all.filter((one) => one.results);
  const called = ({ name, version }) =>
    `${name} ${/^(Node|Bun|Deno|WebKit)$/.test(name) ? version.split(".").slice(0, 2).join(".") : version.split(".")[0]}`;
  const [ours, other] = Object.keys(here[0].results);
  const against = (one, at) => compare(one.results[ours][at].time, one.results[other][at].time);
  const left = EDGE + Math.max(...here.map((one) => widthOf(called(one), SIZE.small, true))) + 18;
  const body = (top) => {
    let y = top;
    let out = "";
    for (const [at, task] of tasks.entries()) {
      const times = here.flatMap(({ results: found }) => [found[ours][at].time, found[other][at].time]);
      const right =
        WIDTH - EDGE - Math.max(...here.map((one) => widthOf(factor(against(one, at), t), SIZE.small, true))) - 16;
      const scale = logScale(times, left, right, { spare: 1.1 });
      out += write(EDGE, y + 18, testName(task, t), { size: SIZE.body, bold: true });
      y += 34;
      const bottom = y + here.length * 34;
      for (const value of scale.ticks) out += rule(scale.at(value), y, scale.at(value), bottom);
      for (const [i, one] of here.entries()) {
        const line = y + i * 34 + 17;
        const [mine, theirs] = [one.results[ours][at].time, one.results[other][at].time];
        out +=
          rule(scale.at(Math.min(mine, theirs)), line, scale.at(Math.max(mine, theirs)), line, "edge") +
          dot(scale.at(theirs), line, other, { solid: true }) +
          dot(scale.at(mine), line, ours);
        out +=
          write(EDGE, line + 6, called(one), { bold: true }) +
          write(WIDTH - EDGE, line + 6, factor(against(one, at), t), { bold: true, at: "end" });
      }
      const [symbol] = [UNITS[task.unit].symbol];
      let edge = Number.NEGATIVE_INFINITY;
      const some = labelled(scale.ticks);
      for (const [i, value] of some.entries()) {
        const words = tick(value, i === some.length - 1 ? symbol : "");
        if (scale.at(value) - widthOf(words, SIZE.small) / 2 < edge + 8) continue;
        out += write(scale.at(value), bottom + 18, words, { ink: "muted", at: "middle" });
        edge = scale.at(value) + widthOf(words, SIZE.small) / 2;
      }
      y = bottom + 48;
    }
    return { out, next: y - 30 };
  };
  const lookups = here.map((one) => against(one, 0));
  const least = lookups.every(({ kind }) => kind === "faster") ? Math.min(...lookups.map(({ by }) => by)) : undefined;
  return frame({ ...results, quick: results.quick || !(busy <= 0.15), benchmarks: {} }, t, {
    figures: { tasks, here, called, ours, other, against },
    title: least
      ? t(
          `On all ${here.length} platforms, a lookup is at least ${times(least)}× faster than with ${other}`,
          `${here.length}種類の環境のすべてで、検索は ${other} の${times(least)}倍以上の速さ`,
        )
      : t(
          `A lookup is faster than with ${other} on ${lookups.filter(({ kind }) => kind === "faster").length} of ${here.length} platforms`,
          `${here.length}種類の環境のうち${lookups.filter(({ kind }) => kind === "faster").length}種類で、検索は ${other} より速い`,
        ),
    says: [
      t(
        "The same two benchmarks on every runtime and browser, on one computer. Lower is better. Log scale: each line is ten times the one before it.",
        "同じ二つの測定を、1台のパソコンのいろいろな環境で実行。短いほど速い。対数目盛り：線1本ごとに10倍。",
      ),
    ],
    benchmarks: [],
    legend: legend([ours, other], t)
      .slice(0, 1)
      .concat([[dot(0, 0, other, { solid: true }), other]]),
    body,
    source: `${t(`${cpu}, ${dateIn(date, t)}.`, `${cpu}、${dateIn(date, t)}。`)}${t(" ", "")}${OURS} ${versionOf(ours, results)}${t(", ", "、")}${other} ${versions[other]}${t(".", "。")}`,
    desc: tasks.flatMap((task, at) =>
      here.map(
        (one) =>
          `${labelOf(task, t)}${t(", ", "、")}${called(one)}${t(": ", "：")}${figure(one.results[ours][at].time)} ${UNITS[task.unit].symbol}${t(", ", "、")}${other} ${figure(one.results[other][at].time)} ${UNITS[task.unit].symbol}${t(", ", "、")}${factor(against(one, at), t)}${t(".", "。")}`,
      ),
    ),
  });
};

// ---- Which package has which measure ----

coverageCharts.features = (results, t) => {
  const { features, date } = results.facts ?? {};
  if (!features) return undefined;
  // Those with more than a measure or two, the ones with the most first.
  const names = Object.keys(features)
    .filter((name) => features[name].measures.length > 3)
    .sort((one, other) => features[other].measures.length - features[one].measures.length);
  const rows = [...new Set(names.flatMap((name) => [...features[name].measures, ...(features[name].own ?? [])]))];
  const order = features[names.find(isOurs)].measures;
  rows.sort((one, other) => (order.indexOf(one) + 1 || 1e3) - (order.indexOf(other) + 1 || 1e3));
  const called = (name) => (isOurs(name) ? OURS : name);
  const label = Math.max(...rows.map((name) => widthOf(measure(name, t), SIZE.small))) + 20;
  const gap = Math.min(40, (INSIDE - label) / names.length);
  const across = (i) => EDGE + label + gap * (i + 0.5);
  const tall = Math.max(...names.map((name) => widthOf(called(name), SIZE.small, isOurs(name)))) + 14;
  const body = (top) => {
    let out = "";
    const y = top + tall;
    for (const [i, name] of names.entries())
      out += `<text transform="translate(${round(across(i) + 6)} ${round(y - 6)}) rotate(-90)" font-size="${SIZE.small}"${isOurs(name) ? ' font-weight="700"' : ""}>${safe(called(name))}</text>`;
    for (const [i, measureName] of rows.entries()) {
      const line = y + i * 27;
      if (i % 2 === 0)
        out += `<rect x="${EDGE - 6}" y="${round(line)}" width="${INSIDE + 12}" height="27" class="tile"/>`;
      out += write(EDGE, line + 19, measure(measureName, t));
      for (const [at, name] of names.entries()) {
        const role = isOurs(name) ? "one" : name === "RapidFuzz" ? "two" : "other";
        if (features[name].own?.includes(measureName) || differs(results, measureName, name))
          out += `<circle cx="${round(across(at))}" cy="${line + 13.5}" r="5" class="ring-${role}" stroke-width="2.5"/>`;
        else if (features[name].measures.includes(measureName))
          out += `<circle cx="${round(across(at))}" cy="${line + 13.5}" r="6.5" class="${role}"/>`;
      }
    }
    return { out, next: y + rows.length * 27 };
  };
  const has = (name) => features[name].measures.length + (features[name].own?.length ?? 0);
  const [next] = names.filter((name) => !isOurs(name)).sort((one, other) => has(other) - has(one));
  return frame(results, t, {
    figures: { names, rows, called },
    title: t(
      `Of ${rows.length} measures, ${OURS} has ${has(names.find(isOurs))}. The next, ${next}, has ${has(next)}`,
      `${rows.length}種類の計算方法のうち、${OURS} にあるのは${has(names.find(isOurs))}種類。次に多い ${next} は${has(next)}種類`,
    ),
    says: [
      t(
        "Read from what each package exports. Packages with only one or two measures are in the table.",
        "それぞれが公開している関数から調べたもの。計算方法が一つか二つだけのものは表にある。",
      ),
    ],
    legend: [
      ['<circle r="6.5" class="other"/>', t("Has it", "ある")],
      [
        '<circle r="5" class="ring-other" stroke-width="2.5"/>',
        t("Has it, by a definition of its own", "あるが、定義が少し違う"),
      ],
    ],
    body,
    source: `${dateIn(date, t)}${t(".", "。")}${t(" ", "")}${names.map((name) => `${called(name)} ${results.facts.packages[name].version}`).join(t(", ", "、"))}${t(".", "。")}`,
    desc: names.map(
      (name) =>
        `${called(name)}${t(": ", "：")}${features[name].measures.map((one) => measure(one, t)).join(t(", ", "、"))}${features[name].own ? t(`; by definitions of its own: ${features[name].own.map((one) => measure(one, t)).join(", ")}`, `、定義が違うもの：${features[name].own.map((one) => measure(one, t)).join("、")}`) : ""}${t(".", "。")}`,
    ),
  });
};
