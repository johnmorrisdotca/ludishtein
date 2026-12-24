// How a long list is searched without looking at every word.
import { readFileSync } from "node:fs";
import { levenshtein } from "../../compare/plain.mjs";
import { box, EDGE, line, lines, round, SIZE, text, tile, WIDTH } from "./drawing.mjs";
import { grid } from "./edit-distance.mjs";
import { table } from "./workings.mjs";

export const searchingFigures = {};

searchingFigures["learn-band"] = (t) => {
  const [a, b, limit] = ["successful", "sucessfull", 2];
  const size = 36;
  const [x, y] = [24, 54];
  const inside = (i, j) => Math.abs(i - j) <= limit;
  const cells = table(a, b);
  let [worked, all] = [0, 0];
  for (let i = 0; i <= a.length; i++) {
    for (let j = 0; j <= b.length; j++) {
      all++;
      if (inside(i, j)) worked++;
      else if (cells[i][j] <= limit) throw new Error("a cell outside the band is within the limit");
    }
  }
  let out = box(x + size + 1.5, y + size + 1.5, size * (b.length + 1) - 3, size * (a.length + 1) - 3, "off", 8);
  out += grid(a, b, {
    x,
    y,
    size,
    font: 18,
    kindOf: (i, j) => (!inside(i, j) ? undefined : i === a.length && j === b.length ? "one" : "band"),
  }).out;
  out += lines(
    x + size * 12 - 14,
    y + size * 2 + 8,
    t(["Out here every value", "is 3 or more."], ["ここから外は、", "どこも3以上"]),
    { size: SIZE.small, at: "end", ink: "muted", step: 24 },
  );
  const low = y + size * 12 + 36;
  out += text(
    EDGE,
    low,
    t(`${all} cells in all, ${worked} calculated`, `全部で${all}マス。計算するのは${worked}マス`),
    { bold: true },
  );
  out += text(
    EDGE,
    low + 28,
    t(
      `limit ${limit}, and the result in the corner is ${cells[a.length][b.length]}`,
      `上限は${limit}。右下の結果は${cells[a.length][b.length]}`,
    ),
  );
  return { title: t("With a limit, a band is enough", "上限があれば、帯の中だけでいい"), height: low + 50, out };
};

searchingFigures["learn-bits"] = (t) => {
  const [a, b, column] = ["kitten", "sitting", 4];
  const cells = table(a, b).map((row) => row[column]);
  const changes = cells.map((value, i) => (i === 0 ? undefined : value - cells[i - 1]));
  const [letterX, valueX, changeX, risesX, fallsX] = [50, 124, 212, 312, 412];
  const top = 138;
  const step = 45;
  const head = (x, words) => text(x, 104, words, { size: SIZE.small, ink: "muted", at: "middle" });
  let out =
    text(EDGE, 68, t("The column under the second t of sitting", "sitting の2つ目の t の列"), {
      size: SIZE.small,
      ink: "muted",
    }) +
    head(valueX, t("value", "値")) +
    head(changeX, t("change", "差")) +
    head(risesX, t("rises", "増える")) +
    head(fallsX, t("falls", "減る"));
  cells.forEach((value, i) => {
    const y = top + i * step;
    const change = changes[i];
    out +=
      text(letterX, y + 7, i === 0 ? "–" : a[i - 1], {
        size: 21,
        bold: true,
        ink: i === 0 ? "muted" : "ink",
        at: "middle",
      }) + tile(valueX, y, value, { size: 40, font: 21 });
    if (change === undefined) return;
    out += text(changeX, y + 7, change > 0 ? `+${change}` : change < 0 ? `−${-change}` : "0", {
      size: 21,
      bold: change !== 0,
      ink: change === 0 ? "muted" : "ink",
      at: "middle",
    });
    out +=
      tile(risesX, y, change > 0 ? 1 : 0, { size: 40, font: 21, kind: change > 0 ? "one" : "plain" }) +
      tile(fallsX, y, change < 0 ? 1 : 0, { size: 40, font: 21, kind: change < 0 ? "two" : "plain" });
  });
  const low = top + step * cells.length + 6;
  const bits = (sign) =>
    changes
      .slice(1)
      .map((change) => (Math.sign(change) === sign ? 1 : 0))
      .reverse()
      .join("");
  out += line(EDGE, low - 18, WIDTH - EDGE, low - 18, { ink: "rule", width: 1.5 });
  out += lines(EDGE, low + 14, t(["Read from the", "bottom up:"], ["下から上へ", "読むと："]), {});
  [
    [bits(1), risesX, "one"],
    [bits(-1), fallsX, "two"],
  ].forEach(([number, x, kind]) => {
    out += `<rect x="${x - 46}" y="${low - 4}" width="92" height="42" rx="8" class="box-${kind}"/>${text(x, low + 24, number, { size: 21, bold: true, ink: kind === "two" ? "ontwo" : "on", at: "middle" })}`;
  });
  out += text(EDGE, low + 78, t("Seven values become two numbers.", "7つの値が、2つの数になる"), { bold: true });
  return { title: t("One column, packed into bits", "1列分を、ビットに詰める"), height: low + 100, out };
};

