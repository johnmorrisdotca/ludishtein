---
title: "動作環境"
section: how-to
order: 14
description: "Node、Bun、Deno、ブラウザー、ワーカー、サーバーでの動作と、それぞれの読み込み方。"
---

JavaScript 版には依存パッケージがありません。Node だけの機能も、ブラウザーだけの機能も使っていないので、ほとんどの環境で動きます。C++、Python、Rust、Perl 版については、[対応言語](languages.md)をご覧ください。

## テストしている環境

テストは、次の環境で実行しています。

| 環境 | バージョン |
|---|---|
| Node | 22、24 |
| Bun | 最新版 |
| Deno | 最新版 |
| Chrome、Edge | Chromium（Playwright を使用） |
| Firefox | Playwright を使用 |
| Safari | WebKit（Playwright を使用） |
| Web Worker | 上の三つのブラウザーで確認 |

結果はどの環境でも同じですが、例外が一つあります。JavaScript の文字列では、絵文字の多くがコード単位二つでできています。そのため、文字列を切る位置が悪いと、末尾に絵文字の半分だけが残ることがあります。Firefox の `normalize()` は、その半分を `�` に変えます。ほかのエンジンでは、そのまま残ります。`fold` は `normalize()` を使うので、こうした文字列では、Firefox だけ違う結果になります。

## 動くはずだが、テストしていない環境

| 環境 | 動くと考える理由 |
|---|---|
| Service Worker | ページと同じ JavaScript が動く。 |
| サーバーレス関数（Cloudflare Workers、Vercel Functions など） | ファイル、ネットワーク、Node のモジュールを使わない。 |
| Electron | 中身は Chromium と Node。 |
| React Native | JavaScript の標準機能しか使わない。 |
| 古いブラウザー | コードは ES2022。必要なら、バンドラーで古い形式に変換する。 |

動かなかったら、[Issues](https://github.com/johnmorrisdotca/ludishtein/issues) で知らせてください。

## 環境ごとの速さ

<!-- bench:platforms -->

10,000 語、2 文字違いまでの検索（µs）と、8 文字どうしの距離（ns）。ludishtein と fastest-levenshtein の比較です。

| 環境 | エンジン | 検索 | fastest-levenshtein | ludishtein は | 二つの文字列 | fastest-levenshtein | ludishtein は |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Node 24.24.0 | V8 13.6.233.17 | **0.487** | 204 | 419 倍速い | **13.9** | 43.0 | 3.1 倍速い |
| Node 26.15.1 | V8 14.6.202.34 | **0.502** | 204 | 406 倍速い | **15.2** | 41.2 | 2.7 倍速い |
| Bun 1.4.5 | JavaScriptCore | **0.540** | 159 | 293 倍速い | **10.5** | 24.5 | 2.3 倍速い |
| Deno 2.9.10 | V8 15.8.62.23 | **0.464** | 186 | 400 倍速い | **14.5** | 37.4 | 2.5 倍速い |
| Chromium 156.0.8078.4 | V8 | **0.511** | 177 | 345 倍速い | **10.2** | 32.7 | 3.1 倍速い |
| Firefox 157.0 | SpiderMonkey | **0.826** | 242 | 293 倍速い | **25.1** | 50.6 | 2.0 倍速い |
| WebKit 27.2 | JavaScriptCore | **0.550** | 159 | 288 倍速い | **10.4** | 26.4 | 2.5 倍速い |

確かめた答えは、どの環境でもすべて正しいものでした。

Apple M5 Max、2026 年 12 月 25 日。ここで起動できず、測定していないもの：Node 22。

<!-- /bench:platforms -->

![グラフ：一度の検索と、単語一組の比較にかかる時間を、実行環境とブラウザーごとに、fastest-levenshtein と並べて示したもの。](../../images/platforms.ja.svg)

## インストールと import

パッケージマネージャーごとのコマンドは、[インストール](installation.md)にあります。import の書き方は、どの環境でも同じです。

```ts
import { closest } from "@johnmorrisdotca/ludishtein";

console.log(closest("ndoe", ["bun", "deno", "node"], 1, { swaps: true })?.word);
// node
```

Deno では、`import` に直接 `npm:@johnmorrisdotca/ludishtein` と書くこともできます。その場合、先に追加しておく必要はありません。

## ES モジュールと CommonJS

配布しているのは ES モジュールだけです。Node 22.12 以降なら、`require` でも読み込めます。

```js no-check
const { closest } = require("@johnmorrisdotca/ludishtein");
```

それより古い Node 22 では、`async` 関数の中で `await import("@johnmorrisdotca/ludishtein")` を使ってください。

## CDN から読み込む

```html
<script type="module">
  import { closest } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/ludishtein@1/+esm";

  console.log(closest("Otawa", ["Halifax", "Ottawa", "Toronto"]).word);
</script>
```

グローバル変数を作る、従来の `<script>` 用のファイルはありません。そのまま使えるページ全体の例は、[ウェブページで使う](in-a-web-page.md)にあります。

## ワーカーで使う

とても長いリストの `matcher` は、ワーカーで作ってください。索引を作る間も、ページが固まりません。次は `worker.js` です。

```js no-check
import { matcher } from "@johnmorrisdotca/ludishtein";

let didYouMean;

onmessage = ({ data }) => {
  if (data.words) didYouMean = matcher(data.words, { swaps: true });
  else postMessage(didYouMean(data.typed, 2));
};
```

ページの側は、次のようにします。

```js no-check
const words = await (await fetch("words.json")).json();
const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });

worker.onmessage = ({ data }) => console.log(data?.word);
worker.postMessage({ words });
worker.postMessage({ typed: "comit" });
```

渡すのは単語のリストです。`matcher` が返すのは関数で、関数はスレッドの間で渡せません。

大きな処理を複数のワーカーで行う場合は、[`/parallel`](api.md#たくさんの計算を全コアで行う) を使えば、ワーカーの起動と終了を任せられます。

## TypeScript

型はパッケージに入っています。TypeScript 5.9 で、`"moduleResolution"` が `"nodenext"` の場合と `"bundler"` の場合を確かめています。4.7 以降なら動くはずです。
