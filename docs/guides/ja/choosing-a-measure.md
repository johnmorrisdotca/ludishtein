---
title: "計算方法の選び方"
section: how-to
order: 8
description: "それぞれの距離とスコアが何を数えるか。例を一つずつ挙げ、知りたいことから関数を選べる表も付けました。"
---

単語をリストから探すなら `matcher`、文や商品名なら `ranker` で始めてください。どちらを使っても思った答えにならないときは、このページを読んでください。下に出てくる名前をはじめて見る方のために、一つずつ説明した [Learn のページ](learn-other-measures.md)もあります。

## 知りたいことから選ぶ

![図：比べるものに合わせた関数の選び方。文字列一つとリストなら、単語は matcher、文や商品名は ranker。リストの項目どうしなら nearDuplicates。二つの文字列なら osaDistance、jaroWinkler、weightedRatio、hammingDistance、editBlocks。](../../images/learn/choose-measure.ja.svg)

| 知りたいこと | 使うもの |
|---|---|
| どの単語のつもりだったか | [`matcher`](getting-started.md) |
| どの商品、題名、住所のつもりだったか | [`ranker`](scores-and-ranking.md) |
| どの項目が重複しているか | [`nearDuplicates`](finding-duplicates.md) |
| 二つの単語は、打ち間違い何回分違うか | `osaDistance` |
| 二つの単語はどのくらい近いか（0 から 1） | `similarity` |
| 二つの短い人名はどのくらい近いか | `jaroWinkler` |
| 二つの文はどのくらい近いか（0 から 100） | [ratio 系の関数](scores-and-ranking.md) |
| 同じ長さの番号が、何か所違うか | `hammingDistance` |
| 二つの文字列に、同じ順で並ぶ文字がいくつあるか | `lcsLength` |
| どこがどう変わったか | [`editOperations`](showing-differences.md) |

## 距離

距離は、編集の回数です。同じ文字列なら 0 で、数が大きいほど遠くなります。

- `distance`（レーベンシュタイン距離）：1 文字の追加、削除、置き換えを数えます。
- `osaDistance`（OSA 距離）：隣り合う文字の入れ替えも 1 回と数えます。入れ替えた文字は、もう一度編集できません。
- `damerauDistance`（ダメラウ・レーベンシュタイン距離）：入れ替えた文字も、もう一度編集できます。

```ts
import { damerauDistance, distance, osaDistance } from "@johnmorrisdotca/ludishtein-match";

console.log(distance("psuh", "push"), osaDistance("psuh", "push"), damerauDistance("psuh", "push"));
// 2 1 1
console.log(distance("ca", "abc"), osaDistance("ca", "abc"), damerauDistance("ca", "abc"));
// 3 3 2
```

![図：CA を ABC に変える二つの方法。OSA 距離では 3 回の編集が必要。ダメラウ・レーベンシュタイン距離では、入れ替えてから間に B を入れるので 2 回で済む。](../../images/learn/learn-ca-abc.ja.svg)

- `indelDistance`：追加と削除だけを数えます。置き換えは 2 回になります。
- `hammingDistance`：置き換えだけを数えます。製造番号のような、同じ長さの文字列に使います。

```ts
import { hammingDistance, indelDistance } from "@johnmorrisdotca/ludishtein-match";

console.log(indelDistance("kitten", "sitting"), hammingDistance("AB-1024", "AB-1204"));
// 5 2
```