searchingFigures["learn-filters"] = (t) => {
  const [typed, limit] = ["comit", 1];
  const all = readFileSync("demo/git-commands.txt", "utf8").split("\n").filter(Boolean);
  const long = all.filter((word) => Math.abs(word.length - typed.length) <= limit);
  const missing = (a, b) => new Set(Array.from(a).filter((letter) => !b.includes(letter))).size;
  const alike = long.filter((word) => missing(typed, word) <= limit && missing(word, typed) <= limit);
  const found = alike.filter((word) => levenshtein(typed, word) <= limit);
  const steps = [
    [all, t("every git command", "すべてのコマンド")],
    [
      long,
      t(
        `length ${typed.length - limit} to ${typed.length + limit}`,
        `長さが${typed.length - limit}〜${typed.length + limit}文字`,
      ),
    ],
    [alike, t(`letters fit: ${alike.join(", ")}`, `文字が合う：${alike.join("、")}`)],
    [found, t(`within ${limit} edit: ${found.join(", ")}`, `${limit}文字違いまで：${found.join("、")}`)],
  ];
  const [pitch, perRow] = [13.4, 33];
  let out = "";
  let y = 88;
  steps.forEach(([words, label], step) => {
    const last = step === steps.length - 1;
    out +=
      text(EDGE, y, words.length, { size: 27, bold: true }) +
      text(EDGE + 60, y - 1, label, { bold: last, size: t(SIZE.body, 17) });
    for (let i = 0; i < words.length; i++)
      out += `<rect x="${round(EDGE + (i % perRow) * pitch)}" y="${round(y + 16 + Math.floor(i / perRow) * pitch)}" width="11" height="11" rx="2.5" class="${last ? "two" : "one"}"/>`;
    y += 16 + Math.ceil(words.length / perRow) * pitch + 46;
  });
  return { title: t(`Who gets compared with ${typed}?`, `${typed} と比べる単語は、いくつ？`), height: y - 22, out };
};

function treeOf(words, distance) {
  const root = { word: words[0], children: new Map() };
  for (const word of words.slice(1)) {
    let node = root;
    for (;;) {
      const edits = distance(word, node.word);
      if (!node.children.has(edits)) {
        node.children.set(edits, { word, children: new Map() });
        break;
      }
      node = node.children.get(edits);
    }
  }
  return root;
}

