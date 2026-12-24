---
title: "スコアと順位"
section: how-to
order: 9
description: "文や商品名を 0 から 100 のスコアで比べ、最低スコアを決めて、リストをスコアの高い順に並べます。"
---

編集距離は、単語どうしの比較に向いています。`maple syrup` と `Pure maple syrup, 500 ml` は何文字も違いますが、だれが見ても同じ商品です。このような組は、0 から 100 のスコアで比べます。計算方法は、FuzzyWuzzy を受け継いだ [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz) と同じです。

## リストから探す

```ts
import { fold, ranker } from "@johnmorrisdotca/ludishtein-match";

const products = ["Pure maple syrup, 500 ml", "Maple candy, 100 g", "Pancake mix, 1 kg"];
const rank = ranker(products, { normalize: fold });

console.log(rank("mapel sirup", 60)?.word);
// Pure maple syrup, 500 ml
console.log(rank("garlic", 60));
// undefined
```

`ranker` は、`matcher` と同じように、リストを一度だけ読み込み、関数を返します。2 番目の引数は、受け入れる最低スコアです。結果をいくつか取り出すには、次のようにします。スコアの高い順に返ります。

```ts
import { fold, ranker } from "@johnmorrisdotca/ludishtein-match";

const products = ["Pure maple syrup, 500 ml", "Maple candy, 100 g", "Pancake mix, 1 kg"];
const rank = ranker(products, { normalize: fold });

for (const { word, score } of rank.search("syrup maple", 2, 60)) console.log(Math.round(score), word);
// 86 Pure maple syrup, 500 ml
// 86 Maple candy, 100 g
```

リストはあとから変えられます。`add` に単語の配列を渡すと、リストの最後に加わります。`clear` は、すべての単語を取り除きます。`size` は単語の数です。

```ts
import { ranker } from "@johnmorrisdotca/ludishtein-match";

const rank = ranker(["Maple candy, 100 g"]);
rank.add(["Pancake mix, 1 kg", "Birch syrup, 250 ml"]);

console.log(rank("Birch syrup")?.word, rank.size);
// Birch syrup, 250 ml 3
```

## どのスコアを使うか

`ranker` は、`score` を指定しなければ `weightedRatio` を使います。いくつかの方法を試して、いちばん高い点を採るので、まずはこれで始めてください。

| 関数 | 大目に見るもの | 向いているもの |
|---|---|---|
| `ratio` | なし（違いはすべて数える） | 長さが同じくらいの文字列 |
| `partialRatio` | 前後の余分な文字 | 長い文の中の短い文字列 |
| `tokenSortRatio` | 語順 | 人名、住所 |
| `tokenSetRatio` | 語順、くり返し、余分な単語 | 言葉が付け足された題名 |
| `tokenRatio` | 上の二つのうち、スコアの高いほうと同じ | 人名、題名 |
| `partialTokenSortRatio`、`partialTokenSetRatio`、`partialTokenRatio` | 上の三つと同じ。前後の余分な文字も大目に見る | 長い説明文 |
| `weightedRatio` | 上の中でいちばん高いスコア（一部は少し減点する） | どれが合うかわからないとき |
| `quickRatio` | `ratio` と同じ。空の文字列は 0 点 | 空の項目があるリスト |

どれも、Indel 距離をもとに計算します。`ratio` は、100 ×（1 − Indel 距離 ÷ 二つの長さの合計）です。`partialRatio` は、短いほうの文字列を、長いほうの一部分と比べたときの、いちばん高い `ratio` です。比べる部分の長さは、短いほうの長さまでです。`tokenSortRatio` は、それぞれの文字列の単語をアルファベット順に並べてから比べます。`tokenSetRatio` は、両方にある単語を、それぞれの文字列の単語と比べます。そのため、余分な単語があっても、スコアはあまり下がりません。

`weightedRatio` の計算は、長さによって変わります。長いほうの長さが短いほうの 1.5 倍より小さければ、`ratio` と 0.95 × `tokenRatio` のうち、高いほうです。そうでなければ、`ratio`、0.9 × `partialRatio`、0.9 × 0.95 × `partialTokenRatio` のうち、いちばん高いものです。長いほうが短いほうの 8 倍より長いときは、0.9 の代わりに 0.6 を使います。

