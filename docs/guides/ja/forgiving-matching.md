---
title: "大文字と小文字、アクセント、文字の入れ替え"
section: how-to
order: 5
description: "文字の入れ替え、大文字と小文字、アクセント、語順の違いを気にせずに比べる方法と、独自のルールの書き方。"
---

何も指定しなければ、どんな違いも数えます。違いを大目に見るためのオプションは、`swaps` と `normalize` の二つです。`matcher`、`closest`、`nearDuplicates` で使えます。

## 文字の入れ替え

打ち間違いの多くは、次の 4 種類のどれかです。そのうち三つは 1 文字違いです。残りの一つ、隣り合う文字の入れ替えは、2 文字違いになります。

![図：planet の四つの打ち間違い。違う文字、文字の抜け、余分な文字、入れ替わり。間違いはどれも一つだが、入れ替わりだけは、入れ替えを 1 回と数えない限り、編集 2 回分になる。](../../images/learn/learn-four-mistakes.ja.svg)

`swaps: true` を付けると、入れ替えも 1 文字違いになります。

```ts
import { closest } from "@johnmorrisdotca/ludishtein";

console.log(closest("psuh", ["pull", "push"], 1));
// undefined
console.log(closest("psuh", ["pull", "push"], 1, { swaps: true }));
// { word: 'push', index: 1, distance: 1 }
```

## 大文字とアクセント

`fold` は、大文字を小文字にし、アクセントを取ります。全角の英数字は半角に、半角カナは全角になります。`ß` は `ss`、`æ` は `ae`、`œ` は `oe`、`þ` は `th` になります。`ø`、`ł`、`đ`、`ð`、`ħ`、`ŧ`、`ı` は、それぞれ `o`、`l`、`d`、`d`、`h`、`t`、`i` になります。

```ts
import { fold, matcher } from "@johnmorrisdotca/ludishtein";

const city = matcher(["Montréal", "Québec"], { normalize: fold });

console.log(city("quebec"));
// { word: 'Québec', index: 1, distance: 0 }
console.log(fold("ＴＯＫＹＯ"), fold("ﾄｳｷｮｳ"));
// tokyo トウキョウ
```

![図：入力の QUEBCE と、リストの Québec の両方に fold をかけると、quebce と quebec になる。swaps を使うと 1 文字違いで、答えはリストに書いたとおりの Québec になる。](../../images/learn/fold-steps.ja.svg)

そのため、`fold` で文字列が長くなることがあります。たとえば `Straße` は `strasse` になります。「か」と「が」は区別します。

## 語順

`sortWords` は、文の中の単語をアルファベット順に並べ替えます。そのため、"Smith John" で "John Smith" が見つかります。大文字は小文字より前に並ぶので、大文字も無視したいときは、先に `fold` をかけます。

```ts
import { fold, matcher, sortWords } from "@johnmorrisdotca/ludishtein";

const people = matcher(["Ann Lee", "John Smith"], { normalize: (text) => sortWords(fold(text)) });

console.log(people("smith jon", 1)?.word);
// John Smith
```

単語が抜けていることもある文には、[スコア](scores-and-ranking.md)のほうが向いています。

## 独自のルール

`normalize` には、文字列を受け取って文字列を返す関数なら何でも渡せます。リストの単語には、`matcher` を作るときに一度だけ使います。入力には、検索のたびに使います。同じ文字列には、いつも同じ結果を返すようにしてください。

### 会社名の「株式会社」や Inc. を無視する

`fold` は、1 文字の ㈱ も (株) に変えます。そのため、パターンは一つで足ります。

```ts
import { fold, matcher } from "@johnmorrisdotca/ludishtein";

const company = (name: string) => fold(name).replace(/[.,]|株式会社|\(株\)/g, "").replace(/ (inc|ltd|llc)$/, "").trim();
const customers = matcher(["Acme Tools, Inc.", "株式会社サクラ商事"], { normalize: company });

console.log(customers("ACME Tools"));
// { word: 'Acme Tools, Inc.', index: 0, distance: 0 }
console.log(customers("サクラ商事㈱"));
// { word: '株式会社サクラ商事', index: 1, distance: 0 }
```

### アクセントを区別したいとき

`é` には、1 文字で表す方法と、`e` にアクセント記号を続ける方法があります。見た目は同じでも、別の文字列として扱われます。`fold` はアクセントを取るので、この問題は起きません。アクセントを残したいときは、`(text) => text.normalize("NFC")` を使います。

### 日本語の書き方の違い

