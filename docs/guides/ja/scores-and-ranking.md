---
title: "スコアと順位"
section: how-to
order: 9
description: "文や商品名を 0 から 100 のスコアで比べ、最低スコアを決めて、リストをスコアの高い順に並べます。"
---

編集距離は、単語どうしの比較に向いています。`maple syrup` と `Pure maple syrup, 500 ml` は何文字も違いますが、だれが見ても同じ商品です。このような組は、0 から 100 のスコアで比べます。計算方法は、FuzzyWuzzy を受け継いだ [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz) と同じです。

## リストから探す

```ts
import { fold, ranker } from "@johnmorrisdotca/ludishtein";

const products = ["Pure maple syrup, 500 ml", "Maple candy, 100 g", "Pancake mix, 1 kg"];
const rank = ranker(products, { normalize: fold });

console.log(rank("mapel sirup", 60)?.word);
// Pure maple syrup, 500 ml
console.log(rank("garlic", 60));
// undefined
```

`ranker` は、`matcher` と同じように、リストを一度だけ読み込み、関数を返します。2 番目の引数は、受け入れる最低スコアです。結果をいくつか取り出すには、次のようにします。スコアの高い順に返ります。

```ts
import { fold, ranker } from "@johnmorrisdotca/ludishtein";

const products = ["Pure maple syrup, 500 ml", "Maple candy, 100 g", "Pancake mix, 1 kg"];
const rank = ranker(products, { normalize: fold });

for (const { word, score } of rank.search("syrup maple", 2, 60)) console.log(Math.round(score), word);
// 86 Pure maple syrup, 500 ml
// 86 Maple candy, 100 g
```

リストはあとから変えられます。`add` に単語の配列を渡すと、リストの最後に加わります。`clear` は、すべての単語を取り除きます。`size` は単語の数です。

```ts
import { ranker } from "@johnmorrisdotca/ludishtein";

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
import { partialRatio, ratio, tokenSetRatio, tokenSortRatio } from "@johnmorrisdotca/ludishtein";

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
import { partialMatch } from "@johnmorrisdotca/ludishtein";

const label = "Pure maple syrup, 500 ml";
const { start, end } = partialMatch("maple sirup", label);

console.log(label.slice(start, end));
// maple syrup
```

どちらの文字列が長いかわからないときは、`within` を見てください。値は `"first"` か `"second"` で、その部分がどちらの引数にあるかを示します。

## 複数の項目があるデータ

顧客のデータには、氏名、会社名、都市名などがあり、検索する人は、それぞれを少しずつ入力します。[`/extra`](extra-measures.md) の `recordRanker` は、項目ごとにスコアを出し、その平均を返します。`weight` は、その項目をどのくらい重く見るかです。

```js
import { fold } from "@johnmorrisdotca/ludishtein";
import { recordRanker } from "@johnmorrisdotca/ludishtein/extra";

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
import { fold, ratio } from "@johnmorrisdotca/ludishtein";

const words = (text: string) => fold(text).replace(/[^\p{L}\p{N}]+/gu, " ").trim();

console.log(ratio(words("Blue Door Café (Halifax)"), words("blue door cafe, halifax")));
// 100
```

## 単語の間に空白がない文

