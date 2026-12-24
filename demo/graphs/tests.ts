// The graph of a benchmark: the tests of a group together, or one of them with every package.
import { element } from "../dom.js";
import { bars, canChoose } from "./bars.js";
import { lines } from "./lines.js";
import { type Choice, choices, legendOf, picker } from "./parts.js";
import { strips } from "./strips.js";
import type { Tests } from "./types.js";
import type { Drawing, View } from "./view.js";
import { capital, say, sentences } from "./words.js";

export function tests(data: Tests, view: View): Drawing {
  const { state, change } = view;
  const all = data.tests.flatMap(({ group }, test) => (group === state.group ? [test] : []));
  const single = all.length === 1 ? all[0] : state.test;
  const shown = single === undefined ? all : [single];
  const packages = data.packages.filter(({ values }) => shown.some((test) => values[test] !== null));
  const differ = packages.some(({ wrong }) => wrong?.some((test) => shown.includes(test)));
  const isGraph = state.view === "graph";
  const isWide = isGraph && single !== undefined && canChoose(data, single);
  return {
    finding: (single === undefined ? data.groups[state.group] : data.tests[single]).finding,
    above: [...groupRow(data, view), ...testRow(data, all, view)],
    beside: [
      ...(data.packages.length > 3 ? [follower(data, view)] : []),
      ...(isWide
        ? [
            choices(
              say("scale"),
              [
                { value: false, label: say("log") },
                { value: true, label: say("linear") },
              ],
              state.linear,
              (linear) => change({ linear }),
            ),
          ]
        : []),
    ],
    graph: () => [
      legendOf(packages, differ),
      single !== undefined ? bars(data, single, view) : data.across ? lines(data, all, view) : strips(data, all, view),
    ],
    notes: [
      sentences([
        `${capital(data.unit)}${say("stop")}`,
        say(data.higher ? "more" : "less"),
        isGraph && (single === undefined || (isWide && !state.linear)) && say("tenfold"),
      ]),
      // The other graphs have it in their legend, and no star.
      ...(differ && (single !== undefined || !isGraph) ? [say("wrong")] : []),
      ...couldNot(data, shown),
    ],
    shown,
  };
}

const groupRow = ({ groups }: Tests, { state, change }: View) =>
  groups.length > 1
    ? [
        choices(
          say("group"),
          groups.map(({ name }, value) => ({ value, label: name })),
          state.group,
          (group) => change({ group, test: undefined }),
        ),
      ]
    : [];

/** The tests of the chosen group: buttons where they differ in a number, and otherwise the way back and to the next one. */
function testRow(data: Tests, all: number[], { state, change }: View) {
  if (all.length < 2) return [];
  const { across } = data;
  if (across) {
    const each: Choice<number | undefined>[] = all.map((test) => {
      const { x = 0, at } = data.tests[test];
      return { value: test, label: (!across.log && at) || x.toLocaleString("en"), title: at };
    });
    const label = element("span", capital(across.label));
    label.className = "lg-label";
    const buttons = choices(
      across.label,
      [{ value: undefined, label: say("all", { n: all.length }) }, ...each],
      state.test,
      (test) => change({ test }),
    );
    return [element("div", label, buttons)];
  }
  if (state.test === undefined) return [];
  const at = all.indexOf(state.test);
  const button = (words: string, test: number | undefined, name: string) => {
    const made = element("button", words);
    made.type = "button";
    made.className = "fam-button";
    made.setAttribute("aria-label", name);
    made.title = name;
    made.addEventListener("click", () => change({ test }));
    return made;
  };
  const back = say("back", { n: all.length });
  return [
    element(
      "div",
      button(`‹ ${back}`, undefined, back),
      button("←", all.at(at - 1), say("previous")),
      button("→", all[(at + 1) % all.length], say("next")),
      element("b", data.tests[state.test].label),
    ),
  ];
}

function follower({ packages }: Tests, { state, change }: View) {
  const names = packages.map(({ name }) => name).sort((a, b) => a.localeCompare(b));
  return picker(
    say("follow"),
    [{ value: "", label: say("none") }, ...names.map((name) => ({ value: name, label: name }))],
    state.follow,
    (follow) => change({ follow }),
  );
}

/** Who could not do the tests that are shown, or some of them: once for each reason. */
function couldNot(data: Tests, shown: number[]) {
  const failed = data.failed.filter(({ test }) => shown.includes(test));
  const words = failed.map(({ name, why }) => {
    const n = failed.filter((one) => one.name === name && one.why === why).length;
    return n === shown.length ? say("failed", { name, why }) : say("some", { name, why, n, all: shown.length });
  });
  return [...new Set(words)];
}
