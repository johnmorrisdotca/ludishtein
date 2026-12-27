// The figures of the guides about using the package.
import { readFileSync } from "node:fs";
import { levenshtein, osa } from "../../compare/plain.mjs";
import { arrow, box, EDGE, line, lines, round, SIZE, text, tile, WIDTH } from "./drawing.mjs";
import { pathOf } from "./edit-distance.mjs";
import { indelRatio, sorted, table } from "./workings.mjs";

export const guideFigures = {};

// The figures from here on are for the guides outside the Learn pages.

export const wide = (words, size) =>
  Array.from(words).reduce(
    (sum, letter) =>
      sum +
      (letter > "\u2fff"
        ? 1
        : /[ilj.,:;'|]/.test(letter)
          ? 0.29
          : /[mwMW]/.test(letter)
            ? 0.86
            : /[A-Z]/.test(letter)
              ? 0.68
              : /[ frt()-]/.test(letter)
                ? 0.38
                : 0.58),
    0,
  ) * size;

// Words in boxes, one after the other. Gives back where each one stands.
function chips(x, y, words, { size = SIZE.body, high = 34, kindOf = () => "plain" } = {}) {
  let out = "";
  const middles = [];
  let left = x;
  words.forEach((word, i) => {
    const width = Math.round(wide(word, size) + 20);
    const kind = kindOf(i);
    out += `<rect x="${left}" y="${y - high / 2}" width="${width}" height="${high}" rx="7" class="box-${kind}"/>${text(left + width / 2, y + size * 0.35, word, { size, bold: kind === "one" || kind === "onesoft", ink: kind === "one" ? "on" : kind === "ghost" ? "muted" : "ink", at: "middle" })}`;
    middles.push(left + width / 2);
    left += width + 7;
  });
  return { out, middles, end: left - 7 };
}

guideFigures["choose-measure"] = (t) => {
  const groups = [
    [
      t("One text against a list", "1つの文字列と、リスト"),
      [
        ["matcher", t("a word", "単語"), "comit"],
        ["ranker", t("a phrase", "文や商品名"), "mapel sirup"],
      ],
    ],
    [
      t("A list against itself", "リストの中の項目どうし"),
      [["nearDuplicates", t("the same thing twice", "重複の候補"), "Jon / John"]],
    ],
    [
      t("Two texts", "2つの文字列"),
      [
        ["osaDistance", t("typing mistakes", "打ち間違いの数"), "psuh / push"],
        ["jaroWinkler", t("short names", "短い名前"), "Martha / Marhta"],
        ["weightedRatio", t("phrases", "文や商品名"), "syrup, maple"],
        ["hammingDistance", t("codes of one length", "同じ長さの番号"), "1024 / 1204"],
        ["editBlocks", t("what changed", "どこが違うか"), "kitten / sitting"],
      ],
    ],
  ];
  let out = "";
  let y = 84;
  for (const [head, rows_] of groups) {
    out += text(EDGE, y, head, { size: 20, bold: true });
    const stem = EDGE + 8;
    const from = y + 12;
    rows_.forEach(([name, job, example]) => {
      y += 56;
      out += `<path d="M${stem} ${y - 7}H${stem + 18}" class="line-one" stroke-width="3"/>`;
      out += text(stem + 28, y - 13, job) + text(stem + 28, y + 9, example, { size: SIZE.small, ink: "muted" });
      out += `<rect x="${WIDTH - EDGE - 186}" y="${y - 27}" width="186" height="38" rx="8" class="box-onesoft"/>${text(WIDTH - EDGE - 93, y - 2, name, { bold: true, at: "middle" })}`;
    });
    out += line(stem, from, stem, y - 7, { ink: "one", width: 3 });
    y += 58;
  }
  return { title: t("What do you want to compare?", "何と何を比べますか"), height: y - 26, out };
};

guideFigures["limit-strangers"] = (t) => {
  const all = readFileSync("demo/git-commands.txt", "utf8").split("\n").filter(Boolean);
  const bands = [
    [1, 2, 0, t("1 or 2 letters", "1〜2文字")],
    [3, 5, 1, t("3 to 5 letters", "3〜5文字")],
    [6, 99, 2, t("6 letters or more", "6文字以上")],
  ];
  const limits = [0, 1, 2, 3];
  const [left, step, tall] = [EDGE + 10, 112, 76];
  let out = lines(
    EDGE,
    70,
    t(
      ["The share of git commands with another command", "within the limit, by length"],
      ["ほかのコマンドが上限以内にある", "git コマンドの割合（長さごと）"],
    ),
    { size: SIZE.small, ink: "muted", step: 22 },
  );
  limits.forEach((limit, at) => {
    out += text(left + at * step, 128, t(`limit ${limit}`, `上限${limit}`), { size: SIZE.small, ink: "muted" });
  });
  bands.forEach(([low, high, advised, name], row) => {
    const y = 164 + row * 146;
    const words = all.filter(({ length }) => length >= low && length <= high);
    const base = y + 22 + tall;
    out +=
      text(EDGE, y, name, { bold: true }) +
      text(WIDTH - EDGE, y, t(`${words.length} commands`, `${words.length}個`), {
        size: SIZE.small,
        ink: "muted",
        at: "end",
      });
    out += line(EDGE, base, WIDTH - EDGE, base, { ink: "rule", width: 1.5 });
    limits.forEach((limit, at) => {
      const share =
        words.filter((word) => all.some((other) => other !== word && levenshtein(word, other) <= limit)).length /
        words.length;
      const x = left + at * step;
      const start = limit === advised;
      if (start) out += box(x - 8, y + 12, 102, tall + 18, "mark", 8);
      if (share > 0)
        out += `<rect x="${x}" y="${round(base - share * tall)}" width="24" height="${round(share * tall)}" rx="3" class="box-${start ? "one" : "pale"}"/>`;
      out += text(x + 31, base - 6, `${Math.round(share * 100)}%`, { size: 20, bold: start });
    });
  });
  const low = 164 + 3 * 146;
  out +=
    box(EDGE + 1, low - 17, 26, 20, "mark", 5) +
    text(EDGE + 38, low, t("the limit this page starts with", "このページの表の上限"), { size: SIZE.small });
  return {
    title: t("Short words have many neighbours", "短い単語は、ほかの単語とも近い"),
    height: low + 24,
    out,
  };
};

// The best score of the shorter text against a stretch of the longer one. Two of one length are tried both ways.
export function best(a, b) {
  let top = 0;
  for (const [short, long] of [
    [a, b],
    [b, a],
  ]) {
    if (short.length > long.length) continue;
    for (let from = 1 - short.length; from < long.length; from++)
      top = Math.max(top, indelRatio(short, long.slice(Math.max(0, from), from + short.length)));
  }
  return top;
}

function wordSets(a, b) {
  const [one, other] = [new Set(a.split(" ")), new Set(b.split(" "))];
  const both = [...one]
    .filter((word) => other.has(word))
    .sort()
    .join(" ");
  const with_ = (mine, theirs) =>
    [both, ...[...mine].filter((word) => !theirs.has(word)).sort()].filter(Boolean).join(" ");
  const [left, right] = [with_(one, other), with_(other, one)];
  return Math.max(indelRatio(left, right), both === "" ? 0 : Math.max(indelRatio(both, left), indelRatio(both, right)));
}

guideFigures["ratio-words"] = (t) => {
  const [first, turned, longer] = ["maple leafs", "leafs maple", "toronto maple leafs"];
  const rows_ = [
    ["ratio", t("letters in the same order", "順番が同じ文字を数える"), first, turned, indelRatio, [[1, 0]], []],
    [
      "tokenSortRatio",
      t("puts the words in order first", "先に単語を並べ替える"),
      first,
      turned,
      (a, b) => indelRatio(sorted(a), sorted(b)),
      [
        [0, 1],
        [1, 0],
      ],
      [],
    ],
    [
      "partialRatio",
      t("the best stretch of the longer text", "長いほうの、いちばん合う部分"),
      first,
      longer,
      best,
      [
        [0, 1],
        [1, 2],
      ],
      [0],
    ],
    [
      "tokenSetRatio",
      t("the words that both have", "両方にある単語"),
      turned,
      longer,
      wordSets,
      [
        [0, 2],
        [1, 1],
      ],
      [0],
    ],
  ];
  let out = "";
  rows_.forEach(([name, says, a, b, score, joins, left], row) => {
    const y = 84 + row * 164;
    if (row > 0) out += line(EDGE, y - 28, WIDTH - EDGE, y - 28, { ink: "rule", width: 1.5 });
    out += text(EDGE, y, name, { size: 20, bold: true }) + text(EDGE, y + 24, says, { size: SIZE.small, ink: "muted" });
    const top = chips(EDGE, y + 54, a.split(" "), {
      kindOf: (i) => (joins.some(([from]) => from === i) ? "onesoft" : "plain"),
    });
    const low = chips(EDGE, y + 112, b.split(" "), {
      kindOf: (i) => (left.includes(i) ? "ghost" : joins.some(([, to]) => to === i) ? "onesoft" : "plain"),
    });
    for (const [from, to] of joins)
      out += line(top.middles[from], y + 73, low.middles[to], y + 93, { ink: "one", width: 4 });
    out +=
      top.out +
      low.out +
      text(WIDTH - EDGE, y + 95, Math.round(score(a, b) * 100), { size: 36, bold: true, at: "end" });
  });
  return { title: t("What each ratio looks at", "それぞれのスコアは、どこを見るか"), height: 84 + 4 * 164 - 14, out };
};

const PLAIN = { ß: "ss", æ: "ae", œ: "oe", ø: "o", ł: "l", đ: "d", ð: "d", þ: "th", ħ: "h", ŧ: "t", ı: "i" };

const folded = (words) =>
  words
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[ßæœøłđðþħŧı]/g, (letter) => PLAIN[letter]);

