// Draws the teaching figures of the Learn pages: docs/images/learn/<name>.svg in English and <name>.ja.svg in Japanese.
// Every number in them is calculated here. Run again, it writes the same bytes.

import { mkdirSync, writeFileSync } from "node:fs";
import { comparingFigures } from "./figures/comparing.mjs";
import { EDGE, SIZE, STYLE, safe, text, WIDTH } from "./figures/drawing.mjs";
import { editDistanceFigures } from "./figures/edit-distance.mjs";
import { guideFigures } from "./figures/guides.mjs";
import { jaroFigures } from "./figures/jaro.mjs";
import { searchingFigures } from "./figures/searching.mjs";

const OUT = "docs/images/learn";

const FIGURES = {
  ...editDistanceFigures,
  ...jaroFigures,
  ...searchingFigures,
  ...comparingFigures,
  ...guideFigures,
};

mkdirSync(OUT, { recursive: true });
for (const [name, draw] of Object.entries(FIGURES)) {
  for (const language of ["en", "ja"]) {
    const { title, height, out } = draw((en, ja) => (language === "ja" ? ja : en));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH * 1.25}" height="${height * 1.25}" lang="${language}" role="img" aria-labelledby="title"><title id="title">${safe(title)}</title><style>${STYLE}</style><rect width="${WIDTH}" height="${height}" class="surface"/>${text(EDGE, 40, title, { size: SIZE.title, bold: true })}${out}</svg>\n`;
    writeFileSync(`${OUT}/${name}${language === "ja" ? ".ja" : ""}.svg`, svg);
  }
}
