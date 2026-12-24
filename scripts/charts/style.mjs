import { spaced } from "../../compare/figures.mjs";

// The same sizes and colours as the teaching figures.
export const WIDTH = 480;
export const EDGE = 20;
export const INSIDE = WIDTH - 2 * EDGE;
const FONT = `system-ui, -apple-system, "Segoe UI", Roboto, "Hiragino Sans", "Noto Sans JP", "Yu Gothic UI", Meiryo, sans-serif`;
export const SIZE = { title: 23, body: 18, small: 16.5 };
const COLOURS = {
  light: {
    surface: "#fbf8f1",
    ink: "#1f2320",
    muted: "#5f635c",
    rule: "#d3ccbb",
    tile: "#f0eadc",
    one: "#12704a",
    two: "#c4760a",
    other: "#8b8e85",
  },
  dark: {
    surface: "#1d201e",
    ink: "#ece8dc",
    muted: "#aeaba1",
    rule: "#454943",
    tile: "#2b2f2c",
    one: "#2b8a63",
    two: "#c98500",
    other: "#85877f",
  },
};
const colours = (set) =>
  Object.entries(set)
    .map(([name, value]) => `--${name}:${value}`)
    .join(";");
export const STYLE = `:root{${colours(COLOURS.light)}}@media (prefers-color-scheme:dark){:root{${colours(COLOURS.dark)}}}text{font-family:${FONT};fill:var(--ink)}.muted{fill:var(--muted)}.surface{fill:var(--surface)}.tile{fill:var(--tile)}${["one", "two", "other"].map((name) => `.${name}{fill:var(--${name})}.line-${name}{stroke:var(--${name});fill:none}.ring-${name}{fill:var(--surface);stroke:var(--${name})}`).join("")}.halo{stroke:var(--surface);stroke-width:2}.clear{fill-opacity:.62}.rule{stroke:var(--rule);stroke-width:1}.edge{stroke:var(--muted);stroke-width:1.5}.over{paint-order:stroke;stroke:var(--surface);stroke-width:5}.dash{stroke:var(--muted);stroke-width:1.5;stroke-dasharray:6 4}polyline{stroke-width:2;stroke-linejoin:round;stroke-linecap:round}`;
/** Red, for a graph that shows where ours is slower. It never stands alone: such a mark is an open ring as well, or has ▾ or the word beside it. */
export const SLOWER =
  "<style>:root{--slower:#b5452c}@media (prefers-color-scheme:dark){:root{--slower:#e08a72}}.slower{fill:var(--slower)}.ring-slower{fill:var(--surface);stroke:var(--slower)}</style>";

// ---- Text ----

export const safe = (text) => spaced(String(text)).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const round = (n) => Number(n.toFixed(1));

// About how wide a text is, in the widest of the fonts it may be shown in.
export const wide = (letter) =>
  letter > "\u2e7f"
    ? 1
    : /[iljI.,:;|!'()[\] ·]/.test(letter)
      ? 0.29
      : /[frt\-/]/.test(letter)
        ? 0.37
        : /[mwMW×µ]/.test(letter)
          ? 0.84
          : /[A-Z]/.test(letter)
            ? 0.68
            : 0.565;
export const widthOf = (text, size, bold = false) =>
  Array.from(spaced(text)).reduce((sum, letter) => sum + wide(letter), 0) * size * (bold ? 1.05 : 1);

const [HIRA, KATA, KANJI, SHUT] = [
  "[\\u3041-\\u309f]",
  "[\\u30a1-\\u30fa\\u30fc]",
  "[\\u3005\\u3400-\\u9fff]",
  "[、。，．：；？！・〜]",
];
const RUN = `(?:${KANJI}{0,2}${KATA}+|${KANJI}+)`;

/** What stays on one line: a short bracket; a number and what it counts; a name or a word and the small words after it. */
const PIECE = new RegExp(
  [
    `（[^（）]{1,12}）${HIRA}*${SHUT}*`,
    "\\([^()\\u2e80-\\uffff]{1,16}\\)[,.:;]*\\s*",
    `[（「]?(?:[約全各] ?)?[\\d,.]+(?:〜[\\d,.]+)? ?か?${RUN}${HIRA}*[）」]*${HIRA}*${SHUT}*`,
    `[\\d,.]+ (?:[kMG]?B|[µm]s)[,.:;]*(?: ?${HIRA}+)?${SHUT}*\\s*`,
    `[（「]?[^\\s\\u2e80-\\uffff]+(?: ?${HIRA}+)?[）」]*${HIRA}*${SHUT}*\\s*`,
    `[（「]?(?:${RUN}${HIRA}*|${HIRA}+)[）」]*${HIRA}*${SHUT}*\\s*`,
    "[^]",
  ].join("|"),
  "g",
);
const LETTER = /[（「]?[\u2e80-\uffff][、。，）」：]*|[^\s\u2e80-\uffff]+?-|[^\s\u2e80-\uffff]+\s*|\s+/g;

const piecesOf = (text) => spaced(text).match(PIECE) ?? [];
/** Breaks a text into lines between its pieces. A piece that is too long for a line breaks after a hyphen, or in Japanese after any letter, but never before a mark that closes something. */
export function wrap(text, width, size, bold = false) {
  const pieces = piecesOf(text).flatMap((piece) =>
    widthOf(piece.trimEnd(), size, bold) > width ? piece.match(LETTER) : [piece],
  );
  const lines = [""];
  for (const piece of pieces) {
    if (lines.at(-1) && widthOf(lines.at(-1) + piece.trimEnd(), size, bold) > width) lines.push("");
    lines[lines.length - 1] += piece;
  }
  return lines.map((line) => line.trim());
}

/** The same in as many lines, but with none of them left nearly empty at the end. */
function balance(text, width, size, bold, always) {
  let lines = wrap(text, width, size, bold);
  if (lines.length < 2 || (!always && widthOf(lines.at(-1), size, bold) > width / 4)) return lines;
  // Not so narrow that the name of a package would break.
  const least = Math.max(
    width / 2,
    ...piecesOf(text)
      .map((piece) => widthOf(piece.trimEnd(), size, bold))
      .filter((wide) => wide <= width),
  );
  for (let narrower = width - 8; narrower > least; narrower -= 8) {
    const next = wrap(text, narrower, size, bold);
    if (next.length > lines.length) break;
    lines = next;
  }
  return lines;
}

export function write(x, y, words, { size = SIZE.small, bold = false, ink = "", at = "start" } = {}) {
  return `<text x="${round(x)}" y="${round(y)}" font-size="${size}"${bold ? ` font-weight="700"` : ""}${at === "start" ? "" : ` text-anchor="${at}"`}${ink ? ` class="${ink}"` : ""}>${safe(words)}</text>`;
}
export const paragraph = (y, words, options = {}) => {
  const { size = SIZE.small, step = Math.round(size * 1.35) } = options;
  const lines = balance(words, INSIDE, size, options.bold, size === SIZE.title);
  return {
    out: lines.map((line, at) => write(EDGE, y + at * step, line, options)).join(""),
    next: y + lines.length * step,
  };
};

export const thousands = (value) => value.toLocaleString("en");
