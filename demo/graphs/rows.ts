// One or two bars for each row, in groups.
import { element } from "../dom.js";
import { besideOf, gridLines, legend, logScale, plainScale } from "./parts.js";
import type { Rows } from "./types.js";

function whole(at: number) {
  const bar = element("i");
  bar.className = "lg-bar lg-whole";
  bar.style.setProperty("--at", String(at));
  return bar;
}
export function rows(data: Rows) {
  const box = element("div");
  box.className = "lg-columns";
  if (!data.rows.some((row) => row.beside)) box.dataset.plain = "";
  if (data.series.length > 1) box.append(legend(data.series.map(({ name, sign }) => ({ kind: sign, words: name }))));
  for (const [group, name] of data.groups.entries()) {
    const here = data.rows.filter((row) => row.group === group);
    const values = here.flatMap((row) => row.values);
    // Shares have one scale in every group, with a bar behind them for the whole. Times have a unit of their own in each group.
    const scale = data.log ? logScale(values) : plainScale(values, data.most);
    const list = element(
      "ul",
      ...here.map((row) => {
        const track = element("div", ...(data.log ? gridLines(scale) : [whole(scale.at(1))]));
        track.className = "lg-track";
        for (const [i, value] of row.values.entries()) {
          const bar = element("i");
          bar.className = data.log ? "lg-sign" : "lg-bar";
          bar.dataset.sign = data.series[i].sign;
          bar.style.setProperty("--at", String(scale.at(value)));
          track.append(bar);
        }
        const shown = element("span", row.shown.join(" · "));
        shown.className = "lg-value";
        return element("li", element("div", row.label), track, shown, besideOf(row.beside));
      }),
    );
    list.className = "lg-bars lg-rows";
    list.dataset.series = String(data.series.length);
    const heading = element("b", name);
    heading.className = "lg-group";
    box.append(heading, list);
  }
  return box;
}