searchingFigures["learn-bk-tree"] = (t) => {
  const [typed, limit] = ["silt", 1];
  const root = treeOf(["salt", "malt", "milk", "silk", "sail", "mint", "tea", "meat", "mail"], levenshtein);
  const spots = {
    salt: [204, 136],
    malt: [62, 256],
    silk: [166, 256],
    milk: [304, 256],
    tea: [420, 256],
    sail: [166, 366],
    mint: [262, 366],
    meat: [376, 366],
    mail: [262, 476],
  };
  let [under, over] = ["", ""];
  let skipped = 0;
  const walk = (node, seen) => {
    const [x, y] = spots[node.word];
    const edits = levenshtein(typed, node.word);
    const kind = !seen ? "ghost" : edits <= limit ? "one" : "onesoft";
    if (!seen) skipped++;
    over += `<rect x="${x - 38}" y="${y - 21}" width="76" height="42" rx="9" class="surface"/><rect x="${x - 38}" y="${y - 21}" width="76" height="42" rx="9" class="box-${kind}"/>${text(x, y + 7, node.word, { size: 20, bold: seen, ink: kind === "one" ? "on" : seen ? "ink" : "muted", at: "middle" })}`;
    for (const [distance, child] of node.children) {
      const [cx, cy] = spots[child.word];
      const open = seen && Math.abs(distance - edits) <= limit;
      const [mx, my] = [x + (cx - x) * 0.52, y + 21 + (cy - y - 42) * 0.52];
      under += line(x, y + 21, cx, cy - 21, {
        ink: open ? "one" : "muted",
        width: open ? 4 : 2,
        dash: open ? "" : "2 7",
      });
      over += `<circle cx="${round(mx)}" cy="${round(my)}" r="15" class="${open ? "onecircle" : "offcircle"}"/>${text(mx, my + 6, distance, { bold: true, ink: open ? "ink" : "muted", at: "middle" })}`;
      walk(child, open);
    }
  };
  walk(root, true);
  let out =
    lines(
      EDGE,
      74,
      t(
        [`Looking for ${typed}, limit ${limit}. It is 1 from salt,`],
        [`${typed} を探す。上限は${limit}。salt との距離は1なので、`],
      ),
      { size: SIZE.small },
    ) +
    lines(EDGE, 96, t(["so only the lines 0 to 2 can lead to it."], ["0〜2の枝だけをたどる"]), { size: SIZE.small });
  out += under + over;
  const low = 534;
  out +=
    tile(EDGE + 10, low, "", { size: 20, kind: "one" }) +
    text(EDGE + 28, low + 6, t("found", "見つかった")) +
    tile(EDGE + 142, low, "", { size: 18, kind: "onesoft" }) +
    text(EDGE + 160, low + 6, t("compared", "比べた"));
  out +=
    tile(EDGE + 10, low + 32, "", { size: 18, kind: "ghost" }) +
    text(EDGE + 28, low + 38, t(`never looked at: ${skipped} words`, `見ないで済んだ単語：${skipped}語`));
  return { title: t("A tree that lets you skip branches", "枝ごと飛ばせる木"), height: low + 62, out };
};

searchingFigures["learn-deletions"] = (t) => {
  const [word, typed] = ["planet", "planrt"];
  const without = (text_) => Array.from(text_, (_, i) => text_.slice(0, i) + text_.slice(i + 1));
  const [left, right] = [without(word), without(typed)];
  const both = left.filter((one) => right.includes(one));
  if (both.length !== 1) throw new Error("the two do not meet in one place");
  const [size, step] = [27, 29];
  const top = 174;
  const rowY = (row) => top + row * 44;
  const [leftX, rightX] = [EDGE + 14, WIDTH - EDGE - 14 - step * 5];
  let out =
    lines(EDGE, 78, t(["in the list,", "built beforehand"], ["リスト側", "（前もって作っておく）"]), {
      size: SIZE.small,
      ink: "muted",
      step: 21,
    }) +
    lines(rightX - 14, 78, t(["typed, built", "at lookup time"], ["入力側", "（そのとき作る）"]), {
      size: SIZE.small,
      ink: "muted",
      step: 21,
    });
  const [from, to] = [left.indexOf(both[0]), right.indexOf(both[0])];
  out += line(leftX + step * 5 + 20, rowY(from), rightX - 20, rowY(to), { ink: "one", width: 5 });
  for (const [text_, x, all] of [
    [word, leftX, left],
    [typed, rightX, right],
  ]) {
    for (let i = 0; i < text_.length; i++)
      out += tile(x + i * step, 130, text_[i], { size: size - 2, font: 19, kind: "strong" });
    all.forEach((one, row) => {
      const meets = both.includes(one);
      for (let i = 0; i < text_.length; i++)
        out += tile(x + i * step, rowY(row), i === row ? "" : text_[i], {
          size,
          font: 18,
          kind: i === row ? "ghost" : meets ? "one" : "plain",
        });
    });
  }
  const low = rowY(left.length - 1) + 50;
  out += text(
    EDGE,
    low,
    t(`Both have ${both[0]}, so ${word} is a candidate.`, `どちらにも ${both[0]} がある。だから ${word} が候補になる`),
    { bold: true, size: t(SIZE.body, 17) },
  );
  return { title: t("Take a letter from each, and compare", "1文字ずつ抜いて、見比べる"), height: low + 24, out };
};

