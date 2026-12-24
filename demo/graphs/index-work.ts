// Every word of a list as a dot, with those that one lookup looks at and those that it compares.
import { figure } from "../../compare/figures.mjs";
import { field } from "../../compare/places.mjs";
import { choices, fitted, legend, svg } from "./parts.js";
import type { Work } from "./types.js";
import type { Drawing, View } from "./view.js";
import { say } from "./words.js";

const number = (value: number) => value.toLocaleString("en");

function draw(view: Work["views"][number], width: number) {
  const { rows, looked, compared, cell, dot, ring, height } = field(view, width, Math.min(420, width * 0.9));
  const every = view.compared === view.size;
  const picture = svg("svg", { width, height, viewBox: `0 0 ${width} ${height}`, "aria-hidden": "true" });
  picture.append(
    svg("path", {
      d: rows,
      class: every ? "lg-dots lg-every" : "lg-dots",
      "stroke-width": 2 * dot * (every ? 1 : 0.7),
      "stroke-dasharray": `0 ${cell}`,
    }),
  );
  if (!every)
    picture.append(
      svg("path", { d: looked, class: "lg-looked", "stroke-width": Math.min(1.8, ring * 0.6) }),
      svg("path", { d: compared, class: "lg-compared" }),
    );
  return picture;
}

export function indexWork({ views, rows }: Work, { state, change }: View): Drawing {
  const view = views[state.group];
  const { size, looked, compared } = view;
  return {
    finding: view.finding,
    above: [
      choices(
        say("list"),
        views.map(({ name }, value) => ({ value, label: name })),
        state.group,
        (group) => change({ group }),
      ),
    ],
    beside: [],
    graph: () => [
      legend([
        ...(looked < size ? [{ kind: "other" as const, words: say("skipped") }] : []),
        ...(compared < size
          ? [{ kind: "ours" as const, hollow: true, words: say("looked", { n: number(looked) }) }]
          : []),
        { kind: "ours", words: say(compared < size ? "compared" : "everyWord", { n: number(compared) }) },
      ]),
      fitted((width) => draw(view, width)),
    ],
    notes: view.notes,
    table: () => ({
      heads: [say("query"), say("limit"), say("words"), say("checked"), say("full"), say("share")],
      rows: rows.map(({ label, limit, ...one }, at) => ({
        lit: at === view.at,
        cells: [
          { words: label, value: label },
          { words: limit === null ? say("unlimited") : String(limit), value: limit ?? undefined },
          { words: number(one.size), value: one.size },
          { words: figure(one.looked), value: one.looked },
          { words: figure(one.compared), value: one.compared },
          { words: `${figure((one.compared / one.size) * 100)}%`, value: one.compared / one.size },
        ],
      })),
    }),
  };
}
