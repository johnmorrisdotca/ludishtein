---
title: "Platforms"
section: how-to
order: 14
description: "Where the JavaScript version runs: Node, Bun, Deno, browsers, workers and servers, and how to load it in each."
---

The JavaScript package has no dependencies. It uses no API of Node or of a browser, so it runs almost anywhere. [Languages](languages.md) covers the C++, Python and Rust versions.

## Tested

The tests run on these:

| Platform | Versions |
|---|---|
| Node | 22 and 24 |
| Bun | current |
| Deno | current |
| Chrome and Edge | Chromium, in Playwright |
| Firefox | in Playwright |
| Safari | WebKit, in Playwright |
| Web workers | in the three browsers above |

All of them give the same answers, with one exception. Most emoji take up two units in a JavaScript string, so a string that is cut in the wrong place can end with half of one. Firefox's own `normalize()` changes that half to `�`, and the other engines keep it. `fold` uses `normalize()`, so for such a string it gives a different result in Firefox.

## Expected to work, not tested

| Platform | Why |
|---|---|
| Service workers | They run the same JavaScript as the page. |
| Server functions, such as Cloudflare Workers and Vercel Functions | The package needs no file, network or Node module. |
| Electron | It is Chromium and Node. |
| React Native | The package needs nothing outside the JavaScript language. |
| Older browsers | The code is ES2022. Your bundler can compile it for the browsers you support. |

If it does not work on one of them, please [open an issue](https://github.com/johnmorrisdotca/ludishtein/issues).

## Speed on each platform

<!-- bench:platforms -->

10,000 words, within 2 edits, in µs, and the distance of two strings of 8 characters, in ns. ludishtein against fastest-levenshtein.

| Platform | Engine | Lookup | fastest-levenshtein | ludishtein is | Two strings | fastest-levenshtein | ludishtein is |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Node 22.22.0 | V8 12.4.254.21 | **0.476** | 186 | 392× faster | **13.6** | 38.9 | 2.8× faster |
| Node 24.24.0 | V8 13.6.233.17 | **0.474** | 189 | 398× faster | **14.2** | 38.6 | 2.7× faster |
| Node 26.15.1 | V8 14.6.202.34 | **0.494** | 191 | 387× faster | **14.4** | 40.4 | 2.7× faster |
| Bun 1.5.0 | JavaScriptCore | **0.508** | 157 | 309× faster | **10.3** | 23.7 | 2.2× faster |
| Deno 2.9.10 | V8 15.8.62.23 | **0.485** | 178 | 367× faster | **14.3** | 34.2 | 2.3× faster |
| Chromium 156.0.8078.4 | V8 | **0.475** | 167 | 351× faster | **9.96** | 30.6 | 3.0× faster |
| Firefox 157.0 | SpiderMonkey | **0.826** | 224 | 271× faster | **23.0** | 46.3 | 2.0× faster |
| WebKit 27.2 | JavaScriptCore | **0.528** | 154 | 291× faster | **10.2** | 24.3 | 2.3× faster |

Every checked result was correct on all of them.

Apple M5 Max, 24 December 2026.

<!-- /bench:platforms -->

![Graph: the time of a lookup, and of one pair of words, on each runtime and browser, beside fastest-levenshtein.](../images/platforms.svg)

## Install and import

[Installation](installation.md) has the command for each package manager. The import is the same everywhere:

```ts
import { closest } from "@johnmorrisdotca/ludishtein";

console.log(closest("ndoe", ["bun", "deno", "node"], 1, { swaps: true })?.word);
// node
```

In Deno you can also import from `npm:@johnmorrisdotca/ludishtein`, without installing it first.

## ES modules and CommonJS

The package is ES modules only. From Node 22.12, `require` loads it as well:

```js no-check
const { closest } = require("@johnmorrisdotca/ludishtein");
```

In an older Node 22, use `await import("@johnmorrisdotca/ludishtein")` inside an `async` function.

## From a CDN

```html
<script type="module">
  import { closest } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/ludishtein@1/+esm";

  console.log(closest("Otawa", ["Halifax", "Ottawa", "Toronto"]).word);
</script>
```

There is no build that adds a global variable for a `<script>` without `type="module"`. [In a web page](in-a-web-page.md) has a complete page to copy.

## In a worker

Create the matcher for a very long list in a worker, so that the page does not freeze while the index is built. This is `worker.js`:

```js no-check
import { matcher } from "@johnmorrisdotca/ludishtein";

let didYouMean;

onmessage = ({ data }) => {
  if (data.words) didYouMean = matcher(data.words, { swaps: true });
  else postMessage(didYouMean(data.typed, 2));
};
```

And the page:

```js no-check
const words = await (await fetch("words.json")).json();
const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });

worker.onmessage = ({ data }) => console.log(data?.word);
worker.postMessage({ words });
worker.postMessage({ typed: "comit" });
```

Send the words, not the matcher. A matcher is a function, and functions cannot be sent between threads.

To use several workers for a large batch, [`/parallel`](api.md#many-at-once-on-every-core) starts and ends them for you.

## TypeScript

The types come with the package. They are checked with TypeScript 5.9, with `"moduleResolution"` set to `"nodenext"` and to `"bundler"`. Older versions should work from 4.7.