日本語や中国語は単語の間に空白がないので、`token` の付く関数では、文全体が一つの長い単語になります。`partialRatio` を使うか、先に単語に分けて空白でつないでください。単語のリストがあれば、[`splitter`](api.md#空白を入れずに書いた単語) で分けられます。

## ベンチマーク

<!-- bench:ranking -->

入力した名前一つにかかる時間（マイクロ秒）。小さいほど速いです。

| 内容 | ludishtein | ほかのライブラリ（かっこ内は ludishtein と比べた速さ） |
| --- | ---: | --- |
| 1,000 件から 1 位、Weighted ratio | **6.15** | RapidFuzz（全コア）21.8 (3.5 倍速い)、rapidfuzz-js 174 (28 倍速い)、RapidFuzz（まとめて計算）265 (43 倍速い)、RapidFuzz（1 組ずつ）270 (43 倍速い)、rapid-fuzzy 717\* (116 倍速い) |
| 1,000 件から上位 5 件、Weighted ratio | **62.0** | RapidFuzz（全コア）26.5 (2.4 倍遅い)、rapidfuzz-js 264 (4.2 倍速い)、RapidFuzz（1 組ずつ）325 (5.2 倍速い)、RapidFuzz（まとめて計算）326 (5.2 倍速い)、rapid-fuzzy 721\* (11 倍速い) |
| 1,000 件から 1 位、Ratio | **6.39** | RapidFuzz（全コア）0.338 (19 倍遅い)、RapidFuzz（まとめて計算）4.51 (1.5 倍遅い)、RapidFuzz（1 組ずつ）19.0 (2.9 倍速い)、rapidfuzz-js 24.4 (3.8 倍速い)、rapid-fuzzy 62.3 (9.7 倍速い)、string-metrics-wasm 113 (17 倍速い) |
| 1,000 件から上位 5 件、Ratio | **7.07** | RapidFuzz（全コア）0.456 (16 倍遅い)、RapidFuzz（まとめて計算）6.05 (1.2 倍遅い)、RapidFuzz（1 組ずつ）18.7 (2.6 倍速い)、rapidfuzz-js 33.0 (4.6 倍速い)、rapid-fuzzy 65.4 (9.2 倍速い)、string-metrics-wasm 122 (17 倍速い) |
| 1,000 件から 1 位、レーベンシュタインのスコア | **8.13** | RapidFuzz（全コア）0.656 (13 倍遅い)、RapidFuzz（まとめて計算）8.53 (ほぼ同じ)、RapidFuzz（1 組ずつ）30.3 (3.7 倍速い)、distance-wasm 60.2 (7.3 倍速い)、rapidfuzz-js 77.6 (9.5 倍速い)、rapid-fuzzy 78.6 (9.6 倍速い)、string-metrics-wasm 133 (16 倍速い) |
| 1,000 件から上位 5 件、レーベンシュタインのスコア | **9.34** | RapidFuzz（全コア）0.759 (13 倍遅い)、RapidFuzz（まとめて計算）10.2 (ほぼ同じ)、RapidFuzz（1 組ずつ）35.5 (3.7 倍速い)、distance-wasm 60.9 (6.5 倍速い)、rapid-fuzzy 83.6 (8.9 倍速い)、rapidfuzz-js 104 (11 倍速い)、string-metrics-wasm 145 (15 倍速い) |
| 10,000 件から 1 位、Weighted ratio | **39.7** | RapidFuzz（全コア）210 (5.2 倍速い)、rapidfuzz-js 1,738 (43 倍速い)、RapidFuzz（まとめて計算）2,525 (63 倍速い)、RapidFuzz（1 組ずつ）2,545 (64 倍速い)、rapid-fuzzy 7,411\* (186 倍速い) |
| 10,000 件から上位 5 件、Weighted ratio | **205** | RapidFuzz（全コア）271 (1.3 倍速い)、rapidfuzz-js 2,419 (11 倍速い)、RapidFuzz（まとめて計算）3,140 (15 倍速い)、RapidFuzz（1 組ずつ）3,152 (15 倍速い)、rapid-fuzzy 7,230\* (35 倍速い) |
| 10,000 件から 1 位、Ratio | **66.5** | RapidFuzz（全コア）2.90 (23 倍遅い)、RapidFuzz（まとめて計算）41.0 (1.7 倍遅い)、RapidFuzz（1 組ずつ）224 (3.3 倍速い)、rapidfuzz-js 247 (3.7 倍速い)、rapid-fuzzy 703 (10 倍速い)、string-metrics-wasm 1,148 (17 倍速い) |
| 10,000 件から上位 5 件、Ratio | **61.3** | RapidFuzz（全コア）3.07 (20 倍遅い)、RapidFuzz（まとめて計算）44.3 (1.4 倍遅い)、RapidFuzz（1 組ずつ）201 (3.2 倍速い)、rapidfuzz-js 320 (5.2 倍速い)、rapid-fuzzy 666 (10 倍速い)、string-metrics-wasm 1,206 (19 倍速い) |
| 10,000 件から 1 位、レーベンシュタインのスコア | **80.0** | RapidFuzz（全コア）5.92 (14 倍遅い)、RapidFuzz（まとめて計算）80.7 (ほぼ同じ)、RapidFuzz（1 組ずつ）295 (3.6 倍速い)、distance-wasm 583 (7.2 倍速い)、rapidfuzz-js 663 (8.2 倍速い)、rapid-fuzzy 860 (10 倍速い)、string-metrics-wasm 1,359 (16 倍速い) |
| 10,000 件から上位 5 件、レーベンシュタインのスコア | **78.9** | RapidFuzz（全コア）6.02 (14 倍遅い)、RapidFuzz（まとめて計算）84.2 (ほぼ同じ)、RapidFuzz（1 組ずつ）331 (4.1 倍速い)、distance-wasm 582 (7.3 倍速い)、rapid-fuzzy 851 (10 倍速い)、rapidfuzz-js 856 (10 倍速い)、string-metrics-wasm 1,392 (17 倍速い) |

\* 答えの一部が違ったもの。最速には数えていません：rapid-fuzzy（12 件中 4 件）。

**二つの項目があるレコード**

入力した名前一つにかかる時間（マイクロ秒）。小さいほど速いです。

| 内容 | ludishtein | ほかのライブラリ（かっこ内は ludishtein と比べた速さ） |
| --- | ---: | --- |
| 二つの項目に分けた名前 1,000 件から 1 件 | **17.4** | RapidFuzz（全コア）1.78 (9.8 倍遅い)、RapidFuzz（まとめて計算）6.48 (2.7 倍遅い)、RapidFuzz（1 組ずつ）46.4 (2.6 倍速い)、distance-wasm 93.6 (5.3 倍速い)、rapidfuzz-js 168 (9.6 倍速い)、string-metrics-wasm 221 (12 倍速い)、rapid-fuzzy 289 (16 倍速い) |
| 二つの項目に分けた名前 10,000 件から 1 件 | **192** | RapidFuzz（全コア）17.0 (12 倍遅い)、RapidFuzz（まとめて計算）66.4 (3.0 倍遅い)、RapidFuzz（1 組ずつ）452 (2.3 倍速い)、distance-wasm 929 (4.8 倍速い)、rapidfuzz-js 1,710 (8.8 倍速い)、string-metrics-wasm 2,412 (12 倍速い)、rapid-fuzzy 3,003 (15 倍速い) |

<!-- /bench:ranking -->

![グラフ：名前のリストからいちばん高いスコアを探す時間を、ライブラリごとに示したもの。](../../images/ranking.ja.svg)

<!-- bench:ratios -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein が何倍速いか、何倍遅いかです。

| 内容 | ludishtein | ほかで最速 | RapidFuzz（最速の呼び方） | ludishtein は |
| --- | ---: | ---: | ---: | ---: |
| Ratio、名前 | **35.3** | RapidFuzz（まとめて計算）53.9 | RapidFuzz（まとめて計算）53.9 · 1.5 倍速い | **1.5 倍速い** |
| Ratio、文 | **231** | RapidFuzz（まとめて計算）140 | RapidFuzz（まとめて計算）140 · 1.7 倍遅い | **1.7 倍遅い** |
| Ratio、段落 | **1,425** | RapidFuzz（まとめて計算）714 | RapidFuzz（まとめて計算）714 · 2.0 倍遅い | **2.0 倍遅い** |
| Partial ratio、名前 | **138** | RapidFuzz（まとめて計算）270 | RapidFuzz（まとめて計算）270 · 1.9 倍速い | **1.9 倍速い** |
| Partial ratio、文 | **1,200** | RapidFuzz（まとめて計算）1,324 | RapidFuzz（まとめて計算）1,324 · 1.1 倍速い | **1.1 倍速い** |
| Partial ratio、段落 | **17,327** | RapidFuzz（1 組ずつ）11,699 | RapidFuzz（1 組ずつ）11,699 · 1.5 倍遅い | **1.5 倍遅い** |
| Token sort ratio、名前 | **131** | RapidFuzz（まとめて計算）155 | RapidFuzz（まとめて計算）155 · 1.1 倍速い | **1.1 倍速い** |
| Token sort ratio、文 | **890** | RapidFuzz（まとめて計算）849 | RapidFuzz（まとめて計算）849 · ほぼ同じ | **ほぼ同じ** |
| Token sort ratio、段落 | **7,285** | RapidFuzz（まとめて計算）6,366 | RapidFuzz（まとめて計算）6,366 · 1.2 倍遅い | **1.2 倍遅い** |
| Token set ratio、名前 | **172** | RapidFuzz（まとめて計算）261 | RapidFuzz（まとめて計算）261 · 1.5 倍速い | **1.5 倍速い** |
| Token set ratio、文 | **1,220** | RapidFuzz（まとめて計算）1,147 | RapidFuzz（まとめて計算）1,147 · ほぼ同じ | **ほぼ同じ** |
| Token set ratio、段落 | **8,350** | RapidFuzz（まとめて計算）8,014 | RapidFuzz（まとめて計算）8,014 · ほぼ同じ | **ほぼ同じ** |
| Token ratio、名前 | **185** | RapidFuzz（まとめて計算）333 | RapidFuzz（まとめて計算）333 · 1.7 倍速い | **1.7 倍速い** |
| Token ratio、文 | **1,338** | RapidFuzz（まとめて計算）1,375 | RapidFuzz（まとめて計算）1,375 · ほぼ同じ | **ほぼ同じ** |
| Token ratio、段落 | **9,705** | RapidFuzz（まとめて計算）9,276 | RapidFuzz（まとめて計算）9,276 · ほぼ同じ | **ほぼ同じ** |
| Partial token sort ratio、名前 | **222** | RapidFuzz（まとめて計算）350 | RapidFuzz（まとめて計算）350 · 1.5 倍速い | **1.5 倍速い** |
| Partial token sort ratio、文 | **1,819** | RapidFuzz（まとめて計算）2,126 | RapidFuzz（まとめて計算）2,126 · 1.1 倍速い | **1.1 倍速い** |
| Partial token sort ratio、段落 | **21,719** | RapidFuzz（まとめて計算）17,443 | RapidFuzz（まとめて計算）17,443 · 1.3 倍遅い | **1.3 倍遅い** |
| Partial token set ratio、名前 | **178** | RapidFuzz（まとめて計算）259 | RapidFuzz（まとめて計算）259 · 1.4 倍速い | **1.4 倍速い** |
| Partial token set ratio、文 | **1,462** | RapidFuzz（まとめて計算）1,275 | RapidFuzz（まとめて計算）1,275 · 1.2 倍遅い | **1.2 倍遅い** |
| Partial token set ratio、段落 | **9,121** | RapidFuzz（まとめて計算）8,469 | RapidFuzz（まとめて計算）8,469 · ほぼ同じ | **ほぼ同じ** |
| Partial token ratio、名前 | **192** | RapidFuzz（まとめて計算）266 | RapidFuzz（まとめて計算）266 · 1.3 倍速い | **1.3 倍速い** |
| Partial token ratio、文 | **1,457** | RapidFuzz（まとめて計算）1,303 | RapidFuzz（まとめて計算）1,303 · 1.2 倍遅い | **1.2 倍遅い** |
| Partial token ratio、段落 | **9,910** | RapidFuzz（まとめて計算）9,215 | RapidFuzz（まとめて計算）9,215 · ほぼ同じ | **ほぼ同じ** |
| Weighted ratio、名前 | **168** | RapidFuzz（まとめて計算）300 | RapidFuzz（まとめて計算）300 · 1.7 倍速い | **1.7 倍速い** |
| Weighted ratio、文 | **1,661** | RapidFuzz（まとめて計算）1,632 | RapidFuzz（まとめて計算）1,632 · ほぼ同じ | **ほぼ同じ** |
| Weighted ratio、段落 | **9,037** | RapidFuzz（まとめて計算）8,505 | RapidFuzz（まとめて計算）8,505 · ほぼ同じ | **ほぼ同じ** |
| Quick ratio、名前 | **40.0** | RapidFuzz（まとめて計算）54.7 | RapidFuzz（まとめて計算）54.7 · 1.3 倍速い | **1.3 倍速い** |
| Quick ratio、文 | **237** | RapidFuzz（まとめて計算）132 | RapidFuzz（まとめて計算）132 · 1.8 倍遅い | **1.8 倍遅い** |
| Quick ratio、段落 | **1,423** | RapidFuzz（まとめて計算）721 | RapidFuzz（まとめて計算）721 · 2.0 倍遅い | **2.0 倍遅い** |

**名前どうし、全ライブラリ**

| ライブラリ | 言語 | Ratio | Partial ratio | Token sort ratio | Token set ratio | Token ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **35.3** | **138** | **131** | **172** | **185** |
| RapidFuzz（まとめて計算） | C++, Python | 53.9 · 1.5 倍速い | 270 · 1.9 倍速い | 155 · 1.1 倍速い | 261 · 1.5 倍速い | 333 · 1.7 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 165 · 4.6 倍速い | 371 · 2.6 倍速い | 263 · 2.0 倍速い | 362 · 2.0 倍速い | 437 · 2.3 倍速い |
| rapid-fuzzy | Rust, native | 139 · 3.9 倍速い | 370\* · 2.6 倍速い | 242\* · 1.8 倍速い | 560\* · 3.2 倍速い | – |
| string-metrics-wasm | Rust, WebAssembly | 111 · 3.1 倍速い | 299\* · 2.1 倍速い | 359 · 2.7 倍速い | 796\* · 4.6 倍速い | – |
| rapidfuzz-js | TypeScript | 75.1 · 2.1 倍速い | 707 · 5.1 倍速い | 336 · 2.5 倍速い | 574 · 3.3 倍速い | 790 · 4.2 倍速い |

| ライブラリ | 言語 | Partial token sort ratio | Partial token set ratio | Partial token ratio | Weighted ratio | Quick ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **222** | **178** | **192** | **168** | **40.0** |
| RapidFuzz（まとめて計算） | C++, Python | 350 · 1.5 倍速い | 259 · 1.4 倍速い | 266 · 1.3 倍速い | 300 · 1.7 倍速い | 54.7 · 1.3 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 458 · 2.0 倍速い | 357 · 2.0 倍速い | 366 · 1.9 倍速い | 413 · 2.4 倍速い | 166 · 4.1 倍速い |
| rapidfuzz-js | TypeScript | 915 · 4.1 倍速い | 798 · 4.4 倍速い | 829 · 4.3 倍速い | 776 · 4.6 倍速い | – |
| rapid-fuzzy | Rust, native | – | – | – | 1,011\* · 6.0 倍速い | – |

\* 答えの一部が違ったもの。最速には数えていません：rapid-fuzzy（30 件中 12 件）、string-metrics-wasm（30 件中 6 件）。

<!-- /bench:ratios -->

![グラフ：スコアの計算にかかる時間を、関数ごとにまとめ、対応しているライブラリごとに示したもの。](../../images/ratios.ja.svg)
