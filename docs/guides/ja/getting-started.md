---
title: "はじめに"
section: tutorial
order: 3
description: "インストールから、打ち間違えた単語にいちばん近い単語を探すところまで。何も出さないほうがよい場合も説明します。"
---

このページでは、都市名のリストを使って「もしかして」機能を作ります。

## インストール

```sh
npm install @johnmorrisdotca/ludishtein-match
```

Node 22 以降か、最新のブラウザーで動きます。ES モジュールで、TypeScript の型も付いています。依存パッケージはありません。Yarn、Deno、script タグなど、ほかの方法は[インストール](installation.md)にまとめました。

## いちばん近い単語を探す

次のコードを `cities.mjs` に保存し、`node cities.mjs` で実行します。

```js
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"]);

console.log(didYouMean("Tornto"));
// { word: 'Toronto', index: 4, distance: 1 }
```

`matcher` はリストの索引を一度だけ作り、関数を返します。その関数に、入力された文字列を渡します。返ってくるのは、単語（`word`）、リストの中の位置（`index`）、編集距離（`distance`）です。編集距離は、何文字違うかを表します。1 文字の追加、削除、置き換えを、それぞれ 1 と数えます。

## 上限を決める

上限がないと、まったく似ていなくても、必ず何かが返ります。2 番目の引数で、何文字違いまで許すかを指定します。

```js
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"]);

console.log(didYouMean("pizza")?.word);
// Ottawa
console.log(didYouMean("pizza", 2));
// undefined
```

`undefined` は、近い単語がないという意味です。このときは何も表示しません。上限の目安は、[上限の決め方](choosing-a-limit.md)の表にあります。

## 大文字、アクセント、文字の入れ替えを気にしない

```js
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"], { swaps: true, normalize: fold });

console.log(didYouMean("QUEBCE", 2));
// { word: 'Québec', index: 3, distance: 1 }
```

`fold` を渡すと、大文字と小文字、アクセントの違いを無視します。`swaps` は、隣り合う文字の入れ替えを 1 文字違いと数えます。どちらを使っても、返ってくる単語はリストに書いたままです。くわしくは[大文字と小文字、アクセント、文字の入れ替え](forgiving-matching.md)をご覧ください。

## 候補をいくつか出す

`search` には、入力に続けて、ほしい数、上限の順に渡します。近いものから順に返ります。

```js
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["commit", "comment", "command", "push"]);

console.log(didYouMean.search("commt", 3, 2).map(({ word }) => word));
// [ 'commit', 'comment' ]
```

## 元のデータを取り出す

リストに入れられるのは文字列だけです。オブジェクトを探したいときは、名前だけを渡し、`index` で元のオブジェクトを取り出します。

```js
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const cities = [
  { name: "Halifax", province: "Nova Scotia" },
  { name: "Toronto", province: "Ontario" },
];
const didYouMean = matcher(cities.map(({ name }) => name));

const found = didYouMean("Halifaks", 2);
if (found) console.log(cities[found.index].province);
// Nova Scotia
```

## 一度だけ調べる

調べるのが一度だけなら、`closest` を使います。索引を作らずに、同じ結果を返します。

```js
import { closest } from "@johnmorrisdotca/ludishtein-match";

console.log(closest("Otawa", ["Halifax", "Ottawa", "Toronto"], 2)?.word);
// Ottawa
```

## どのくらい時間がかかるか

小さなパソコンで、索引を作る時間も含めて測った、処理全体の時間です。

![グラフ：Apple M2 の Mac mini で、いろいろな処理の全体にかかる時間を、ライブラリごとの点と 0.1 秒の線で示したもの。](../../images/wait.ja.svg)

次は、[ウェブページ](in-a-web-page.md)、[コマンドライン](command-line-suggestions.md)、[重複チェック](finding-duplicates.md)のどれかに進んでください。編集距離とは何か、どう計算するかは、[Learn 1](learn-edit-distance.md) から順に学べます。
