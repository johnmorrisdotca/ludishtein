// How two strings are compared fast.
import { lcs, levenshtein, osa } from "../../compare/plain.mjs";
import { arrow, box, EDGE, line, lines, round, SIZE, text, tile, WIDTH } from "./drawing.mjs";
import { table } from "./workings.mjs";

export const comparingFigures = {};

// How far each number of edits can get, when a run of equal letters is free (Ukkonen, 1985). By diagonal, line less column.
function furthest(a, b) {
  const rounds = [];
  let compared = 0;
  const slide = (from, i, j) => {
    let [line, column] = [i, j];
    while (line < a.length && column < b.length) {
      compared++;
      if (a[line] !== b[column]) break;
      line++;
      column++;
    }
    return { from, start: [i, j], end: [line, column] };
  };
  for (let edits = 0; ; edits++) {
    const before = rounds.at(-1);
    const reached = new Map();
    if (edits === 0) reached.set(0, slide(undefined, 0, 0));
    for (let way = -edits; edits > 0 && way <= edits; way++) {
      const steps = [
        [way, 1, 1],
        [way - 1, 1, 0],
        [way + 1, 0, 1],
      ]
        .filter(([old]) => before.has(old))
        .map(([old, down, right]) => ({
          from: before.get(old),
          i: before.get(old).end[0] + down,
          j: before.get(old).end[1] + right,
        }));
      const best = steps.sort((one, other) => other.i - one.i)[0];
      // A step over the edge of the table goes back along its diagonal to the edge.
      const over = Math.max(0, best.i - a.length, best.j - b.length);
      reached.set(way, slide(best.from, best.i - over, best.j - over));
    }
    rounds.push(reached);
    const done = [...reached.values()].find(({ end }) => end[0] === a.length && end[1] === b.length);
    if (done) return { rounds, compared, edits, done };
  }
}

comparingFigures["learn-furthest"] = (t) => {
  const [a, b] = ["successful", "sucessfull"];
  const { rounds, compared, edits, done } = furthest(a, b);
  if (edits !== levenshtein(a, b)) throw new Error("the furthest path is not the distance");
  const size = 36;
  const [x, y] = [24, 54];
  const at = (i, j) => [x + size * (j + 1.5), y + size * (i + 1.5)];
  let out = box(x + size + 1.5, y + size + 1.5, size * (b.length + 1) - 3, size * (a.length + 1) - 3, "off", 8);
  let band = 0;
  for (let n = 0; n <= a.length; n++)
    out +=
      text(at(0, n)[0], y + size * 0.68, n === 0 ? "–" : b[n - 1], {
        size: 18.9,
        bold: true,
        ink: n === 0 ? "muted" : "ink",
        at: "middle",
      }) +
      text(x + size / 2, at(n, 0)[1] + 6.3, n === 0 ? "–" : a[n - 1], {
        size: 18.9,
        bold: true,
        ink: n === 0 ? "muted" : "ink",
        at: "middle",
      });
  for (let i = 0; i <= a.length; i++) {
    for (let j = 0; j <= b.length; j++) {
      if (Math.abs(i - j) > edits) continue;
      band++;
      out += tile(...at(i, j), "", { size: size - 3, kind: "band" });
    }
  }
  const path = [];
  for (let one = done; one; one = one.from) path.unshift(one);
  const used = new Set(path);
  for (const { end } of [...rounds[1].values()].filter((one) => !used.has(one)))
    out += `<circle cx="${at(...end)[0]}" cy="${at(...end)[1]}" r="6" class="ring-two"/>`;
  path.forEach(({ from, start, end }) => {
    if (from) out += line(...at(...from.end), ...at(...start), { ink: "two", width: 5, dash: "1 9" });
    if (end[0] > start[0]) out += line(...at(...start), ...at(...end), { ink: "one", width: 6 });
  });
  for (const { end } of path)
    out += `<circle cx="${at(...end)[0]}" cy="${at(...end)[1]}" r="9" class="one ring-surface"/>`;
  const [none, first, second] = path.map(({ end }) => at(...end));
  out +=
    line(none[0] + 9, none[1] - 14, none[0] + 62, none[1] - 74, { width: 1.5 }) +
    lines(none[0] + 58, none[1] - 100, t(["0 edits get", "this far"], ["編集0回で", "行けるところ"]), {
      size: SIZE.small,
      bold: true,
      step: 21,
    });
  out +=
    line(first[0] - 14, first[1], first[0] - 62, first[1], { width: 1.5 }) +
    text(first[0] - 68, first[1] + 6, t("1 edit gets this far", "編集1回で行けるところ"), {
      size: SIZE.small,
      bold: true,
      at: "end",
    });
  out +=
    line(second[0], second[1] - 14, second[0], second[1] - 122, { width: 1.5 }) +
    lines(second[0] + 14, second[1] - 154, t(["2 edits:", "the end"], ["編集2回で", "終わりに着く"]), {
      size: SIZE.small,
      bold: true,
      at: "end",
      step: 21,
    });
  const low = y + size * 12 + 34;
  out +=
    line(EDGE + 2, low - 6, EDGE + 34, low - 6, { ink: "one", width: 6 }) +
    text(EDGE + 48, low, t("equal letters cost nothing", "同じ文字が続くあいだは、編集なし"));
  out +=
    line(EDGE + 4, low + 24, EDGE + 36, low + 24, { ink: "two", width: 5, dash: "1 9" }) +
    text(EDGE + 48, low + 30, t("one edit", "編集1回"));
  out += `<circle cx="${EDGE + 206}" cy="${low + 24}" r="6" class="ring-two"/>${text(EDGE + 222, low + 30, t("1 edit, but not as far", "編集1回だが、進めない"))}`;
  out += text(
    EDGE,
    low + 68,
    t(
      `Letters compared ${compared} times. The band has ${band} cells.`,
      `文字を比べるのは${compared}回。帯の中は${band}マス。`,
    ),
    { bold: true, size: t(17.5, SIZE.body) },
  );
  return { title: t("How far does each edit get?", "編集1回ごとに、どこまで行けるか"), height: low + 90, out };
};

