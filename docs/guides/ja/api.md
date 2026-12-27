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

`@johnmorrisdotca/ludishtein/small` から import します。`distance` と `closest` が使えて、サイズはミニファイして gzip で圧縮した状態で 2 kB 未満です。引数も、答えも、エラーも、ふつうの import の同名の関数と変わりません。

| 呼び出し | 返すもの |
|---|---|
| `distance(one, other, limit?)` | 編集の回数。`limit` を超えると `limit + 1` |
| `closest(query, words, maxDistance?, options?)` | `Match`。なければ `undefined`。オプションは `swaps`、`normalize`、`counts` |

```ts
import { closest, distance } from "@johnmorrisdotca/ludishtein/small";

console.log(distance("kitten", "sitting"), closest("comit", ["add", "commit", "push"])?.word);
// 3 commit
```

`/small` は JavaScript だけで書かれていて、ふつうの import にある WebAssembly や近道は入っていません。そのため、多くの場合はふつうの import より遅く、特に長い文字列で差が出ます（[時間の比較](comparison.md#小さいサイズの-import)）。`matcher`、`fold`、ほかの計算方法はありません。自分で作った `normalize` 関数は使えます。ふつうの import の `fold` も使えますが、そのぶんサイズが増えます。

## 空白を入れずに書いた単語

| 呼び出し | 返すもの |
|---|---|
| `splitter(words, options?)` | 関数 `split` |
| `split(text)` | `Split`：`{ text, distance, words }`。`words` の各要素は `{ word, index, distance, start, end }` |

```ts
import { splitter } from "@johnmorrisdotca/ludishtein";

const words = ["the", "quick", "brown", "fox"];
const split = splitter(words, { counts: [500, 20, 10, 5], swaps: true });

console.log(split("thequikcbrownfox").text);
// the quick brown fox
```

文字列を単語に区切る方法をいろいろ試して、いちばんそれらしいものを選びます。区切った単語がよく使われるものであるほど、また違いが少ないほど、それらしいと判断します。どの単語にも当てはまらない部分は、入力のまま返し、`index` は -1 です。入力にもともとある空白は残します。オプションの `maxDistance` は、1 語あたりの違いの上限で、指定しなければ 1 です。1 文字の部分は違いを認めず、2 文字か 3 文字の部分は 1 文字違いまでです。`maxDistance` を大きくすると、2 か所打ち間違えた単語も見つけやすくなりますが、時間は長くなります。[どのくらい正しく分けられるかと、かかる時間](comparison.md#単語の分割とよく使う単語)も測っています。

いちばん長い単語の文字数に `maxDistance` を足した長さより長い部分は、調べません。そのため、`normalize` で文字列が短くなる場合は、分ける前の文字列に同じ処理をしておいてください。`splitter` は TypeScript 版だけの機能です。Python、C++、Rust 版にはありません。

## たくさんの計算を全コアで行う

`@johnmorrisdotca/ludishtein/parallel` から import します。ほかの import のサイズには含まれません。

| 呼び出し | 返る Promise の中身 |
|---|---|
| `distanceTable(queries, choices, options?)` | `{ rows, columns, distances }`。検索語と候補のすべての組み合わせの距離を、行ごとに並べた `Int32Array` |
| `distancePairs(first, second, options?)` | `first[i]` と `second[i]` の距離を並べた `Int32Array` |
| `closestMany(queries, words, options?)` | 検索語ごとの、`matcher(words, options)(query, maxDistance)` の結果 |
| `stopWorkers()` | 何も返しません。ワーカーをすぐに終了します |

```ts
import { distanceTable } from "@johnmorrisdotca/ludishtein/parallel";

const { distances } = await distanceTable(["comit", "psh"], ["commit", "push"]);
console.log(distances);
// Int32Array(4) [ 1, 5, 6, 1 ]
```

オプションは、`limit`（`closestMany` では `maxDistance`）、`swaps`、`normalize`、`counts`（`closestMany` のみ）、`threads`、`share`、`worker` です。`threads` はワーカーの最大数で、コア数を超えることはありません。1 にすると、すべて呼び出し元のスレッドで計算します。ワーカーを使うのは、時間を節約できそうなときだけです（[コアを増やすと速くなる場合](comparison.md#たくさんの計算を全コアで行う)）。ほかの処理をしていないパソコンでは、分けると速くなる境目から離れた大きさの処理について、この判断はうまくいきます。境目の近くや、忙しいパソコンでは、判断が外れて、1 スレッドより時間がかかることがあります。`threads: 1` を指定すれば、そうなりません。`share: "always"` を指定すると、時間の節約にならない場合でもワーカーに分けます（測定用）。答えと順番は、1 スレッドのときと同じです。`normalize` は呼び出し元のスレッドで実行します。

Node、Bun、Deno ではそれぞれのワーカースレッドを、ブラウザーでは Web Worker を使います。ワーカーを起動できない環境では、呼び出し元のスレッドで計算します。バンドルツールを使う場合は、ワーカーを作るコードをツールが認識できる必要があります。Vite は自動で見つけます。ほかのツールでは、`worker: () => new Worker(new URL("@johnmorrisdotca/ludishtein/parallel-worker", import.meta.url), { type: "module" })` を渡せます。待機中のワーカーはプログラムの終了を妨げず、10 秒たつと終了します。

大きな表では、64 文字までの単語を、WebAssembly の 128 ビットのベクトル命令で、一度に何語もまとめて比べます。ただし、長いほうのリストに含まれる文字が 256 種類以下の場合に限ります。WebAssembly やそのベクトル命令が使えない環境では、1 語ずつ比べます。答えは同じです。

呼び出し元のスレッドは、自分の分を計算している間、ほかのことができません。そのため、ページで大きな処理を行うときは、ワーカーの中から呼び出してください。

## 文字列を整える

| 呼び出し | 返すもの |
|---|---|
| `fold(text)` | 小文字にし、アクセントを取った文字列。`ß` は `ss`、`ø` は `o` のように[置き換えます](forgiving-matching.md#大文字とアクセント) |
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
| `swaps` | `matcher`、`closest`、`nearDuplicates`、`splitter` | `false` | 隣り合う文字の入れ替えを 1 回の編集と数える |
| `normalize` | 上の四つと `ranker` | なし | 比べる前に、すべての文字列に使う関数。答えは元の単語のまま |
| `counts` | `matcher`、`closest`、`splitter` | なし | 単語ごとの使用回数。1 語につき 0 以上の数を一つ指定する。同じ近さの単語では、よく使うものを先にする |
| `maxDistance` | `splitter` | 1 | 1 語あたりの違いの上限 |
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
