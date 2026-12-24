// The Duplicates tab.
import { nearDuplicates } from "../src/index.js";
import { $, element, number } from "./dom.js";
import { editsSaid, say } from "./page-words.js";

// ---- Duplicates ----

const entries = $<HTMLTextAreaElement>("entries");
const SHOWN = 50;
let limit = 2;

export function duplicates() {
  const kept = entries.value
    .split("\n")
    .map((text, at) => ({ text: text.trim(), line: at + 1 }))
    .filter(({ text }) => text !== "");
  const pairs = nearDuplicates(
    kept.map(({ text }) => text),
    limit,
  );
  $("found").textContent =
    pairs.length === 0
      ? say("noPairs")
      : pairs.length === 1
        ? say("onePair")
        : say("manyPairs", { n: number(pairs.length) });
  const rows = pairs.slice(0, SHOWN).map(({ first, second, distance }) => {
    const a = kept[first] as (typeof kept)[number];
    const b = kept[second] as (typeof kept)[number];
    return element(
      "li",
      element("b", say("pair", { first: a.text, second: b.text })),
      element("span", `${editsSaid(distance)} · ${say("lines", { a: a.line, b: b.line })}`),
    );
  });
  if (pairs.length > SHOWN) rows.push(element("li", say("more", { n: number(pairs.length - SHOWN) })));
  $("pairs").replaceChildren(...rows);
}

entries.addEventListener("input", duplicates);
for (const button of $("limits").querySelectorAll("button")) {
  button.addEventListener("click", () => {
    limit = Number(button.dataset.limit);
    for (const one of $("limits").querySelectorAll("button")) one.setAttribute("aria-pressed", String(one === button));
    duplicates();
  });
}
