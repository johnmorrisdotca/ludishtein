// Edit distance and the measures beside it.
import { damerau, jaro, jaroWinkler, levenshtein, osa } from "../../compare/plain.mjs";
import { arrow, EDGE, line, lines, round, SIZE, text, tile, WIDTH } from "./drawing.mjs";
import { indelRatio, similarity, sorted, table } from "./workings.mjs";

export const editDistanceFigures = {};
const WORDS = {
  replace: (t, a, b) => t(`replace ${a} with ${b}`, `${a} を ${b} に置き換え`),
  add: (t, a) => t(`add ${a}`, `${a} を追加`),
  remove: (t, a) => t(`delete ${a}`, `${a} を削除`),
};

editDistanceFigures["learn-kitten-steps"] = (t) => {
  const steps = [
    ["kitten", -1, t("start", "始め")],
    ["sitten", 0, WORDS.replace(t, "k", "s")],
    ["sittin", 4, WORDS.replace(t, "e", "i")],
    ["sitting", 6, WORDS.add(t, "g")],
  ];
  let out = "";
  steps.forEach(([word, changed, label], row) => {
    const edits = levenshtein("kitten", word);
    if (edits !== row) throw new Error(`${word} is ${edits} edits from kitten`);
    const y = 84 + row * 82;
    out += text(EDGE, y, label, { bold: row > 0, ink: row > 0 ? "ink" : "muted" });
    for (let i = 0; i < word.length; i++)
      out += tile(EDGE + 22 + i * 49, y + 34, word[i], { kind: i === changed ? "one" : "plain" });
    out += text(WIDTH - EDGE - 28, y + 44, edits, {
      size: 30,
      bold: true,
      ink: row > 0 ? "ink" : "muted",
      at: "middle",
    });
  });
  out += text(WIDTH - EDGE - 28, 84, t("edits", "編集"), { size: SIZE.small, ink: "muted", at: "middle" });
  return { title: t("From kitten to sitting: 3 edits", "kitten から sitting へ：編集は3回"), height: 412, out };
};

// The table of two words, with the first down the side. `kindOf(line, column)` says how a cell is drawn: "", or a kind of
// tile, or undefined for a cell that is left out.
export function grid(a, b, { x, y, size, font = size * 0.46, kindOf }) {
  const cells = table(a, b);
  let out = "";
  const middle = (n) => n * size + size / 2;
  for (let j = 0; j <= b.length; j++)
    out += text(x + size + middle(j), y + size * 0.68, j === 0 ? "–" : b[j - 1], {
      size: round(font * 1.05),
      bold: true,
      ink: j === 0 ? "muted" : "ink",
      at: "middle",
    });
  for (let i = 0; i <= a.length; i++) {
    out += text(x + size / 2, y + size + middle(i) + font * 0.35, i === 0 ? "–" : a[i - 1], {
      size: round(font * 1.05),
      bold: true,
      ink: i === 0 ? "muted" : "ink",
      at: "middle",
    });
    for (let j = 0; j <= b.length; j++) {
      const kind = kindOf(i, j);
      if (kind !== undefined)
        out += tile(x + size + middle(j), y + size + middle(i), cells[i][j], {
          size: size - 3,
          kind: kind || "plain",
          font,
        });
    }
  }
  return { out, cells, at: (i, j) => [x + size + middle(j), y + size + middle(i)] };
}