comparingFigures["learn-kept-letters"] = (t) => {
  const [a, b] = ["kitten", "sitting"];
  // One column for each letter that stays, is deleted or is added, from the back of the table with no replacing.
  const kept = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => lcs(a.slice(0, i), b.slice(0, j))),
  );
  const columns = [];
  for (let [i, j] = [a.length, b.length]; i > 0 || j > 0; ) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) columns.unshift([a[--i], b[--j]]);
    else if (j > 0 && (i === 0 || kept[i][j - 1] === kept[i][j])) columns.unshift(["", b[--j]]);
    else columns.unshift([a[--i], ""]);
  }
  const both = columns.filter(([one, other]) => one !== "" && other !== "").length;
  const gone = columns.filter(([, other]) => other === "").length;
  const come = columns.filter(([one]) => one === "").length;
  if (both !== lcs(a, b) || gone + come !== a.length + b.length - 2 * both)
    throw new Error("the letters do not add up");
  const step = (WIDTH - 2 * EDGE) / columns.length;
  const [upper, lower] = [124, 206];
  let out =
    text(EDGE, 88, a, { ink: "muted", size: SIZE.small }) + text(EDGE, 252, b, { ink: "muted", size: SIZE.small });
  columns.forEach(([one, other], at) => {
    const x = EDGE + step * (at + 0.5);
    const same = one !== "" && other !== "";
    if (same) out += line(x, upper + 21, x, lower - 21, { ink: "one", width: 4 });
    out +=
      tile(x, upper, one, { size: 42, kind: same ? "one" : one === "" ? "ghost" : "twosoft" }) +
      tile(x, lower, other, { size: 42, kind: same ? "one" : other === "" ? "ghost" : "twosoft" });
  });
  const rows = [
    ["one", t("kept in both", "両方に残る文字"), both],
    ["twosoft", t(`deleted from ${a}`, `${a} から削除`), gone],
    ["twosoft", t(`added for ${b}`, `${b} のために追加`), come],
  ];
  rows.forEach(([kind, words, count], row) => {
    out +=
      tile(EDGE + 13, 296 + row * 34, "", { size: 24, kind }) +
      text(EDGE + 38, 302 + row * 34, words) +
      text(WIDTH - EDGE, 302 + row * 34, count, { size: 21, bold: true, at: "end" });
  });
  out += line(EDGE, 388, WIDTH - EDGE, 388, { ink: "rule", width: 1.5 });
  out += text(
    EDGE,
    418,
    t(`The Indel distance is ${gone} + ${come} = ${gone + come}.`, `Indel 距離は ${gone} + ${come} = ${gone + come}`),
    { bold: true },
  );
  return { title: t("What can stay, and what has to go", "残せる文字と、残せない文字"), height: 440, out };
};

