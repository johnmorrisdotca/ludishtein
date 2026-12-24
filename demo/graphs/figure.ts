// One graph with its choices: what is shown, how, and which package is highlighted.
import { element } from "../dom.js";
import { cores } from "./cores.js";
import { cost } from "./cost.js";
import { everyTest } from "./every-test.js";
import { grid } from "./grid.js";
import { indexWork } from "./index-work.js";
import { choices, tipIn } from "./parts.js";
import { rows } from "./rows.js";
import { numbers } from "./table.js";
import { tests } from "./tests.js";
import type { Data, Grid, Rows } from "./types.js";
import type { Drawing, State, View } from "./view.js";
import { capital, say, sentences } from "./words.js";

/** What is shown first: the group that the picture shows. */
const start = (data: Data): State => ({
  group: ("first" in data && data.first) || 0,
  view: "graph",
  linear: false,
  follow: (data.kind === "tests" && data.follow) || "",
});
const paragraph = (name: string, words: string) => {
  const made = element("p", words);
  made.className = name;
  return made;
};
const rowsOrGrid = (data: Rows | Grid, view: View): Drawing => ({
  finding: data.finding,
  above: [],
  beside: [],
  graph: () => [data.kind === "rows" ? rows(data) : grid(data, view)],
  notes:
    data.kind === "rows"
      ? [sentences([`${capital(data.unit)}${say("stop")}`, data.log && view.state.view === "graph" && say("tenfold")])]
      : [],
});
function draw(data: Data, view: View): Drawing {
  if (data.kind === "tests") return tests(data, view);
  if (data.kind === "every") return everyTest(data, view);
  if (data.kind === "cores") return cores(data, view);
  if (data.kind === "cost") return cost(data, view);
  if (data.kind === "work") return indexWork(data, view);
  return rowsOrGrid(data, view);
}

export function graph(data: Data, name: string) {
  let state = start(data);
  const figure = element("figure");
  figure.className = "lg";
  figure.dataset.graph = name;
  const finding = paragraph("lg-finding", "");
  finding.setAttribute("aria-live", "polite");
  const [controls, body, notes] = [element("div"), element("div"), element("div")];
  controls.className = "lg-controls";
  notes.className = "lg-notes";
  const tip = tipIn(figure);
  figure.append(
    element("figcaption", data.title),
    finding,
    ...(data.about.length ? [paragraph("lg-about", sentences(data.about))] : []),
    controls,
    body,
    notes,
  );

  const show = () => {
    tip.hide();
    const view: View = { state, tip, change };
    const drawing = draw(data, view);
    const views = choices(
      say("view"),
      [
        { value: "graph" as const, label: say("graph") },
        { value: "numbers" as const, label: say("numbers") },
      ],
      state.view,
      (to) => change({ view: to }),
    );
    finding.textContent = drawing.finding;
    controls.replaceChildren(...drawing.above, element("div", views, ...drawing.beside));
    body.replaceChildren(...(state.view === "numbers" ? [numbers(data, name, drawing, view)] : drawing.graph()));
    const source = sentences([data.provisional && say("provisional"), data.source]);
    notes.replaceChildren(...[...drawing.notes, ...(data.notes ?? []), source].map((words) => paragraph("", words)));
  };
  const change: View["change"] = (to) => {
    const focused = figure.contains(document.activeElement) ? document.activeElement : null;
    const opened = data.kind === "tests" && state.test !== undefined ? data.tests[state.test].label : undefined;
    const { scrollLeft = 0, scrollTop = 0 } = body.querySelector(".lg-table") ?? {};
    // The numbers of another test have other columns.
    state = { ...state, ...("test" in to ? { sort: undefined } : {}), ...to };
    show();
    if ("follow" in to) body.querySelector(".lg-table")?.scrollTo(scrollLeft, scrollTop);
    if (!focused) return;
    // The button that was pressed is made again, and the focus goes to the new one. Where it is gone, a test was opened, and the
    // focus goes to the way back, or that way was taken, and it goes to the test that was open.
    const named = (words?: string | null) =>
      [...figure.querySelectorAll<HTMLElement>("button, select")].find((one) => one.textContent === words);
    const next = named(focused.textContent) ?? named(opened) ?? controls.querySelector<HTMLElement>(".fam-button");
    next?.focus({ preventScroll: true });
  };
  show();
  return figure;
}
