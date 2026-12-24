// The search of the first tab, in a worker of its own, so that loading a long list and building its index never holds up the page.
import { fold, type Matcher, matcher } from "../src/index.js";
import countries from "./countries.txt";
import colours from "./css-colours.txt";
import commands from "./git-commands.txt";

export type ListName = "dictionary" | "japanese" | "countries" | "colours" | "commands";
export type Asked = { list: ListName; swaps: boolean; fold: boolean } | { turn: number; typed: string; limit: number };
export type Answered =
  | { ready: number }
  | { turn: number; found: { word: string; distance: number }[] }
  | { turn: number; microseconds: number };

const lines = (text: string) => text.split("\n").filter(Boolean);
const loaded = new Map<ListName, Promise<string[]>>();

async function load(name: ListName): Promise<string[]> {
  if (name === "countries") return lines(countries);
  if (name === "colours") return lines(colours);
  if (name === "commands") return lines(commands);
  if (name === "japanese") return lines(await (await fetch(new URL("japanese.txt", import.meta.url))).text());
  const { body } = await fetch(new URL("dictionary.txt.gz", import.meta.url));
  return lines(await new Response((body as ReadableStream).pipeThrough(new DecompressionStream("gzip"))).text());
}

let lookup: Matcher | undefined;
let wanted = 0;
let timer = 0;

addEventListener("message", async ({ data }: MessageEvent<Asked>) => {
  clearTimeout(timer);
  if ("list" in data) {
    const build = ++wanted;
    lookup = undefined;
    let words = loaded.get(data.list);
    if (words === undefined) {
      words = load(data.list);
      loaded.set(data.list, words);
    }
    const list = await words;
    if (build !== wanted) return;
    lookup = matcher(list, { swaps: data.swaps, normalize: data.fold ? fold : undefined });
    postMessage({ ready: list.length });
    return;
  }
  const find = lookup;
  if (find === undefined) return;
  const { turn, typed, limit } = data;
  postMessage({ turn, found: find.search(typed, 5, limit) });
  // Timed after the answer is sent, and for no more than a few milliseconds, so that typing is never held up.
  timer = setTimeout(() => {
    const start = performance.now();
    let runs = 0;
    let spent = 0;
    do {
      for (let i = 0; i < 64; i++) find(typed, limit);
      runs += 64;
      spent = performance.now() - start;
    } while (spent < 8);
    postMessage({ turn, microseconds: (spent * 1000) / runs });
  }, 30);
});
