import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));
// biome-ignore lint/suspicious/noExplicitAny: the scripts are written in JavaScript and have no types.
const load = (path: string): Promise<any> => import(join(root, path));
const { nameOf } = await load("compare/figures.mjs");
const { read } = await load("compare/results.mjs");
const { make, pages } = await load("scripts/tables.mjs");

/** `packages` are those of a table that has them all in one cell. A table of only the fastest names others with each new run. */
type Shown = { columns: string[]; rows: string[]; packages: string[] };
/** The tests and packages in the tables on 24 December 2026, by block, and the blocks on each page. */
const before = JSON.parse(readFileSync(join(root, "test/data/tables.json"), "utf8")) as {
  blocks: Record<string, Shown>;
  pages: Record<string, string[]>;
};
const results = read();

const benchmarks = Object.values(results.benchmarks) as { packages: object }[];
const packages = [
  ...new Set(benchmarks.flatMap((one) => Object.keys(one.packages)).map((id) => nameOf(id, (en: string) => en))),
];
const quoted = (name: string) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const cellsOf = (line: string) =>
  line
    .replaceAll("**", "")
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());

/** The head and the rows of each table in a block. */
const tablesOf = (text: string) => {
  const lines = text.split("\n").filter((line) => line.startsWith("|"));
  return lines.flatMap((line, at) => {
    if (!lines[at + 1]?.startsWith("| ---")) return [];
    const next = lines.findIndex((_line, i) => i > at + 1 && lines[i + 1]?.startsWith("| ---"));
    return [{ columns: cellsOf(line), rows: lines.slice(at + 2, next < 0 ? undefined : next).map(cellsOf) }];
  });
};
const shown = (text: string): Shown => {
  const tables = tablesOf(text);
  const columns = [...new Set(tables.flatMap((table) => table.columns))];
  return {
    columns,
    rows: [...new Set(tables.flatMap(({ rows }) => rows.map(([first]) => first)))],
    packages: columns.some((one) => one.startsWith("The others"))
      ? packages.filter((name) => new RegExp(`(?<![\\w-])${quoted(name)}(?![\\w-])`).test(text))
      : [],
  };
};
const blocksOn = (page: string) =>
  [...readFileSync(join(root, page), "utf8").matchAll(/<!-- bench:([\w-]+(?::ja)?) -->/g)].map(([, name]) => name);

/** A table with both languages in it. */
const BOTH = "at-a-glance";

describe("the tables of the benchmarks", () => {
  test("have every test and every package that they had", () => {
    for (const [name, had] of Object.entries(before.blocks)) {
      const now = shown(make(name, results, "en"));
      for (const part of ["columns", "rows", "packages"] as const)
        assert.deepEqual(
          had[part].filter((one) => !now[part].includes(one)),
          [],
          `${part} missing from the table ${name}`,
        );
    }
  });

  test("are on every page that they were on", () => {
    for (const [page, had] of Object.entries(before.pages)) {
      const now = blocksOn(page);
      assert.deepEqual(
        had.filter((name) => !now.includes(name)),
        [],
        `tables missing from ${page}`,
      );
    }
  });

  test("are the same on the Japanese pages", () => {
    for (const [page] of pages() as [string][]) {
      const here = blocksOn(page);
      const other = page.endsWith("README.md")
        ? here.filter((name) => name.endsWith(":ja")).map((name) => name.replace(":ja", ""))
        : page.includes("/ja/")
          ? blocksOn(join("docs/guides", basename(page)))
          : here;
      assert.deepEqual(
        other,
        here.filter((name) => !name.endsWith(":ja") && name !== BOTH),
        page,
      );
    }
    for (const name of Object.keys(before.blocks)) {
      const [en, ja] = ["en", "ja"].map((language) =>
        tablesOf(make(name, results, language)).map(({ columns, rows }) => [columns.length, rows.length]),
      );
      assert.deepEqual(ja, en, name);
    }
  });
});