```ts
import { partialRatio, ratio, tokenSetRatio, tokenSortRatio } from "@johnmorrisdotca/ludishtein-match";

const pairs = [["maple leafs", "leafs maple"], ["maple leafs", "toronto maple leafs"]];

for (const score of [ratio, partialRatio, tokenSortRatio, tokenSetRatio]) {
  console.log(score.name, ...pairs.map(([one, other]) => Math.round(score(one, other))));
}
// ratio 45 73
// partialRatio 63 100
// tokenSortRatio 100 73
// tokenSetRatio 100 100
```

`partial` や `set` の付く関数には注意してください。同じ単語が一つあるだけで、100 点になることがあります。

![図：maple leafs を leafs maple や toronto maple leafs と比べるとき、ratio、tokenSortRatio、partialRatio、tokenSetRatio がそれぞれどこを見るかと、そのスコア。](../../images/learn/ratio-words.ja.svg)

## どこが一致したか

`partialMatch` は、長いほうの文字列のどこがいちばん合うかを返します。

```ts
import { partialMatch } from "@johnmorrisdotca/ludishtein-match";

const label = "Pure maple syrup, 500 ml";
const { start, end } = partialMatch("maple sirup", label);

console.log(label.slice(start, end));
// maple syrup
```

どちらの文字列が長いかわからないときは、`within` を見てください。値は `"first"` か `"second"` で、その部分がどちらの引数にあるかを示します。

## 複数の項目があるデータ

顧客のデータには、氏名、会社名、都市名などがあり、検索する人は、それぞれを少しずつ入力します。[`/extra`](extra-measures.md) の `recordRanker` は、項目ごとにスコアを出し、その平均を返します。`weight` は、その項目をどのくらい重く見るかです。

```js
import { fold } from "@johnmorrisdotca/ludishtein-match";
import { recordRanker } from "@johnmorrisdotca/ludishtein-match/extra";

const customers = [
  { name: "Ann Lee", company: "Maple Press", city: "Ottawa" },
  { name: "Anne Leigh", company: "Blue Door Café", city: "Montréal" },
  { name: "Omar Haddad", company: "Maple Tools", city: "Halifax" },
];
const keys = [
  { get: (one) => one.name, weight: 3 },
  { get: (one) => one.company, weight: 2 },
  { get: (one) => one.city },
];
const find = recordRanker(customers, keys, { normalize: fold });
const found = find("ann lee ottawa");

console.log(found.record.name, Math.round(found.score), found.scores.map(Math.round));
// Ann Lee 71 [ 90, 32, 90 ]
```

`scores` には、項目ごとのスコアが、キーを書いた順に入っています。この例では会社名が合っていないので、平均が下がっています。そのため最低スコアは、項目が一つのときより低くします。

## 最低スコアの決め方

どのリストにも合う数字はありません。次の手順で決めてください。

1. 実際に入力された検索語を、数十件集めます。
2. それぞれについて、いちばんよい答えとスコアを出します。
3. スコアの順に並べ、間違った答えが出始めるところを探します。最低スコアは、それより少し上にします。

`weightedRatio` なら、60 から 70 で始めてみてください。長い文の中にそのまま含まれている場合は、少し減点されるので、100 点ではなく 90 点くらいになります。

スコアは確率ではありません。80 点は「80% 確か」という意味ではありません。

## 大文字と記号

スコアは、文字列をそのまま比べて計算します。`Maple` と `maple` は違うものとして扱われるので、`ranker` には `normalize: fold` を渡してください。記号も取り除くには、次のようにします。

```ts
import { fold, ratio } from "@johnmorrisdotca/ludishtein-match";

const words = (text: string) => fold(text).replace(/[^\p{L}\p{N}]+/gu, " ").trim();

console.log(ratio(words("Blue Door Café (Halifax)"), words("blue door cafe, halifax")));
// 100
```

## 単語の間に空白がない文

