---
title: "困ったときは"
section: troubleshooting
order: 50
description: "候補がおかしい、候補が出ない、エラーが出る、遅いときの原因と直し方。"
---

## 関係のない単語が出る

上限がないか、高すぎます。`didYouMean(typed, 2)` のように上限を渡してください。短い単語では、もっと低くします。目安は[上限の決め方](choosing-a-limit.md)の表にあります。

## 何も入力していないのに候補が出る

空の文字列は、短い単語に近いと判定されます。入力が 3 文字より短いときは、上限を 0 にしてください。

## 大文字と小文字、アクセントが違うだけの単語が見つからない

何も指定しなければ、どんな違いも数えます。`normalize: fold` を渡してください。くわしくは[大文字とアクセント](forgiving-matching.md#大文字とアクセント)をご覧ください。

## 2 文字を入れ替えただけなのに、距離が 2 になる

何も指定しなければ、入れ替えは 2 回の編集と数えます。`swaps: true` を渡してください。

## 長い文の中にある単語が見つからない

`matcher` は文字列全体を比べます。`apple` と `apple pie with cream` は、遠いと判定されます。代わりに[スコア](scores-and-ranking.md)を使ってください。

## あとから加えた単語が見つからない

`matcher` は、作ったときにリストをコピーしています。作り直してください。`ranker` なら、[`add`](scores-and-ranking.md#リストから探す) で単語を加えられます。

## "Cannot read properties of undefined (reading 'word')"

近い単語がなかったので、`undefined` が返っています。`didYouMean(typed, 2)?.word` と書くか、先に結果を確かめてください。

## "words[3] is not a string"

その位置の項目が、`null`、数値、オブジェクトのどれかになっています。`rows.map(({ name }) => name)` のように、文字列だけを渡してください。名前のない行があるなら、先に除いておき、`index` は、除いたあとの配列に対して使います。

## "maxDistance must be a number"

上限を渡す位置に、オプションを渡していることがよくあります。`closest` では、オプションは 4 番目です。

```ts
import { closest } from "@johnmorrisdotca/ludishtein-match";

console.log(closest("psuh", ["pull", "push"], Number.POSITIVE_INFINITY, { swaps: true })?.word);
// push
```

## "maxDistance must be zero or more"

上限が負の数か `NaN` になっています。数値の入力欄が空だと、値が `NaN` になることがよくあります。

## "count must be a number"

`search` には、`didYouMean.search(typed, 3, 2)` のように、2 番目に件数、3 番目に上限を渡します。

## "require() of ES Module … not supported"

Node が 22.12 より古いためです。更新するか、`await import("@johnmorrisdotca/ludishtein-match")` を使ってください。

## 遅い

- 検索のたびに `matcher` を作り直していませんか。一度だけ作って使い回してください。
- 上限を渡していないと、近い単語がないときに時間がかかります。1 か 2 を渡してください。
- とても長いリストの索引を作る間、ページが固まることがあります。[ワーカー](platforms.md#ワーカーで使う)で処理してください。

## そのほか

[Issues](https://github.com/johnmorrisdotca/ludishtein-match/issues) で知らせてください。リスト、入力、期待した答えを書いてもらえると助かります。