comparingFigures["learn-carry"] = (t) => {
  const [word, letter] = ["kitten", "k"];
  const cells = table(word, letter);
  const [before, after] = [0, 1].map((j) => cells.map((row) => row[j]));
  const bits = Array.from(word, (_, i) => i);
  const rises = bits.reduce((sum, i) => sum | (before[i + 1] > before[i] ? 1 << i : 0), 0);
  const same = bits.reduce((sum, i) => sum | (word[i] === letter ? 1 << i : 0), 0);
  const sum = (same & rises) + rises;
  const bit = (number, i) => (number >> i) & 1;
  for (const i of bits)
    if ((bit(sum, i) !== bit(rises, i)) !== (after[i + 1] === before[i]))
      throw new Error("the sum does not say which steps are free");
  const [letterX, beforeX, risesX, sameX, sumX, afterX] = [36, 104, 186, 266, 346, 426];
  const top = 138;
  const step = 45;
  const y = (row) => top + row * step;
  const head = (x, words) => lines(x, 82, words, { size: SIZE.small, ink: "muted", at: "middle", step: 22 });
  let out =
    head(beforeX, t(["old", "column"], ["前の", "列"])) +
    head(risesX, t(["", "rises"], ["", "増える"])) +
    head(sameX, t(["", `+ ${letter}`], ["", `+ ${letter}`])) +
    head(sumX, t(["", "= sum"], ["", "= 和"])) +
    head(afterX, t(["new", "column"], ["次の", "列"]));
  before.forEach((value, row) => {
    out += text(letterX, y(row) + 7, row === 0 ? "–" : word[row - 1], {
      size: 21,
      bold: true,
      ink: row === 0 ? "muted" : "ink",
      at: "middle",
    });
    out +=
      tile(beforeX, y(row), value, { size: 38, font: 20 }) +
      tile(afterX, y(row), after[row], { size: 38, font: 20, kind: row === 0 ? "plain" : "onesoft" });
    if (row === 0) return;
    out +=
      tile(risesX, y(row), bit(rises, row - 1), { size: 38, font: 20 }) +
      tile(sameX, y(row), bit(same, row - 1), { size: 38, font: 20, kind: bit(same, row - 1) ? "one" : "plain" }) +
      tile(sumX, y(row), bit(sum, row - 1), { size: 38, font: 20 });
  });
  out += arrow(sumX + 34, y(1) - 8, sumX + 34, y(word.length) + 20, { ink: "two", width: 5, head: 15 });
  const low = y(word.length) + 58;
  out += line(EDGE, low - 24, WIDTH - EDGE, low - 24, { ink: "rule", width: 1.5 });
  out += lines(
    EDGE,
    low + 6,
    t(
      ["1 + 1 is 0, carry 1. The carry runs down", "the whole column in one addition."],
      ["1 + 1 は 0 で、1 繰り上がる。繰り上がりは、", "足し算1回で列の下まで届く。"],
    ),
    { bold: true, step: 26, size: t(SIZE.body, 17.5) },
  );
  out += lines(
    EDGE,
    low + 64,
    t(
      ["Where the sum is not the same as the rises, the", "value comes free of charge from above left."],
      ["「増える」と「和」が違うところは、", "左上の値がそのまま入る。"],
    ),
    { size: SIZE.small, step: 23 },
  );
  return { title: t("One addition, a whole column", "足し算1回で、1列分"), height: low + 106, out };
};

comparingFigures["learn-swap-cut"] = (t) => {
  const [word, typed] = ["branch", "brnach"];
  if (osa(word, typed) !== 1) throw new Error("not one swap");
  const cut = (parts) =>
    Array.from({ length: parts }, (_, i) => word.slice((i * word.length) / parts, ((i + 1) * word.length) / parts));
  const [step, size, gap] = [43, 40, 14];
  let out = "";
  const draw = (parts, top) => {
    const pieces = cut(parts);
    const long = word.length / parts;
    const x = (i) => EDGE + 21 + i * step + Math.floor(i / long) * gap;
    const whole = pieces.map((piece, at) => typed.slice(at * long, (at + 1) * long) === piece);
    out += text(EDGE, top, t(`cut in ${parts}`, `${parts}つに切る`), { bold: true });
    for (let i = 0; i < word.length; i++) {
      out += tile(x(i), top + 38, word[i], { size, kind: "plain" });
      out += tile(x(i), top + 100, typed[i], { size, kind: typed[i] === word[i] ? "plain" : "twosoft" });
    }
    pieces.forEach((_, at) => {
      if (whole[at])
        out += `<rect x="${x(at * long) - size / 2}" y="${top + 126}" width="${(long - 1) * step + size}" height="7" rx="3.5" class="one"/>`;
    });
    const left = pieces.filter((_, at) => whole[at]);
    out +=
      text(WIDTH - EDGE, top + 45, t("in the list", "リスト"), { size: SIZE.small, ink: "muted", at: "end" }) +
      text(WIDTH - EDGE, top + 107, t("typed", "入力"), { size: SIZE.small, ink: "muted", at: "end" });
    out += text(
      EDGE,
      top + 160,
      left.length === 0
        ? t("No piece is whole.", "元のまま残る断片は、ない")
        : t(`${left.join(" and ")} are whole.`, `${left.join(" と ")} は元のまま残る`),
    );
    return left.length;
  };
  const [two, three] = [draw(2, 80), draw(3, 292)];
  if (two !== 0 || three !== 2) throw new Error("the pieces are not as the page says");
  out += line(EDGE, 260, WIDTH - EDGE, 260, { ink: "rule", width: 1.5 });
  return { title: t("A swap across a cut spoils two", "切れ目をまたぐと、2つ壊れる"), height: 476, out };
};

