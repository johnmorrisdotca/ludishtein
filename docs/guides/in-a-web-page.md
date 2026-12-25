---
title: "In a web page"
section: how-to
order: 7
description: "A \"Did you mean?\" line under a text field, with a script tag, Vite, React, Vue, Svelte or Angular."
---

Each example is a text field for a city, with a suggestion under it. Pressing the suggestion puts it into the field.

## A script tag

A complete page, with nothing to install:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Did you mean?</title>
</head>
<body>
  <label for="city">City</label>
  <input id="city" autocomplete="off">
  <p id="hint" role="status"></p>

  <script type="module">
    import { fold, matcher } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/ludishtein@1/+esm";

    const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"], { swaps: true, normalize: fold });
    const limitFor = (typed) => (typed.length < 3 ? 0 : typed.length < 6 ? 1 : 2);
    const city = document.querySelector("#city");
    const hint = document.querySelector("#hint");

    city.addEventListener("input", () => {
      hint.replaceChildren();
      const found = didYouMean(city.value, limitFor(city.value));
      if (!found || found.distance === 0) return;

      const use = document.createElement("button");
      use.type = "button";
      use.textContent = found.word;
      use.addEventListener("click", () => {
        city.value = found.word;
        hint.replaceChildren();
        city.focus();
      });
      hint.append("Did you mean ", use, "?");
    });
  </script>
</body>
</html>
```

The `@1` in the address means the newest version 1. For a page that you rarely update, use an exact version, such as `@1.0.0`.

## With a bundler

Install the package and import it by name. This is `main.ts` for [Vite](https://vite.dev/). webpack, Rollup, Parcel and esbuild need no special settings either. The page has the same `<input id="city">` and `<p id="hint" role="status">` as above.

```ts no-run
import { fold, matcher } from "@johnmorrisdotca/ludishtein";

const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"], { swaps: true, normalize: fold });
const limitFor = (typed: string) => (typed.length < 3 ? 0 : typed.length < 6 ? 1 : 2);
const city = document.querySelector("#city") as HTMLInputElement;
const hint = document.querySelector("#hint") as HTMLElement;

city.addEventListener("input", () => {
  hint.replaceChildren();
  const found = didYouMean(city.value, limitFor(city.value));
  if (!found || found.distance === 0) return;

  const use = document.createElement("button");
  use.type = "button";
  use.textContent = found.word;
  use.addEventListener("click", () => {
    city.value = found.word;
    hint.replaceChildren();
    city.focus();
  });
  hint.append("Did you mean ", use, "?");
});
```

## In a framework

```tsx tab="React"
import { useRef, useState } from "react";
import { fold, matcher } from "@johnmorrisdotca/ludishtein";

const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"], { swaps: true, normalize: fold });
const limitFor = (typed: string) => (typed.length < 3 ? 0 : typed.length < 6 ? 1 : 2);

export function CityField() {
  const [city, setCity] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const found = didYouMean(city, limitFor(city));

  function use(word: string) {
    setCity(word);
    field.current?.focus();
  }

  return (
    <>
      <label htmlFor="city">City</label>
      <input id="city" ref={field} value={city} onChange={(event) => setCity(event.target.value)} autoComplete="off" />
      <p role="status">
        {found && found.distance > 0 && (
          <>
            Did you mean <button type="button" onClick={() => use(found.word)}>{found.word}</button>?
          </>
        )}
      </p>
    </>
  );
}
```

```vue tab="Vue"
<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { fold, matcher } from "@johnmorrisdotca/ludishtein";

const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"], { swaps: true, normalize: fold });
const limitFor = (typed: string) => (typed.length < 3 ? 0 : typed.length < 6 ? 1 : 2);

const city = ref("");
const field = useTemplateRef<HTMLInputElement>("field");
const found = computed(() => didYouMean(city.value, limitFor(city.value)));

function use(word: string) {
  city.value = word;
  field.value?.focus();
}
</script>

<template>
  <label for="city">City</label>
  <input id="city" ref="field" v-model="city" autocomplete="off">
  <p role="status">
    <template v-if="found && found.distance > 0">
      Did you mean <button type="button" @click="use(found.word)">{{ found.word }}</button>?
    </template>
  </p>
</template>
```

```svelte tab="Svelte"
<script lang="ts">
  import { fold, matcher } from "@johnmorrisdotca/ludishtein";

  const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"], { swaps: true, normalize: fold });
  const limitFor = (typed: string) => (typed.length < 3 ? 0 : typed.length < 6 ? 1 : 2);

  let city = $state("");
  let field: HTMLInputElement;
  const found = $derived(didYouMean(city, limitFor(city)));

  function use(word: string) {
    city = word;
    field.focus();
  }
</script>

