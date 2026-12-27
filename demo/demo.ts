import { editOperations, fold } from "../src/index.js";
import { drawBenchmarks, setUpBenchmarks } from "./benchmarks.js";
import { drawCards } from "./cards.js";
import { $, element, language, number } from "./dom.js";
import { duplicates } from "./duplicates.js";
import type { Answered, Asked, ListName } from "./finder.js";
import { FRONT_WORDS } from "./front-words.js";
import headline from "./headline.json" with { type: "json" };
import { editsSaid, say, WORDS, type Word } from "./page-words.js";
import { drawWay } from "./project.js";
import { drawRanking, setUpRanking } from "./ranking.js";

// A string with some of its characters marked. The place after the last one can be marked too.
const marked = (text: string, marks: Map<number, string>) =>
  [...text.split(""), ""].map((letter, at) => {
    const kind = marks.get(at);
    if (kind === undefined) return letter;
    const span = element("span", letter);
    span.className = kind;
    return span;
  });

// ---- Did you mean ----

const TYPOS: Record<ListName, string[]> = {
  dictionary: [
    "ludacrous",
    "definately",
    "tyranosaurus",
    "onomatopeia",
    "supercalifragalistic",
    "karoke",
    "mischevious",
    "seperate",
  ],
  japanese: ["コミニュケーション", "シュミレーション", "ふいんき", "ありがとお"],
  countries: ["Kyrgistan", "Lichtenstien", "Phillipines", "Madagasgar", "Khazakstan"],
  colours: ["rebecapurple", "cornflourblue", "papayawip", "tomatoe"],
  commands: ["chekcout", "comit", "rebaes", "blaim"],
};

// The name each list has in the line of code.
const NAMES: Record<ListName, string> = {
  dictionary: "words",
  japanese: "japanese",
  countries: "countries",
  colours: "colours",
  commands: "commands",
};
const limitFor = (text: string) => (text.length < 4 ? 1 : 2);

const typed = $<HTMLInputElement>("typed");
const mean = $("mean");
let listName: ListName = "dictionary";

// The result for the first word is written into the page when it is built, so that it is there before any list is.
let shown: { typed: string; found: { word: string; distance: number }[] } | undefined = {
  typed: typed.defaultValue,
  found: JSON.parse(mean.dataset.found as string),
};
let count = Number(mean.dataset.count);
let ready = false;
let turn = 0;
let tookMicroseconds: number | undefined;
const on = (id: string) => $(id).getAttribute("aria-pressed") === "true";
const finder = new Worker(new URL("finder.js", import.meta.url), { type: "module" });
const tell = (asked: Asked) => finder.postMessage(asked);

function showTime() {
  const took = tookMicroseconds;
  if (!ready) $("timing").replaceChildren(element("span", say("loading")));
  else if (took === undefined) $("timing").replaceChildren();
  else
    $("timing").replaceChildren(
      element("b", `${number(took, took < 1 ? 2 : took < 10 ? 1 : 0)} µs`),
      " ",
      element("span", say("took", { count: number(count) })),
    );
}

function drawAnswer() {
  const value = typed.value;
  const current = shown?.typed === value;
  const best = shown?.found[0];
  const marks = new Map<number, string>();
  const rights = new Map<number, string>();
  if (current && best && best.distance > 0) {
    // The marks are placed by position, so folded texts can only stand in where no letter changes its length.
    const inPlace = (text: string) => Array.from(text).every((letter) => fold(letter).length === letter.length);
    const folded = on("fold") && inPlace(value) && inPlace(best.word);
    for (const { kind, fromIndex, toIndex } of editOperations(
      folded ? fold(value) : value,
      folded ? fold(best.word) : best.word,
    )) {
      marks.set(fromIndex, kind === "insert" ? "gap" : "wrong");
      if (kind !== "delete") rights.set(toIndex, "right");
    }
  }
  $("marks").replaceChildren(...marked(value, marks));
  $("marks").scrollLeft = typed.scrollLeft;
  if (value === "") mean.textContent = say("empty");
  else if (shown === undefined) mean.textContent = "…";
  else if (best === undefined) mean.textContent = say("none");
  else {
    const [before = "", after = ""] = WORDS[language()][best.distance === 0 ? "exact" : "mean"].split("{word}");
    mean.replaceChildren(before, element("strong", ...marked(best.word, rights)), after);
  }
  $("suggestions").replaceChildren(
    ...(value === "" ? [] : (shown?.found.slice(1) ?? [])).map((match) =>
      element("li", element("b", match.word), " ", element("span", editsSaid(match.distance))),
    ),
  );
}

