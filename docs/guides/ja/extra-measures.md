---
title: "追加の計算方法"
section: how-to
order: 10
description: "/extra にある関数の一覧。文字列を並べる方法、共通する文字、人名や文の比べ方を、例と使いどころを添えて説明します。"
---

ここで紹介する関数は、`/extra` から import します。

```ts
import { dice } from "@johnmorrisdotca/ludishtein-match/extra";

console.log(dice("night", "nacht", { size: 2 }));
// 0.25
```

分けてあるのは、本体を小さくしておくためです。ほとんどのプログラムには必要ありません。`matcher` だけを使うページでは、読み込まれません。どれを使えばよいか迷ったら、先に[計算方法の選び方](choosing-a-measure.md)をご覧ください。

## 一覧

| 関数 | 返すもの | 使いどころ |
|---|---|---|
| `commonSubstring` | 共通する部分のうち、いちばん長いものの長さと位置 | 二つの文字列に共通する部分を知りたい |
| `ratcliffObershelp` | 0〜1 | Python の `difflib` と同じ考え方で比べたい |
| `smithWaterman` | 0 以上のスコア | 長い文の中に、似た部分があるかを調べたい |
| `needlemanWunsch` | スコア | 二つの文字列を、全体で比べたい |
| `gotoh` | スコア | 単語がまるごと増えたり減ったりしている |
| `dice`、`jaccard`、`cosine`、`overlap`、`tversky` | 0〜1 | 文字の順番を気にしない |
| `bagDistance` | 文字数 | `distance` の下限を、すばやく知りたい |
| `mongeElkan` | 0〜1 | 姓と名の順番が違うことがある |
| `matchRating` | コードと、一致するかどうか | 発音の近い英語の名前を探したい |
| `commonPrefixLength`、`commonSuffixLength` | 文字数 | 先頭か末尾だけを比べたい |
| `lengthSimilarity` | 0〜1 | 時間のかかる計算の前に、合わない組を除きたい |
| `sift4` | おおよその文字数 | sift4 を使っているプログラムと結果をそろえたい |
| `recordRanker` | いちばん合うデータと、0〜100 のスコア | 複数の項目があるデータを探したい |
| `compare` | 0〜1 | 設定やテストで、計算方法を名前で指定したい |

## 文字列を並べて比べる

二つの文字列を上下に並べ、片方にしかない文字があれば、もう片方のその位置を空けます。これをアラインメントと呼びます。一致した文字はスコアを増やし、空きはスコアを減らします。もともとは、生物学でタンパク質や DNA を比べるための方法です。

**`smithWaterman`** は、両方の文字列から、いちばんよく合う部分どうしを選んでスコアにします。その前後に何があっても、スコアは減りません。

```ts
import { smithWaterman } from "@johnmorrisdotca/ludishtein-match/extra";

console.log(smithWaterman("maple", "a maple leaf"), smithWaterman("maple", "staple"));
// 5 4
```

**`needlemanWunsch`** は、両方の全体を比べます。

```ts
import { needlemanWunsch } from "@johnmorrisdotca/ludishtein-match/extra";

console.log(needlemanWunsch("kitten", "sitting"), needlemanWunsch("a", "maple"));
// 3 -3
```

**`gotoh`** も全体を比べますが、短い空きがたくさんあるより、長い空きが一つあるほうが、減点は小さくなります。単語が加わると、長い空きになります。

```ts
import { gotoh, needlemanWunsch } from "@johnmorrisdotca/ludishtein-match/extra";

const [short, long] = ["Anne Shirley", "Anne of Green Gables Shirley"];

console.log(gotoh(short, long), needlemanWunsch(short, long));
// 3.5 -4
```

加点と減点は、3 番目の引数で変えられます。指定しなければ、次の値を使います。