ひらがなとカタカナ、長音、小さい「っ」、ローマ字については、[日本語の単語を探す](japanese-words.md#同じ単語のいろいろな書き方)をご覧ください。

## オプションを使ったときの速さ

`normalize` を渡すと、`matcher` を作るときと検索のたびに、その関数の分だけ時間が長くなります。`swaps` を付けると、索引の中で調べる断片が少し増えます。

<!-- bench:modes -->

入力した単語一つ、または 1 組にかかる時間（マイクロ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 近い順に 5 語、2 文字違いまで | 近い順に 5 語、上限なし | 20,377 語、2 文字違いまで、入れ替えは 1 文字違い | 文字列どうし、入れ替えは 1 文字違い | 大文字小文字とアクセント記号を区別しない、2 文字違いまで |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **6.89** | **18.0** | **0.733** | **0.037** | **0.628** |
| RapidFuzz（全コア） | C++, Python | 3.49 · 2.0 倍遅い | 3.95 · 4.6 倍遅い | 3.59 · 4.9 倍速い | 0.016 · 2.3 倍遅い | 3.83 · 6.0 倍速い |
| symspell-ts | TypeScript | 21.2 · 3.0 倍速い | – | 4.68 · 6.3 倍速い | – | – |
| node-symspell | JavaScript | 22.8 · 3.3 倍速い | – | 4.86 · 6.6 倍速い | – | – |
| mnemonist (Pass-Join) | JavaScript | 45.9 · 6.6 倍速い | – | – | – | – |
| mnemonist (SymSpell) | JavaScript | 63.7 · 9.2 倍速い | – | 8.82\* · 12 倍速い | – | – |
| RapidFuzz（まとめて計算） | C++, Python | 47.1 · 6.8 倍速い | 56.6 · 3.1 倍速い | 46.6 · 63 倍速い | 0.061 · 1.6 倍速い | 46.8 · 74 倍速い |
| spellchecker-wasm | Rust, WebAssembly | 110 · 15 倍速い | – | 15.5 · 21 倍速い | – | – |
| RapidFuzz（1 組ずつ） | C++, Python | 222 · 32 倍速い | 290 · 16 倍速い | 251 · 342 倍速い | 0.083 · 2.2 倍速い | 179 · 284 倍速い |
| fastest-levenshtein | TypeScript | 479 · 69 倍速い | 576 · 32 倍速い | – | – | – |
| levenjs | JavaScript | 594 · 86 倍速い | 699 · 38 倍速い | – | – | – |
| mnemonist (BK-tree) | JavaScript | 431 · 62 倍速い | – | – | – | – |
| js-levenshtein | JavaScript | 874 · 126 倍速い | 968 · 53 倍速い | – | – | – |
| talisman | JavaScript | 1,139 · 165 倍速い | 1,267 · 70 倍速い | 1,164 · 1,588 倍速い | 0.134 · 3.6 倍速い | – |
| string-metrics-wasm | Rust, WebAssembly | 1,926 · 279 倍速い | 1,793 · 99 倍速い | 932 · 1,272 倍速い | 0.116 · 3.1 倍速い | – |
| distance-wasm | Rust, WebAssembly | 746 · 108 倍速い | 883 · 49 倍速い | 1,201 · 1,638 倍速い | 0.519 · 14 倍速い | – |
| rapidfuzz-js | TypeScript | 862 · 125 倍速い | 1,189 · 66 倍速い | 699 · 953 倍速い | 0.065 · 1.7 倍速い | 697 · 1,109 倍速い |
| leven | JavaScript | 1,107 · 160 倍速い | 1,430 · 79 倍速い | – | – | – |
| ukkonen | JavaScript | 1,278 · 185 倍速い | 1,799 · 100 倍速い | – | – | – |
| rapid-fuzzy | Rust, native | 2,084 · 302 倍速い | 2,220 · 123 倍速い | 1,847 · 2,520 倍速い | 0.214 · 5.8 倍速い | – |
| fastest-damerau-levenshtein | TypeScript | – | – | 2,417 · 3,297 倍速い | 0.313 · 8.5 倍速い | – |
| liblevenshtein | CoffeeScript | 386 · 56 倍速い | – | 427 · 582 倍速い | – | – |
| didyoumean2 | TypeScript | 562 · 81 倍速い | 1,805 · 100 倍速い | – | – | 2,037 · 3,243 倍速い |
| damerau-levenshtein | JavaScript | – | – | 4,349 · 5,935 倍速い | 1.90 · 51 倍速い | – |

\* 答えの一部が違ったもの。最速には数えていません：mnemonist (SymSpell)（5 件中 1 件）。

入れ替えの数え方が少し違う距離（damerauDistance と同じもの）しかないライブラリは、その決まりで答えを確かめています。

<!-- /bench:modes -->

![グラフ：複数の候補を返す、入れ替えを 1 回と数える、大文字と小文字を無視する、のそれぞれにかかる時間を、ライブラリごとに示したもの。](../../images/modes.ja.svg)

## distance の意味

`distance` は、`normalize` をかけたあとの文字列の編集距離です。0 でも、大文字と小文字が違うことがあります。区別が必要なら、`word` と入力を比べてください。