searchingFigures["learn-pieces"] = (t) => {
  const word = "commit";
  const cut = (parts) =>
    Array.from({ length: parts }, (_, i) =>
      word.slice(Math.floor((i * word.length) / parts), Math.floor(((i + 1) * word.length) / parts)),
    );
  const [first, last] = cut(2);
  const typed = ["comm_t", "commix", "xommit", "com_it"];
  const [x, step, size] = [EDGE + 20, 43, 40];
  const bar = (from, to, y, kind) =>
    `<rect x="${x + from * step - size / 2}" y="${y}" width="${(to - from) * step + size}" height="7" rx="3.5" class="${kind}"/>`;
  let out = "";
  const draw = (letters, y, wrong) => {
    for (let i = 0; i < letters.length; i++)
      out += tile(
        x + i * step + (wrong === undefined && i >= first.length ? 14 : 0),
        y,
        letters[i] === "_" ? "" : letters[i],
        { size, kind: letters[i] === "_" ? "ghost" : i === wrong ? "strong" : "plain" },
      );
  };
  draw(word, 94);
  out += `${bar(0, 2, 62, "one")}<rect x="${x + 3 * step - size / 2 + 14}" y="119" width="${2 * step + size}" height="7" rx="3.5" class="two"/>`;
  out += text(WIDTH - EDGE, 101, `${first} + ${last}`, { size: 21, bold: true, at: "end" });
  out +=
    line(EDGE, 148, WIDTH - EDGE, 148, { ink: "rule", width: 1.5 }) +
    text(EDGE, 178, t("Typed with one mistake:", "1文字まちがえて打つと："), {});
  typed.forEach((letters, row) => {
    const y = 230 + row * 84;
    const plain = letters.replace("_", "");
    const [heads, tails] = [plain.startsWith(first), plain.endsWith(last)];
    if (levenshtein(plain, word) !== 1 || !(heads || tails)) throw new Error(`${plain} keeps no piece`);
    const wrong = Array.from(letters).findIndex((letter, i) => letter !== word[i]);
    draw(letters, y, wrong);
    if (heads) out += bar(0, 2, y - 32, "one");
    // The end piece of "comit" starts on the m that the first piece also has.
    if (tails) out += letters === "com_it" ? bar(2, 5, y + 25, "two") : bar(3, 5, y + 25, "two");
    out += lines(
      WIDTH - EDGE,
      y + (heads && tails ? -3 : 7),
      heads && tails
        ? t(["both are", "whole"], ["両方とも", "そのまま"])
        : t([`${heads ? first : last} is whole`], [`${heads ? first : last} はそのまま`]),
      { bold: true, at: "end", size: t(SIZE.body, 17) },
    );
  });
  const low = 230 + 4 * 84;
  out += line(EDGE, low - 26, WIDTH - EDGE, low - 26, { ink: "rule", width: 1.5 });
  out += lines(
    EDGE,
    low + 6,
    t(
      ["One edit can spoil one piece only.", `For 2 edits, cut in 3: ${cut(3).join(" + ")}`],
      ["1回の編集で壊れるのは、1つだけ。", `2回までなら3つに切る：${cut(3).join(" + ")}`],
    ),
    { step: 28 },
  );
  return { title: t("One piece always survives", "必ずどちらかが残る"), height: low + 56, out };
};