editDistanceFigures["learn-table"] = (t) => {
  const [a, b] = ["kitten", "sitting"];
  const [i, j] = [5, 5];
  const size = 46;
  const x = 24;
  const near = new Set([`${i - 1},${j - 1}`, `${i - 1},${j}`, `${i},${j - 1}`]);
  const {
    out: drawn,
    cells,
    at,
  } = grid(a, b, {
    x,
    y: 50,
    size,
    kindOf: (line, column) =>
      line === a.length && column === b.length
        ? "two"
        : line === i && column === j
          ? "one"
          : near.has(`${line},${column}`)
            ? "onesoft"
            : "",
  });
  let out = drawn;
  const [endX, endY] = at(a.length, b.length);
  out += text(endX + size / 2, endY + 46, `${t("the result", "結果")} ↑`, { bold: true, at: "end" });

  const top = endY + 92;
  const [leftX, rightX, upY, lowY] = [EDGE + 30, EDGE + 142, top + 26, top + 126];
  const cell = (cx, cy, value, kind) => tile(cx, cy, value, { size: 56, kind });
  out += line(EDGE, top - 26, WIDTH - EDGE, top - 26, { ink: "rule", width: 1.5 });
  out +=
    cell(leftX, upY, cells[i - 1][j - 1], "onesoft") +
    cell(rightX, upY, cells[i - 1][j], "onesoft") +
    cell(leftX, lowY, cells[i][j - 1], "onesoft") +
    cell(rightX, lowY, cells[i][j], "one");
  out +=
    arrow(leftX + 33, upY + 31, rightX - 31, lowY - 29, { ink: "one", width: 4, head: 14 }) +
    arrow(rightX, upY + 33, rightX, lowY - 31) +
    arrow(leftX + 33, lowY, rightX - 31, lowY);
  const ways = [
    [t("replace", "置き換え"), cells[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), cells[i - 1][j - 1], [1, 1]],
    [WORDS.remove(t, a[i - 1]), cells[i - 1][j] + 1, cells[i - 1][j], [0, 1]],
    [WORDS.add(t, b[j - 1]), cells[i][j - 1] + 1, cells[i][j - 1], [1, 0]],
  ];
  ways.forEach(([label, sum, from, [dx, dy]], row) => {
    const y = top + 14 + row * 34;
    const best = sum === cells[i][j];
    const [ax, ay] = [EDGE + 208, y - 6];
    out += arrow(ax - dx * 9, ay - dy * 9, ax + dx * 9, ay + dy * 9, {
      ink: best ? "one" : "muted",
      width: best ? 4 : 2.5,
      head: best ? 12 : 10,
    });
    out +=
      text(EDGE + 230, y, label, { bold: best }) +
      text(WIDTH - EDGE, y, `${from} + 1 = ${sum}`, { bold: best, at: "end" });
  });
  out += lines(
    EDGE + 230,
    top + 126,
    t(["The smallest goes", "in the cell."], ["いちばん小さい数を", "マスに書く"]),
    {},
  );
  return {
    title: t("Every cell comes from three others", "どのマスも、となりの3つから決まる"),
    height: top + 178,
    out,
  };
};

// The cheapest way through the table, from the first cell to the last.
export function pathOf(a, b, cells) {
  const path = [[a.length, b.length]];
  while (path[0][0] > 0 || path[0][1] > 0) {
    const [i, j] = path[0];
    if (i > 0 && j > 0 && cells[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1) === cells[i][j])
      path.unshift([i - 1, j - 1]);
    else if (j > 0 && cells[i][j - 1] + 1 === cells[i][j]) path.unshift([i, j - 1]);
    else path.unshift([i - 1, j]);
  }
  return path;
}

