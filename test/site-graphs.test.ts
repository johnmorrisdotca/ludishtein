import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "vitest";
import type { Cost, Data, Every, Grid, Package, Tests, Work } from "../demo/graphs/types.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
// biome-ignore lint/suspicious/noExplicitAny: the benchmarks are written in JavaScript and have no types.
const load = (path: string): Promise<any> => import(join(root, path));
const { nameOf } = await load("compare/figures.mjs");
const { listName, within } = await load("compare/labels.mjs");
const { FILE, read } = await load("compare/results.mjs");
const { pages } = await load("scripts/tables.mjs");
const { draw } = await load("scripts/charts.mjs");
const { siteGraphs } = await load("scripts/site-graphs/index.mjs");

/** The sign of the package with the best right result in a test. */
function first({ packages, higher }: Tests, at: number) {
  const right = packages.filter((one: Package) => one.values[at] !== null && !one.wrong?.includes(at));
  const by = (one: Package) => (one.values[at] as number) * (higher ? -1 : 1);
  return right.toSorted((a, b) => by(a) - by(b))[0].sign;
}

describe.skipIf(!existsSync(FILE))("the figures of the live graphs", () => {
  const results = read();
  const graphs: Record<string, { en: Data; ja: Data }> = siteGraphs(results);
  const each = Object.entries(graphs);
  const words = (data: Data) => JSON.stringify(data, (key, value) => (key === "source" ? undefined : value));

  test("are there for every picture on the pages", () => {
    const drawn = new Set(Object.keys(draw(results)).map((file) => file.replace(/^.*\/|(\.ja)?\.svg$/g, "")));
    const shown = pages().flatMap(([page]: [string]) =>
      [...readFileSync(join(root, page), "utf8").matchAll(/\]\([^)\s]*images\/([\w-]+?)(?:\.ja)?\.svg/g)].map(
        ([, name]) => name,
      ),
    );
    assert.deepEqual(
      [...new Set<string>(shown)].filter((name) => drawn.has(name) && !graphs[name]),
      [],
    );
    assert.deepEqual(
      Object.keys(graphs).filter((name) => !shown.includes(name)),
      [],
      "A graph that no page shows",
    );
  });

  test("are the results, to five digits, each at its own test", () => {
    const { tasks, packages } = results.benchmarks["real-lists"];
    const data = graphs["real-lists"].en as Tests;
    const en = (words: string) => words;
    assert.equal(data.tests.length, tasks.length);
    for (const [id, all] of Object.entries<{ time?: number }[]>(packages)) {
      const one = data.packages.find(({ name }) => name === nameOf(id, en));
      assert.ok(one, id);
      for (const [at, { list, size, limit }] of tasks.entries()) {
        const test = data.tests.findIndex(
          ({ label, group }) =>
            label === `${listName(list, en)} (${size.toLocaleString("en")})` &&
            data.groups[group].name.toLowerCase() === within(limit, en),
        );
        const { time } = all[at];
        assert.equal(one.values[test], time === undefined ? null : Number(time.toPrecision(5)), `${id}: ${list}`);
      }
    }
  });

  test("have every time, preparation and size that was measured, at the package that it belongs to", () => {
    const shown = new Map<string, Set<number>>();
    const add = (name: string, values: (number | null)[] = []) => {
      const all = shown.get(name) ?? new Set();
      for (const value of values) if (value !== null) all.add(value);
      shown.set(name, all);
    };
    for (const { en: data } of Object.values(graphs)) {
      if (data.kind === "tests")
        for (const one of data.packages) add(one.name, [...one.values, ...(one.prepare ?? [])]);
      if (data.kind === "every")
        for (const { ours, others } of data.tests) {
          add("ludishtein-match", [ours]);
          for (const [at, time] of others) add(data.packages[at].name, [time]);
        }
      if (data.kind === "cost")
        for (const [at, { name }] of data.packages.entries())
          add(
            name,
            data.views.flatMap(({ columns }) => columns.map(({ values }) => values[at])),
          );
    }
    const en = (words: string) => words;
    const five = (value: number) => Number(value.toPrecision(5));
    type Benchmark = { tasks: { calls: number }[]; packages: Record<string, { time?: number; prepare?: number }[]> };
    const missing: string[] = [];
    for (const [name, { tasks, packages }] of Object.entries<Benchmark>(results.benchmarks))
      for (const [id, all] of Object.entries(packages))
        for (const [at, { time, prepare }] of all.entries()) {
          const has = (value: number) => shown.get(nameOf(id, en))?.has(five(value));
          // One graph says how often a second instead.
          if (time !== undefined && !has(time) && !has(1e9 / (time * tasks[at].calls))) missing.push(`${name}: ${id}`);
          if (prepare !== undefined && !has(prepare)) missing.push(`${name}, prepared: ${id}`);
        }
    for (const [id, { gzipped }] of Object.entries<{ gzipped?: number }>(results.facts.packages)) {
      const name = { RapidFuzz: "RapidFuzz (many at once)", "ludishtein-match": "ludishtein-match, everything" }[id];
      if (gzipped && !shown.get(name ?? nameOf(id, en))?.has(five(gzipped / 1000))) missing.push(`size: ${id}`);
    }
    assert.deepEqual(missing, []);
  });

  test("have every count of the words that a lookup looks at", () => {
    const { rows, views } = graphs["index-work"].en as Work;
    const { work } = results.facts;
    assert.deepEqual(
      rows.map(({ size, looked, compared }) => [size, looked, compared]),
      work.map((one: Work["rows"][number]) => [one.size, one.looked, one.compared]),
    );
    const worst = views.at(-1) as Work["views"][number];
    assert.equal(worst.compared, Math.round(Math.max(...rows.map(({ compared }) => compared))));
    for (const { size, looked, compared, finding } of views)
      assert.deepEqual(
        finding.match(/\d[\d,]*/g)?.map((words) => Number(words.replaceAll(",", ""))),
        compared === size ? [size] : [size, looked, compared],
      );
  });

  test("say truly how many packages cost less", () => {
    const { packages, times, views } = graphs.cost.en as Cost;
    for (const { finding, columns, drawn } of views) {
      const { values } = columns[drawn];
      const less = packages.filter(
        ({ name, sign }, at) =>
          sign !== "ours" &&
          // RapidFuzz is one package, however it is called.
          !/\((one|all)/.test(name) &&
          times[at] !== null &&
          values[at] !== null &&
          (values[at] as number) < (values[0] as number),
      ).length;
      assert.match(finding, new RegExp(`, ${less} (is|are|needs?|takes?) (smaller|less)$`));
      assert.equal(
        finding.startsWith("ludishtein-match has the fastest"),
        Math.min(...times.map((one) => one ?? 1e9)) === times[0],
      );
    }
  });

  test("say which computer was busy", () => {
    const [first, second, ...rest] = results.machines;
    const lists = { ...second.benchmarks["real-lists"], busy: 1 };
    const busy = { ...second, benchmarks: { ...second.benchmarks, "real-lists": lists } };
    const { en, ja } = siteGraphs({ ...results, machines: [first, busy, ...rest] }).machines;
    for (const { notes } of [en, ja]) assert.ok(notes.join("").includes(second.cpu));
  });

  test("explain the brackets where a pair of packages has few tests in common", () => {
    for (const [name, { en, ja }] of each.filter(([name]) => name.startsWith("head-to-head"))) {
      const few = (en as Grid).rows.some(({ cells }) => cells.some((cell) => cell.few));
      assert.equal(en.about.filter((words) => words.startsWith("In brackets")).length, Number(few), name);
      assert.equal(ja.about.filter((words) => words.startsWith("かっこ")).length, Number(few), name);
    }
  });

  test("give RapidFuzz its own signs in every graph", () => {
    for (const [name, { en }] of each)
      if (en.kind === "tests")
        for (const one of en.packages)
          assert.equal(
            /^RapidFuzz\b|^rapidfuzz(-cpp)?$/.test(one.name),
            !["ours", "other"].includes(one.sign),
            `${name}: ${one.name}`,
          );
  });

  test("are the same in English and in Japanese, each in its own language", () => {
    for (const [name, { en, ja }] of each) {
      assert.equal(en.kind, ja.kind, name);
      // The one about Japanese input names the letters it is about.
      if (name !== "japanese")
        assert.doesNotMatch(words(en), /[\u3040-\u30ff\u4e00-\u9fff]/, `${name}: Japanese in the English graph`);
      assert.match(ja.title, /[\u3040-\u30ff\u4e00-\u9fff]/, `${name}: no Japanese title`);
      // In a table with a colour in each cell, the numbers are words.
      const numbers = (data: Data) =>
        data.kind === "grid"
          ? data.rows.map(({ cells }) => cells.map(({ text }) => text))
          : JSON.parse(JSON.stringify(data, (_key, value) => (typeof value === "string" ? "" : value)));
      assert.deepEqual(numbers(en), numbers(ja), name);
    }
  });

  test("name every test, group and finding", () => {
    for (const [name, { en, ja }] of each)
      for (const data of [en, ja]) {
        assert.ok(data.title && data.source, name);
        assert.doesNotMatch(words(data), /undefined|NaN|[“”’…]/, name);
        if ("finding" in data) assert.ok(data.finding, name);
        if (data.kind !== "tests") continue;
        for (const { label, group, finding } of data.tests) {
          assert.match(label, /^[^a-z]/, `${name}: ${label}`);
          assert.ok(data.groups[group], `${name}: ${label}`);
          assert.ok(finding, `${name}: ${label}`);
        }
        if (data.groups.length > 1) for (const { name: group } of data.groups) assert.match(group, /^[^a-z]/, name);
        for (const one of data.packages) {
          assert.equal(one.values.length, data.tests.length, `${name}: ${one.name}`);
          assert.ok(
            one.values.every((value) => value === null || value > 0),
            `${name}: ${one.name}`,
          );
        }
      }
  });

  test("have every test in the graph of every test, and each in which ours is slower", () => {
    const { counts } = JSON.parse(readFileSync(join(root, "compare/results/slower.json"), "utf8"));
    const { tests } = graphs["every-test"].en as Every;
    assert.equal(tests.length, counts[0].tests);
    assert.equal(tests.filter(({ ours, others }) => others.some(([, time]) => time < ours)).length, counts[0].slower);
  });

  test("call ours the fastest only where it is", () => {
    let checked = 0;
    for (const [name, { en: data }] of each) {
      if (data.kind !== "tests" || data.amount) continue;
      for (const [at, { finding, label }] of data.tests.entries()) {
        if (!finding.startsWith("ludishtein-match is fastest")) continue;
        assert.ok(first(data, at) === "ours", `${name}: ${label}`);
        checked++;
      }
    }
    assert.ok(checked > 100);
  });
});
