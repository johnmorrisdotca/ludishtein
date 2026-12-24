// One test: every package, the best first, as bars from zero or as dots on a logarithmic scale.
import { element } from "../dom.js";
import {
  aboutPackage,
  axis,
  besideOf,
  besideText,
  bestFirst,
  farApart,
  gridLines,
  logScale,
  plainScale,
  sign,
  valueText,
} from "./parts.js";
import type { Tests } from "./types.js";
import type { View } from "./view.js";
import { say } from "./words.js";

/** The values of a test are too far apart for bars, unless bars were chosen. */
export const canChoose = (data: Tests, test: number) =>
  farApart(bestFirst(data, test).map(({ values }) => values[test] as number));

export function bars(data: Tests, test: number, { state, tip }: View) {
  const all = bestFirst(data, test);
  const values = all.map((one) => one.values[test] as number);
  const scale = canChoose(data, test) && !state.linear ? logScale(values) : plainScale(values);
  const beside = all.map((one) => (data.noted ? undefined : besideText(data, one, test)));
  const rows = all.map((one, i) => {
    const mark = sign(one.sign, { hollow: one.wrong?.includes(test) });
    const track = element("div", ...gridLines(scale));
    track.className = "lg-track";
    track.style.setProperty("--at", String(scale.at(values[i])));
    if (scale.log) track.append(mark);
    else {
      const bar = element("i");
      bar.className = "lg-bar";
      bar.dataset.sign = one.sign;
      track.append(bar);
    }
    const name = element("b", one.name);
    const about = element("small", [one.version, one.language].filter(Boolean).join(" · "));
    const value = element("span", valueText(data, one, test));
    value.className = "lg-value";
    const last = besideOf(beside[i]?.words, beside[i]?.slower);
    if (data.noted) last.append(one.note ?? "");
    const row = element(
      "li",
      element("div", ...(one.rank ? [`${one.rank} `] : []), name, " ", about),
      track,
      value,
      last,
    );
    row.dataset.sign = one.sign;
    if (one.name === state.follow) row.dataset.lit = "";
    row.addEventListener("pointermove", ({ clientX, clientY }) =>
      tip.show(aboutPackage(data, one, test), clientX, clientY),
    );
    row.addEventListener("pointerleave", tip.hide);
    return row;
  });
  const list = element("ol", ...rows);
  list.className = "lg-bars";
  const head = element("li", element("div"), element("div", axis(scale, data.symbol)), element("span"));
  const what = element("span", data.noted ?? (beside.some(Boolean) ? say("is") : ""));
  what.className = "lg-beside";
  head.append(what);
  head.className = "lg-head";
  head.setAttribute("aria-hidden", "true");
  list.prepend(head);
  const box = element("div", list);
  box.className = "lg-columns";
  if (!data.noted && !beside.some(Boolean)) box.dataset.plain = "";
  return box;
}
