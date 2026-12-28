// Several tests: a line for each, with a dot for every package. The name of a test opens it.
import { figure } from "../../compare/figures.mjs";
import { element } from "../dom.js";
import { aboutPackage, axis, besideOf, besideText, bestFirst, gridLines, logScale, oursLast, sign } from "./parts.js";
import type { Tests } from "./types.js";
import type { View } from "./view.js";
import { say, t } from "./words.js";

export function strips(data: Tests, tests: number[], { state, tip, change }: View) {
  const scale = logScale(tests.flatMap((test) => bestFirst(data, test).map(({ values }) => values[test] as number)));
  /** The line to compare with, on a row of its own with its words and on every strip. */
  const across = () => {
    if (!data.line) return [];
    const line = element("i");
    line.className = "lg-tick lg-across";
    line.style.setProperty("--at", String(scale.at(data.line.value)));
    return [line];
  };
  const box = element("div");
  box.className = "lg-strips";
  const light = (name: string) => {
    for (const dot of box.querySelectorAll<HTMLElement>("[data-name]"))
      dot.toggleAttribute("data-lit", dot.dataset.name === (name || state.follow));
  };
  const top = element("div", axis(scale, data.symbol));
  if (data.line) {
    const words = element("b", `◂ ${data.line.label}`);
    words.style.setProperty("--at", String(scale.at(data.line.value)));
    words.className = "lg-line-words";
    top.prepend(words);
  }
  top.className = "lg-top";
  const beside = element("span", say("is"));
  beside.className = "lg-beside";
  const head = element("div", element("span"), top, beside);
  head.className = "lg-head";
  box.append(head);
  for (const test of tests) {
    const all = bestFirst(data, test);
    const track = element("div", ...gridLines(scale), ...across());
    track.className = "lg-track";
    track.setAttribute("aria-hidden", "true");
    const places = oursLast(all).map((one) => {
      const mark = sign(one.sign, { hollow: one.wrong?.includes(test) });
      const at = scale.at(one.values[test] as number);
      mark.dataset.name = one.name;
      mark.style.setProperty("--at", String(at));
      track.append(mark);
      return { one, at };
    });
    track.addEventListener("pointermove", ({ clientX, clientY }) => {
      const { left, width } = track.getBoundingClientRect();
      const at = (clientX - left) / width;
      const nearest = places.toSorted((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0];
      light(nearest.one.name);
      tip.show(aboutPackage(data, nearest.one, test), clientX, clientY);
    });
    track.addEventListener("pointerleave", () => {
      light("");
      tip.hide();
    });
    const name = element("button", data.tests[test].label);
    name.type = "button";
    name.className = "fam-button";
    name.title = say("open");
    name.addEventListener("click", () => change({ test }));
    const ours = all.find((one) => one.sign === "ours");
    const other = all.find((one) => one.sign !== "ours" && !one.wrong?.includes(test));
    const beside = other && besideText(data, other, test);
    const named = [ours, other]
      .filter((one) => one !== undefined)
      .flatMap((one, i) => [
        i ? t(", ", "、") : "",
        element("span", `${one.name} ${figure(one.values[test] as number)}`),
      ]);
    const under = element("small", ...named);
    const row = element("div", name, track, besideOf(beside?.words, beside?.slower), under);
    row.className = "lg-strip";
    box.append(row);
  }
  light("");
  return box;
}