guideFigures["fold-steps"] = (t) => {
  const [typed, word] = ["QUEBCE", "Québec"];
  const [a, b] = [folded(typed), folded(word)];
  const [size, step] = [31, 34];
  const [leftX, rightX] = [EDGE + 16, WIDTH - EDGE - 16 - step * 5];
  const edits = osa(a, b);
  const row = (x, y, letters, kindOf) =>
    Array.from(letters, (letter, i) => tile(x + i * step, y, letter, { size, font: 19, kind: kindOf(i) })).join("");
  const differ = (i) => (a[i] === b[i] ? "plain" : "one");
  let out =
    text(EDGE, 78, t("typed", "入力"), { ink: "muted" }) +
    text(rightX - 16, 78, t("in the list", "リストの中"), { ink: "muted" });
  out += row(leftX, 108, typed, () => "plain") + row(rightX, 108, word, () => "plain");
  for (const x of [leftX, rightX])
    out += arrow(x + step * 2.5, 134, x + step * 2.5, 184) + text(x + step * 2.5 + 16, 165, "fold", { bold: true });
  out += row(leftX, 210, a, differ) + row(rightX, 210, b, differ);
  out += lines(WIDTH / 2, 268, t([`With swaps, ${edits} edit apart`], [`swaps を使うと、${edits}文字違い`]), {
    at: "middle",
    bold: true,
  });
  out += arrow(WIDTH / 2, 284, WIDTH / 2, 326);
  const answer = WIDTH / 2 - step * 2.5;
  out +=
    row(answer, 354, word, () => "onesoft") +
    text(WIDTH / 2, 402, t("the result, as written in the list", "結果は、リストに書いたとおり"), { at: "middle" });
  return { title: t("Both sides are folded first", "先に、両方の表記をそろえる"), height: 426, out };
};