function drawCode() {
  const chosen = [on("swaps") ? "swaps: true" : "", on("fold") ? "normalize: fold" : ""].filter(Boolean).join(", ");
  const value = JSON.stringify(typed.value);
  $("code").textContent =
    `const didYouMean = matcher(${NAMES[listName]}${chosen ? `, { ${chosen} }` : ""});\ndidYouMean(${value}, ${limitFor(typed.value)});\ndidYouMean.search(${value}, 5, ${limitFor(typed.value)});`;
  for (const button of $("typos").querySelectorAll("button"))
    button.setAttribute("aria-pressed", String(button.textContent === typed.value));
}

function ask() {
  turn++;
  tookMicroseconds = undefined;
  if (typed.value === "") shown = { typed: "", found: [] };
  else if (ready) tell({ turn, typed: typed.value, limit: limitFor(typed.value) });
  drawCode();
  drawAnswer();
  showTime();
}

finder.addEventListener("message", ({ data }: MessageEvent<Answered>) => {
  if ("ready" in data) {
    ready = true;
    count = data.ready;
    ask();
  } else if (data.turn !== turn) return;
  else if ("found" in data) {
    shown = { typed: typed.value, found: data.found };
    drawAnswer();
  } else {
    tookMicroseconds = data.microseconds;
    showTime();
  }
});

function prepare() {
  ready = false;
  turn++;
  tell({ list: listName, swaps: on("swaps"), fold: on("fold") });
  showTime();
}

function drawTypos() {
  $("typos").replaceChildren(
    ...TYPOS[listName].map((word) => {
      const button = element("button", word) as HTMLButtonElement;
      button.type = "button";
      button.className = "fam-button";
      if (listName === "japanese") button.lang = "ja";
      button.addEventListener("click", () => {
        typed.value = word;
        ask();
      });
      return button;
    }),
  );
}

for (const button of $("lists").querySelectorAll("button")) {
  button.addEventListener("click", () => {
    listName = button.dataset.list as ListName;
    for (const one of $("lists").querySelectorAll("button")) one.setAttribute("aria-pressed", String(one === button));
    typed.value = TYPOS[listName][0] as string;
    shown = undefined;
    drawTypos();
    prepare();
    ask();
  });
}
for (const id of ["swaps", "fold"]) {
  $(id).addEventListener("click", () => {
    $(id).setAttribute("aria-pressed", String(!on(id)));
    prepare();
    ask();
  });
}
typed.addEventListener("input", ask);
typed.addEventListener("scroll", () => {
  $("marks").scrollLeft = typed.scrollLeft;
});

// ---- How much faster ----

function drawHeadline() {
  $("task").textContent = say("task", { task: headline.task[language()], count: number(headline.words) });
  $("measured").textContent = say("measured", {
    machine: headline.machine,
    runtime: headline.runtime,
    date: new Date(headline.date).toLocaleDateString(language(), { dateStyle: "long", timeZone: "UTC" }),
  });
  const most = Math.max(...headline.others.map(({ factor }) => factor));
  $("headline").replaceChildren(
    ...headline.others.map(({ name, factor, language: written }) => {
      const bar = element("span");
      bar.className = "bar";
      bar.style.setProperty("--share", String(factor / most));
      const track = element("span", bar);
      track.className = "track";
      const label = element("span", name, " ", element("small", written));
      label.className = "name";
      return element("li", label, track, element("b", `${number(factor, factor < 10 ? 1 : 0)}×`));
    }),
  );
}

