---
title: "API 早見表"
section: explanation
order: 20
description: "すべての関数、引数、初期値を 1 ページにまとめた表。"
---

[リファレンス](https://johnmorrisdotca.github.io/ludishtein/docs/)には、関数ごとのページがあり、型と例を載せています。このページは、すべての関数の一覧です。

## 一度だけ調べるか、何度も調べるか

| | 一度だけ調べる | 同じリストを何度も調べる |
|---|---|---|
| いちばん近い単語 | `closest` | `matcher` |
| 近い単語をいくつか | `matcher(words).search` | `matcher` を作り、`search` を使う |
| いちばん高いスコア | `ranker(words)` | `ranker` |

## リストを調べる

| 呼び出し | 返すもの |
|---|---|
| `matcher(words, options?)` | `Matcher`。次の 2 行の関数 `lookup` のこと |
| `lookup(query, maxDistance?)` | `Match`。なければ `undefined` |
| `lookup.search(query, count, maxDistance?)` | `Match` の配列。近い順 |
| `closest(query, words, maxDistance?, options?)` | `Match`。なければ `undefined` |
| `nearDuplicates(words, maxDistance, options?)` | `Pair` の配列。リストの順 |
| `ranker(words, options?)` | `Ranker`。次の行からの関数 `rank` のこと |
| `rank(query, minimum?)` | スコアがいちばん高いものと、その `score`。なければ `undefined` |
| `rank.search(query, count, minimum?)` | それらの配列。スコアの高い順 |
| `rank.add(words)` | なし。単語の配列を、リストの最後に加える |
| `rank.clear()` | なし。すべての単語を取り除く |
| `rank.size` | リストの単語の数 |

## 二つの文字列を比べる

| 呼び出し | 返すもの |
|---|---|
| `distance(one, other, limit?)`、`osaDistance(one, other, limit?)` | 編集の回数。`limit` を超えると `limit + 1` |
| `damerauDistance`、`indelDistance`、`hammingDistance` | 編集の回数 |
| `lcsLength` | 同じ順で両方にある文字の数 |
| `similarity`、`jaro`、`jaroWinkler` | 0〜1 |
| `ratio`、`partialRatio`、`tokenSortRatio`、`tokenSetRatio`、`tokenRatio`、`partialTokenSortRatio`、`partialTokenSetRatio`、`partialTokenRatio`、`weightedRatio`、`quickRatio` | 0〜100 |
| `partialMatch` | `{ score, within, start, end }`。`within` は `"first"` か `"second"` で、その部分がどちらの文字列にあるかを示す |
| `editOperations(from, to)` | 1 文字ずつの編集の配列 |
| `editBlocks(from, to)` | 両方の文字列全体を部分に分けた配列 |
| `applyEdits(edits, from, to)` | 編集を適用した文字列 |

それぞれが何を数えるかは、[計算方法の選び方](choosing-a-measure.md)で説明しています。

## /extra の関数

`@johnmorrisdotca/ludishtein/extra` から import します。それぞれの例は、[追加の計算方法](extra-measures.md)にあります。

| 呼び出し | 返すもの |
|---|---|
| `commonSubstring` | `{ length, firstStart, secondStart }` |
| `ratcliffObershelp` | 0〜1 |
| `smithWaterman`、`needlemanWunsch`、`gotoh` | スコア。3 番目の引数で、加点と減点の値を変えられる |
| `dice`、`jaccard`、`cosine`、`overlap` | 0〜1。`{ size: 2 }` で 2 文字ずつ数える |
| `tversky(one, other, alpha?, beta?, options?)` | 0〜1 |
| `bagDistance` | 文字数 |
| `mongeElkan` | 0〜1。オプションは `score` と `symmetric` |
| `matchRating` | `{ codes, rating, minimum, match }` |
| `commonPrefixLength`、`commonSuffixLength` | 文字数 |
| `lengthSimilarity` | 0〜1 |
| `sift4(one, other, maxOffset?)` | おおよその文字数 |
| `compare(one, other, name, options?)` | 0〜1。すべての計算方法に使える |
| `recordRanker(records, keys, options?)` | `RecordRanker`。複数の項目を比べて、データに順位を付ける関数 |

## 小さいサイズの import

`@johnmorrisdotca/ludishtein/small` から import します。`distance` と `closest` が使えて、サイズはミニファイして gzip で圧縮して 2 kB 未満です。引数も、答えも、エラーも、ふつうの import の同名の関数と変わりません。

| 呼び出し | 返すもの |
|---|---|
| `distance(one, other, limit?)` | 編集の回数。`limit` を超えると `limit + 1` |
| `closest(query, words, maxDistance?, options?)` | `Match`。なければ `undefined`。オプションは `swaps` と `normalize` |

```ts
import { closest, distance } from "@johnmorrisdotca/ludishtein/small";

console.log(distance("kitten", "sitting"), closest("comit", ["add", "commit", "push"])?.word);
// 3 commit
```

`/small` は JavaScript だけで書かれていて、ふつうの import にある WebAssembly や近道は入っていません。そのため、多くの場合はふつうの import より遅く、特に長い文字列で差が出ます（[時間の比較](comparison.md#小さいサイズの-import)）。`matcher`、`fold`、ほかの計算方法はありません。自分で作った `normalize` 関数は使えます。ふつうの import の `fold` も使えますが、そのぶんサイズが増えます。

## 文字列を整える

| 呼び出し | 返すもの |
|---|---|
| `fold(text)` | 小文字にし、アクセントを取った文字列 |
| `sortWords(text)` | 単語をアルファベット順に並べ替えた文字列 |

## 引数

| 名前 | 型 | 省略したとき |
|---|---|---|
| `words` | `string[]` | 省略できない |
| `query` | `string` | 省略できない |
| `maxDistance` | 0 以上の数 | 上限なし。`nearDuplicates` では省略できない |
| `limit` | 0 以上の数 | 上限なし |
| `minimum` | 数。ratio 系では 0〜100 | どんなスコアでも受け入れる |
| `count` | 1 以上の数か `Infinity` | 省略できない |

## オプション

| 名前 | 使える関数 | 初期値 | 働き |
|---|---|---|---|
| `swaps` | `matcher`、`closest`、`nearDuplicates` | `false` | 隣り合う文字の入れ替えを 1 回の編集と数える |
| `normalize` | 上の三つと `ranker` | なし | 比べる前に、すべての文字列に使う関数。答えは元の単語のまま |
| `prepareFor` | `matcher` | 2 | 索引を最初から何文字違いまで作っておくか。最大 5。どの値でも、答えは同じ |
| `score` | `ranker` | `weightedRatio` | 順位を決めるスコアの関数 |

## 型

`Match` には、`word`（単語）、`index`（リストの中の位置）、`distance`（距離）があります。`Pair` には、`first` と `second`（二つの項目の位置）、`distance` があります。

```ts
import { type Match, type Matcher, type MatchOptions, closest, fold, matcher } from "@johnmorrisdotca/ludishtein";

const options: MatchOptions = { swaps: true, normalize: fold };
const lookup: Matcher = matcher(["Montréal", "Québec"], options);
const found: Match | undefined = lookup("quebce", 1);

console.log(found?.word, closest("quebce", ["Montréal", "Québec"], 1, options)?.index);
// Québec 1
```

エラーの一覧は、[注意点と制限](notes-and-limits.md#間違った引数)にあります。
