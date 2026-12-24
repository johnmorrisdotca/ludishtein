// What every part of the page finds, makes and writes its elements and numbers with.
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const language = () => (document.documentElement.lang === "ja" ? "ja" : "en");
export const number = (value: number, digits = 0) =>
  value.toLocaleString(language(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const element = <K extends keyof HTMLElementTagNameMap>(tag: K, ...children: (Node | string)[]) => {
  const made = document.createElement(tag);
  made.append(...children);
  return made;
};