editDistanceFigures["learn-table-path"] = (t) => {
  const [a, b] = ["kitten", "sitting"];
  const cells = table(a, b);
  const path = pathOf(a, b, cells);
  const costs = (at) => at > 0 && cells[path[at][0]][path[at][1]] > cells[path[at - 1][0]][path[at - 1][1]];
  const place = new Map(path.map(([i, j], at) => [`${i},${j}`, at]));
  const kindOf = (i, j) => {
    const at = place.get(`${i},${j}`);
    return at === undefined ? "" : costs(at) ? "one" : "onesoft";
  };
  const drawn = grid(a, b, { x: 24, y: 50, size: 46, kindOf });
  let out = drawn.out;
  for (let at = 1; at < path.length; at++) {
    const [[x1, y1], [x2, y2]] = [drawn.at(...path[at - 1]), drawn.at(...path[at])];
    const [dx, dy] = [Math.sign(x2 - x1), Math.sign(y2 - y1)];
    out += line((x1 + x2) / 2 - dx * 5, (y1 + y2) / 2 - dy * 5, (x1 + x2) / 2 + dx * 5, (y1 + y2) / 2 + dy * 5, {
      ink: "one",
      width: 5,
    });
  }

  const top = 50 + 46 * 8 + 42;
  const [first, step] = [EDGE + 92, 51];
  out += line(EDGE, top - 22, WIDTH - EDGE, top - 22, { ink: "rule", width: 1.5 });
  for (let at = 1; at < path.length; at++) {
    const [i, j] = path[at];
    const paid = costs(at);
    const x = first + (at - 1) * step;
    const above = i > path[at - 1][0] ? a[i - 1] : "";
    out +=
      tile(x, top + 22, above, { size: 42, kind: above === "" ? "ghost" : paid ? "one" : "onesoft", bold: paid }) +
      tile(x, top + 82, b[j - 1], { size: 42, kind: paid ? "one" : "onesoft", bold: paid });
    out += text(x, top + 131, paid ? "+1" : "0", { size: 21, bold: paid, ink: paid ? "ink" : "muted", at: "middle" });
  }
  out +=
    text(EDGE, top + 28, a, { bold: true }) +
    text(EDGE, top + 88, b, { bold: true }) +
    text(EDGE, top + 131, t("cost", "回数"), { ink: "muted" });
  out +=
    tile(EDGE + 10, top + 164, "", { size: 20, kind: "one" }) + text(EDGE + 28, top + 170, t("an edit: 1", "編集：1"));
  out +=
    tile(EDGE + 160, top + 164, "", { size: 18, kind: "onesoft" }) +
    text(EDGE + 178, top + 170, t("the same letter: 0", "同じ文字：0"));
  return { title: t("The way back shows the edits", "さかのぼると、編集がわかる"), height: top + 192, out };
};

editDistanceFigures["learn-four-mistakes"] = (t) => {
  const right = "planet";
  // Where the letters stand in columns; "_" is a letter that is not there.
  const rows = [
    [t("wrong letter", "違う文字"), "planrt", "planet", "planrt", [4]],
    [t("missing letter", "文字の抜け"), "plaet", "planet", "pla_et", [3]],
    [t("extra letter", "余分な文字"), "plannet", "plan_et", "plannet", [4]],
    [t("swapped letters", "入れ替わり"), "plaent", "planet", "plaent", [3, 4]],
  ];
  const [one, two] = [WIDTH - EDGE - 146, WIDTH - EDGE - 42];
  let out =
    lines(one, 78, t(["", "Levenshtein"], ["レーベン", "シュタイン"]), {
      size: SIZE.small,
      at: "middle",
      ink: "muted",
      step: 21,
    }) +
    lines(two, 78, t(["swap counts", "as one"], ["入れ替えを", "1回と数える"]), {
      size: SIZE.small,
      at: "middle",
      ink: "muted",
      step: 21,
    });
  rows.forEach(([name, typed, above, below, marked], row) => {
    const y = 128 + row * 116;
    const letterAt = (i) => EDGE + 14 + i * 33;
    out +=
      line(EDGE, y - 12, WIDTH - EDGE, y - 12, { ink: "rule", width: 1.5 }) + text(EDGE, y + 14, name, { bold: true });
    for (let i = 0; i < above.length; i++) {
      const on = marked.includes(i);
      out += tile(letterAt(i), y + 42, above[i] === "_" ? "" : above[i], {
        size: 30,
        font: 19,
        kind: above[i] === "_" ? "ghost" : on ? "onesoft" : "plain",
      });
      out += tile(letterAt(i), y + 78, below[i] === "_" ? "" : below[i], {
        size: 30,
        font: 19,
        kind: below[i] === "_" ? "ghost" : on ? "one" : "plain",
      });
    }
    const [plain, swaps] = [levenshtein(right, typed), osa(right, typed)];
    out +=
      text(one, y + 71, plain, { size: 32, bold: plain > 1, at: "middle" }) +
      text(two, y + 71, swaps, { size: 32, bold: plain > 1, at: "middle" });
    if (plain > swaps) out += `<circle cx="${one}" cy="${y + 60}" r="25" class="ring"/>`;
  });
  return { title: t("Four ways to mistype planet", "planet の4つの打ち間違い"), height: 588, out };
};