comparingFigures["learn-lower-bound"] = (t) => {
  const [word, other, limit] = ["comit", "restore", 2];
  const bottom = table(word, other).at(-1);
  const least = bottom.map((value, j) => value - (other.length - j));
  const stop = least.findIndex((value) => value > limit);
  const [left, right, top, low, high, deep] = [58, WIDTH - 34, 84, 372, Math.max(...bottom), Math.min(...least)];
  const x = (j) => left + 14 + (j * (right - left - 14)) / other.length;
  const y = (value) => top + ((high - value) * (low - top)) / (high - deep);
  const minus = (value) => (value < 0 ? `−${-value}` : `${value}`);
  let out = text(EDGE, 68, t("edits", "編集の回数"), { size: SIZE.small, ink: "muted" });
  for (let value = deep; value <= high; value++)
    if (value % 2 === 0)
      out +=
        line(left, y(value), right, y(value), { ink: "rule", width: 1.5 }) +
        text(left - 12, y(value) + 6, minus(value), { size: SIZE.small, ink: "muted", at: "end" });
  out +=
    line(left, y(limit), right, y(limit), { ink: "ink", width: 2.5, dash: "8 6" }) +
    text(left + 4, y(limit) - 9, t(`limit ${limit}`, `上限 ${limit}`), { size: SIZE.small, bold: true });
  bottom.forEach((_, j) => {
    out += text(x(j), low + 30, j === 0 ? "–" : other[j - 1], {
      size: 21,
      bold: true,
      ink: j === 0 || j > stop ? "muted" : "ink",
      at: "middle",
    });
  });
  out += text((left + right) / 2, low + 58, t(`letters of ${other} read so far`, `${other} を、どこまで読んだか`), {
    at: "middle",
  });
  const run = (values, ink) =>
    values
      .slice(1)
      .map((value, at) =>
        line(x(at), y(values[at]), x(at + 1), y(value), {
          ink,
          width: at < stop ? 4 : 2.5,
          dash: at < stop ? "" : "2 7",
        }),
      )
      .join("");
  out += run(bottom, "one") + run(least, "two");
  bottom.forEach((value, j) => {
    if (j <= stop) out += `<circle cx="${round(x(j))}" cy="${round(y(value))}" r="6.5" class="one ring-surface"/>`;
  });
  least.forEach((value, j) => {
    if (j <= stop)
      out += `<rect x="${round(x(j) - 6)}" y="${round(y(value) - 6)}" width="12" height="12" class="two ring-surface"/>`;
  });
  out += `<circle cx="${round(x(stop))}" cy="${round(y(least[stop]))}" r="14" class="ring"/>`;
  out += text(x(0) - 6, y(bottom[0]) + 25, t("bottom cell", "いちばん下のマス"), { bold: true });
  out += lines(
    x(stop) + 12,
    y(limit) + 25,
    t([`${least[stop]}: over`, "the limit"], [`${least[stop]}。上限を`, "超えた"]),
    { bold: true, step: 23 },
  );
  out += text(x(2) + 24, y(least[2]) + 22, t("the least it can end at", "最後の値の下限"), {
    bold: true,
    size: SIZE.small,
  });
  out += lines(
    EDGE,
    low + 98,
    t(
      [
        `After ${other.slice(0, stop)} the end is certain to be over ${limit},`,
        "so the last two letters are never read.",
      ],
      [`${other.slice(0, stop)} まで読めば、${limit} を超えるとわかる。`, "残りの2文字は、読まなくていい。"],
    ),
    { step: 26 },
  );
  return { title: t("Stop when the end is out of reach", "届かないとわかったら、やめる"), height: low + 146, out };
};

