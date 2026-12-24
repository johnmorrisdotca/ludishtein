// A table with a mark or a colour in each cell, and more about a cell under the pointer.
import { element } from "../dom.js";
import type { Grid } from "./types.js";
import type { View } from "./view.js";

export function grid(data: Grid, { tip }: View) {
  const head = element("tr", heading(data.corner, "col"));
  for (const { label, name, upright } of data.columns) {
    const cell = heading(upright ? "" : label, "col");
    if (upright) {
      const words = element("span", label);
      words.className = "lg-upright";
      cell.append(words);
    }
    if (name !== label) {
      cell.title = name;
      cell.setAttribute("aria-label", name);
    }
    head.append(cell);
  }
  const body = data.rows.map(({ label, number, ours, cells }) => {
    const name = heading(number === undefined ? label : `${number}. ${label}`, "row");
    const row = element("tr", name);
    if (ours) row.dataset.ours = "";
    for (const [at, { text, about, shade, few }] of cells.entries()) {
      const cell = element("td", text);
      const { sign } = data.columns[at];
      if (sign) cell.dataset.sign = sign;
      if (shade !== undefined) {
        cell.dataset.side = shade > 0 ? "more" : shade < 0 ? "less" : "even";
        cell.style.setProperty("--shade", `${Math.round(Math.abs(shade) * 120)}%`);
      }
      if (few) cell.dataset.few = "";
      if (about) {
        cell.setAttribute("aria-label", about);
        cell.addEventListener("pointermove", ({ clientX, clientY }) => tip.show([about], clientX, clientY));
        cell.addEventListener("pointerleave", tip.hide);
      }
      row.append(cell);
    }
    return row;
  });
  const table = element("table", element("thead", head), element("tbody", ...body));
  table.className = "lg-grid";
  const box = element("div", table);
  box.className = "lg-table";
  box.tabIndex = 0;
  box.setAttribute("role", "region");
  box.setAttribute("aria-label", data.title);
  return element("div", ...meaning(data), box);
}
/** What the marks in the cells mean. */
export function meaning({ marks }: Grid) {
  if (!marks) return [];
  const row = element("p", ...marks.map(({ text, name }) => element("span", `${text} ${name}`)));
  row.className = "lg-legend";
  return [row];
}
function heading(words: string, scope: "col" | "row") {
  const cell = element("th", words);
  cell.scope = scope;
  return cell;
}