guideFigures["group-chain"] = (t) => {
  const names = ["Jon Smith", "John Smith", "Johan Smith"];
  const limit = 1;
  const spots = [
    [92, 150],
    [240, 150],
    [388, 150],
  ];
  const [near, also, far] = [
    levenshtein(names[0], names[1]),
    levenshtein(names[1], names[2]),
    levenshtein(names[0], names[2]),
  ];
  if (near > limit || also > limit || far <= limit) throw new Error("the chain does not stretch past the limit");
  const number = (x, y, n, kind) =>
    `<circle cx="${x}" cy="${y}" r="17" class="${kind} ring-surface"/>${text(x, y + 6.5, n, { bold: true, ink: kind === "two" ? "ontwo" : "on", at: "middle" })}`;
  let out = text(EDGE, 74, t(`limit ${limit}`, `上限は${limit}`), { ink: "muted" });
  out += `<path d="M${spots[0][0]} 176C${spots[0][0]} 262 ${spots[2][0]} 262 ${spots[2][0]} 176" class="line-two" stroke-width="4" stroke-dasharray="3 9"/>`;
  out += line(...spots[0], ...spots[2], { ink: "one", width: 5 });
  names.forEach((name, i) => {
    const [x, y] = spots[i];
    out += `<rect x="${x - 52}" y="${y - 29}" width="104" height="58" rx="9" class="surface"/><rect x="${x - 52}" y="${y - 29}" width="104" height="58" rx="9" class="box-onesoft"/>${lines(x, y - 4, name.split(" "), { at: "middle", bold: true, step: 22 })}`;
  });
  out +=
    number(166, 112, near, "one") +
    number(314, 112, also, "one") +
    line(166, 129, 166, 150, { ink: "one" }) +
    line(314, 129, 314, 150, { ink: "one" }) +
    number(240, 240, far, "two");
  out += lines(
    EDGE,
    298,
    t(
      ["Each is close to the next, so all three are one group.", "The ends are further apart than the limit."],
      ["となりどうしは近いので、3つで1つのグループになる。", "でも、両端は上限より離れている"],
    ),
    { size: SIZE.small, step: 25 },
  );
  return { title: t("A group can stretch past the limit", "グループは、上限より広がることがある"), height: 344, out };
};

