// On a page of the documentation: puts a live graph in the place of each picture that there are figures for. The picture stays
// where a figure's file does not load, and on a page without scripts.
import { language } from "../dom.js";
import { graph } from "./figure.js";
import { STYLE } from "./style.js";

const pictures = [...document.querySelectorAll<HTMLImageElement>('main img[src*="images/"]')].flatMap((picture) => {
  const name = /\/images\/([\w-]+?)(?:\.ja)?\.svg$/.exec(picture.src)?.[1];
  return name ? [{ picture, name }] : [];
});
if (pictures.length) {
  let moved = false;
  for (const event of ["wheel", "touchmove", "keydown", "pointerdown"])
    addEventListener(event, () => (moved = true), { once: true, passive: true });
  document.head.append(Object.assign(document.createElement("style"), { textContent: STYLE }));
  await Promise.all(
    pictures.map(async ({ picture, name }) => {
      try {
        const answer = await fetch(new URL(`graphs/${language()}/${name}.json`, import.meta.url));
        if (!answer.ok) return;
        (picture.closest("p") ?? picture).replaceWith(graph(await answer.json(), name));
        // The graph is not as high as the picture was, so a link to a heading has to find its place again.
        if (!moved) document.querySelector(":target")?.scrollIntoView();
      } catch (error) {
        console.error(error);
      }
    }),
  );
}
