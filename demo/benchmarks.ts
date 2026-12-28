// The Benchmarks tab: a board of every test, and the chart of the one that is chosen.

import { BENCHMARK_WORDS } from "./benchmarks-words.js";
import type { Ran } from "./benchmarks-worker.js";
import { $, element, language, number } from "./dom.js";
import recorded from "./recorded.json" with { type: "json" };
import { GROUPS, OURS, TESTS, type Test } from "./tests.js";

type Word = keyof typeof BENCHMARK_WORDS.en;
type Result = Omit<Ran, "answers"> & { name: string; wrong: boolean };
type Outcome = { results: Result[]; failed: boolean };

const say = (key: Word, values: Record<string, string | number> = {}) =>
  BENCHMARK_WORDS[language()][key].replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));

const RECORDED: Record<string, Outcome | undefined> = recorded.outcomes;
const outcomes = new Map<string, Outcome>();
const shown = (test: Test) => outcomes.get(test.id) ?? RECORDED[test.id];
let chosen = TESTS[0] as Test;
let running: { test: Test; name: string; i: number; n: number } | undefined;
let worker: Worker | undefined;
let stopped = false;
let stop: (() => void) | undefined;

const columnOf = ({ column, values = {} }: Test) => {
  if (column === "edits" && values.n === 1) return say("oneEdit");
  const key = column === "japanese" ? "inJapanese" : column === "strings" ? "strings2" : (column as Word);
  return say(key, { n: number(values.n ?? 0) });
};
const nameOf = (test: Test) => say("testName", { row: say(test.row as Word), column: columnOf(test) });
const recordedOn = () =>
  say("recorded", {
    machine: recorded.machine,
    browser: recorded.browser,
    date: new Date(recorded.date).toLocaleDateString(language(), { dateStyle: "long", timeZone: "UTC" }),
  });
const place = (n: number) => (language() === "ja" ? `${n}位` : `${n}${n === 2 ? "nd" : n === 3 ? "rd" : "th"}`);

// How many times one speed is another: rounded down when it flatters us and up when it does not.
function factor(fast: number, slow: number, ours: boolean): string {
  const times = fast / slow;
  const digits = times < 10 ? 1 : 0;
  const scale = 10 ** digits;
  return number((ours ? Math.floor(times * scale) : Math.ceil(times * scale)) / scale, digits);
}

function summaryOf({ results }: Outcome): { first: boolean; text: string } | undefined {
  const ours = results.find(({ name }) => name === OURS)?.perSecond;
  // A package that gave other answers has no place.
  const others = results.filter(({ name, wrong }) => name !== OURS && !wrong).map(({ perSecond }) => perSecond);
  if (ours === undefined || others.length === 0) return undefined;
  const best = Math.max(...others);
  if (ours >= best)
    return {
      first: true,
      text: ours / best < 1.1 ? say("level") : say("timesFaster", { n: factor(ours, best, true) }),
    };
  return {
    first: false,
    text: say("placeSlower", {
      place: place(1 + others.filter((other) => other > ours).length),
      n: factor(best, ours, false),
    }),
  };
}

// ---- Drawing ----

function drawBoard() {
  $("board").toggleAttribute("data-yours", outcomes.size > 0);
  $("board").replaceChildren(
    ...GROUPS.map((group) => {
      const inGroup = TESTS.filter((test) => test.group === group);
      const done = inGroup.map(shown).filter((outcome) => outcome !== undefined);
      const rows = new Map<string, Test[]>();
      for (const test of inGroup) rows.set(test.row, [...(rows.get(test.row) ?? []), test]);
      const list = element(
        "ul",
        ...[...rows].map(([row, tests]) => {
          const cells = element(
            "span",
            ...tests.map((test) => {
              const outcome = shown(test);
              const summary = outcome && summaryOf(outcome);
              const rowName = element("span", `${say(row as Word)}, `);
              rowName.className = "fam-sr";
              const cell = element(
                "button",
                rowName,
                element("span", columnOf(test)),
                " ",
                element("b", running?.test === test ? "…" : outcome?.failed ? "!" : (summary?.text ?? "–")),
              );
              cell.type = "button";
              cell.className = "cell fam-chip";
              cell.dataset.test = test.id;
              cell.setAttribute("aria-pressed", String(test === chosen));
              if (summary) cell.dataset.first = String(summary.first);
              if (outcomes.has(test.id)) cell.dataset.yours = "";
              return cell;
            }),
          );
          cells.className = "cells";
          return element("li", element("span", say(row as Word)), cells);
        }),
      );
      const score = element(
        "span",
        done.length === 0
          ? ""
          : say("groupFastest", {
              fastest: done.filter((outcome) => summaryOf(outcome)?.first).length,
              n: done.length,
            }),
      );
      score.className = "score-of";
      const start = element("button", say("theseTests"));
      start.type = "button";
      start.className = "fam-button";
      start.dataset.group = group;
      start.disabled = running !== undefined;
      start.setAttribute("aria-label", say("runGroup", { group: say(group) }));
      const head = element("div", element("h2", say(group)), score, start);
      head.className = "group-head";
      const note = element("p", say(`${group}Note`));
      note.className = "fam-fine";
      const section = element("section", head, note, list);
      section.dataset.group = group;
      return section;
    }),
  );
}

