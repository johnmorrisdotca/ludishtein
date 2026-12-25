// On a page of the documentation: puts a live graph in the place of each picture that there are figures for, and the drawing itself
// in the place of each teaching figure. The picture stays where a file does not load, and on a page without scripts.
import { language } from "../dom.js";
import { graph } from "./figure.js";
import { STYLE } from "./style.js";
import { TEACHING_STYLE, teaching } from "./teaching.js";

const pictures = [...document.querySelectorAll<HTMLImageElement>('main img[src*="images/"]')].flatMap((picture) => {
  const [, learn, name] = /\/images\/(learn\/)?([\w-]+?)(?:\.ja)?\.svg$/.exec(picture.src) ?? [];
  return name ? [{ picture, name, learn }] : [];
});
if (pictures.length) {
  let moved = false;
  for (const event of ["wheel", "touchmove", "keydown", "pointerdown"])
    addEventListener(event, () => (moved = true), { once: true, passive: true });
  document.head.append(Object.assign(document.createElement("style"), { textContent: STYLE + TEACHING_STYLE }));
  await Promise.all(
    pictures.map(async ({ picture, name, learn }) => {
      try {
        const answer = await fetch(learn ? picture.src : new URL(`graphs/${language()}/${name}.json`, import.meta.url));
        if (!answer.ok) return;
        const figure = learn ? teaching(await answer.text(), name, picture.alt) : graph(await answer.json(), name);
        (picture.closest("p") ?? picture).replaceWith(figure);
        // The graph is not as high as the picture was, so a link to a heading has to find its place again.
        if (!moved) document.querySelector(":target")?.scrollIntoView();
      } catch (error) {
        console.error(error);
      }
    }),
  );
}
