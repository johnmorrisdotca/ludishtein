// Writes demo/headline.json, the figures beside the search on the home page, from the results in demo/recorded.json.
//
//   node demo/headline.mjs      (after `pnpm site`, which writes the word list it counts)
import { readFileSync, writeFileSync } from "node:fs";

const TEST = "lists-english-edits-2";
const LANGUAGES = { "string-metrics-wasm (Rust)": "Rust (WebAssembly)", "rapidfuzz-js": "C++ (WebAssembly)" };

const { machine, browser, date, outcomes } = JSON.parse(
  readFileSync(new URL("recorded.json", import.meta.url), "utf8"),
);
const ours = outcomes[TEST].results.find(({ name }) => name === "ludishtein-match").perSecond;
const others = outcomes[TEST].results
  .filter(({ name, wrong }) => name !== "ludishtein-match" && !wrong)
  .map(({ name, perSecond }) => {
    const times = ours / perSecond;
    const scale = times < 10 ? 10 : 1;
    return {
      name: name.replace(" (Rust)", ""),
      factor: Math.floor(times * scale) / scale,
      language: LANGUAGES[name] ?? "JavaScript",
    };
  })
  .sort((one, other) => other.factor - one.factor);
const head = {
  machine,
  runtime: browser,
  date,
  task: {
    en: "the closest word in a list of English words, within 2 edits",
    ja: "英単語のリストから、2文字違いまでの範囲でいちばん近い単語を探す",
  },
  words: readFileSync(new URL("../site/english.txt", import.meta.url), "utf8").split("\n").length,
};
const lines = Object.entries(head).map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)},`);
writeFileSync(
  new URL("headline.json", import.meta.url),
  `{\n${lines.join("\n")}\n  "others": [\n${others.map((one) => `    ${JSON.stringify(one)}`).join(",\n")}\n  ]\n}\n`,
);
console.log(`ok   ${others.length} factors from ${TEST}`);