| 名前 | 使う関数 | 初期値 |
|---|---|---|
| `match`（一致） | 三つすべて | 1 |
| `mismatch`（違う文字） | 三つすべて | 0 |
| `gap`（空き） | `smithWaterman`、`needlemanWunsch` | 1 文字につき `-1` |
| `gapOpen`（空きの最初の 1 文字） | `gotoh` | `-1` |
| `gapExtend`（空きの 2 文字目から） | `gotoh` | 1 文字につき `-0.5` |

`gapOpen` を `gapExtend` より大きくすると、`gotoh` は `RangeError` を投げます。

```ts
import { needlemanWunsch, smithWaterman } from "@johnmorrisdotca/ludishtein-match/extra";

console.log(needlemanWunsch("GATTACA", "GCATGCU", { match: 1, mismatch: -1, gap: -1 }));
// 0
console.log(smithWaterman("ACACACTA", "AGCACACA", { match: 2, mismatch: -1, gap: -2 }));
// 10
```

![図：maple と a maple leaf のスコアを 3 通りに出したもの。一致は 5 点。余った文字を引かない smithWaterman は 5、needlemanWunsch は −2、gotoh は 0.5。](../../images/learn/alignment-costs.ja.svg)

## 共通する部分

**`commonSubstring`** は、両方に含まれる、連続する文字の並びのうち、いちばん長いものを見つけます。本体にある `lcsLength` は、間に別の文字があっても数えます。

```ts
import { commonSubstring } from "@johnmorrisdotca/ludishtein-match/extra";

const { length, firstStart } = commonSubstring("Newfoundland", "the lost and found");

console.log("Newfoundland".slice(firstStart, firstStart + length));
// found
```

**`ratcliffObershelp`** は、まずいちばん長い共通部分を取り、その左右でも同じことをくり返して、取った文字を数えます。

```ts
import { ratcliffObershelp } from "@johnmorrisdotca/ludishtein-match/extra";

console.log(ratcliffObershelp("WIKIMEDIA", "WIKIMANIA").toFixed(3));
// 0.778
```

## 順番に関係なく共通する文字

ここでは、文字列を、順番のない文字の集まりとして扱います。そのため、*listen* と *silent* のスコアは 1 になります。順番も少し考えたいときは、`{ size: 2 }` を指定して 2 文字ずつ数えます。n 文字の並びを n-gram、2 文字の並びを bigram といいます。同じ並びが両方に 2 回ずつあれば、2 回と数えます。

```ts
import { cosine, dice, jaccard, overlap } from "@johnmorrisdotca/ludishtein-match/extra";

console.log(dice("listen", "silent"), dice("listen", "silent", { size: 2 }));
// 1 0.2
for (const measure of [dice, jaccard, cosine, overlap]) console.log(measure.name, measure("Banff", "Banff Park", { size: 2 }).toFixed(2));
// dice 0.62
// jaccard 0.44
// cosine 0.67
// overlap 1.00
```

| 関数 | 共通する数を何で割るか |
|---|---|
| `dice` | 二つの平均 |
| `jaccard` | どちらかにあるもの全体 |
| `cosine` | 二つをベクトルと見たときの長さの積。この行の「共通する数」は、文字ごとに二つの文字列での個数を掛け合わせ、すべて足した数 |
| `overlap` | 短いほう |
| `tversky` | 共通するものに、それぞれにしかないものを、指定した割合で加えた数 |

![図：Banff と Banff Park に共通する 2 文字の組は四つ。それを何で割るかによって、overlap は 1.00、cosine は 0.67、dice は 0.62、jaccard は 0.44 になる。](../../images/learn/shared-pairs.ja.svg)

**`tversky`** は、比べる向きを決めたいときに使います。3 番目の引数は、1 番目の文字列にしかない文字の重み、4 番目の引数は、2 番目にしかない文字の重みです。どちらも省略すると 1 で、結果は `jaccard` と同じになります。次の例では、2 番目にしかない文字を数えません。

```ts
import { tversky } from "@johnmorrisdotca/ludishtein-match/extra";

console.log(tversky("maple", "maple syrup", 1, 0), tversky("maple syrup", "maple", 1, 0).toFixed(3));
// 1 0.455
```