editDistanceFigures["learn-ca-abc"] = (t) => {
  const paths = [
    {
      again: false,
      head: t(["Optimal string", "alignment"], ["最適文字列", "アライメント"]),
      words: [["CA"], ["A", WORDS.remove(t, "C"), []], ["AB", WORDS.add(t, "B"), [1]], ["ABC", WORDS.add(t, "C"), [2]]],
      foot: t(["Swapped letters may", "not be touched again."], ["入れ替えた文字には、", "もう手を加えられない"]),
    },
    {
      again: true,
      head: t(["Damerau-", "Levenshtein"], ["ダメラウ・", "レーベンシュタイン"]),
      words: [["CA"], ["AC", t("swap", "入れ替え"), [0, 1]], ["ABC", t("add B between", "間に B を追加"), [1]]],
      foot: t(["B goes between the", "two swapped letters."], ["入れ替えた2文字の", "間に B が入る"]),
    },
  ];
  let out = line(WIDTH / 2, 62, WIDTH / 2, 520, { ink: "rule", width: 1.5 });
  paths.forEach(({ again, head, words, foot }, side) => {
    const x = side === 0 ? EDGE : WIDTH / 2 + EDGE;
    const edits = (again ? damerau : osa)("CA", "ABC");
    if (edits !== words.length - 1) throw new Error(`CA to ABC is ${edits}, and ${words.length - 1} are drawn`);
    out += lines(x, 80, head, { bold: true });
    words.forEach(([word, label, marked = []], step) => {
      const y = 144 + step * 88;
      if (step > 0) out += arrow(x + 20, y - 62, x + 20, y - 25) + text(x + 36, y - 37, label);
      for (let i = 0; i < word.length; i++)
        out += tile(x + 20 + i * 44, y, word[i], { size: 40, kind: marked.includes(i) ? "one" : "plain" });
    });
    out +=
      text(x, 464, t(`${edits} edits`, `${edits}回`), { size: 27, bold: true }) +
      lines(x, 494, foot, { size: SIZE.small, ink: "muted" });
  });
  return { title: t("From CA to ABC, by two rules", "CA から ABC へ。2つの数え方"), height: 536, out };
};

editDistanceFigures["learn-triangle"] = (t) => {
  const unit = 116;
  const dot = (x, y, word, dy, at = "middle") =>
    `<circle cx="${round(x)}" cy="${round(y)}" r="8" class="ink ring-surface"/>${text(x, y + dy, word, { bold: true, at })}`;
  const number = (x, y, n, kind) =>
    `<circle cx="${round(x)}" cy="${round(y)}" r="17" class="${kind} ring-surface"/>${text(x, y + 6.5, n, { bold: true, ink: kind === "two" ? "ontwo" : "on", at: "middle" })}`;
  const sides = (again) =>
    [
      ["CA", "AC"],
      ["AC", "ABC"],
      ["CA", "ABC"],
    ].map(([a, b]) => (again ? damerau : osa)(a, b));
  let out = "";
  const say = (direct, round_) =>
    t(`straight there: ${direct}, by way of AC: ${round_}`, `直接だと ${direct}、AC を通ると ${round_}`);

  const [p, q, direct] = sides(false);
  const x = (WIDTH - direct * unit) / 2;
  const [y, lean] = [232, 0.62];
  const meet = (from, way) => [from + way * unit * Math.cos(lean), y - unit * Math.sin(lean)];
  const [[lx, ly], [rx, ry]] = [meet(x, 1), meet(x + direct * unit, -1)];
  out += text(EDGE, 82, t("Optimal string alignment", "最適文字列アライメント"), { bold: true });
  out +=
    line(x, y, x + direct * unit, y, { ink: "two", width: 5 }) +
    line(x, y, lx, ly, { ink: "one", width: 5 }) +
    line(x + direct * unit, y, rx, ry, { ink: "one", width: 5 });
  out +=
    line(lx + 18, ly, rx - 18, ry, { ink: "muted", dash: "2 8", width: 3 }) +
    text((lx + rx) / 2, ly + 28, t("they do not meet", "つながらない"), { size: SIZE.small, at: "middle" });
  out += dot(x, y, "CA", 32) + dot(x + direct * unit, y, "ABC", 32) + dot(lx, ly, "AC", -18) + dot(rx, ry, "AC", -18);
  out +=
    number((x + lx) / 2, (y + ly) / 2, p, "one") +
    number((x + direct * unit + rx) / 2, (y + ry) / 2, q, "one") +
    number(x + (direct * unit) / 2, y, direct, "two");
  out += text(EDGE, 306, say(direct, p + q)) + line(EDGE, 332, WIDTH - EDGE, 332, { ink: "rule", width: 1.5 });

  const [r, s, whole] = sides(true);
  const left = (WIDTH - whole * unit * 1.4) / 2;
  const wide = unit * 1.4;
  const low = 440;
  out += text(EDGE, 368, t("Damerau-Levenshtein", "ダメラウ・レーベンシュタイン"), { bold: true });
  out +=
    line(left, low - 5, left + whole * wide, low - 5, { ink: "one", width: 5 }) +
    line(left, low + 5, left + whole * wide, low + 5, { ink: "two", width: 5 });
  out += dot(left, low, "CA", 36) + dot(left + wide, low, "AC", -22) + dot(left + whole * wide, low, "ABC", 36);
  out +=
    number(left + wide / 2, low - 24, r, "one") +
    number(left + wide * 1.5, low - 24, s, "one") +
    number(left + wide, low + 28, whole, "two");
  out += text(EDGE, 514, say(whole, r + s));
  return { title: t("Is the straight way the shortest?", "まっすぐ行くのが、いちばん短い？"), height: 536, out };
};

