import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "vitest";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

describe("ludishtein-bench", () => {
  test("asks for the versions that the other benchmarks use, in every command that is written down", async () => {
    // @ts-expect-error: the benchmarks have no types.
    const { OTHERS } = await import("../compare/quick.mjs");
    const { dependencies } = JSON.parse(read("compare/package.json"));
    const names = Object.keys(OTHERS);
    for (const name of names) assert.equal(OTHERS[name].version, dependencies[name], name);
    const command = `npx -p @johnmorrisdotca/ludishtein ${names.map((name) => `-p ${name}@${dependencies[name]}`).join(" ")} ludishtein-bench`;
    for (const page of ["README.md", "docs/guides/comparison.md", "docs/guides/ja/comparison.md", "compare/README.md"])
      assert.ok(read(page).includes(command), `${page} has not the command: ${command}`);
  });

  test("uses no network, starts no program and writes no file", () => {
    const used = [...read("compare/quick.mjs").matchAll(/(?:from |import\()"(node:[^"]+)"/g)].map(([, name]) => name);
    assert.deepEqual(used.sort(), ["node:fs", "node:os", "node:url"]);
    assert.doesNotMatch(read("compare/quick.mjs"), /writeFile|appendFile|mkdir|rmSync|\bfetch\(/);
  });
});