**`bagDistance`** は、文字の順番を考えません。一つ目の文字列にしかない文字と、二つ目にしかない文字を別々に数えて、多いほうの数を返します。*kitten* と *sitting* なら、2（k、e）と 3（s、i、g）です。`distance` より大きくなることはなく、長い文字列では計算がずっと少なく済みます。

```ts
import { bagDistance } from "@johnmorrisdotca/ludishtein-match/extra";

console.log(bagDistance("kitten", "sitting"), bagDistance("listen", "silent"));
// 3 0
```

## 人名と文

**`mongeElkan`** は、1 番目の文字列の単語ごとに、2 番目の文字列からいちばん似た単語を探し、その類似度を平均します。そのため、語順が違っても結果は変わりません。

```ts
import { jaroWinkler } from "@johnmorrisdotca/ludishtein-match";
import { mongeElkan } from "@johnmorrisdotca/ludishtein-match/extra";

console.log(mongeElkan("Munro Alice", "Alice Ann Munro"));
// 1
console.log(mongeElkan("Gordie Howe", "Howe, Gordy", { score: jaroWinkler, symmetric: true }).toFixed(3));
// 0.927
```

`symmetric` を付けないと、2 番目にしかない単語は結果に影響しません。`score` には、単語どうしを比べる関数を渡します。

**`matchRating`** は、発音の近い乗客名を探すために、航空会社が 1977 年に作った方法です。英語のつづりの名前に使います。

```ts
import { matchRating } from "@johnmorrisdotca/ludishtein-match/extra";

console.log(matchRating("Catherine", "Kathryn"));
// { codes: [ 'CTHRN', 'KTHRYN' ], rating: 4, minimum: 3, match: true }
```

**`commonPrefixLength`**、**`commonSuffixLength`**、**`lengthSimilarity`** は、計算が軽い関数です。

```ts
import { commonPrefixLength, commonSuffixLength, lengthSimilarity } from "@johnmorrisdotca/ludishtein-match/extra";

console.log(commonPrefixLength("Saskatoon", "Saskatchewan"), commonSuffixLength("Kingston", "Hamilton"), lengthSimilarity("Yukon", "Yellowknife").toFixed(2));
// 6 3 0.45
```

**`sift4`** は、両方の文字列を一度だけたどって、距離を見積もります。実際より大きくなることも、小さくなることもあります。正確なのは `distance` のほうです。`sift4` は、すでに使っているプログラムと結果をそろえたいときだけ使ってください。3 番目の引数 `maxOffset` は、同じ文字どうしがどれだけ離れていてもよいかを表し、省略すると 5 になります。

```ts
import { sift4 } from "@johnmorrisdotca/ludishtein-match/extra";

console.log(sift4("kitten", "sitting"), sift4("Winnipeg", "Winipeg"));
// 3 1
```

## 複数の項目があるデータ

`recordRanker` は、いくつかの項目を同時に調べて、合うデータを探します。項目ごとに重みを付けられます。

```ts
import { recordRanker } from "@johnmorrisdotca/ludishtein-match/extra";

const books = [
  { title: "The Stone Angel", author: "Margaret Laurence" },
  { title: "The Blind Assassin", author: "Margaret Atwood" },
];
const find = recordRanker(books, [{ get: ({ title }) => title, weight: 2 }, { get: ({ author }) => author }]);

console.log(find("blind asassin")?.record.author);
// Margaret Atwood
```