// When `matcher` makes pieces for more than two edits, and for how many at most: as in src/match.ts.
const [ENOUGH, DEEPEST] = ["ENOUGH", "DEEPEST"].map((name) => {
  const found = new RegExp(`const ${name} = (\\d+);`).exec(readFileSync("src/match.ts", "utf8"));
  if (!found) throw new Error(`src/match.ts has no ${name}`);
  return Number(found[1]);
});

guideFigures["lookup-path"] = (t) => {
  const steps = [
    [t("Is it in the list as typed?", "入力した単語が、そのままある？"), t("one table lookup", "表を1回引くだけ")],
    [
      t("Is a word within 1 edit?", "1文字違いの単語がある？"),
      t("only words that share 1 of 2 pieces", "2つの断片の1つが同じ単語だけ"),
    ],
    [
      t("Is a word within 2 edits?", "2文字違いの単語がある？"),
      t("only words that share 1 of 3 pieces", "3つの断片の1つが同じ単語だけ"),
    ],
    [
      t(`Is a word within 3 to ${DEEPEST} edits?`, `3〜${DEEPEST}文字違いの単語がある？`),
      t("if the index already covers it", "索引がそこまで広がっていれば"),
    ],
    [t("Which is the closest?", "いちばん近いのは？"), t("every word of a fitting length", "長さの合う単語をすべて")],
  ];
  const [x, width, high, step] = [EDGE, 316, 70, 110];
  const answerX = WIDTH - EDGE - 40;
  const at = (row) => 66 + row * step;
  const [later, final] = [steps.length - 2, steps.length - 1];
  const tall = at(final) + high - at(0);
  let out = `<rect x="${answerX - 40}" y="${at(0)}" width="80" height="${tall}" rx="10" class="box-one"/>${text(answerX, at(0) + tall / 2 + 6, t("result", "結果"), { size: 20, bold: true, ink: "on", at: "middle" })}`;
  steps.forEach(([ask, says], row) => {
    const y = at(row);
    out +=
      row === later
        ? `<rect x="${x}" y="${y}" width="${width}" height="${high}" rx="10" class="box-onesoft" stroke-dasharray="7 6"/>`
        : box(x, y, width, high, row === final ? "twosoft" : "onesoft");
    out += text(x + 14, y + 29, ask, { bold: true }) + text(x + 14, y + 53, says, { size: SIZE.small });
    out += arrow(x + width + 2, y + high / 2, answerX - 43, y + high / 2, {
      ink: row === final ? "two" : "one",
      width: 4,
      head: 12,
    });
    if (row === final) return;
    out +=
      text(x + width + 21, y + high / 2 - 12, t("yes", "ある"), { size: SIZE.small, at: "middle" }) +
      arrow(x + 40, y + high + 3, x + 40, y + step - 3);
    out += text(
      x + 56,
      y + high + 26,
      row === later ? t("no, or not in the index yet", "ない、または索引がまだ広がっていない") : t("no", "ない"),
      { size: SIZE.small },
    );
  });
  const low = at(final) + high + 34;
  out += lines(
    EDGE,
    low,
    t(
      [`Dashed: added after ${ENOUGH} lookups that need it.`, "A limit of 1 or 2 never gets that far."],
      [`点線：必要な検索が${ENOUGH}回あると、索引を広げる。`, "上限が1か2なら、そこまで進まない。"],
    ),
    { size: SIZE.small, step: 24 },
  );
  return { title: t("A lookup stops as soon as it can", "見つかったら、そこで終わる"), height: low + 44, out };
};

