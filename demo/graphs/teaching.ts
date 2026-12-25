// A teaching figure in the page itself: its words can be selected, and it has the page's fonts and colours. The file is for GitHub
// and for a page without scripts, so it has its own title, background and styles, which are left out here.
import { COLOURS, colours, SHAPES } from "../../scripts/figures/drawing.mjs";
import { element } from "../dom.js";

const { surface: _surface, ink: _ink, muted: _muted, rule: _rule, ...light } = COLOURS.light;
const { surface: _dark, ink: _inkDark, muted: _mutedDark, rule: _ruleDark, ...dark } = COLOURS.dark;
export const TEACHING_STYLE = `
.lt{margin:1.5rem 0;padding:1rem 1.1rem;border:1px solid var(--rule);border-radius:var(--radius,16px);background:var(--surface);color:var(--ink);max-width:none}
.lt figcaption{font-size:1.2rem;font-weight:700;color:var(--ink);text-align:start;max-width:600px;margin:0 auto .5rem;line-height:1.3;word-break:auto-phrase;text-wrap:balance}
.lt svg{display:block;width:100%;max-width:600px;height:auto;margin:0 auto;font-family:inherit;${colours(light)}}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .lt svg{${colours(dark)}}}
:root[data-theme="dark"] .lt svg{${colours(dark)}}
.lt svg{${SHAPES}}
`;
/** The height that the title takes in the file. */
const TITLE = 50;
const MARGIN = 14;

export function teaching(file: string, name: string, words: string) {
  const svg = document.importNode(
    new DOMParser().parseFromString(file, "image/svg+xml").documentElement,
    true,
  ) as unknown as SVGSVGElement;
  const title = svg.querySelector("title")?.textContent ?? "";
  for (const part of svg.querySelectorAll(":scope>:is(title,style,.surface)")) part.remove();
  svg.querySelector(":scope>text")?.remove();
  const { width, height } = svg.viewBox.baseVal;
  svg.setAttribute("viewBox", `${MARGIN} ${TITLE} ${width - 2 * MARGIN} ${height - TITLE - MARGIN}`);
  for (const part of ["width", "height", "aria-labelledby"]) svg.removeAttribute(part);
  svg.setAttribute("aria-label", words);
  const figure = element("figure", element("figcaption", title), svg);
  figure.className = "lt";
  figure.dataset.figure = name;
  return figure;
}
