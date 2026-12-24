// In your project: the command and the example for the chosen package manager or language.
import { $, language } from "./dom.js";
import { FRONT_WORDS } from "./front-words.js";

// ---- In your project ----

const PACKAGE = "@johnmorrisdotca/ludishtein-match";
const FIRST = `import { matcher } from "${PACKAGE}";

const didYouMean = matcher(["add", "commit", "push"]);
didYouMean("comit", 2);
// { word: 'commit', index: 1, distance: 1 }`;
type Way = { command: string; example: string; note: "startText" | "pythonText" | "rustText" | "cppText" };
const script = (command: string): Way => ({ command, example: FIRST, note: "startText" });
const WAYS: Record<string, Way> = {
  npm: script(`npm install ${PACKAGE}`),
  pnpm: script(`pnpm add ${PACKAGE}`),
  yarn: script(`yarn add ${PACKAGE}`),
  bun: script(`bun add ${PACKAGE}`),
  deno: script(`deno add npm:${PACKAGE}`),
  script: {
    command: `<script type="module">\n  import { closest } from "https://cdn.jsdelivr.net/npm/${PACKAGE}@1/+esm";\n\n  console.log(closest("comit", ["add", "commit", "push"]).word);\n</script>`,
    example: "",
    note: "startText",
  },
  python: {
    command: "pip install ludishtein-match",
    example: `from ludishtein_match import Matcher

did_you_mean = Matcher(["add", "commit", "push"])
print(did_you_mean.closest("comit", 2))
# Match(word='commit', index=1, distance=1)`,
    note: "pythonText",
  },
  rust: {
    command: "cargo add ludishtein-match",
    example: `use ludishtein_match::Matcher;

fn main() {
    let words = ["add", "commit", "push"];
    let did_you_mean = Matcher::new(&words);
    if let Some(found) = did_you_mean.find("comit", 2) {
        println!("{} {}", words[found.index], found.distance);
        // commit 1
    }
}`,
    note: "rustText",
  },
  cpp: {
    command:
      "git clone https://github.com/johnmorrisdotca/ludishtein-match\nc++ -std=c++20 -O3 -I ludishtein-match/native/include my-program.cpp",
    example: `#include <iostream>
#include <string_view>
#include <vector>
#include "ludishtein_match.hpp"

int main() {
    const std::vector<std::string_view> words{"add", "commit", "push"};
    const ludishtein_match::Matcher did_you_mean(words);
    if (const auto found = did_you_mean.closest("comit", 2)) std::cout << found->word << ' ' << found->distance << '\\n';
    // commit 1
}`,
    note: "cppText",
  },
};
let way = "npm";
export function drawWay() {
  const { command, example, note } = WAYS[way] as Way;
  $("command").textContent = command;
  $("copy-command").dataset.copy = command;
  $("example").textContent = example;
  $("example-box").hidden = example === "";
  $("way-note").textContent = FRONT_WORDS[language()][note];
}
for (const button of $("managers").querySelectorAll("button")) {
  button.addEventListener("click", () => {
    for (const one of $("managers").querySelectorAll("button"))
      one.setAttribute("aria-pressed", String(one === button));
    way = button.dataset.way as string;
    drawWay();
  });
}
