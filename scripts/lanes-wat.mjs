// Writes src/lanes.wat: the same step for each width of lane, with and without swaps.
// Written out by a program because WebAssembly text has no way to say it once.
//
//   node scripts/lanes-wat.mjs && node scripts/wasm.mjs
import { writeFileSync } from "node:fs";
import process from "node:process";
import { fileURLToPath } from "node:url";

const SHAPES = { 8: "i8x16", 16: "i16x8", 32: "i32x4", 64: "i64x2" };
const ONES = "(v128.const i32x4 -1 -1 -1 -1)";

const get = (name) => `(local.get $${name})`;

// The bits that are set in each lane.
function counted(bits, value) {
  const bytes = `(i8x16.popcnt ${value})`;
  if (bits === 8) return bytes;
  const pairs = `(i16x8.extadd_pairwise_i8x16_u ${bytes})`;
  if (bits === 16) return pairs;
  const fours = `(i32x4.extadd_pairwise_i16x8_u ${pairs})`;
  if (bits === 32) return fours;
  // The two halves of a 64-bit lane lie next to each other, so they are added where they are.
  return `(i64x2.add (v128.and ${fours} (v128.const i64x2 0xffffffff 0xffffffff)) (i64x2.shr_u ${fours} (i32.const 32)))`;
}

// One letter of the text against every lane. The method is that of lanes.hpp.
function step(shape, swaps) {
  const [same, rises, falls, sum, diagonal, level] = ["same", "rises", "falls", "sum", "diagonal", "level"].map(get);
  const ends = swaps ? get("ends") : same;
  return [
    `(local.set $same (v128.load ${get("row")}))`,
    swaps &&
      `(local.set $free (v128.andnot ${same} ${get("across")}))
(local.set $ends (v128.or ${same} (v128.and (${shape}.add ${get("free")} ${get("free")}) ${get("before")})))
(local.set $before ${same})`,
    `(local.set $sum (${shape}.add (v128.and ${same} ${rises}) ${rises}))`,
    `(local.set $diagonal (v128.or ${ends} ${falls}))`,
    `(local.set $still (v128.not (${shape}.add ${falls} ${falls})))`,
    swaps && `(local.set $across (v128.or (v128.xor ${sum} ${rises}) ${diagonal}))`,
    `(local.set $minus (v128.andnot ${rises} (v128.andnot ${sum} ${ends})))`,
    `(local.set $level (v128.or ${sum} (v128.or ${rises} ${ends})))`,
    `(local.set $level (${shape}.add ${level} ${level}))`,
    `(local.set $rises (v128.or (${shape}.add ${get("minus")} ${get("minus")}) (v128.and ${level} (v128.andnot ${get("still")} ${diagonal}))))`,
    `(local.set $falls (v128.andnot ${diagonal} (v128.and ${level} ${get("still")})))`,
  ]
    .filter(Boolean)
    .join("\n");
}

function func(bits, swaps) {
  const shape = SHAPES[bits];
  const locals = ["rises", "falls", "same", "sum", "diagonal", "still", "minus", "level"];
  if (swaps) locals.push("across", "before", "free", "ends");
  const set = (name) => `(local.set $${name} ${ONES})`;
  const clear = (name) => `(local.set $${name} (v128.const i32x4 0 0 0 0))`;
  const rises = `(v128.and ${get("rises")} ${get("same")})`;
  const falls = `(v128.and ${get("falls")} ${get("same")})`;
  return `(func (export "${swaps ? "swaps" : "edits"}${bits}")
(param $table i32) (param $all i32) (param $stride i32) (param $groups i32) (param $text i32) (param $end i32) (param $out i32)
(local $at i32) (local $row i32)
${locals.map((name) => `(local $${name} v128)`).join(" ")}
(loop $group
${set("rises")} ${clear("falls")}${swaps ? ` ${set("across")} ${clear("before")}` : ""}
(local.set $at ${get("text")})
(block $read (loop $letter
(br_if $read (i32.ge_u ${get("at")} ${get("end")}))
(local.set $row (i32.add ${get("table")} (i32.load ${get("at")})))
${step(shape, swaps)}
(local.set $at (i32.add ${get("at")} (i32.const 4)))
(br $letter)))
;; What the last column rises by in each lane, less what it falls by, over the places its string has.
(local.set $same (v128.load (i32.add ${get("table")} ${get("all")})))
(v128.store ${get("out")} (${shape}.sub ${counted(bits, rises)} ${counted(bits, falls)}))
(local.set $table (i32.add ${get("table")} ${get("stride")}))
(local.set $out (i32.add ${get("out")} (i32.const 16)))
(br_if $group (local.tee $groups (i32.sub ${get("groups")} (i32.const 1))))))`;
}

// The same walk over the table for the longest common subsequence, a bit for each place not yet matched (Allison and
// Dix, 1986), as Hyyrö (2004) writes it: v = (v + (v & same)) | (v - (v & same)).
function lcs(bits) {
  const shape = SHAPES[bits];
  return `(func (export "lcs${bits}")
(param $table i32) (param $all i32) (param $stride i32) (param $groups i32) (param $text i32) (param $end i32) (param $out i32)
(local $at i32) (local $rest v128) (local $same v128)
(loop $group
(local.set $rest ${ONES})
(local.set $at ${get("text")})
(block $read (loop $letter
(br_if $read (i32.ge_u ${get("at")} ${get("end")}))
(local.set $same (v128.load (i32.add ${get("table")} (i32.load ${get("at")}))))
(local.set $rest (v128.or (${shape}.add ${get("rest")} (v128.and ${get("rest")} ${get("same")})) (v128.andnot ${get("rest")} ${get("same")})))
(local.set $at (i32.add ${get("at")} (i32.const 4)))
(br $letter)))
;; The places of each string that were matched.
(v128.store ${get("out")} ${counted(bits, `(v128.andnot (v128.load (i32.add ${get("table")} ${get("all")})) ${get("rest")})`)})
(local.set $table (i32.add ${get("table")} ${get("stride")}))
(local.set $out (i32.add ${get("out")} (i32.const 16)))
(br_if $group (local.tee $groups (i32.sub ${get("groups")} (i32.const 1))))))`;
}

/** What `ranker` needs: the distance without swaps, and the longest common subsequence. */
export const rankSource = `;; Made by \`node scripts/lanes-wat.mjs\`. Change that file, not this one.
;; As lanes.wat, with what a ranker compares by: Myers' distance (1999) and the longest common subsequence.
(module
(memory (export "memory") 1)
${[8, 16, 32, 64].flatMap((bits) => [func(bits, false), lcs(bits)]).join("\n")}
)
`;

export const source = `;; Made by \`node scripts/lanes-wat.mjs\`. Change that file, not this one.
;; Strings side by side, each in a lane of a 128-bit register, against one text: a bit for each place of a string, and
;; Myers' method (1999), with Hyyrö's swaps (2003), for all of them at once.
(module
(memory (export "memory") 1)
${[8, 16, 32, 64].flatMap((bits) => [func(bits, false), func(bits, true)]).join("\n")}
)
`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL("../src/lanes.wat", import.meta.url), source);
  writeFileSync(new URL("../src/rank.wat", import.meta.url), rankSource);
}