guideFigures["letter-units"] = (t) => {
  const accent = "\u0301";
  const rows_ = [
    ["café", `cafe${accent}`, t("é as one letter, or as e and an accent", "é が1文字のときと、e とアクセントのとき")],
    ["👍", "👎", t("an emoji is two units", "絵文字は2文字と数える")],
  ];
  let out = "";
  rows_.forEach(([a, b, says], row) => {
    const y = 82 + row * 216;
    if (row > 0) out += line(EDGE, y - 28, WIDTH - EDGE, y - 28, { ink: "rule", width: 1.5 });
    out += text(EDGE, y, says, { bold: true, size: t(SIZE.body, 17) });
    [a, b].forEach((word, line_) => {
      const middle = y + 46 + line_ * 60;
      const other = line_ === 0 ? b : a;
      const units = word.split("");
      out += text(EDGE + 32, middle + 8, word, { size: 24, at: "middle" });
      units.forEach((unit, i) => {
        const same = other[i] === unit;
        const shown = unit === accent ? "´" : unit >= "\ud800" ? unit.charCodeAt(0).toString(16).toUpperCase() : unit;
        const width = row === 0 ? 46 : 74;
        const x = EDGE + 84 + i * (width + 6);
        out += `<rect x="${x}" y="${middle - 23}" width="${width}" height="46" rx="7" class="box-${same ? "plain" : "one"}"/>${text(x + width / 2, middle + 7, shown, { size: row === 0 ? 24 : 20, bold: !same, ink: same ? "ink" : "on", at: "middle" })}`;
      });
      out += text(WIDTH - EDGE, middle + 7, t(`length ${word.length}`, `長さ ${word.length}`), { at: "end" });
    });
    out += text(EDGE + 84, y + 164, t(`distance ${levenshtein(a, b)}`, `距離は${levenshtein(a, b)}`), { bold: true });
  });
  return { title: t("What looks the same may not be", "見た目が同じでも、中身は違う"), height: 492, out };
};

