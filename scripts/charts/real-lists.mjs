// The closest word in lists of real words and names.
import { capital, listName, within } from "../../compare/labels.mjs";
import { stripsOf } from "./strips.mjs";
import { thousands } from "./style.mjs";

export const realCharts = {};
export const typedWords = (t) =>
  t("Each query has one or two typos and is used once.", "入力には1〜2か所の間違いがあり、同じ入力は二度使わない。");

realCharts["real-lists"] = stripsOf("real-lists", {
  pick: ({ limit }) => limit === 2,
  label: ({ list: name, size }, t) => [listName(name, t), thousands(size)],
  says: (t) => [t(`One lookup within 2 edits. ${typedWords(t)}`, `2文字違いまでの範囲で1語を探す。${typedWords(t)}`)],
});

const JAPANESE = ["readings", "written", "names-kanji", "cities-japanese"];
realCharts.japanese = stripsOf("real-lists", {
  title: (t) => t("The closest word in Japanese lists", "日本語のリストから、いちばん近い単語"),
  pick: ({ list: name }) => JAPANESE.includes(name),
  group: ({ list: name, size }, t) => listName(name, t) + t(` (${thousands(size)})`, `（${thousands(size)}語）`),
  label: ({ limit }, t) => capital(within(limit, t)),
  says: (t) => [
    t(
      "The typos are those of Japanese input: a missing voiced mark, a small letter for a large one, a っ or ー too many or too few.",
      "間違いは日本語入力でよくあるもの：濁点の抜け、大きい文字と小さい文字の間違い、「っ」や「ー」の過不足。",
    ),
  ],
});