日本語や中国語は単語の間に空白がないので、`token` の付く関数では、文全体が一つの長い単語になります。`partialRatio` を使うか、先に単語に分けて空白でつないでください。

## ベンチマーク

<!-- bench:ranking -->

入力した名前一つにかかる時間（マイクロ秒）。小さいほど速いです。

| 内容 | ludishtein-match | ほかのライブラリ（かっこ内は ludishtein-match と比べた速さ） |
| --- | ---: | --- |
| 1,000 件から 1 位、Weighted ratio | **6.05** | RapidFuzz（全コア）18.1 (2.9 倍速い)、rapidfuzz-js 173 (28 倍速い)、RapidFuzz（まとめて計算）251 (41 倍速い)、RapidFuzz（1 組ずつ）257 (42 倍速い)、rapid-fuzzy 675\* (111 倍速い) |
| 1,000 件から上位 5 件、Weighted ratio | **61.3** | RapidFuzz（全コア）22.8 (2.7 倍遅い)、rapidfuzz-js 253 (4.1 倍速い)、RapidFuzz（まとめて計算）306 (4.9 倍速い)、RapidFuzz（1 組ずつ）312 (5.0 倍速い)、rapid-fuzzy 680\* (11 倍速い) |
| 1,000 件から 1 位、Ratio | **14.4** | RapidFuzz（全コア）0.319 (46 倍遅い)、RapidFuzz（まとめて計算）4.22 (3.5 倍遅い)、RapidFuzz（1 組ずつ）19.1 (1.3 倍速い)、rapidfuzz-js 23.2 (1.6 倍速い)、rapid-fuzzy 61.0 (4.2 倍速い)、string-metrics-wasm 110 (7.6 倍速い) |
| 1,000 件から上位 5 件、Ratio | **18.9** | RapidFuzz（全コア）0.422 (45 倍遅い)、RapidFuzz（まとめて計算）5.62 (3.4 倍遅い)、RapidFuzz（1 組ずつ）19.1 (ほぼ同じ)、rapidfuzz-js 32.0 (1.6 倍速い)、rapid-fuzzy 65.5 (3.4 倍速い)、string-metrics-wasm 118 (6.2 倍速い) |
| 1,000 件から 1 位、レーベンシュタインのスコア | **17.5** | RapidFuzz（全コア）0.592 (30 倍遅い)、RapidFuzz（まとめて計算）7.96 (2.3 倍遅い)、RapidFuzz（1 組ずつ）30.5 (1.7 倍速い)、distance-wasm 57.2 (3.2 倍速い)、rapid-fuzzy 73.7 (4.2 倍速い)、rapidfuzz-js 74.1 (4.2 倍速い)、string-metrics-wasm 127 (7.2 倍速い) |
| 1,000 件から上位 5 件、レーベンシュタインのスコア | **28.5** | RapidFuzz（全コア）0.688 (42 倍遅い)、RapidFuzz（まとめて計算）9.47 (3.1 倍遅い)、RapidFuzz（1 組ずつ）34.6 (1.2 倍速い)、distance-wasm 57.8 (2.0 倍速い)、rapid-fuzzy 78.0 (2.7 倍速い)、rapidfuzz-js 99.1 (3.4 倍速い)、string-metrics-wasm 135 (4.7 倍速い) |
| 10,000 件から 1 位、Weighted ratio | **37.9** | RapidFuzz（全コア）168 (4.4 倍速い)、rapidfuzz-js 1,661 (43 倍速い)、RapidFuzz（まとめて計算）2,393 (63 倍速い)、RapidFuzz（1 組ずつ）2,408 (63 倍速い)、rapid-fuzzy 6,902\* (182 倍速い) |
| 10,000 件から上位 5 件、Weighted ratio | **203** | RapidFuzz（全コア）224 (1.1 倍速い)、rapidfuzz-js 2,405 (11 倍速い)、RapidFuzz（1 組ずつ）2,954 (14 倍速い)、RapidFuzz（まとめて計算）2,999 (14 倍速い)、rapid-fuzzy 6,956\* (34 倍速い) |
| 10,000 件から 1 位、Ratio | **63.4** | RapidFuzz（全コア）2.71 (24 倍遅い)、RapidFuzz（まとめて計算）38.1 (1.7 倍遅い)、RapidFuzz（1 組ずつ）203 (3.1 倍速い)、rapidfuzz-js 237 (3.7 倍速い)、rapid-fuzzy 648 (10 倍速い)、string-metrics-wasm 1,113 (17 倍速い) |
| 10,000 件から上位 5 件、Ratio | **121** | RapidFuzz（全コア）2.97 (41 倍遅い)、RapidFuzz（まとめて計算）41.3 (3.0 倍遅い)、RapidFuzz（1 組ずつ）180 (1.4 倍速い)、rapidfuzz-js 307 (2.5 倍速い)、rapid-fuzzy 660 (5.4 倍速い)、string-metrics-wasm 1,138 (9.3 倍速い) |
| 10,000 件から 1 位、レーベンシュタインのスコア | **76.4** | RapidFuzz（全コア）5.40 (15 倍遅い)、RapidFuzz（まとめて計算）75.3 (ほぼ同じ)、RapidFuzz（1 組ずつ）279 (3.6 倍速い)、distance-wasm 556 (7.2 倍速い)、rapidfuzz-js 639 (8.3 倍速い)、rapid-fuzzy 803 (10 倍速い)、string-metrics-wasm 1,294 (16 倍速い) |
| 10,000 件から上位 5 件、レーベンシュタインのスコア | **155** | RapidFuzz（全コア）5.62 (28 倍遅い)、RapidFuzz（まとめて計算）78.9 (2.0 倍遅い)、RapidFuzz（1 組ずつ）312 (2.0 倍速い)、distance-wasm 551 (3.5 倍速い)、rapid-fuzzy 780 (5.0 倍速い)、rapidfuzz-js 810 (5.2 倍速い)、string-metrics-wasm 1,364 (8.7 倍速い) |