// The years are in the papers listed in docs/guides/references.md. Only what the Learn pages teach is here.
comparingFigures["learn-timeline"] = (t) => {
  const kinds = {
    measure: t("how to measure", "比べ方"),
    sum: t("how to calculate it", "計算のしかた"),
    search: t("how to search a list", "リストの探し方"),
  };
  const events = [
    [1950, "measure", t("Hamming", "ハミング"), t("number of positions that differ", "同じ位置で違う文字を数える")],
    [1964, "measure", t("Damerau", "ダメラウ"), t("four kinds of typing mistake", "打ち間違いの4つの型")],
    [1965, "measure", t("Levenshtein", "レーベンシュタイン"), t("add, delete, replace", "追加・削除・置き換え")],
    [1973, "search", t("Burkhard and Keller", "Burkhard と Keller"), t("a tree of distances", "距離でつくる木")],
    [1974, "sum", t("Wagner and Fischer", "Wagner と Fischer"), t("the table", "表を使う方法")],
    [1975, "measure", t("Lowrance and Wagner", "Lowrance と Wagner"), t("swaps in full", "入れ替えを制限なく扱う")],
    [1982, "search", t("Mor and Fraenkel", "Mor と Fraenkel"), t("take one letter out", "1文字抜いた形で探す")],
    [1985, "sum", t("Ukkonen", "Ukkonen"), t("only a band of the table", "帯の中だけを計算")],
    [1989, "measure", t("Jaro", "ジャロ"), t("names in a census", "国勢調査の名前の照合")],
    [1990, "measure", t("Winkler", "ウィンクラー"), t("a bonus for the same start", "先頭が同じなら加点")],
    [1999, "sum", t("Myers", "Myers"), t("many cells in one number", "多くのマスを1つの数で計算")],
    [
      2011,
      "search",
      t("Li and others: Pass-Join", "Li ほか：Pass-Join"),
      t("cut words into pieces", "単語を断片に分ける"),
    ],
    [2012, "search", t("Garbe: SymSpell", "Garbe：SymSpell"), t("take letters out", "文字を抜いた形の一覧")],
  ];
  const mark = (x, y, kind) =>
    kind === "measure"
      ? `<circle cx="${x}" cy="${round(y)}" r="8" class="one ring-surface"/>`
      : kind === "sum"
        ? `<rect x="${x - 7}" y="${round(y - 7)}" width="14" height="14" class="two ring-surface"/>`
        : `<rect x="${x - 6.5}" y="${round(y - 6.5)}" width="13" height="13" transform="rotate(45 ${x} ${round(y)})" class="box-diamond"/>`;
  const [axis, label, top, perYear, gap] = [84, 150, 160, 9.6, 50];
  const yearY = (year) => top + (year - 1950) * perYear;
  // Labels keep `gap` between them and stay as near their year as that allows: too close a run is spread about its middle.
  const runs = [];
  for (const [year] of events) {
    runs.push({ count: 1, sum: yearY(year) - runs.reduce((all, { count }) => all + count, 0) * gap });
    while (runs.length > 1 && runs.at(-2).sum / runs.at(-2).count > runs.at(-1).sum / runs.at(-1).count) {
      const { count, sum } = runs.pop();
      runs.at(-1).count += count;
      runs.at(-1).sum += sum;
    }
  }
  const spots = runs
    .flatMap(({ count, sum }) => Array(count).fill(Math.max(top, sum / count)))
    .map((y, i) => y + i * gap);
  let out = "";
  Object.entries(kinds).forEach(([kind, words], i) => {
    out += mark(EDGE + 9, 70 + i * 25, kind) + text(EDGE + 28, 76 + i * 25, words, { size: SIZE.small });
  });
  out += line(axis, yearY(1950), axis, yearY(2015), { ink: "muted" });
  for (let year = 1950; year <= 2010; year += 10)
    out +=
      line(axis - 7, yearY(year), axis, yearY(year), { ink: "muted" }) +
      text(axis - 14, yearY(year) + 6, year, { size: SIZE.small, ink: "muted", at: "end" });
  events.forEach(([year], i) => {
    out += line(axis, yearY(year), label - 26, spots[i] - 6, { ink: "muted", width: 1.5 });
  });
  events.forEach(([year, kind, who, what], i) => {
    out += `<circle cx="${axis}" cy="${round(yearY(year))}" r="4" class="ink"/>${mark(label - 15, spots[i] - 6, kind)}${text(label, spots[i], `${year} ${who}`, { bold: true, size: t(SIZE.body, 17) })}${text(label, spots[i] + 21, what, { size: SIZE.small, ink: "muted" })}`;
  });
  return {
    title: t("Sixty years of the same question", "同じ問いを、60年"),
    height: Math.max(yearY(2015), spots.at(-1) + 21) + 28,
    out,
  };
};
