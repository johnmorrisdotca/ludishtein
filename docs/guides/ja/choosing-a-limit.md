---
title: "上限の決め方"
section: how-to
order: 4
description: "単語の長さに合わせて何文字違いまで許すか、候補をどう見せるか、どんなときに何も出さないか。"
---

上限とは、入力と候補が何文字違いまで許されるかです。低すぎると、打ち間違えても候補が出ません。高すぎると、関係のない単語が出ます。

## 目安の表

| 入力の文字数 | 上限 | 理由 |
|---|---|---|
| 1〜2 | 0 | 短い単語どうしは、たいてい 1〜2 文字しか違わない。 |
| 3〜5 | 1 | 1 文字の打ち間違いはよくある。2 文字違うと、別の単語になりやすい。 |
| 6 以上 | 2 | 2 文字違っていても、元の単語がわかる。 |

```ts
import { matcher } from "@johnmorrisdotca/ludishtein";

const limitFor = (typed: string) => (typed.length < 3 ? 0 : typed.length < 6 ? 1 : 2);
const didYouMean = matcher(["cp", "ls", "mkdir", "touch"], { swaps: true });

for (const typed of ["mv", "mkdr", "tuoch"]) console.log(typed, didYouMean(typed, limitFor(typed))?.word);
// mv undefined
// mkdr mkdir
// tuoch touch
```

上限を 2 にすると、`mv` に対して「もしかして `cp`」と出てしまい、役に立ちません。短い単語の上限を低くするのは、このためです。

![図：git のコマンドのうち、上限以内にほかのコマンドがあるものの割合を、コマンドの長さごとに示したもの。1〜2 文字のコマンドは、2 文字違いまで許すと、すべてにほかのコマンドが見つかる。6 文字以上では 1 割ほど。](../../images/learn/limit-strangers.ja.svg)

Elasticsearch も、fuzziness を `AUTO` にすると[同じ区切り](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/common-options#fuzziness)を使います。入れ替えを 1 文字違いと数えるので、同じ動きにするには `swaps: true` を付けてください。氏名や題名のような長い項目なら、上限は 3 でもよいでしょう。上限を上げる前に、`swaps: true` を試してください。これで、よくある打ち間違いの、文字の順番の間違いも見つかります。上限を上げるよりも、結果の変化は少なくて済みます。

## 上限ごとの見つかりやすさ

入力した人が意図した単語が、どのくらいの割合で最初に出るかを、上限ごとに示します。`swaps` を付けた場合と付けない場合を比べています。

<!-- bench:found -->

入力したかった単語が 1 位になる割合です。左は入れ替えを 2 文字違い、右は `swaps` で 1 文字違いと数えたとき。

| リスト | 間違いの数 | 上限 1 | 上限 2 | 上限 3 |
| --- | ---: | ---: | ---: | ---: |
| 英単語（20,377 語） | 1 | 52% · 58% | 52% · 58% | 52% · 58% |
| 英単語（20,377 語） | 2 | 15% · 17% | 33% · 36% | 33% · 36% |
| 英単語（20,377 語） | 3 | 8% · 8% | 16% · 18% | 21% · 23% |
| 日本語の単語（かな）（23,101 語） | 1 | 64% · 67% | 65% · 67% | 65% · 67% |
| 日本語の単語（かな）（23,101 語） | 2 | 14% · 15% | 48% · 50% | 49% · 50% |
| 日本語の単語（かな）（23,101 語） | 3 | 12% · 13% | 24% · 26% | 39% · 42% |

各行とも入力は 2,000 語で、どの上限でも同じ入力です。同じくらい近い単語がほかにあると、1 位にならないことがあります。

単語の出典：英単語：SCOWL（独自のライセンス）、`@johnmorrisdotca/kotoba` 1.15.1。日本語の単語（かな）：JMdict（CC BY-SA 4.0）、`@johnmorrisdotca/jisho` 2.13.0。

<!-- /bench:found -->

![グラフ：意図した単語が最初に出た割合を、間違いの数と上限ごとに、swaps ありとなしで示したもの。](../../images/found.ja.svg)

## 日本語の単語

文字数で考えれば、同じ表を使えます。日本語の単語は英語より短いので、英語なら上限が 2 になる単語も、日本語ではたいてい 1 になります。例と、2 文字の単語の扱い方は、[日本語の単語を探す](japanese-words.md#上限)にあります。

## 何も出さないほうがよいとき

- **単語がリストにあるとき。** `distance` は 0 です。`normalize` を使っている場合は、無視すると決めた違いしかない単語も 0 になります。
- **近い単語がないとき。** `undefined` が返ります。代わりに、リスト全体を見せるか、検索できるようにしましょう。
- **入力が空のとき。** 空の文字列は、短い単語に近いと判定されます。上の表のとおり上限を 0 にすれば、何も出ません。

## 候補の見せ方

- 入力と候補の両方を見せます。例：「comit」というコマンドはありません。もしかして「commit」？
- 候補は、押して選べるようにします。確認せずに実行してはいけません。削除や支払いでは特に危険です。
- 出すのは三つまでにします。

同じ近さの単語がいくつかあるときは、リストで先にあるものが返ります。よく使う単語を、リストの前のほうに置くか、`counts` オプションで単語ごとに使用回数を指定してください。同じ近さの単語をすべて出すには、次のようにします。

```ts
import { matcher } from "@johnmorrisdotca/ludishtein";

const didYouMean = matcher(["cat", "cot", "cut", "dog"]);
const best = didYouMean("cit", 1);

if (best) console.log(didYouMean.search("cit", Number.POSITIVE_INFINITY, best.distance).map(({ word }) => word));
// [ 'cat', 'cot', 'cut' ]
```

## 上限の代わりにスコアを使う

`similarity` は、類似度を 0 から 1 の数で返します。単語の長さに対する割合で考えたいときに使います。文どうしを比べるときや、長い文の中の一部と比べるときは、上限ではなく[スコア](scores-and-ranking.md)を使ってください。

```ts
import { similarity } from "@johnmorrisdotca/ludishtein";

console.log(similarity("commt", "commit").toFixed(2));
// 0.83
```