\* 答えの一部が違ったもの。最速には数えていません：rapid-fuzzy（12 件中 4 件）。

**二つの項目があるレコード**

入力した名前一つにかかる時間（マイクロ秒）。小さいほど速いです。

| 内容 | ludishtein-match | ほかのライブラリ（かっこ内は ludishtein-match と比べた速さ） |
| --- | ---: | --- |
| 二つの項目に分けた名前 1,000 件から 1 件 | **17.0** | RapidFuzz（全コア）1.67 (11 倍遅い)、RapidFuzz（まとめて計算）6.20 (2.8 倍遅い)、RapidFuzz（1 組ずつ）45.7 (2.6 倍速い)、distance-wasm 91.3 (5.3 倍速い)、rapidfuzz-js 162 (9.5 倍速い)、string-metrics-wasm 218 (12 倍速い)、rapid-fuzzy 277 (16 倍速い) |
| 二つの項目に分けた名前 10,000 件から 1 件 | **185** | RapidFuzz（全コア）16.4 (12 倍遅い)、RapidFuzz（まとめて計算）63.6 (3.0 倍遅い)、RapidFuzz（1 組ずつ）441 (2.3 倍速い)、distance-wasm 924 (4.9 倍速い)、rapidfuzz-js 1,614 (8.7 倍速い)、string-metrics-wasm 2,315 (12 倍速い)、rapid-fuzzy 2,894 (15 倍速い) |

<!-- /bench:ranking -->

![グラフ：名前のリストからいちばん高いスコアを探す時間を、ライブラリごとに示したもの。](../../images/ranking.ja.svg)

<!-- bench:ratios -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein-match が何倍速いか、何倍遅いかです。