[スコアと順位](scores-and-ranking.md#複数の項目があるデータ)に、もう少し長い例があります。

## 計算方法を名前で指定する

`compare` は、本体のものも含めて、すべての計算方法を名前で呼び出せます。結果はいつも 0 から 1 です。自分のデータで、いくつか試してみるときに便利です。

```ts
import { compare, type Measure } from "@johnmorrisdotca/ludishtein-match/extra";

const tried: Measure[] = ["distance", "jaroWinkler", "dice", "mongeElkan"];

for (const name of tried) console.log(name, compare("Lake Louise", "Louise Lake", name).toFixed(2));
// distance 0.27
// jaroWinkler 0.64
// dice 1.00
// mongeElkan 1.00
```

ただし、`compare` を使うと、すべての計算方法がバンドルに入ります。使うものが決まったら、その関数だけを import してください。

## ベンチマーク

<!-- bench:extra -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。

| 内容 | ludishtein-match | ほかのライブラリ（かっこ内は ludishtein-match と比べた速さ） |
| --- | ---: | --- |
| 最長共通部分文字列、名前 | **70.3** | distance-wasm 243 (3.4 倍速い)、talisman 4,169 (59 倍速い) |
| 最長共通部分文字列、文 | **331** | distance-wasm 4,901 (14 倍速い)、talisman 19,574 (59 倍速い) |
| ラトクリフ・オーバーシェルプ、名前 | **85.7** | distance-wasm 303 (3.5 倍速い)、talisman 6,596\* (76 倍速い) |
| ラトクリフ・オーバーシェルプ、文 | **1,007** | distance-wasm 8,680 (8.6 倍速い)、talisman 46,703\* (46 倍速い) |
| スミス・ウォーターマン、名前 | **67.2** | RapidFuzz（まとめて計算）194 (2.8 倍速い)、RapidFuzz（1 組ずつ）317 (4.7 倍速い)、distance-wasm 353 (5.2 倍速い)、talisman 1,322 (19 倍速い) |
| スミス・ウォーターマン、文 | **794** | RapidFuzz（まとめて計算）4,836 (6.0 倍速い)、RapidFuzz（1 組ずつ）4,945 (6.2 倍速い)、distance-wasm 9,228 (11 倍速い)、talisman 28,840 (36 倍速い) |
| ニードルマン・ウンシュ、名前 | **48.4** | distance-wasm 304 (6.2 倍速い) |
| ニードルマン・ウンシュ、文 | **668** | distance-wasm 7,496 (11 倍速い) |
| Gotoh、名前 | **193** | distance-wasm 720 (3.7 倍速い) |
| Gotoh、文 | **4,193** | distance-wasm 19,477 (4.6 倍速い) |
| ダイス係数（1 文字）、名前 | **51.2** | distance-wasm 97.3 (1.9 倍速い)、rapidfuzz-js 864 (16 倍速い) |
| ダイス係数（1 文字）、文 | **134** | distance-wasm 234 (1.7 倍速い)、rapidfuzz-js 3,857 (28 倍速い) |
| ダイス係数（2 文字の組）、名前 | **68.5** | rapid-fuzzy 323\* (4.7 倍速い)、rapidfuzz-js 697 (10 倍速い) |
| ダイス係数（2 文字の組）、文 | **223** | rapid-fuzzy 1,014\* (4.5 倍速い)、rapidfuzz-js 3,702 (16 倍速い) |
| ジャカード係数（1 文字）、名前 | **48.8** | distance-wasm 130 (2.6 倍速い) |
| ジャカード係数（1 文字）、文 | **133** | distance-wasm 265 (1.9 倍速い) |
| ジャカード係数（2 文字の組）、名前 | **67.9** | distance-wasm 918 (13 倍速い) |
| ジャカード係数（2 文字の組）、文 | **223** | distance-wasm 4,512 (20 倍速い) |
| コサイン類似度（1 文字）、名前 | **67.3** | distance-wasm 139\* (2.0 倍速い)、rapidfuzz-js 810 (12 倍速い) |
| コサイン類似度（1 文字）、文 | **175** | distance-wasm 266\* (1.5 倍速い)、rapidfuzz-js 3,757 (21 倍速い) |
| コサイン類似度（2 文字の組）、名前 | **74.7** | rapidfuzz-js 706 (9.4 倍速い)、distance-wasm 915\* (12 倍速い) |
| コサイン類似度（2 文字の組）、文 | **308** | rapidfuzz-js 3,728 (12 倍速い)、distance-wasm 4,500\* (14 倍速い) |
| オーバーラップ係数、名前 | **50.7** | distance-wasm 137 (2.7 倍速い) |
| オーバーラップ係数、文 | **135** | distance-wasm 279 (2.0 倍速い) |
| トベルスキー係数、名前 | **52.6** | distance-wasm 139 (2.6 倍速い)、rapidfuzz-js 826 (15 倍速い) |
| トベルスキー係数、文 | **139** | distance-wasm 266 (1.9 倍速い)、rapidfuzz-js 3,950 (28 倍速い) |
| バッグ距離、名前 | **47.8** | distance-wasm 94.8 (1.9 倍速い)、talisman 1,313 (27 倍速い) |
| バッグ距離、文 | **134** | distance-wasm 224 (1.6 倍速い)、talisman 3,555 (26 倍速い) |
| モンジュ・エルカン、名前 | **134** | distance-wasm 198 (1.4 倍速い) |
| モンジュ・エルカン、文 | **2,038** | distance-wasm 2,815 (1.3 倍速い) |
| マッチレーティング法、名前 | **96.6** | distance-wasm 166\* (1.7 倍速い)、talisman 702\* (7.2 倍速い) |
| マッチレーティング法、文 | **397** | distance-wasm 637\* (1.6 倍速い)、talisman 2,294 (5.7 倍速い) |
| 共通の先頭、名前 | **8.25** | RapidFuzz（まとめて計算）9.83 (1.1 倍速い)、talisman 10.1 (1.2 倍速い)、rapidfuzz-js 20.2 (2.4 倍速い)、RapidFuzz（1 組ずつ）30.9 (3.7 倍速い)、distance-wasm 52.6 (6.3 倍速い) |
| 共通の先頭、文 | **11.5** | RapidFuzz（まとめて計算）11.1 (ほぼ同じ)、talisman 15.6 (1.3 倍速い)、rapidfuzz-js 23.4 (2.0 倍速い)、RapidFuzz（1 組ずつ）30.3 (2.6 倍速い)、distance-wasm 147 (12 倍速い) |
| 共通の末尾、名前 | **7.94** | talisman 9.96 (1.2 倍速い)、RapidFuzz（まとめて計算）10.1 (1.2 倍速い)、rapidfuzz-js 20.3 (2.5 倍速い)、RapidFuzz（1 組ずつ）31.2 (3.9 倍速い)、distance-wasm 52.9 (6.6 倍速い) |
| 共通の末尾、文 | **11.9** | RapidFuzz（まとめて計算）11.3 (ほぼ同じ)、talisman 15.6 (1.3 倍速い)、rapidfuzz-js 24.8 (2.0 倍速い)、RapidFuzz（1 組ずつ）30.2 (2.5 倍速い)、distance-wasm 152 (12 倍速い) |
| 長さの近さ、名前 | **4.57** | talisman 4.75 (ほぼ同じ)、distance-wasm 50.1 (10 倍速い) |
| 長さの近さ、文 | **9.06** | talisman 6.39 (1.5 倍遅い)、distance-wasm 151 (16 倍速い) |
| Sift4、名前 | **38.1** | distance-wasm 64.9 (1.7 倍速い)、talisman 103 (2.7 倍速い) |
| Sift4、文 | **157** | distance-wasm 217 (1.3 倍速い)、talisman 564 (3.5 倍速い) |

\* 答えの一部が違ったもの。最速には数えていません：talisman（40 件中 3 件）、rapid-fuzzy（40 件中 2 件）、distance-wasm（40 件中 6 件）。

<!-- /bench:extra -->

![グラフ：同じ文字列の組を比べる時間を、追加の計算方法ごとにまとめ、対応しているライブラリごとに示したもの。](../../images/extra.ja.svg)
