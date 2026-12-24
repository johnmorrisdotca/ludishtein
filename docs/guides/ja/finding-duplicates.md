---
title: "重複チェック"
section: how-to
order: 12
description: "リストから二重に登録されていそうな項目を見つけ、グループにまとめ、二つのリストを照らし合わせます。"
---

`nearDuplicates` は、近い項目の組をすべて返します。それぞれの組には、二つの項目の位置と編集距離が入っています。まったく同じ文字列が二つあれば、距離 0 の組になります。

```ts
import { nearDuplicates } from "@johnmorrisdotca/ludishtein-match";

const names = ["Jon Smith", "Mary Jones", "John Smith", "Mary Jones"];

console.log(nearDuplicates(names, 1));
// [
//   { first: 0, second: 2, distance: 1 },
//   { first: 1, second: 3, distance: 0 }
// ]
```

## 先に整えてから比べる

重複の多くは、つづりではなく、大文字と小文字、アクセント、Inc. などの違いです。それらを [`normalize`](forgiving-matching.md#独自のルール) で取り除き、上限は低くしておきます。次は、そのまま動くプログラムです。

```js
import { fold, nearDuplicates } from "@johnmorrisdotca/ludishtein-match";

const customers = ["Acme Tools Inc.", "Blue Door Café", "Maple Press", "ACME Tools", "Blue Door Cafe", "Maple Pres"];
const tidy = (name) => fold(name).replace(/[.,]/g, "").replace(/ (inc|ltd|llc)$/, "");

for (const { first, second, distance } of nearDuplicates(customers, 1, { normalize: tidy })) {
  console.log(`${distance}: ${customers[first]} / ${customers[second]}`);
}
// 0: Acme Tools Inc. / ACME Tools
// 0: Blue Door Café / Blue Door Cafe
// 1: Maple Press / Maple Pres
```

## 上限を決める

人名なら 1、住所のような長い項目なら 2 で始めます。結果を数十組読み、ほとんどが正しければ、1 上げてみます。数字には注意してください。`Unit 12` と `Unit 13` は 1 文字違いですが、重複ではありません。

## 最後は人が決める

近いからといって、同じものとは限りません。Ann Lee と Anne Lee は別の人かもしれません。距離 0 の組から順に見せ、まとめる前に、メールアドレスなど別の項目も比べてください。

## グループにまとめる

A と B が近く、B と C も近いときは、三つをまとめて見たいことがあります。

```ts
import { nearDuplicates } from "@johnmorrisdotca/ludishtein-match";

const names = ["Jon Smith", "Mary Jones", "John Smith", "Johan Smith"];
const leader = names.map((_, place) => place);
const leaderOf = (place: number): number => (leader[place] === place ? place : leaderOf(leader[place]));
for (const { first, second } of nearDuplicates(names, 1)) leader[leaderOf(second)] = leaderOf(first);

const groups = new Map<number, string[]>();
names.forEach((name, place) => groups.set(leaderOf(place), [...(groups.get(leaderOf(place)) ?? []), name]));
console.log([...groups.values()]);
// [ [ 'Jon Smith', 'John Smith', 'Johan Smith' ], [ 'Mary Jones' ] ]
```

A と C の距離が、上限より大きいこともあります。上限が高いと、関係のない項目まで次々につながります。

![図：Jon Smith、John Smith、Johan Smith が並んでいる。隣どうしは 1 文字違いなので、一つのグループになる。両端は 2 文字違いで、上限の 1 を超えている。](../../images/learn/group-chain.ja.svg)

## 二つのリストを照らし合わせる

新しいリストの項目が、前からあるリストに入っているかを調べるには、前からあるリストで `matcher` を作ります。

```ts
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const known = matcher(["Acme Tools", "Blue Door Café", "Maple Press"], { normalize: fold });

for (const name of ["Blue Dor Cafe", "Cedar Books"]) console.log(name, "->", known(name, 1)?.word ?? "new");
// Blue Dor Cafe -> Blue Door Café
// Cedar Books -> new
```

## 長いリスト

処理は一つのスレッドで行い、結果は最後にまとめて返ります。ウェブページで長いリストを調べるときは、画面が固まらないように[ワーカー](https://developer.mozilla.org/ja/docs/Web/API/Web_Workers_API)で動かしてください。いちばん時間がかかるのは、上限が高いときです。見つかる組がずっと多くなり、[索引](how-it-works.md)で省ける項目も少なくなります。

![グラフ：名前のリストから二重に登録されていそうな項目をすべて探す時間を、リストの長さごと、ライブラリごとに示したもの。](../../images/duplicates.ja.svg)

くわしい時間は、[ベンチマーク](comparison.md#二重に登録されていそうな項目)にあります。