| 内容 | ludishtein-match | ほかで最速 | RapidFuzz（最速の呼び方） | ludishtein-match は |
| --- | ---: | ---: | ---: | ---: |
| Ratio、名前 | **36.8** | RapidFuzz（まとめて計算）50.3 | RapidFuzz（まとめて計算）50.3 · 1.3 倍速い | **1.3 倍速い** |
| Ratio、文 | **224** | RapidFuzz（まとめて計算）125 | RapidFuzz（まとめて計算）125 · 1.8 倍遅い | **1.8 倍遅い** |
| Ratio、段落 | **1,381** | RapidFuzz（まとめて計算）695 | RapidFuzz（まとめて計算）695 · 2.0 倍遅い | **2.0 倍遅い** |
| Partial ratio、名前 | **138** | RapidFuzz（まとめて計算）259 | RapidFuzz（まとめて計算）259 · 1.8 倍速い | **1.8 倍速い** |
| Partial ratio、文 | **1,195** | RapidFuzz（まとめて計算）1,240 | RapidFuzz（まとめて計算）1,240 · ほぼ同じ | **ほぼ同じ** |
| Partial ratio、段落 | **17,038** | RapidFuzz（まとめて計算）11,227 | RapidFuzz（まとめて計算）11,227 · 1.6 倍遅い | **1.6 倍遅い** |
| Token sort ratio、名前 | **126** | RapidFuzz（まとめて計算）148 | RapidFuzz（まとめて計算）148 · 1.1 倍速い | **1.1 倍速い** |
| Token sort ratio、文 | **862** | RapidFuzz（まとめて計算）835 | RapidFuzz（まとめて計算）835 · ほぼ同じ | **ほぼ同じ** |
| Token sort ratio、段落 | **6,928** | RapidFuzz（まとめて計算）5,990 | RapidFuzz（まとめて計算）5,990 · 1.2 倍遅い | **1.2 倍遅い** |
| Token set ratio、名前 | **164** | RapidFuzz（まとめて計算）246 | RapidFuzz（まとめて計算）246 · 1.5 倍速い | **1.5 倍速い** |
| Token set ratio、文 | **1,232** | RapidFuzz（まとめて計算）1,057 | RapidFuzz（まとめて計算）1,057 · 1.2 倍遅い | **1.2 倍遅い** |
| Token set ratio、段落 | **7,922** | RapidFuzz（まとめて計算）7,476 | RapidFuzz（まとめて計算）7,476 · ほぼ同じ | **ほぼ同じ** |
| Token ratio、名前 | **182** | RapidFuzz（まとめて計算）312 | RapidFuzz（まとめて計算）312 · 1.7 倍速い | **1.7 倍速い** |
| Token ratio、文 | **1,379** | RapidFuzz（まとめて計算）1,286 | RapidFuzz（まとめて計算）1,286 · ほぼ同じ | **ほぼ同じ** |
| Token ratio、段落 | **9,525** | RapidFuzz（まとめて計算）8,618 | RapidFuzz（まとめて計算）8,618 · 1.2 倍遅い | **1.2 倍遅い** |
| Partial token sort ratio、名前 | **228** | RapidFuzz（まとめて計算）336 | RapidFuzz（まとめて計算）336 · 1.4 倍速い | **1.4 倍速い** |
| Partial token sort ratio、文 | **1,855** | RapidFuzz（まとめて計算）1,994 | RapidFuzz（まとめて計算）1,994 · ほぼ同じ | **ほぼ同じ** |
| Partial token sort ratio、段落 | **21,721** | RapidFuzz（まとめて計算）16,560 | RapidFuzz（まとめて計算）16,560 · 1.4 倍遅い | **1.4 倍遅い** |
| Partial token set ratio、名前 | **183** | RapidFuzz（まとめて計算）246 | RapidFuzz（まとめて計算）246 · 1.3 倍速い | **1.3 倍速い** |
| Partial token set ratio、文 | **1,442** | RapidFuzz（まとめて計算）1,221 | RapidFuzz（まとめて計算）1,221 · 1.2 倍遅い | **1.2 倍遅い** |
| Partial token set ratio、段落 | **8,750** | RapidFuzz（まとめて計算）7,852 | RapidFuzz（まとめて計算）7,852 · 1.2 倍遅い | **1.2 倍遅い** |
| Partial token ratio、名前 | **178** | RapidFuzz（まとめて計算）248 | RapidFuzz（まとめて計算）248 · 1.3 倍速い | **1.3 倍速い** |
| Partial token ratio、文 | **1,382** | RapidFuzz（まとめて計算）1,221 | RapidFuzz（まとめて計算）1,221 · 1.2 倍遅い | **1.2 倍遅い** |
| Partial token ratio、段落 | **9,523** | RapidFuzz（まとめて計算）8,512 | RapidFuzz（まとめて計算）8,512 · 1.2 倍遅い | **1.2 倍遅い** |
| Weighted ratio、名前 | **176** | RapidFuzz（まとめて計算）279 | RapidFuzz（まとめて計算）279 · 1.5 倍速い | **1.5 倍速い** |
| Weighted ratio、文 | **1,638** | RapidFuzz（まとめて計算）1,536 | RapidFuzz（まとめて計算）1,536 · ほぼ同じ | **ほぼ同じ** |
| Weighted ratio、段落 | **8,663** | RapidFuzz（まとめて計算）7,975 | RapidFuzz（まとめて計算）7,975 · ほぼ同じ | **ほぼ同じ** |
| Quick ratio、名前 | **39.8** | RapidFuzz（まとめて計算）50.8 | RapidFuzz（まとめて計算）50.8 · 1.2 倍速い | **1.2 倍速い** |
| Quick ratio、文 | **230** | RapidFuzz（まとめて計算）124 | RapidFuzz（まとめて計算）124 · 1.9 倍遅い | **1.9 倍遅い** |
| Quick ratio、段落 | **1,386** | RapidFuzz（まとめて計算）699 | RapidFuzz（まとめて計算）699 · 2.0 倍遅い | **2.0 倍遅い** |