editDistanceFigures["learn-measures-disagree"] = (t) => {
  const pairs = [
    ["MARTHA", "MARHTA"],
    ["stop", "tops"],
    ["international", "internet"],
    ["Ann Lee", "Lee Ann"],
    ["kitten", "sitting"],
  ];
  const measures = [
    [t(["Levenshtein", "similarity"], ["編集", "距離から"]), similarity],
    [t(["Indel", "ratio"], ["Indel", "から"]), indelRatio],
    [t(["", "Jaro"], ["", "ジャロ"]), jaro],
    [t(["Jaro-", "Winkler"], ["ジャロ・", "ウィンクラー"]), jaroWinkler],
    [t(["words", "sorted"], ["単語を", "並べ替え"]), (a, b) => indelRatio(sorted(a), sorted(b))],
  ];
  const step = (WIDTH - EDGE * 2) / measures.length;
  const middle = (at) => EDGE + step * (at + 0.5);
  const tall = 52;
  let out = "";
  measures.forEach(([head], at) => {
    out += lines(middle(at), 78, head, { size: t(SIZE.small, 16), at: "middle", ink: "muted", step: 20 });
  });
  pairs.forEach(([a, b], row) => {
    const y = 134 + row * 122;
    const scores = measures.map(([, measure]) => measure(a, b));
    const best = Math.max(...scores).toFixed(2);
    const base = y + 26 + tall;
    out += text(EDGE, y, `${a} / ${b}`, { bold: true });
    scores.forEach((score, at) => {
      const top = score.toFixed(2) === best;
      const height = score * tall;
      out += `<rect x="${round(middle(at) - 32)}" y="${round(base - height)}" width="24" height="${round(height)}" rx="3" class="${top ? "box-one" : "box-pale"}"/>`;
      out += text(middle(at) - 4, base - 4, score.toFixed(2), { size: SIZE.small, bold: top });
    });
    out += line(EDGE, base, WIDTH - EDGE, base, { ink: "rule", width: 1.5 });
  });
  out +=
    tile(EDGE + 9, 740, "", { size: 18, kind: "one" }) +
    text(
      EDGE + 26,
      746,
      t("the highest. 0: nothing in common, 1: the same", "いちばん高い値。0 はまったく違う、1 は同じ"),
      { size: SIZE.small, ink: "muted" },
    );
  return { title: t("The measure decides the score", "計算方法が変わると、スコアも変わる"), height: 766, out };
};
