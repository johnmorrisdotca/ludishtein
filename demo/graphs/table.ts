// Every number behind a graph: a table that sorts by any column, and the same as a file.
import { element } from "../dom.js";
import { meaning } from "./grid.js";
import { besideText, bestFirst, valueText } from "./parts.js";
import type { Data, Grid, Package, Rows, Tests } from "./types.js";
import type { Drawing, State, Table, View } from "./view.js";
import { capital, say } from "./words.js";

/** Sorts by a column: numbers the smallest first, words by the alphabet, and what has no value last. */
function sorted({ heads, rows }: Table, title: string, state: State) {
  const body = element("tbody");
  const lines = rows.map(({ cells, ours, lit }) => {
    const line = element(
      "tr",
      ...cells.map(({ words, slower }, i) => {
        const cell = element(i === 0 ? "th" : "td", words);
        if (i === 0) cell.setAttribute("scope", "row");
        if (slower) cell.dataset.slower = "";
        return cell;
      }),
    );
    line.toggleAttribute("data-ours", Boolean(ours));
    line.toggleAttribute("data-lit", Boolean(lit));
    return { line, cells };
  });
  const columns = heads.map((words, at) => {
    const button = element("button", words);
    button.type = "button";
    button.className = "fam-button";
    button.title = say("sort");
    const head = element("th", button);
    head.scope = "col";
    button.addEventListener("click", () => {
      // The table stays, and has this order again when it is made anew.
      state.sort = { at, up: head.getAttribute("aria-sort") !== "ascending" };
      fill();
    });
    return head;
  });
  const fill = () => {
    if (state.sort) {
      const { at, up } = state.sort;
      for (const one of columns) one.removeAttribute("aria-sort");
      columns[at].setAttribute("aria-sort", up ? "ascending" : "descending");
      lines.sort((a, b) => {
        const [one, other] = [a.cells[at].value, b.cells[at].value];
        if (one === undefined || other === undefined) return Number(one === undefined) - Number(other === undefined);
        const order =
          typeof one === "number" && typeof other === "number" ? one - other : String(one).localeCompare(String(other));
        return up ? order : -order;
      });
    }
    body.append(...lines.map(({ line }) => line));
  };
  fill();
  const table = element("table", element("thead", element("tr", ...columns)), body);
  const box = element("div", table);
  box.className = "lg-table";
  box.tabIndex = 0;
  box.setAttribute("role", "region");
  box.setAttribute("aria-label", title);
  return box;
}

const withValues = (data: Tests, tests: number[]) =>
  data.packages.filter(({ values }) => tests.some((test) => values[test] !== null));
function ofTests(data: Tests, tests: number[], follow: string): Table {
  const single = tests.length === 1;
  const all = single ? bestFirst(data, tests[0]) : withValues(data, tests);
  const beside = single && all.some((one) => besideText(data, one, tests[0]));
  return {
    heads: [
      say("package"),
      say("language"),
      ...tests.map((test) => (single ? capital(data.unit) : data.tests[test].label)),
      ...(beside ? [say("is")] : []),
      ...(data.noted ? [data.noted] : []),
    ],
    rows: all.map((one) => {
      const more = beside ? besideText(data, one, tests[0]) : undefined;
      return {
        ours: one.sign === "ours",
        lit: one.name === follow,
        cells: [
          { words: one.version ? `${one.name} ${one.version}` : one.name, value: one.name },
          { words: one.language, value: one.language },
          ...tests.map((test) => ({ words: valueText(data, one, test), value: one.values[test] ?? undefined })),
          ...(beside
            ? [{ words: more?.words ?? "", value: one.values[tests[0]] ?? undefined, slower: more?.slower }]
            : []),
          ...(data.noted ? [{ words: one.note ?? "", value: one.note }] : []),
        ],
      };
    }),
  };
}
function ofRowsOrGrid(data: Rows | Grid): Table {
  if (data.kind === "rows")
    return {
      heads: [say("group"), say("test"), ...data.series.map(({ name }) => name)],
      rows: data.rows.map((row) => ({
        cells: [
          { words: data.groups[row.group], value: row.group },
          { words: row.label, value: row.label },
          ...row.values.map((value, i) => ({ words: row.shown[i], value })),
        ],
      })),
    };
  return {
    heads: [data.corner, ...data.columns.map(({ name }) => name)],
    rows: data.rows.map(({ label, ours, cells }) => ({
      ours,
      cells: [{ words: label, value: label }, ...cells.map(({ text }) => ({ words: text, value: cellValue(text) }))],
    })),
  };
}

/** "(50)" is the number 50, and a dash or nothing is no value. */
function cellValue(text: string) {
  const amount = Number.parseFloat(text.replace("(", ""));
  return Number.isNaN(amount) ? text.replace(say("nothing"), "") || undefined : amount;
}

const quoted = (value: string | number | undefined) => `"${String(value ?? "").replaceAll('"', '""')}"`;
/** The numbers of tests are the full ones and not the rounded ones, with the unit in the head of each column. */
function toFile(data: Data, table: Table, tests: number[]) {
  if (data.kind !== "tests")
    return [table.heads, ...table.rows.map(({ cells }) => cells.map(({ words }) => words))]
      .map((line) => line.map(quoted).join(","))
      .join("\r\n");
  const packages = withValues(data, tests);
  const wrong = (one: Package) =>
    tests.filter((test) => one.wrong?.includes(test)).map((test) => data.tests[test].label);
  const differ = packages.some((one) => wrong(one).length);
  const heads = [
    say("package"),
    say("version"),
    say("language"),
    ...tests.map((test) => `${data.tests[test].label} (${data.unit})`),
    ...(differ ? [say("differ")] : []),
    ...(data.noted ? [data.noted] : []),
  ];
  const lines = packages.map((one) => [
    one.name,
    one.version,
    one.language,
    ...tests.map((test) => one.values[test] ?? ""),
    ...(differ ? [wrong(one).join("; ")] : []),
    ...(data.noted ? [one.note] : []),
  ]);
  return [heads, ...lines].map((line) => line.map(quoted).join(",")).join("\r\n");
}

export function numbers(data: Data, name: string, { shown: tests = [], table: made }: Drawing, { state }: View) {
  const table =
    made?.() ?? (data.kind === "tests" ? ofTests(data, tests, state.follow) : ofRowsOrGrid(data as Rows | Grid));
  const save = element("a", say("download"));
  save.className = "fam-button lg-save";
  save.download = `ludishtein-${name}.csv`;
  // A spreadsheet needs the mark at the start to read Japanese.
  save.href = `data:text/csv;charset=utf-8,${encodeURIComponent(`\ufeff${toFile(data, table, tests)}`)}`;
  return element("div", ...(data.kind === "grid" ? meaning(data) : []), sorted(table, data.title, state), save);
}
