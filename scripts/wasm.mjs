// Turns src/long.wat into src/long-wasm.ts, which holds its bytes as text.
//
//   node scripts/wasm.mjs            write the file
//   node scripts/wasm.mjs --check    exit with 1 when the file is not what long.wat gives
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";
import { fileURLToPath } from "node:url";
import wabt from "wabt";

const file = (path) => fileURLToPath(new URL(`../src/${path}`, import.meta.url));

export async function bytesOf(source) {
  const parsed = (await wabt()).parseWat("long.wat", source);
  parsed.validate();
  return Buffer.from(parsed.toBinary({}).buffer);
}

export async function codeFrom(source) {
  const mark = createHash("sha256").update(source).digest("hex");
  return `// Made from long.wat by \`node scripts/wasm.mjs\`. Change that file, not this one.\n// long.wat, sha256: ${mark}\nexport const LONG_WASM =\n  "${(await bytesOf(source)).toString("base64")}";\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const code = await codeFrom(readFileSync(file("long.wat"), "utf8"));
  if (process.argv.includes("--check")) {
    if (readFileSync(file("long-wasm.ts"), "utf8") !== code) {
      console.error("src/long-wasm.ts is not what src/long.wat gives: run node scripts/wasm.mjs");
      process.exit(1);
    }
  } else writeFileSync(file("long-wasm.ts"), code);
}
