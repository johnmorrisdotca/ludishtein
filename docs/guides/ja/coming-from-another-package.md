---
title: "ほかのライブラリからの移行"
section: how-to
order: 16
description: "fastest-levenshtein、js-levenshtein、leven、didyoumean2、RapidFuzz、rapidfuzz-js、rapid-fuzzy、distance-wasm、ukkonen、levenjs からの書き換え方。"
---

多くのライブラリと違うところが二つあります。一つは、単語だけでなく `{ word, index, distance }` というオブジェクトが返ることです。もう一つは、`matcher` でリストの索引を一度作れば、何度でも検索できることです。

## fastest-levenshtein

```diff
-import { closest, distance } from "fastest-levenshtein";
+import { closest, distance } from "@johnmorrisdotca/ludishtein-match";

 distance("kitten", "sitting");
-closest(typed, words);
+closest(typed, words)?.word;
```

同じ近さの単語が二つあるとき、先にあるほうを返すのは、どちらも同じです。こちらの `closest` には、`closest(typed, words, 2)` のように上限も渡せます。CommonJS のファイルで使う場合は、[ES モジュールと CommonJS](platforms.md#es-モジュールと-commonjs)をご覧ください。

## js-levenshtein

```diff
-const levenshtein = require("js-levenshtein");
+import { distance } from "@johnmorrisdotca/ludishtein-match";

-levenshtein("kitten", "sitting");
+distance("kitten", "sitting");
```

## leven

```diff
-import leven, { closestMatch } from "leven";
+import { closest, distance } from "@johnmorrisdotca/ludishtein-match";

-leven("cat", "cow");
+distance("cat", "cow");
-closestMatch(typed, words, { maxDistance: 2 });
+closest(typed, words, 2)?.word;
```

`leven(one, other, { maxDistance: 2 })` は、実際の距離が 2 より大きいときも 2 を返します。`distance(one, other, 2)` は 3 を返すので、ちょうど 2 なのか、それより遠いのかを見分けられます。

## levenjs と ukkonen

```diff
-import levenjs from "levenjs";
+import { distance } from "@johnmorrisdotca/ludishtein-match";

-levenjs("distance", "dist", 2);
+distance("distance", "dist", 2);
```

`ukkonen(one, other, 2)` も同じように書き換えます。距離が上限を超えたとき、この二つは上限の値を返しますが、`distance` は上限より 1 大きい値を返します。

## didyoumean2

didyoumean2 は、何も指定しなくても、大文字と小文字、アクセント、余分な空白を無視します。こちらでは、次のように指定します。

```ts
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const tidy = (text: string) => fold(text.trim().replace(/\s+/g, " "));
const didYouMean = matcher(["Montréal", "Québec", "Trois-Rivières"], { normalize: tidy });

console.log(didYouMean(" trois-rivieres ", 2)?.word);
// Trois-Rivières
```

| didyoumean2 | このライブラリ |
|---|---|
| `didYouMean(typed, words)` | `didYouMean(typed, limit)?.word` |
| 見つからないときは `null` | `undefined` |
| `thresholdType: "edit-distance"`、`threshold: 2` | 上限を 2 にする |
| `threshold: 0.4`（類似度、初期値） | 長さに合わせた上限（[上限の決め方](choosing-a-limit.md)）か、`ranker` と `similarity` |
| `returnType: "all-sorted-matches"` | `didYouMean.search(typed, Infinity, limit)` |
| `returnType: "all-closest-matches"` | [2 回に分けて呼ぶ](choosing-a-limit.md#候補の見せ方) |
| `returnType: "first-match"` | なし。いつもいちばん近いものを返す |
| `matchPath: ["name"]` | 名前だけを渡し、[`index`](getting-started.md#元のデータを取り出す) を使う |
| `caseSensitive: true`、`deburr: false`、`trimSpaces: false` | `normalize` を付けない |

didyoumean2 の `deburr` は、`ø` を `o` に、`ß` を `ss` に変えます。`fold` は、どちらもそのまま残します。

## RapidFuzz と rapidfuzz-js

| RapidFuzz（Python） | rapidfuzz-js | このライブラリ |
|---|---|---|
| `Levenshtein.distance` | `levenshtein` の `distance` | `distance` |
| `Levenshtein.normalized_similarity` | `levenshtein` の `normalizedSimilarity` | `similarity` |
| `OSA.distance` | `osa` の `distance` | `osaDistance` |
| `DamerauLevenshtein.distance` | `damerau-levenshtein` の `distance` | `damerauDistance` |
| `Indel.distance` | `indel` の `distance` | `indelDistance` |
| `LCSseq.similarity` | `lcs` の `similarity` | `lcsLength` |
| `Hamming.distance` | `hamming` の `distance` | `hammingDistance` |
| `Jaro.similarity` | `jaro` の `similarity` | `jaro` |
| `JaroWinkler.similarity` | `jaro-winkler` の `similarity` | `jaroWinkler` |
| `Levenshtein.editops` | `levenshtein` の `editops` | `editOperations` |
| `Levenshtein.opcodes` | `levenshtein` の `opcodes` | `editBlocks` |
| `fuzz.ratio` | `ratio` | `ratio` |
| `fuzz.partial_ratio` | `partialRatio` | `partialRatio` |
| `fuzz.partial_ratio_alignment` | `partialRatioAlignment` | `partialMatch` |
| `fuzz.token_sort_ratio` | `tokenSortRatio` | `tokenSortRatio` |
| `fuzz.token_set_ratio` | `tokenSetRatio` | `tokenSetRatio` |
| `fuzz.token_ratio` | `tokenRatio` | `tokenRatio` |
| `fuzz.partial_token_…_ratio` | `partialToken…Ratio` | rapidfuzz-js と同じ名前 |
| `fuzz.WRatio` | `weightedRatio` | `weightedRatio` |
| `fuzz.QRatio` | なし | `quickRatio` |

リストを調べる関数は、次のように対応します。

| RapidFuzz（Python） | rapidfuzz-js | このライブラリ |
|---|---|---|
| `process.extractOne`（スコア） | `bestMatch` | `ranker(words)(typed, minimum)` |
| `process.extract(…, limit=3)`（スコア） | `search` に `limit: 3` | `ranker(words).search(typed, 3, minimum)` |
| `process.extractOne`（`Levenshtein.distance`） | `bestMatch` に距離の関数を渡す | `closest(typed, words, limit)` |
| `process.Matcher` | `createMatcher` | 距離なら `matcher`、スコアなら `ranker` |
| `Matcher.within(exclude_self=True)` | なし | `nearDuplicates`。同じ組を 2 回返さず、1 回だけ返す |
| `score_cutoff` | `threshold` | 最後の引数（`limit` か `minimum`） |
| `processor` | `normalize` | `normalize` |
| `utils.default_process` | `normalizeText` | `fold`。アクセントは取り、記号は残す |
| `process.cdist`、`cpdist` | `scoreMatrix`、`scorePairs` | なし。ループを書く |
| `workers=-1` | なし | なし。スレッドは一つ |
| リストや配列の比較 | リストや配列の比較 | なし。文字列だけ |

RapidFuzz と rapidfuzz-js は、絵文字を 1 文字と数えます。このライブラリは JavaScript に合わせて、2 文字以上と数えます。絵文字やごくまれな文字を含まない文字列なら、結果は同じです。

## rapid-fuzzy

| rapid-fuzzy | このライブラリ |
|---|---|
| `levenshtein`、`damerauLevenshtein`、`indel` | `distance`、`damerauDistance`、`indelDistance` |
| `hamming`。長さが違うと `null` | `hammingDistance`。余った文字も数える |
| `normalizedLevenshtein`、`jaro`、`jaroWinkler` | `similarity`、`jaro`、`jaroWinkler` |
| `partialRatio`、`tokenSortRatio`、`tokenSetRatio`、`weightedRatio`（0〜1） | 同じ名前（0〜100） |
| `levenshteinMany(typed, words)` | `distance` を使ったループ |
| `search`、`closest`、`FuzzyIndex` | なし。左の関数は入力した文字が順に出てくるものを探し、`matcher` は編集の回数が少ないものを探す |
| `searchObjects` | `recordRanker` |

ratio 系の関数のスコアは、RapidFuzz と同じです。rapid-fuzzy のスコアは少し違うことが多いので、最低スコアは決め直してください。

## distance-wasm

右の列の関数のうち、本体にないものは [`/extra`](extra-measures.md) から import します。

| `@nlptools/distance-wasm` | このライブラリ |
|---|---|
| `levenshtein`、`damerau_levenshtein`、`hamming` | `distance`、`damerauDistance`、`hammingDistance` |
| `jaro`、`jarowinkler`、`lcs_seq` | `jaro`、`jaroWinkler`、`lcsLength` |
| `lcs_str` | `commonSubstring`。位置もわかる |
| `ratcliff_obershelp` | `ratcliffObershelp` |
| `smith_waterman`、`needleman_wunsch`、`gotoh` | `smithWaterman`、`needlemanWunsch`、`gotoh` |
| `sorensen`、`jaccard`、`cosine`、`overlap`、`tversky` | `dice`、`jaccard`、`cosine`、`overlap`、`tversky` |
| `jaccard_bigram`、`cosine_bigram` | `jaccard` と `cosine` に `{ size: 2 }` |
| `bag_distance` | `bagDistance` |
| `monge_elkan`、`monge_elkan_symmetric` | `mongeElkan`。後者は `{ symmetric: true }` を付ける |
| `mra` | `matchRating(one, other).rating` |
| `sift4_simple` | `sift4` |
| `prefix`、`suffix`、`length` | `commonPrefixLength`、`commonSuffixLength`、`lengthSimilarity` |
| `…_normalized` | `compare(one, other, name)`。結果はいつも 0〜1 |
| `compare(one, other, "jaro")` | `compare(one, other, "jaro")`。名前はこのライブラリのもの |
| `find_best_match`、`FuzzySearch` | 距離なら `matcher`、スコアなら `ranker` |
| `MultiKeyFuzzySearch` | `recordRanker` |

使う前に読み込みや初期化をする必要はなく、使ったあとにメモリーを解放する必要もありません。

ほとんどの結果は同じです。バージョン 0.0.8 とは、次のところが違います。

| 関数 | distance-wasm | このライブラリ |
|---|---|---|
| ASCII 以外の文字（すべての関数） | UTF-8 のバイト数で数える。`é` と `e` の差は 2 | JavaScript と同じ数え方。差は 1 |
| `levenshtein`、`monge_elkan` | `Québec` のようにアクセント付きの文字があると、エラーで止まる | 距離やスコアを返す |
| `cosine` | 共通する文字の数を √（長さ × 長さ）で割る | 一般的なコサイン類似度。同じ文字が何度も出ると、値が変わる |
| `mra` | *Byrne* と *Boern* で 1 | 5。発表された方法のとおりの値 |
| `jaro` | 入れ替わった文字を 0.5 単位で数える | 端数を切り捨てる（RapidFuzz と同じ） |
| `jarowinkler` | 先頭が同じなら、いつも加点する | `jaro` が 0.7 を超えたときだけ加点する |