// ---- Copy ----

for (const button of document.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
  button.addEventListener("click", async () => {
    const done = await navigator.clipboard.writeText(button.dataset.copy as string).then(
      () => true,
      () => false,
    );
    $("said").textContent = say(done ? "copied" : "notCopied");
    if (!done) return;
    button.textContent = say("copied");
    setTimeout(() => {
      button.textContent = say("copy");
      $("said").textContent = "";
    }, 2000);
  });
}

// ---- Tabs and words ----

const tabs = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
function show(tab: HTMLButtonElement) {
  for (const one of tabs) {
    one.setAttribute("aria-selected", String(one === tab));
    one.tabIndex = one === tab ? 0 : -1;
    $(one.getAttribute("aria-controls") as string).hidden = one !== tab;
  }
}
for (const [at, tab] of tabs.entries()) {
  tab.addEventListener("click", () => {
    show(tab);
    history.replaceState(history.state, "", `#${tab.getAttribute("aria-controls")}`);
  });
  tab.addEventListener("keydown", (event) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const next = tabs[(at + step + tabs.length) % tabs.length] as HTMLButtonElement;
    if (step === 0) return;
    next.focus();
    next.click();
  });
}
const fromAddress = () =>
  show(tabs.find((tab) => `#${tab.getAttribute("aria-controls")}` === location.hash) ?? (tabs[0] as HTMLButtonElement));
addEventListener("hashchange", () => {
  fromAddress();
  if (location.hash === "#benchmarks") $("tab-benchmarks").scrollIntoView();
});

function speak() {
  for (const node of document.querySelectorAll<HTMLElement>("[data-say]"))
    node.textContent = say(node.dataset.say as Word);
  for (const node of document.querySelectorAll<HTMLElement>("[data-say-label]"))
    node.setAttribute("aria-label", say(node.dataset.sayLabel as Word));
  for (const node of document.querySelectorAll<HTMLElement>("[data-front]"))
    node.textContent = FRONT_WORDS[language()][node.dataset.front as keyof typeof FRONT_WORDS.en];
  for (const node of document.querySelectorAll<HTMLElement>("[data-en]"))
    node.textContent = node.dataset[language()] ?? "";
  $("site").setAttribute("aria-label", say("site"));
  const folder = language() === "ja" ? "ja/" : "";
  for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-docs]"))
    link.setAttribute("href", `docs/${folder}`);
  for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-guide]")) {
    const anchor = language() === "ja" ? link.dataset.anchorJa : link.dataset.anchor;
    link.setAttribute("href", `docs/${folder}guides/${link.dataset.guide}.html${anchor ? `#${anchor}` : ""}`);
  }
  for (const figure of document.querySelectorAll<HTMLImageElement>("[data-figure]"))
    figure.src = `figures/${figure.dataset.figure}${language() === "ja" ? ".ja" : ""}.svg`;
  const header = document.querySelector("kazoku-page-header") as HTMLElement & { texts: unknown };
  header.texts = Object.fromEntries(
    Object.entries(WORDS).map(([name, words]) => [
      name,
      { name: "Ludishtein", what: words.what, description: words.description },
    ]),
  );
  const credits = document.querySelector("kazoku-page-credits") as HTMLElement & { credits: unknown };
  credits.credits = Object.fromEntries(
    Object.entries(WORDS).map(([name, words]) => [
      name,
      [words.credits, { text: words.licences, href: "licences.txt" }],
    ]),
  );
  drawCode();
  drawAnswer();
  showTime();
  drawHeadline();
  drawWay();
  drawCards();
  duplicates();
  drawBenchmarks();
  drawRanking();
}
new MutationObserver(speak).observe(document.documentElement, { attributeFilter: ["lang"] });

setUpBenchmarks();
void setUpRanking();
fromAddress();
drawTypos();
speak();
prepare();