索引の中には、[三角不等式](learn-damerau-levenshtein.md#三角形の決まり)を守る距離でなければ使えないものがあります。`distance`、`damerauDistance`、`indelDistance`、`hammingDistance` は、これを守ります。`osaDistance` は守りません。1 − `jaro` と 1 − `jaroWinkler` も守りません。

## 共通する文字

`lcsLength` は、両方の文字列に同じ順で出てくる文字を、できるだけ多く取ったときの数です。間に別の文字があっても構いません。大きいほど近くなります。

```ts
import { lcsLength } from "@johnmorrisdotca/ludishtein-match";

console.log(lcsLength("kitten", "sitting"));
// 4
```

## 0 から 1 の類似度

- `similarity`：`distance` で編集する文字の割合を、1 から引いた値です。
- `jaro`：両方にある文字が、近い位置にあるほど値が大きくなります。人名を照らし合わせるために作られました。順番が違う文字は、その数の半分を入れ替えの回数として数え、そのぶん値が下がります。端数は、Winkler の元のプログラムと同じように切り捨てます。文字列の組によっては、切り捨てないライブラリのほうが値が少し低くなります。
- `jaroWinkler`：`jaro` と同じですが、先頭が一致すると値が大きくなります。先頭の文字は、あまり間違えないからです。

```ts
import { jaro, jaroWinkler, similarity } from "@johnmorrisdotca/ludishtein-match";

for (const measure of [similarity, jaro, jaroWinkler]) console.log(measure.name, measure("Martha", "Marhta").toFixed(2));
// similarity 0.67
// jaro 0.94
// jaroWinkler 0.96
```

この三つは基準が違います。一つに合わせて決めたしきい値は、ほかの二つには使えません。近い順に並べても、順番は同じになりません。どれも Martha と Marhta の組がいちばん近くなりますが、2 番目は、`similarity` では kitten / sitting、`jaro` では stop / tops、`jaroWinkler` では international / internet です。

![グラフ：五つの単語の組を、五つの計算方法で 0 から 1 の値にしたもの。同じ組でも値は大きく違い、Ann Lee と Lee Ann で差がいちばん大きい。](../../images/learn/learn-measures-disagree.ja.svg)

## そのほかの計算方法

文字列を並べて比べるもの、順番に関係なく共通する文字を数えるもの、発音の近い名前を探すものなどは、`/extra` から import します。[追加の計算方法](extra-measures.md)に、一つずつ例があります。

## matcher のほうがよい場合

- **長いリストから単語を一つ探すとき。** `matcher` は、スコアを使う方法よりも、調べずに済む単語が多くなります。
- **答えの理由を説明したいとき。**「1 文字違い」ならだれにでもわかりますが、「0.94」ではわかりません。
- **合うものがなければ何も出したくないとき。** 1〜2 文字違いという上限は、最低スコアより決めやすいはずです。

## ベンチマーク

<!-- bench:measures -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein-match が何倍速いか、何倍遅いかです。

| 内容 | ludishtein-match | ほかで最速 | RapidFuzz（最速の呼び方） | ludishtein-match は |
| --- | ---: | ---: | ---: | ---: |
| レーベンシュタイン距離、単語 | **16.5** | levenjs 18.2 | RapidFuzz（まとめて計算）38.5 · 2.3 倍速い | **1.1 倍速い** |
| レーベンシュタイン距離、名前 | **38.0** | levenjs 40.3 | RapidFuzz（まとめて計算）60.0 · 1.5 倍速い | **ほぼ同じ** |
| レーベンシュタイン距離、文 | **316** | RapidFuzz（まとめて計算）308 | RapidFuzz（まとめて計算）308 · ほぼ同じ | **ほぼ同じ** |
| レーベンシュタイン距離、段落 | **2,783** | RapidFuzz（まとめて計算）3,683 | RapidFuzz（まとめて計算）3,683 · 1.3 倍速い | **1.3 倍速い** |
| OSA（入れ替えは 1 文字違い）、単語 | **17.1** | rapidfuzz-js 36.1 | RapidFuzz（まとめて計算）36.4 · 2.1 倍速い | **2.1 倍速い** |
| OSA（入れ替えは 1 文字違い）、名前 | **43.5** | RapidFuzz（まとめて計算）60.0 | RapidFuzz（まとめて計算）60.0 · 1.3 倍速い | **1.3 倍速い** |
| OSA（入れ替えは 1 文字違い）、文 | **403** | RapidFuzz（まとめて計算）338 | RapidFuzz（まとめて計算）338 · 1.2 倍遅い | **1.2 倍遅い** |
| OSA（入れ替えは 1 文字違い）、段落 | **3,379** | RapidFuzz（1 組ずつ）3,979 | RapidFuzz（1 組ずつ）3,979 · 1.1 倍速い | **1.1 倍速い** |
| ダメラウ・レーベンシュタイン距離、単語 | **26.4** | RapidFuzz（まとめて計算）47.1 | RapidFuzz（まとめて計算）47.1 · 1.7 倍速い | **1.7 倍速い** |
| ダメラウ・レーベンシュタイン距離、名前 | **68.1** | RapidFuzz（まとめて計算）217 | RapidFuzz（まとめて計算）217 · 3.1 倍速い | **3.1 倍速い** |
| ダメラウ・レーベンシュタイン距離、文 | **701** | fastest-damerau-levenshtein 2,065 | RapidFuzz（1 組ずつ）9,171 · 13 倍速い | **2.9 倍速い** |
| ダメラウ・レーベンシュタイン距離、段落 | **13,440** | fastest-damerau-levenshtein 33,242 | RapidFuzz（1 組ずつ）274,080 · 20 倍速い | **2.4 倍速い** |
| Indel（追加と削除だけ）、単語 | **17.6** | RapidFuzz（まとめて計算）35.0 | RapidFuzz（まとめて計算）35.0 · 1.9 倍速い | **1.9 倍速い** |
| Indel（追加と削除だけ）、名前 | **36.7** | RapidFuzz（まとめて計算）48.1 | RapidFuzz（まとめて計算）48.1 · 1.3 倍速い | **1.3 倍速い** |
| Indel（追加と削除だけ）、文 | **224** | RapidFuzz（まとめて計算）124 | RapidFuzz（まとめて計算）124 · 1.9 倍遅い | **1.9 倍遅い** |
| Indel（追加と削除だけ）、段落 | **1,400** | RapidFuzz（まとめて計算）701 | RapidFuzz（まとめて計算）701 · 2.0 倍遅い | **2.0 倍遅い** |
| 最長共通部分列、単語 | **16.8** | RapidFuzz（まとめて計算）34.2 | RapidFuzz（まとめて計算）34.2 · 2.0 倍速い | **2.0 倍速い** |
| 最長共通部分列、名前 | **35.5** | RapidFuzz（まとめて計算）48.8 | RapidFuzz（まとめて計算）48.8 · 1.3 倍速い | **1.3 倍速い** |
| 最長共通部分列、文 | **226** | RapidFuzz（まとめて計算）125 | RapidFuzz（まとめて計算）125 · 1.9 倍遅い | **1.9 倍遅い** |
| 最長共通部分列、段落 | **1,410** | RapidFuzz（まとめて計算）699 | RapidFuzz（まとめて計算）699 · 2.1 倍遅い | **2.1 倍遅い** |
| ハミング距離、単語 | **12.5** | RapidFuzz（まとめて計算）12.5 | RapidFuzz（まとめて計算）12.5 · ほぼ同じ | **ほぼ同じ** |
| ハミング距離、名前 | **27.3** | RapidFuzz（まとめて計算）13.0 | RapidFuzz（まとめて計算）13.0 · 2.1 倍遅い | **2.1 倍遅い** |
| ハミング距離、文 | **59.4** | RapidFuzz（まとめて計算）20.7 | RapidFuzz（まとめて計算）20.7 · 2.9 倍遅い | **2.9 倍遅い** |
| ハミング距離、段落 | **103** | RapidFuzz（まとめて計算）67.9 | RapidFuzz（まとめて計算）67.9 · 1.6 倍遅い | **1.6 倍遅い** |
| ジャロ、単語 | **31.6** | RapidFuzz（まとめて計算）53.5 | RapidFuzz（まとめて計算）53.5 · 1.6 倍速い | **1.6 倍速い** |
| ジャロ、名前 | **61.9** | RapidFuzz（まとめて計算）69.6 | RapidFuzz（まとめて計算）69.6 · 1.1 倍速い | **1.1 倍速い** |
| ジャロ、文 | **341** | RapidFuzz（まとめて計算）254 | RapidFuzz（まとめて計算）254 · 1.4 倍遅い | **1.4 倍遅い** |
| ジャロ、段落 | **1,748** | RapidFuzz（まとめて計算）2,035 | RapidFuzz（まとめて計算）2,035 · 1.1 倍速い | **1.1 倍速い** |
| ジャロ・ウィンクラー、単語 | **39.2** | RapidFuzz（まとめて計算）54.8 | RapidFuzz（まとめて計算）54.8 · 1.3 倍速い | **1.3 倍速い** |
| ジャロ・ウィンクラー、名前 | **63.7** | RapidFuzz（まとめて計算）73.1 | RapidFuzz（まとめて計算）73.1 · 1.1 倍速い | **1.1 倍速い** |
| ジャロ・ウィンクラー、文 | **341** | RapidFuzz（まとめて計算）256 | RapidFuzz（まとめて計算）256 · 1.4 倍遅い | **1.4 倍遅い** |
| ジャロ・ウィンクラー、段落 | **1,717** | RapidFuzz（まとめて計算）2,040 | RapidFuzz（まとめて計算）2,040 · 1.1 倍速い | **1.1 倍速い** |

**名前どうし、全ライブラリ**

| ライブラリ | 言語 | レーベンシュタイン距離 | OSA（入れ替えは 1 文字違い） | ダメラウ・レーベンシュタイン距離 | Indel（追加と削除だけ） |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **38.0** | **43.5** | **68.1** | **36.7** |
| levenjs | JavaScript | 40.3 · ほぼ同じ | – | – | – |
| fastest-levenshtein | TypeScript | 58.3 · 1.5 倍速い | – | – | – |
| RapidFuzz（まとめて計算） | C++, Python | 60.0 · 1.5 倍速い | 60.0 · 1.3 倍速い | 217 · 3.1 倍速い | 48.1 · 1.3 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 86.7 · 2.2 倍速い | 83.0 · 1.9 倍速い | 228 · 3.3 倍速い | 71.2 · 1.9 倍速い |
| rapidfuzz-js | TypeScript | 69.9 · 1.8 倍速い | 71.9 · 1.6 倍速い | 412 · 6.0 倍速い | 74.3 · 2.0 倍速い |
| js-levenshtein | JavaScript | 103 · 2.6 倍速い | – | – | – |
| string-metrics-wasm | Rust, WebAssembly | 118 · 3.1 倍速い | 126 · 2.9 倍速い | 364 · 5.3 倍速い | 110 · 3.0 倍速い |
| distance-wasm | Rust, WebAssembly | 86.4 · 2.2 倍速い | – | 410 · 6.0 倍速い | – |
| rapid-fuzzy | Rust, native | 135 · 3.5 倍速い | – | 372 · 5.4 倍速い | 129 · 3.5 倍速い |
| leven | JavaScript | 183 · 4.7 倍速い | – | – | – |
| fastest-damerau-levenshtein | TypeScript | – | – | 345 · 5.0 倍速い | – |
| talisman | JavaScript | 177 · 4.6 倍速い | 331 · 7.5 倍速い | – | – |
| ukkonen | JavaScript | 254 · 6.6 倍速い | – | – | – |
| damerau-levenshtein | JavaScript | – | 1,688 · 38 倍速い | – | – |

| ライブラリ | 言語 | 最長共通部分列 | ハミング距離 | ジャロ | ジャロ・ウィンクラー |
| --- | --- | ---: | ---: | ---: | ---: |
| RapidFuzz（まとめて計算） | C++, Python | 48.8 · 1.3 倍速い | 13.0 · 2.1 倍遅い | 69.6 · 1.1 倍速い | 73.1 · 1.1 倍速い |
| **ludishtein-match** | TypeScript, WebAssembly | **35.5** | **27.3** | **61.9** | **63.7** |
| RapidFuzz（1 組ずつ） | C++, Python | 70.5 · 1.9 倍速い | 36.7 · 1.3 倍速い | 171 · 2.7 倍速い | 175 · 2.7 倍速い |
| talisman | JavaScript | – | 25.1 · ほぼ同じ | 228 · 3.6 倍速い | 229 · 3.5 倍速い |
| rapidfuzz-js | TypeScript | 73.3 · 2.0 倍速い | 38.2 · 1.3 倍速い | 241 · 3.8 倍速い | 245 · 3.8 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 108 · 3.0 倍速い | – | 164 · 2.6 倍速い | 164 · 2.5 倍速い |
| distance-wasm | Rust, WebAssembly | 228 · 6.4 倍速い | 51.4 · 1.8 倍速い | 145\* · 2.3 倍速い | 144\* · 2.2 倍速い |
| rapid-fuzzy | Rust, native | – | 87.8 · 3.2 倍速い | 166 · 2.6 倍速い | 173 · 2.7 倍速い |

\* 答えの一部が違ったもの。最速には数えていません：distance-wasm（32 件中 8 件）。

<!-- /bench:measures -->

![グラフ：同じ文字列の組を比べる時間を、計算方法ごとにまとめ、対応しているライブラリごとに示したもの。](../../images/measures.ja.svg)

文字の数え方は、すべて [JavaScript と同じ](notes-and-limits.md#1-文字の数え方)です。
