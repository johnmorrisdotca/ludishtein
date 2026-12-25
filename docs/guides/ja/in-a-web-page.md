---
title: "ウェブページで使う"
section: how-to
order: 7
description: "入力欄の下に「もしかして」を出す例。script タグ、Vite、React、Vue、Svelte、Angular。"
---

どの例も、都市名の入力欄の下に候補を出します。候補を押すと、その名前が入力欄に入ります。

## script タグで使う

インストールのいらない、ページ全体の例です。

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

URL の `@1` は、バージョン 1 の中でいちばん新しいものを指します。あまり手入れをしないページでは、`@1.0.0` のように、バージョンを最後まで書いてください。ファイルを自分のサーバーに置く方法は、[インストール](installation.md#script-タグで使う)にあります。

## バンドラーで使う

パッケージをインストールし、名前で import します。次は [Vite](https://vite.dev/) 用の `main.ts` です。webpack、Rollup、Parcel、esbuild でも、特別な設定はいりません。HTML には、上の例と同じ `<input id="city">` と `<p id="hint" role="status">` を置きます。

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

## フレームワークで使う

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

`matcher` は、コンポーネントの外で一度だけ作ります。リストを props で受け取るなら、リストが変わったときだけ作り直します。React では `useMemo`、Vue と Angular では `computed`、Svelte では `$derived` を使います。

## だれにでも使えるように

- **`role="status"`** を付けると、候補が出たときにスクリーンリーダーが読み上げます。この要素は、空のまま最初からページに置いてください。文字と同時に追加すると、読み上げられないことがあります。
- **候補は `<button>` にします。** Tab キーで移動でき、Enter キーかスペースキーで押せます。
- **押したあとは、入力欄にフォーカスを戻します。** ボタンが消えるためです。
- **正しい単語には何も出しません。** `fold` を使うと、"quebec" と "Québec" の距離は 0 なので、候補は空のままです。

入力が終わってから候補を出したいときは、`input` の代わりに `change` イベントを使います。

## サーバーで使う

ブラウザーだけの機能は使っていません。Node でも、ワーカーでも、サーバーでページを描画するときも、同じコードが動きます。

## バンドルサイズ

ベンチマークで比べた各ライブラリを使うと、ページに加わるサイズです。ミニファイして、gzip で圧縮しています。

<!-- bench:size -->

測定で使った部分を圧縮したときの大きさ（キロバイト）。WebAssembly やネイティブのコードも含みます。「比較」は、このライブラリの `matcher` との比較です。

| ライブラリ | バージョン | 言語 | kB | 比較 | 依存パッケージ | ライセンス |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| leven | 4.1.0 | JavaScript | 0.603 | 0.05× | 0 | MIT |
| damerau-levenshtein | 1.0.8 | JavaScript | 0.689 | 0.06× | 0 | BSD-2-Clause |
| js-levenshtein | 1.1.6 | JavaScript | 0.757 | 0.07× | 0 | MIT |
| ukkonen | 2.2.0 | JavaScript | 0.845 | 0.07× | 0 | MIT |
| mnemonist (BK-tree) | 0.40.8 | JavaScript | 0.987 | 0.09× | 1 | MIT |
| fastest-levenshtein | 1.0.16 | TypeScript | 1.00 | 0.09× | 0 | MIT |
| **ludishtein**（`/small` の `distance` だけ） | 1.1.0 | TypeScript | 1.01 | 0.09× | 0 | MIT |
| talisman | 1.1.6 | JavaScript | 1.07 | 0.09× | 6 | MIT |
| levenjs | 0.2.0 | JavaScript | 1.19 | 0.10× | 0 | MIT |
| **ludishtein**（`/small`） | 1.1.0 | TypeScript | 1.75 | 0.15× | 0 | MIT |
| mnemonist (Pass-Join) | 0.40.8 | JavaScript | 1.98 | 0.17× | 1 | MIT |
| mnemonist (SymSpell) | 0.40.8 | JavaScript | 2.11 | 0.19× | 1 | MIT |
| didyoumean2 | 7.0.4 | TypeScript | 2.88 | 0.25× | 3 | MIT |
| fastest-damerau-levenshtein | 2.0.3 | TypeScript | 2.96 | 0.26× | 0 | MIT |
| symspell-ts | 0.0.2 | TypeScript | 5.22 | 0.46× | 0 | MIT |
| liblevenshtein | 2.0.4 | CoffeeScript | 5.43 | 0.48× | 0 | MIT |
| **ludishtein**（`distance` だけ） | 1.1.0 | TypeScript, WebAssembly | 7.00 | 0.62× | 0 | MIT |
| **ludishtein**（`closest` だけ） | 1.1.0 | TypeScript, WebAssembly | 8.26 | 0.73× | 0 | MIT |
| **ludishtein**（`matcher` だけ） | 1.1.0 | TypeScript, WebAssembly | 11.3 | 1.0× | 0 | MIT |
| **ludishtein**（`splitter` だけ） | 1.1.0 | TypeScript, WebAssembly | 12.0 | 1.1× | 0 | MIT |
| rapidfuzz-js | 0.13.0 | TypeScript | 19.6 | 1.7× | 0 | MIT |
| **ludishtein**（全部） | 1.1.0 | TypeScript, WebAssembly | 26.0 | 2.3× | 0 | MIT |
| spellchecker-wasm | 0.4.0 | Rust, WebAssembly | 40.9 | 3.6× | 0 | MIT |
| distance-wasm | 0.0.8 | Rust, WebAssembly | 47.8 | 4.2× | 0 | MIT |
| node-symspell | 0.1.0 | JavaScript | 55.3 | 4.9× | 13 | MIT |
| string-metrics-wasm | 0.3.11 | Rust, WebAssembly | 135 | 12× | 0 | MIT |
| rapid-fuzzy | 2.3.2 | Rust, native | 1,137 | 100× | 0 | MIT |
| RapidFuzz | 4.0.1 | C++, Python | 1,291 | 114× | 0 | MIT |

RapidFuzz は一つの環境向けのパッケージ全体です。2026 年 12 月 25 日に調べました。

<!-- /bench:size -->

サイズと、100,000 語のリストから 1 語を探す時間を並べると、次のようになります。

![グラフ：1 語を探す時間と、ダウンロードの大きさを、ライブラリごとに示したもの。](../../images/cost-download.ja.svg)

バンドラーを使えば、import した関数だけがページに入ります。