searchingFigures["learn-pieces-proof"] = (t) => {
  const [word, typed, count] = ["pharmacy", "farmasy", 4];
  // The typed word under the listed one, letter for letter. The first p is gone.
  const under = `_${typed}`;
  const edits = Array.from(word, (letter, i) => (letter === under[i] ? 0 : 1));
  const total = edits.reduce((sum, one) => sum + one, 0);
  if (total !== levenshtein(word, typed) || total !== count - 1) throw new Error("the edits are not the fewest");
  const long = word.length / count;
  const before = Array.from({ length: count + 1 }, (_, cut) =>
    edits.slice(0, cut * long).reduce((sum, one) => sum + one, 0),
  );
  const height = before.map((sum, cut) => sum - cut);
  const last = height.findLastIndex((value) => value >= 0);
  if (height[last] !== 0 || height[last + 1] !== -1 || before[last] !== before[last + 1])
    throw new Error("the piece after the last cut is not whole");
  const [left, wide] = [60, 98];
  const x = (cut) => left + cut * wide;
  const [listed, below, zero, unit] = [118, 202, 338, 52];
  const y = (value) => zero - value * unit;
  const low = y(-1) + 44;
  let out = box(x(last), 60, wide, low - 60 + 12, "wash", 8);
  out +=
    text(EDGE, 84, t("in the list, cut in 4", "リストの単語（4つに切る）"), { size: SIZE.small, ink: "muted" }) +
    text(EDGE, 168, t("typed, with 3 edits", "打った単語（編集は3回）"), { size: SIZE.small, ink: "muted" });
  Array.from(word).forEach((letter, i) => {
    const piece = Math.floor(i / long);
    const cx = x(piece) + wide / 2 + (i % long === 0 ? -21 : 21);
    const whole = piece === last;
    out += tile(cx, listed, letter, { size: 39, font: 21, kind: whole ? "one" : "plain" });
    out += tile(cx, below, under[i] === "_" ? "" : under[i], {
      size: 39,
      font: 21,
      kind: under[i] === "_" ? "ghost" : whole ? "one" : edits[i] ? "twosoft" : "plain",
    });
  });
  out += text(EDGE, 262, t("edits so far − pieces so far", "ここまでの編集の回数 − ここまでの断片の数"), {
    size: SIZE.small,
    ink: "muted",
  });
  for (const value of [1, 0, -1])
    out +=
      line(x(0), y(value), x(count), y(value), { ink: value === 0 ? "ink" : "rule", width: value === 0 ? 2 : 1.5 }) +
      text(x(0) - 14, y(value) + 6, value > 0 ? `+${value}` : value < 0 ? `−${-value}` : "0", {
        size: SIZE.small,
        bold: value === 0,
        at: "end",
      });
  for (let cut = 1; cut <= count; cut++)
    out += line(x(cut - 1), y(height[cut - 1]), x(cut), y(height[cut]), {
      ink: cut === last + 1 ? "one" : "muted",
      width: cut === last + 1 ? 5 : 3,
    });
  height.forEach((value, cut) => {
    out += `<circle cx="${x(cut)}" cy="${y(value)}" r="${cut === last ? 9 : 6}" class="${cut === last ? "one" : "muted"} ring-surface"/>`;
    out += text(x(cut), low, `${before[cut]} − ${cut}`, {
      size: SIZE.small,
      bold: cut === last,
      at: cut === count ? "end" : "middle",
    });
  });
  out += lines(x(last) + 14, y(1) + 20, t(["the last cut", "at 0 or above"], ["0以上である", "最後の切れ目"]), {
    size: SIZE.small,
    bold: true,
    step: 21,
  });
  const piece = word.slice(last * long, (last + 1) * long);
  out += text(
    EDGE,
    low + 48,
    t(
      `${piece} is whole, with exactly ${before[last]} edits before it.`,
      `${piece} は元のまま。前にある編集はちょうど${before[last]}回。`,
    ),
    { bold: true },
  );
  out += lines(
    EDGE,
    low + 78,
    t(
      ["The line ends below 0, and it only goes", "down across a piece with no edit in it."],
      ["線の終わりは、かならず0より下。", "下がるのは、編集のない断片だけ。"],
    ),
    { size: SIZE.small, step: 24 },
  );
  return { title: t("Where to find the whole piece", "元のまま残る断片は、どこにあるか"), height: low + 122, out };
};
