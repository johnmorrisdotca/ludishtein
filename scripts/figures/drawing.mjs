// The size, colours and shapes every figure is drawn with.

export const WIDTH = 480;
export const EDGE = 20;
const FONT = `system-ui, -apple-system, "Segoe UI", Roboto, "Hiragino Sans", "Noto Sans JP", "Yu Gothic UI", Meiryo, sans-serif`;
export const SIZE = { title: 23, body: 18, small: 16.5 };

// The colours of the graphs of the benchmarks. Green and ochre stay apart for every kind of colour vision, on both backgrounds. The
// dark green is a little darker than on the graphs, because of the white letters in it. `on` is the ink on green, `ontwo` on ochre.
export const COLOURS = {
  light: {
    surface: "#fbf8f1",
    ink: "#1f2320",
    muted: "#5f635c",
    rule: "#d3ccbb",
    tile: "#f0eadc",
    one: "#12704a",
    onesoft: "#d3e8dc",
    two: "#c4760a",
    twosoft: "#f6e3c6",
    pale: "#8fc2a8",
    on: "#ffffff",
    ontwo: "#111411",
  },
  dark: {
    surface: "#1d201e",
    ink: "#ece8dc",
    muted: "#aeaba1",
    rule: "#454943",
    tile: "#2b2f2c",
    one: "#268059",
    onesoft: "#1b4231",
    two: "#c98500",
    twosoft: "#533a10",
    pale: "#3f6f5a",
    on: "#ffffff",
    ontwo: "#111411",
  },
};

// Drawing.

export const safe = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const round = (n) => Number(n.toFixed(2));

export function text(x, y, words, { size = SIZE.body, bold = false, ink = "ink", at = "start" } = {}) {
  return `<text x="${round(x)}" y="${round(y)}" font-size="${size}"${bold ? ` font-weight="700"` : ""}${at === "start" ? "" : ` text-anchor="${at}"`}${ink === "ink" ? "" : ` class="${ink}"`}>${safe(words)}</text>`;
}

export const lines = (x, y, all, options = {}) =>
  all
    .map((words, i) =>
      words === ""
        ? ""
        : text(x, y + i * (options.step ?? Math.round((options.size ?? SIZE.body) * 1.35)), words, options),
    )
    .join("");

// A letter in a box, by its centre. Kinds: plain; one and two, filled with a colour; onesoft and twosoft, tinted with a
// frame; ghost, a dashed empty place.
export function tile(cx, cy, letter, { size = 44, kind = "plain", font = size * 0.52, bold = kind !== "plain" } = {}) {
  const half = size / 2;
  const box = `<rect x="${round(cx - half)}" y="${round(cy - half)}" width="${size}" height="${size}" rx="${round(size * 0.16)}" class="box-${kind}"/>`;
  return (
    box +
    (letter === ""
      ? ""
      : text(cx, cy + font * 0.35, letter, {
          size: round(font),
          bold,
          ink: kind === "one" ? "on" : kind === "two" ? "ontwo" : "ink",
          at: "middle",
        }))
  );
}

export const line = (x1, y1, x2, y2, { ink = "muted", width = 2, dash = "" } = {}) =>
  `<line x1="${round(x1)}" y1="${round(y1)}" x2="${round(x2)}" y2="${round(y2)}" class="line-${ink}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;

export function arrow(x1, y1, x2, y2, { ink = "muted", width = 2.5, head = 10 } = {}) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const point = (back, side) =>
    `${round(x2 - back * Math.cos(angle) + side * Math.sin(angle))},${round(y2 - back * Math.sin(angle) - side * Math.cos(angle))}`;
  return `${line(x1, y1, x2 - head * 0.8 * Math.cos(angle), y2 - head * 0.8 * Math.sin(angle), { ink, width })}<polygon points="${point(0, 0)} ${point(head, head * 0.55)} ${point(head, -head * 0.55)}" class="${ink}"/>`;
}

export const box = (x, y, width, height, kind = "panel", radius = 10) =>
  `<rect x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}" rx="${radius}" class="box-${kind}"/>`;

export const colours = (set) =>
  Object.entries(set)
    .map(([name, value]) => `--${name}:${value}`)
    .join(";");
/** The look of every shape, and of the letters but for their font, for a figure in a page. */
export const SHAPES =
  `text{fill:var(--ink)}text.muted{fill:var(--muted)}text.on{fill:var(--on)}text.ontwo{fill:var(--ontwo)}line,path{stroke-linecap:round;stroke-linejoin:round;fill:none}` +
  ["ink", "muted", "rule", "one", "two"]
    .map(
      (name) => `.line-${name}{stroke:var(--${name})}polygon.${name},circle.${name},rect.${name}{fill:var(--${name})}`,
    )
    .join("") +
  `.surface{fill:var(--surface)}.box-plain{fill:var(--tile)}.box-one{fill:var(--one)}.box-two{fill:var(--two)}.box-onesoft{fill:var(--onesoft);stroke:var(--one);stroke-width:2}.box-twosoft{fill:var(--twosoft);stroke:var(--two);stroke-width:2}` +
  `.box-ghost{fill:none;stroke:var(--muted);stroke-width:2;stroke-dasharray:4 4}.box-panel{fill:none;stroke:var(--rule);stroke-width:1.5}.box-wash{fill:var(--onesoft)}.box-pale{fill:var(--pale)}.box-off{fill:var(--tile)}.box-band{fill:var(--onesoft)}.box-diamond{fill:var(--ink);stroke:var(--surface);stroke-width:2}.box-mark{fill:none;stroke:var(--one);stroke-width:2.5}.box-strong{fill:none;stroke:var(--ink);stroke-width:2}.wash{fill:var(--onesoft);opacity:.6}.onecircle{fill:var(--surface);stroke:var(--one);stroke-width:3}.offcircle{fill:var(--surface);stroke:var(--muted);stroke-width:1.5}.ring{fill:none;stroke:var(--two);stroke-width:3}.ring-surface{stroke:var(--surface);stroke-width:2}.ring-two{fill:var(--surface);stroke:var(--two);stroke-width:2.5}`;
export const STYLE = `:root{${colours(COLOURS.light)}}@media (prefers-color-scheme:dark){:root{${colours(COLOURS.dark)}}}${SHAPES.replace("text{", `text{font-family:${FONT};`)}`;