function drawChosen() {
  const outcome = shown(chosen);
  $("chosen-name").textContent = nameOf(chosen);
  const { does } = chosen.job;
  const unit = say(
    does === "closest"
      ? "lookups"
      : does === "duplicates"
        ? "joins"
        : does === "everyDistance"
          ? "rounds"
          : "comparisons",
  );
  const results = [...(outcome?.results ?? [])].sort((one, other) => other.perSecond - one.perSecond);
  const top = results[0]?.perSecond ?? 1;
  const ours = results.find(({ name }) => name === OURS)?.perSecond;
  const wrong = results
    .filter((result) => result.wrong)
    .map(({ name }) => name)
    .join(language() === "ja" ? "、" : ", ");
  const note = wrong ? say("different", { name: wrong }) : say("equal", { n: results.length });
  const from = outcomes.has(chosen.id) ? say("yours") : recordedOn();
  $("chosen-note").textContent =
    running?.test === chosen
      ? say("running")
      : outcome === undefined
        ? say("notRun")
        : [`${unit}${say("stop.")}`, outcome.failed ? say("noResult") : note, from].join(
            language() === "ja" ? "" : " ",
          );
  $("factors").replaceChildren(
    ...(ours === undefined ? [] : results.filter(({ name, wrong }) => name !== OURS && !wrong).reverse()).map(
      ({ name, perSecond }) => {
        const faster = (ours as number) >= perSecond;
        const item = element(
          "li",
          element(
            "b",
            say("times", {
              n: faster ? factor(ours as number, perSecond, true) : factor(perSecond, ours as number, false),
            }),
          ),
          element("span", say(faster ? "faster" : "slower", { name })),
        );
        if (!faster) item.dataset.slower = "";
        return item;
      },
    ),
  );
  $("bars").replaceChildren(
    ...results.map(({ name, perSecond, prepare }) => {
      const bar = element("span");
      bar.className = "bar";
      bar.style.setProperty("--share", String(perSecond / top));
      const value = element("span", number(perSecond, perSecond < 100 ? 1 : 0));
      value.className = "value";
      const track = element("span", bar, value);
      track.className = "track";
      const label = element("span", name);
      if (prepare >= 0.5) label.append(" ", element("small", say("prepared", { n: number(prepare) })));
      const row = element("li", label, track);
      if (name === OURS) row.dataset.ours = "";
      return row;
    }),
  );
}

export function drawBenchmarks() {
  $("benchmarks-intro").textContent = say("intro");
  $("legend").textContent = say("legend");
  $("start").textContent = say(running ? "stop" : "everyTest");
  $("start-one").textContent = say("thisTest");
  $<HTMLButtonElement>("start-one").disabled = running !== undefined;
  const done = outcomes.size > 0 ? [...outcomes.values()] : TESTS.map(shown).filter((outcome) => outcome !== undefined);
  $("status").textContent = running
    ? say("working", { name: running.name, test: nameOf(running.test), i: running.i, n: running.n })
    : done.length === 0
      ? ""
      : say(outcomes.size > 0 ? "fastestInHere" : "fastestIn", {
          fastest: done.filter((outcome) => summaryOf(outcome)?.first).length,
          n: done.length,
        });
  drawBoard();
  drawChosen();
}

// ---- Running ----

const runOne = (test: Test, name: string) =>
  new Promise<(Ran & { name: string }) | undefined>((done) => {
    worker = new Worker(new URL("benchmarks-worker.js", import.meta.url), { type: "module" });
    const end = (result?: Ran & { name: string }) => {
      worker?.terminate();
      worker = undefined;
      done(result);
    };
    worker.onmessage = ({ data }: MessageEvent<Ran | { error: string }>) => {
      if ("error" in data) console.error(`${name}, ${test.id}: ${data.error}`);
      end("error" in data ? undefined : { name, ...data });
    };
    worker.onerror = ({ message }) => {
      console.error(`${name}, ${test.id}: ${message}`);
      end();
    };
    worker.postMessage({ job: test.job, name });
    stop = () => end();
  });

async function run(tests: Test[]) {
  stopped = false;
  for (const [at, test] of tests.entries()) {
    const results: (Ran & { name: string })[] = [];
    let failed = false;
    chosen = test;
    outcomes.delete(test.id);
    for (const name of test.by) {
      running = { test, name, i: at + 1, n: tests.length };
      drawBenchmarks();
      const result = await runOne(test, name);
      if (stopped) break;
      if (result) results.push(result);
      else failed = true;
    }
    if (stopped) break;
    // The answers most packages gave are taken as right; test/ proves ours against a plain table.
    const times = (wanted: string) => results.filter(({ answers }) => answers === wanted).length;
    const right = [...results].sort((one, other) => times(other.answers) - times(one.answers))[0]?.answers;
    outcomes.set(test.id, {
      failed,
      results: results.map(({ answers, ...result }) => ({ ...result, wrong: answers !== right })),
    });
  }
  running = undefined;
  drawBenchmarks();
  document.dispatchEvent(new CustomEvent("benchmarked", { detail: Object.fromEntries(outcomes) }));
}

export function setUpBenchmarks() {
  $("start").addEventListener("click", () => {
    if (running) {
      stopped = true;
      stop?.();
    } else void run(TESTS);
  });
  $("start-one").addEventListener("click", () => void run([chosen]));
  $("board").addEventListener("click", ({ target }) => {
    const button = (target as HTMLElement).closest("button");
    if (button?.dataset.group !== undefined) {
      void run(TESTS.filter((test) => test.group === button.dataset.group));
      return;
    }
    const test = TESTS.find((one) => one.id === button?.dataset.test);
    if (test === undefined) return;
    chosen = test;
    drawBenchmarks();
    $("board").querySelector<HTMLElement>(`[data-test="${test.id}"]`)?.focus({ preventScroll: true });
    // On a narrow screen the chart is below the whole board.
    if (matchMedia("(max-width: 899px)").matches) $("chosen").scrollIntoView({ block: "nearest" });
  });
}