**名前どうし、全ライブラリ**

| ライブラリ | 言語 | Ratio | Partial ratio | Token sort ratio | Token set ratio | Token ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **36.8** | **138** | **126** | **164** | **182** |
| RapidFuzz（まとめて計算） | C++, Python | 50.3 · 1.3 倍速い | 259 · 1.8 倍速い | 148 · 1.1 倍速い | 246 · 1.5 倍速い | 312 · 1.7 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 155 · 4.2 倍速い | 365 · 2.6 倍速い | 250 · 1.9 倍速い | 345 · 2.1 倍速い | 420 · 2.3 倍速い |
| rapid-fuzzy | Rust, native | 133 · 3.6 倍速い | 352\* · 2.5 倍速い | 235\* · 1.8 倍速い | 534\* · 3.2 倍速い | – |
| string-metrics-wasm | Rust, WebAssembly | 110 · 2.9 倍速い | 282\* · 2.0 倍速い | 351 · 2.7 倍速い | 767\* · 4.6 倍速い | – |
| rapidfuzz-js | TypeScript | 71.9 · 1.9 倍速い | 690 · 4.9 倍速い | 333 · 2.6 倍速い | 575 · 3.5 倍速い | 764 · 4.1 倍速い |

| ライブラリ | 言語 | Partial token sort ratio | Partial token set ratio | Partial token ratio | Weighted ratio | Quick ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **228** | **183** | **178** | **176** | **39.8** |
| RapidFuzz（まとめて計算） | C++, Python | 336 · 1.4 倍速い | 246 · 1.3 倍速い | 248 · 1.3 倍速い | 279 · 1.5 倍速い | 50.8 · 1.2 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 446 · 1.9 倍速い | 348 · 1.9 倍速い | 359 · 2.0 倍速い | 387 · 2.1 倍速い | 154 · 3.8 倍速い |
| rapidfuzz-js | TypeScript | 885 · 3.8 倍速い | 771 · 4.2 倍速い | 822 · 4.6 倍速い | 731 · 4.1 倍速い | – |
| rapid-fuzzy | Rust, native | – | – | – | 1,023\* · 5.7 倍速い | – |

\* 答えの一部が違ったもの。最速には数えていません：rapid-fuzzy（30 件中 12 件）、string-metrics-wasm（30 件中 6 件）。

<!-- /bench:ratios -->

![グラフ：スコアの計算にかかる時間を、関数ごとにまとめ、対応しているライブラリごとに示したもの。](../../images/ratios.ja.svg)