<label for="city">City</label>
<input id="city" bind:this={field} bind:value={city} autocomplete="off">
<p role="status">
  {#if found && found.distance > 0}
    Did you mean <button type="button" onclick={() => use(found.word)}>{found.word}</button>?
  {/if}
</p>
```

```ts no-check tab="Angular"
import { Component, computed, signal } from "@angular/core";
import { fold, matcher } from "@johnmorrisdotca/ludishtein";

const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"], { swaps: true, normalize: fold });
const limitFor = (typed: string) => (typed.length < 3 ? 0 : typed.length < 6 ? 1 : 2);

@Component({
  selector: "city-field",
  template: `
    <label for="city">City</label>
    <input id="city" #field [value]="city()" (input)="city.set(field.value)" autocomplete="off">
    <p role="status">
      @if (suggestion(); as word) {
        Did you mean <button type="button" (click)="city.set(word); field.focus()">{{ word }}</button>?
      }
    </p>
  `,
})
export class CityFieldComponent {
  readonly city = signal("");
  readonly suggestion = computed(() => {
    const found = didYouMean(this.city(), limitFor(this.city()));
    return found && found.distance > 0 ? found.word : undefined;
  });
}
```

The matcher is created once, outside the component. If the list comes from a prop, create it again only when the list changes: `useMemo` in React, `computed` in Vue and Angular, `$derived` in Svelte.

## Accessibility

- **`role="status"`** makes a screen reader read the suggestion aloud when it appears. The element must be on the page from the start, empty. If it is added together with its text, it is often not read.
- **A real `<button>`** can be reached with Tab and pressed with Enter or Space.
- **The focus goes back to the field** after the press, because the button is gone.
- **Show nothing when the word is right.** With `fold`, "quebec" finds "Québec" at distance 0, and the line stays empty.

To wait until somebody has finished typing, listen for `change` instead of `input`.

## On the server

The package uses no browser API, so the same code runs in Node, in a worker and while a page is rendered on a server.

## Bundle size

What each package in the benchmarks adds to a page, minified and gzipped:

<!-- bench:size -->

Kilobytes, minified and gzipped, of what the benchmarks use of each package, with its WebAssembly or native code. "Compared with" is the size next to the `matcher` of ludishtein.

| Package | Version | Written in | kB | Compared with `matcher` | Dependencies | Licence |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| leven | 4.1.0 | JavaScript | 0.603 | 0.05× | 0 | MIT |
| damerau-levenshtein | 1.0.8 | JavaScript | 0.689 | 0.06× | 0 | BSD-2-Clause |
| js-levenshtein | 1.1.6 | JavaScript | 0.757 | 0.07× | 0 | MIT |
| ukkonen | 2.2.0 | JavaScript | 0.845 | 0.08× | 0 | MIT |
| mnemonist (BK-tree) | 0.40.8 | JavaScript | 0.987 | 0.09× | 1 | MIT |
| fastest-levenshtein | 1.0.16 | TypeScript | 1.00 | 0.09× | 0 | MIT |
| **ludishtein**, `/small`, `distance` only | 1.0.0 | TypeScript | 1.01 | 0.09× | 0 | MIT |
| talisman | 1.1.6 | JavaScript | 1.07 | 0.10× | 6 | MIT |
| levenjs | 0.2.0 | JavaScript | 1.19 | 0.11× | 0 | MIT |
| **ludishtein**, `/small` | 1.0.0 | TypeScript | 1.76 | 0.16× | 0 | MIT |
| mnemonist (Pass-Join) | 0.40.8 | JavaScript | 1.98 | 0.18× | 1 | MIT |
| mnemonist (SymSpell) | 0.40.8 | JavaScript | 2.11 | 0.19× | 1 | MIT |
| didyoumean2 | 7.0.4 | TypeScript | 2.88 | 0.26× | 3 | MIT |
| fastest-damerau-levenshtein | 2.0.3 | TypeScript | 2.96 | 0.27× | 0 | MIT |
| symspell-ts | 0.0.2 | TypeScript | 5.22 | 0.47× | 0 | MIT |
| liblevenshtein | 2.0.4 | CoffeeScript | 5.43 | 0.49× | 0 | MIT |
| **ludishtein**, `distance` only | 1.0.0 | TypeScript, WebAssembly | 7.03 | 0.63× | 0 | MIT |
| **ludishtein**, `closest` only | 1.0.0 | TypeScript, WebAssembly | 8.29 | 0.74× | 0 | MIT |
| **ludishtein**, `matcher` only | 1.0.0 | TypeScript, WebAssembly | 11.2 | 1.0× | 0 | MIT |
| **ludishtein**, `splitter` only | 1.0.0 | TypeScript, WebAssembly | 11.8 | 1.1× | 0 | MIT |
| rapidfuzz-js | 0.13.0 | TypeScript | 19.6 | 1.8× | 0 | MIT |
| **ludishtein**, everything | 1.0.0 | TypeScript, WebAssembly | 23.6 | 2.1× | 0 | MIT |
| spellchecker-wasm | 0.4.0 | Rust, WebAssembly | 40.9 | 3.7× | 0 | MIT |
| distance-wasm | 0.0.8 | Rust, WebAssembly | 47.8 | 4.3× | 0 | MIT |
| node-symspell | 0.1.0 | JavaScript | 55.3 | 5.0× | 13 | MIT |
| string-metrics-wasm | 0.3.11 | Rust, WebAssembly | 135 | 12× | 0 | MIT |
| rapid-fuzzy | 2.3.2 | Rust, native | 1,137 | 102× | 0 | MIT |
| RapidFuzz | 4.0.1 | C++, Python | 1,291 | 116× | 0 | MIT |

RapidFuzz is the whole package for one system. Counted on 24 December 2026.

<!-- /bench:size -->

The size next to the time of a lookup in 100,000 words:

![Graph: the time of one lookup against the size of the download, one mark for each package.](../images/cost-download.svg)

A bundler includes only the functions you import.
