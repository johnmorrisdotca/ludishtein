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
import { closest } from "@johnmorrisdotca/ludishtein-match";

console.log(closest("psuh", ["pull", "push"], 1));
// undefined
console.log(closest("psuh", ["pull", "push"], 1, { swaps: true }));
// { word: 'push', index: 1, distance: 1 }
```

## 大文字とアクセント

`fold` は、大文字を小文字にし、アクセントを取ります。全角の英数字は半角に、半角カナは全角になります。

```ts
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const city = matcher(["Montréal", "Québec"], { normalize: fold });

console.log(city("quebec"));
// { word: 'Québec', index: 1, distance: 0 }
console.log(fold("ＴＯＫＹＯ"), fold("ﾄｳｷｮｳ"));
// tokyo トウキョウ
```

![図：入力の QUEBCE と、リストの Québec の両方に fold をかけると、quebce と quebec になる。swaps を使うと 1 文字違いで、答えはリストに書いたとおりの Québec になる。](../../images/learn/fold-steps.ja.svg)

`ø`、`ł`、`ß` は、Unicode ではアクセント付きの文字ではなく独立した文字なので、そのまま残ります。「か」と「が」も区別します。

## 語順

`sortWords` は、文の中の単語をアルファベット順に並べ替えます。そのため、"Smith John" で "John Smith" が見つかります。大文字は小文字より前に並ぶので、大文字も無視したいときは、先に `fold` をかけます。

```ts
import { fold, matcher, sortWords } from "@johnmorrisdotca/ludishtein-match";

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
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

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

入力した単語一つ、または 1 組にかかる時間（マイクロ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein-match が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 近い順に 5 語、2 文字違いまで | 近い順に 5 語、上限なし | 20,377 語、2 文字違いまで、入れ替えは 1 文字違い | 文字列どうし、入れ替えは 1 文字違い | 大文字小文字とアクセント記号を区別しない、2 文字違いまで |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **6.71** | **17.5** | **0.611** | **0.037** | **0.627** |
| RapidFuzz（全コア） | C++, Python | 3.24 · 2.1 倍遅い | 3.67 · 4.8 倍遅い | 3.38 · 5.5 倍速い | 0.015 · 2.5 倍遅い | 3.56 · 5.6 倍速い |
| symspell-ts | TypeScript | 19.1 · 2.8 倍速い | – | 4.29 · 7.0 倍速い | – | – |
| node-symspell | JavaScript | 22.0 · 3.2 倍速い | – | 4.60 · 7.5 倍速い | – | – |
| mnemonist (Pass-Join) | JavaScript | 44.3 · 6.6 倍速い | – | – | – | – |
| RapidFuzz（まとめて計算） | C++, Python | 43.6 · 6.5 倍速い | 50.6 · 2.8 倍速い | 43.6 · 71 倍速い | 0.058 · 1.5 倍速い | 43.0 · 68 倍速い |
| mnemonist (SymSpell) | JavaScript | 66.1 · 9.8 倍速い | – | 8.66\* · 14 倍速い | – | – |
| spellchecker-wasm | Rust, WebAssembly | 111 · 16 倍速い | – | 14.7 · 24 倍速い | – | – |
| RapidFuzz（1 組ずつ） | C++, Python | 210 · 31 倍速い | 278 · 15 倍速い | 241 · 394 倍速い | 0.080 · 2.1 倍速い | 179 · 285 倍速い |
| fastest-levenshtein | TypeScript | 476 · 70 倍速い | 564 · 32 倍速い | – | – | – |
| levenjs | JavaScript | 535 · 79 倍速い | 649 · 37 倍速い | – | – | – |
| mnemonist (BK-tree) | JavaScript | 415 · 61 倍速い | – | – | – | – |
| js-levenshtein | JavaScript | 867 · 129 倍速い | 932 · 53 倍速い | – | – | – |
| talisman | JavaScript | 1,135 · 169 倍速い | 1,230 · 70 倍速い | 1,209 · 1,980 倍速い | 0.124 · 3.3 倍速い | – |
| string-metrics-wasm | Rust, WebAssembly | 1,820 · 271 倍速い | 1,715 · 98 倍速い | 836 · 1,369 倍速い | 0.108 · 2.9 倍速い | – |
| distance-wasm | Rust, WebAssembly | 740 · 110 倍速い | 851 · 48 倍速い | 1,180 · 1,931 倍速い | 0.503 · 13 倍速い | – |
| rapidfuzz-js | TypeScript | 841 · 125 倍速い | 1,205 · 69 倍速い | 728 · 1,192 倍速い | 0.062 · 1.6 倍速い | 672 · 1,070 倍速い |
| leven | JavaScript | 1,089 · 162 倍速い | 1,392 · 79 倍速い | – | – | – |
| ukkonen | JavaScript | 1,234 · 183 倍速い | 1,699 · 97 倍速い | – | – | – |
| rapid-fuzzy | Rust, native | 1,945 · 289 倍速い | 2,172 · 124 倍速い | 1,891 · 3,096 倍速い | 0.199 · 5.4 倍速い | – |
| fastest-damerau-levenshtein | TypeScript | – | – | 2,374 · 3,886 倍速い | 0.304 · 8.3 倍速い | – |
| liblevenshtein | CoffeeScript | 377 · 56 倍速い | – | 382 · 625 倍速い | – | – |
| didyoumean2 | TypeScript | 561 · 83 倍速い | 1,722 · 98 倍速い | – | – | 1,966 · 3,134 倍速い |
| damerau-levenshtein | JavaScript | – | – | 4,366 · 7,149 倍速い | 1.84 · 50 倍速い | – |

\* 答えの一部が違ったもの。最速には数えていません：mnemonist (SymSpell)（5 件中 1 件）。

入れ替えの数え方が少し違う距離（damerauDistance と同じもの）しかないライブラリは、その決まりで答えを確かめています。

<!-- /bench:modes -->

![グラフ：複数の候補を返す、入れ替えを 1 回と数える、大文字と小文字を無視する、のそれぞれにかかる時間を、ライブラリごとに示したもの。](../../images/modes.ja.svg)

## distance の意味

`distance` は、`normalize` をかけたあとの文字列の編集距離です。0 でも、大文字と小文字が違うことがあります。区別が必要なら、`word` と入力を比べてください。
