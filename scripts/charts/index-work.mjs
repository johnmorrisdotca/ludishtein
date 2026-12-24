// What the index does: every word of a list as a dot, with those that one lookup looks at and those that it compares.
import { capital, listName, matching, within } from "../../compare/labels.mjs";
import { field } from "../../compare/places.mjs";
import { dateIn } from "../../compare/results.mjs";
import { frame } from "./marks.mjs";
import { EDGE, INSIDE, thousands } from "./style.mjs";

const HEIGHT = 300;

/** The words of a list and how many of them one lookup needs. A word that is looked at twice counts once here. */
const counted = ({ size, looked, compared }) => ({
  size,
  looked: Math.min(size, Math.round(looked)),
  compared: Math.min(size, Math.round(compared)),
});
function found(one, t) {
  const { size, looked, compared } = counted(one);
  const [words, word] = one.list === "order numbers" ? ["order numbers", "件"] : ["words", "語"];
  const all = thousands(size);
  if (compared === size)
    return t(
      `All ${all} ${words} are looked at and compared`,
      `${word === "件" ? "注文番号" : ""}${all}${word}を、すべて調べて比べる`,
    );
  return t(
    `Of ${all} ${words}, ${thousands(looked)} ${looked === 1 ? "is" : "are"} looked at and ${thousands(compared)} compared`,
    `${word === "件" ? "注文番号" : ""}${all}${word}のうち、調べるのは${thousands(looked)}${word}、比べるのは${thousands(compared)}${word}`,
  );
}
/** Which list it is, and what is typed. */
function noteOf({ list, size, looked, kind, limit }, t) {
  const name = list ? listName(list, t) : t("made-up words", "架空の単語");
  const parts = [
    t(`${thousands(size)} ${name}`, `${name}${thousands(size)}${list === "order numbers" ? "件" : "語"}`),
    ...(kind ? [matching(kind, t)] : []),
    within(limit, t),
  ];
  const scan = t(
    " When the index finds nothing, every word of a close enough length is looked at.",
    "索引で何も見つからないときは、長さの近い単語をすべて調べる。",
  );
  const twice = t(
    " Some are looked at twice, and the numbers count both times.",
    "2回調べる単語もあり、その分は2回として数える。",
  );
  return `${parts.join(t(", ", "、"))}${t(".", "。")}${kind === "far" && !limit ? scan : ""}${looked > size ? twice : ""}`;
}

/** What of the marks is real. */
function captionOf(one, t) {
  if (one.compared === one.size) return [];
  const real = t(
    "Only their number is real: the average for one lookup.",
    "意味があるのは数だけで、検索1回あたりの平均。",
  );
  return [
    field(one, INSIDE, HEIGHT).larger
      ? t(
          `The green marks are drawn larger, so that you can see them, and their places are random. ${real}`,
          `緑の印は、見やすいように大きくしてあり、位置はランダム。${real}`,
        )
      : t(`The places of the green marks are random. ${real}`, `緑の印の位置はランダム。${real}`),
  ];
}

function indexWork(results, t) {
  const { work, date } = results.facts ?? {};
  if (!work) return undefined;
  const one = (about, more) =>
    work.find((each) => each.about === about && Object.entries(more).every(([key, value]) => each[key] === value));
  const views = [
    [t("English words", "英単語"), one("list", { list: "english", limit: 2 })],
    [t("A longer list", "長いリスト"), work.findLast(({ about, limit }) => about === "size" && limit === 2)],
    [t("Order numbers", "注文番号"), one("unlucky", { list: "order numbers", kind: "near", limit: undefined })],
    [t("Nothing close", "近い単語なし"), one("unlucky", { list: "English words", kind: "far", limit: undefined })],
    [t("The worst case", "最悪の場合"), work.toSorted((a, b) => b.share - a.share)[0]],
  ].map(([name, row]) => ({
    name,
    at: work.indexOf(row),
    ...counted(row),
    finding: found(row, t),
    notes: [...captionOf(counted(row), t), noteOf(row, t)],
  }));
  const [shown, worst] = [views[0], views.at(-1)];
  const { kind, limit } = work[worst.at];
  const how = [...(kind ? [matching(kind, t)] : []), within(limit, t)].join(t(", ", "、"));
  const about = [
    t(
      "Each dot is a word of the list. The index picks out the words that could be close. Their characters are looked at first, and the words that could still be close are compared with the query.",
      "点一つが、リストの単語一つ。索引が、近い可能性のある単語を選び出す。選んだ単語はまず文字を調べ、まだ可能性があるものだけを入力と比べる。",
    ),
  ];
  const drawn = field(shown, INSIDE, HEIGHT);
  return frame(results, t, {
    title: `${t("What the index skips:", "索引のおかげで調べずに済む単語：")}\n${shown.finding}`,
    about,
    says: [...about, shown.notes.at(-1)],
    figures: { work, views },
    legend: [
      [`<circle r="3" class="other"/>`, t("Skipped", "調べない")],
      [
        `<circle r="5" class="ring-one" stroke-width="2"/>`,
        t(`Looked at: ${thousands(shown.looked)}`, `調べる：${thousands(shown.looked)}語`),
      ],
      [
        `<circle r="7" class="one"/>`,
        t(`Of those, compared: ${thousands(shown.compared)}`, `そのうち比べる：${thousands(shown.compared)}語`),
      ],
    ],
    body: (top) => ({
      out: `<g transform="translate(${EDGE} ${top})"><path d="${drawn.rows}" class="line-other" stroke-width="${(2 * drawn.dot * 0.7).toFixed(2)}" stroke-linecap="round" stroke-dasharray="0 ${drawn.cell.toFixed(4)}" opacity=".6"/><path d="${drawn.looked}" class="ring-one" stroke-width="2"/><path d="${drawn.compared}" class="one halo"/></g>`,
      next: top + drawn.height + 6,
    }),
    notes: [
      ...captionOf(shown, t),
      `${worst.name}${t(": ", "：")}${worst.finding.replace(/^A/, "a")}${t(` (${how}).`, `（${how}）。`)}`,
    ],
    source: t(
      `Counted in the running code on ${dateIn(date, t)}.`,
      `${dateIn(date, t)}に、実際にコードを動かして数えた。`,
    ),
    desc: [capital(shown.finding)],
  });
}
export const indexCharts = { "index-work": indexWork };