// The stretches that together cover both texts: what stays, and what each kind of edit changes.
function blocksOf(from, to) {
  const path = pathOf(from, to, table(from, to));
  const blocks = [];
  for (let at = 1; at < path.length; at++) {
    const [[i, j], [k, l]] = [path[at - 1], path[at]];
    const kind = k === i ? "insert" : l === j ? "delete" : from[i] === to[j] ? "equal" : "replace";
    const last = blocks.at(-1);
    if (last?.kind === kind) [last.fromEnd, last.toEnd] = [k, l];
    else blocks.push({ kind, fromStart: i, fromEnd: k, toStart: j, toEnd: l });
  }
  return blocks;
}

guideFigures["edit-blocks"] = (t) => {
  const [from, to] = ["Winnepeg MB", "Winnipeg"];
  const [x, step, size] = [EDGE + 18, 40.4, 36];
  let column = 0;
  let out = text(EDGE, 78, "from", { ink: "muted" }) + text(EDGE, 239, "to", { ink: "muted" });
  for (const { kind, fromStart, fromEnd, toStart, toEnd } of blocksOf(from, to)) {
    const width = Math.max(fromEnd - fromStart, toEnd - toStart);
    const [left, right] = [x + column * step - size / 2, x + (column + width - 1) * step + size / 2];
    const colour = kind === "equal" ? "plain" : kind === "delete" ? "two" : "one";
    for (let i = 0; i < width; i++) {
      const [above, below] = [
        fromStart + i < fromEnd ? from[fromStart + i] : undefined,
        toStart + i < toEnd ? to[toStart + i] : undefined,
      ];
      const place = x + (column + i) * step;
      out +=
        tile(place, 108, (above ?? "").trim(), { size, font: 20, kind: above === undefined ? "ghost" : colour }) +
        tile(place, 198, (below ?? "").trim(), { size, font: 20, kind: below === undefined ? "ghost" : colour });
    }
    out += `<rect x="${round(left)}" y="138" width="${round(right - left)}" height="6" rx="3" class="${kind === "equal" ? "rule" : colour}"/>${text((left + right) / 2, 166, kind, { size: SIZE.small, bold: kind !== "equal", at: "middle" })}`;
    out += text((left + right) / 2, 239, `${fromStart}–${fromEnd}`, { size: SIZE.small, ink: "muted", at: "middle" });
    column += width;
  }
  out += lines(
    EDGE,
    280,
    t(
      ["The numbers are positions in from, counted from 0.", "4–5 starts at 4 and stops before 5."],
      ["数字は、from での位置（0から数える）。", "4–5 は、4から5の手前まで"],
    ),
    { size: SIZE.small, ink: "muted", step: 24 },
  );
  return { title: t("Every block says what happened to it", "どこが、どう変わったか"), height: 324, out };
};

