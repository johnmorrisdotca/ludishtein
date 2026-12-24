// What it does: the small examples, calculated here as the page is read.
import {
  closest,
  damerauDistance,
  distance,
  editBlocks,
  fold,
  indelDistance,
  jaro,
  jaroWinkler,
  nearDuplicates,
  ratio,
  tokenSortRatio,
} from "../src/index.js";
import { $, element, language, number } from "./dom.js";
import { editsSaid, say, type Word } from "./page-words.js";

// ---- What it does ----

export function drawCards() {
  const note = (edits: number) => {
    const small = element("small", editsSaid(edits));
    small.lang = language();
    return small;
  };
  const names = ["Jon Smith", "Mary Jones", "John Smith"];
  const [pair] = nearDuplicates(names, 1);
  $("card-twice").replaceChildren(
    ...names.map((name, at) => {
      const row = element("li", element("span", name));
      if (pair && (at === pair.first || at === pair.second)) {
        row.dataset.twice = "";
        row.append(note(pair.distance));
      }
      return row;
    }),
  );

  const [first, second] = ["Toronto Maple Leafs", "Maple Leafs Toronto"] as const;
  const phrases = element("p", element("span", first), element("span", second));
  phrases.lang = "en";
  $("card-score").replaceChildren(phrases, element("b", number(Math.round(tokenSortRatio(first, second)))));

  const [from, to] = ["Color: grey", "Colour: gray"] as const;
  $("card-diff").replaceChildren(
    ...editBlocks(from, to).flatMap(({ kind, fromStart, fromEnd, toStart, toEnd }): (string | HTMLElement)[] => {
      if (kind === "equal") return [from.slice(fromStart, fromEnd)];
      const parts: HTMLElement[] = [];
      if (kind !== "insert") parts.push(element("del", from.slice(fromStart, fromEnd)));
      if (kind !== "delete") parts.push(element("ins", to.slice(toStart, toEnd)));
      return parts;
    }),
  );

  const measures: [Word, number, number][] = [
    ["levenshtein", distance("kitten", "sitting"), 0],
    ["damerau", damerauDistance("kitten", "sitting"), 0],
    ["indel", indelDistance("kitten", "sitting"), 0],
    ["jaro", jaro("kitten", "sitting"), 3],
    ["jaroWinkler", jaroWinkler("kitten", "sitting"), 3],
    ["ratio", ratio("kitten", "sitting"), 0],
  ];
  $("card-measures").replaceChildren(
    ...measures.map(([name, value, digits]) =>
      element("div", element("dt", say(name)), element("dd", number(value, digits))),
    ),
  );

  for (const [id, query, words] of [
    ["card-fold", "QUEBCE", ["Montréal", "Québec"]],
    ["card-japanese", "こんにちわ", ["こんにちは", "こんばんは"]],
  ] as const) {
    const found = closest(query, words, 1, { swaps: true, normalize: fold });
    $(id).replaceChildren(element("span", query), " → ", element("b", found?.word ?? ""), note(found?.distance ?? 0));
  }
}
