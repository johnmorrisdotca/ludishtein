import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";
import { describe, test } from "vitest";

// What an import comes to in a bundle, minified. A change that only `ranker` uses must not be carried by the others.
const bundled = async (code: string) => {
  const made = await build({
    stdin: { contents: code, resolveDir: new URL("..", import.meta.url).pathname },
    bundle: true,
    minify: true,
    format: "esm",
    write: false,
    legalComments: "none",
  });
  return made.outputFiles[0].contents;
};

describe("the size of an import", () => {
  // In bytes, minified. Raise one only for a change that import is meant to have.
  for (const [name, code, most] of [
    ["closest", 'export { closest } from "./src/index.ts"', 19621],
    ["matcher", 'export { matcher } from "./src/index.ts"', 26901],
    ["distance", 'export { distance } from "./src/index.ts"', 16417],
    ["/small", 'export * from "./src/small.ts"', 4074],
    ["/parallel", 'export * from "./src/parallel.ts"', 38930],
  ] as const) {
    test(`${name} is no larger than ${most} bytes`, async () => {
      const size = (await bundled(code)).length;
      assert.ok(size <= most, `${size} bytes`);
    });
  }

  test("/small is under 2 kB gzipped", async () => {
    const size = gzipSync(await bundled('export * from "./src/small.ts"'), { level: 9 }).length;
    assert.ok(size < 2048, `${size} bytes`);
  });

  // Whatever takes `ranker` with it: at most 2.5 kB more than before it compared all words at once.
  for (const [name, code, most] of [
    ["everything", 'export * from "./src/index.ts"', 26_438],
    ["/extra", 'export * from "./src/extra.ts"', 26_079],
  ] as const) {
    test(`${name} is no larger than ${most} bytes, minified and gzipped`, async () => {
      const size = gzipSync(await bundled(code), { level: 9 }).length;
      assert.ok(size <= most, `${size} bytes`);
    });
  }

  test("ranker is no larger than 18,817 bytes, minified and gzipped", async () => {
    const size = gzipSync(await bundled('export { ranker } from "./src/index.ts"'), { level: 9 }).length;
    assert.ok(size <= 18_817, `${size} bytes`);
  });
});
