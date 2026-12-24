// The graph of what the index skips: every count of facts.json, and the ones that the graph shows.
import { queryName } from "../../compare/labels.mjs";
import { heading, short } from "./tests.mjs";

export function indexWork({ words, figures: { work, views } }, t) {
  return {
    kind: "work",
    ...heading({ ...words, title: words.title.slice(0, 1) }),
    views,
    rows: work.map((one) => ({
      label: queryName(one, t),
      limit: one.limit ?? null,
      size: one.size,
      looked: short(one.looked),
      compared: short(one.compared),
    })),
  };
}