guideFigures["alignment-costs"] = (t) => {
  const [short, long] = ["maple", "a maple leaf"];
  const from = long.indexOf(short);
  const gaps = [from, long.length - from - short.length];
  const [first, rest] = [1, 0.5];
  const steps = (left) => gaps.map((gap) => (left ? 0 : gap));
  const ways = [
    ["smithWaterman", t("nothing", "引かない"), steps(true)],
    ["needlemanWunsch", t("1 for each letter", "1文字につき1"), steps(false)],
    [
      "gotoh",
      t(`${first} for the first, then ${rest}`, `最初は${first}、次から${rest}`),
      gaps.map((gap) => first + rest * (gap - 1)),
    ],
  ];
  const [x, step, size] = [EDGE + 17, 36.9, 33];
  let out = "";
  Array.from(long).forEach((letter, i) => {
    const inside = i >= from && i < from + short.length;
    out +=
      tile(x + i * step, 86, inside ? short[i - from] : "", { size, font: 19, kind: inside ? "one" : "ghost" }) +
      tile(x + i * step, 126, letter.trim(), { size, font: 19, kind: inside ? "one" : "plain" });
  });
  out += text(
    EDGE,
    176,
    t(`${short.length} letters match: +${short.length}`, `一致は${short.length}文字：+${short.length}`),
    { bold: true },
  );
  out += text(EDGE, 212, t("The letters left over cost:", "余った文字の分は、引く："), { ink: "muted" });
  ways.forEach(([name, cost, off], row) => {
    const y = 250 + row * 62;
    const score = short.length - off[0] - off[1];
    out +=
      line(EDGE, y - 24, WIDTH - EDGE, y - 24, { ink: "rule", width: 1.5 }) +
      text(EDGE, y, name, { bold: true }) +
      text(EDGE, y + 22, cost, { size: SIZE.small, ink: "muted" });
    out +=
      text(WIDTH - EDGE - 76, y + 13, `${short.length}${off.map((n) => ` − ${n}`).join("")} =`, { at: "end" }) +
      text(WIDTH - EDGE, y + 14, String(score).replace("-", "−"), { size: 27, bold: true, at: "end" });
  });
  return { title: t("What does the rest of the text cost?", "余った文字で、何点引くか"), height: 424, out };
};

guideFigures["shared-pairs"] = (t) => {
  const [a, b] = ["Banff", "Banff Park"];
  const pairsOf = (words) => Array.from({ length: words.length - 1 }, (_, i) => words.slice(i, i + 2));
  const [mine, theirs] = [pairsOf(a), pairsOf(b)];
  if (new Set(theirs).size !== theirs.length || mine.some((pair) => !theirs.includes(pair)))
    throw new Error("the pairs of the shorter text are not all in the longer one, once each");
  const both = mine.length;
  const show = (pairs, y) =>
    pairs
      .map((pair, i) => {
        const cx = EDGE + 22 + i * 49.4;
        return `<rect x="${round(cx - 22)}" y="${y - 17}" width="44" height="34" rx="7" class="box-${i < both ? "one" : "plain"}"/>${text(cx, y + 6, pair.replace(" ", "␣"), { bold: i < both, ink: i < both ? "on" : "ink", at: "middle" })}`;
      })
      .join("");
  let out =
    text(EDGE, 76, t(`${a}: ${mine.length} pairs of letters`, `${a}：2文字の組が${mine.length}つ`)) +
    show(mine, 104) +
    text(EDGE, 150, t(`${b}: ${theirs.length}`, `${b}：${theirs.length}`)) +
    show(theirs, 178);
  out += text(EDGE, 232, t(`Both have ${both}. Divide that by …`, `両方にあるのは${both}つ。それを次の数で割る`), {
    bold: true,
  });
  const ways = [
    ["overlap", t("the shorter one", "短いほうの数"), Math.min(mine.length, theirs.length)],
    ["cosine", t("the root of 4 × 9", "4 × 9 の平方根"), Math.sqrt(mine.length * theirs.length)],
    ["dice", t("the mean of the two", "2つの平均"), (mine.length + theirs.length) / 2],
    ["jaccard", t("all that either has", "どちらかにある数"), mine.length + theirs.length - both],
  ];
  const unit = 36;
  ways.forEach(([name, says, by], row) => {
    const y = 268 + row * 64;
    out +=
      text(EDGE, y, name, { bold: true }) +
      text(EDGE + 84, y, `${says}: ${by}`.replace(": ", t(": ", "：")), { size: SIZE.small, ink: "muted" });
    out += `<rect x="${EDGE}" y="${y + 11}" width="${by * unit}" height="20" rx="4" class="box-off"/><rect x="${EDGE}" y="${y + 11}" width="${both * unit}" height="20" rx="4" class="box-one"/>${text(WIDTH - EDGE, y + 29, (both / by).toFixed(2), { size: 24, bold: true, at: "end" })}`;
  });
  return { title: t("Four ways to share the same pairs", "共通する組の割合、4つの出し方"), height: 528, out };
};
