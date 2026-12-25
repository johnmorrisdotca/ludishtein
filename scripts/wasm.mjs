// Turns src/long.wat, src/lanes.wat and src/rank.wat into the files that end in -wasm.ts, which hold their bytes as
// text.
//
//   node scripts/wasm.mjs            write the files
//   node scripts/wasm.mjs --check    exit with 1 when a file is not what its source gives
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";
import { fileURLToPath } from "node:url";
import wabt from "wabt";

const file = (path) => fileURLToPath(new URL(`../src/${path}`, import.meta.url));

export async function bytesOf(source, name = "long") {
  const parsed = (await wabt()).parseWat(`${name}.wat`, source);
  parsed.validate();
  return Buffer.from(parsed.toBinary({}).buffer);
}

export async function codeFrom(source, name = "long") {
  const mark = createHash("sha256").update(source).digest("hex");
  return `// Made from ${name}.wat by \`node scripts/wasm.mjs\`. Change that file, not this one.\n// ${name}.wat, sha256: ${mark}\nexport const ${name.toUpperCase()}_WASM =\n  "${(await bytesOf(source, name)).toString("base64")}";\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const name of ["long", "lanes", "rank"]) {
    const code = await codeFrom(readFileSync(file(`${name}.wat`), "utf8"), name);
    if (process.argv.includes("--check")) {
      if (readFileSync(file(`${name}-wasm.ts`), "utf8") !== code) {
        console.error(`src/${name}-wasm.ts is not what src/${name}.wat gives: run node scripts/wasm.mjs`);
        process.exit(1);
      }
    } else writeFileSync(file(`${name}-wasm.ts`), code);
  }
}
