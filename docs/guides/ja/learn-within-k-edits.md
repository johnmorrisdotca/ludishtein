---
title: "Learn 6：k 文字違いまで"
section: learn
order: 33
description: "「何文字違うか」ではなく「k 文字違い以内か」を調べます。細い帯、対角線のいちばん先の点、長い文章でも違いが少なければ速い理由。"
---

「この二つは何文字違うか」を調べるには、時間がかかります。「3 文字違い以内か」なら、ずっと早くわかります。二つ目の問いの答えだけでよいのに、一つ目の問いを解いているプログラムがたくさんあります。

許す回数を、ふつう **k** と書きます。このページでは、k の使い方を二つ紹介します。一つ目では、表をもっと細くします。二つ目では、表を使いません。

## もっと細い帯

[Learn 5](learn-fast-comparison.md#帯だけを計算する) では、対角線から k マスより離れたマスを省きました。実は、もっと省けます。対角線から離れた道は、戻ってこなければなりません。戻るのにも、編集が必要です。

10 文字の単語が二つあり、k = 2 だとします。対角線から 2 マス離れるのに 2 回、戻るのに 2 回で、合わせて 4 回です。これでは使えません。1 マス離れて 1 マス戻るのが精いっぱいです。帯は、対角線 5 本から 3 本に減ります。`successful` と `sucessfull` なら、49 マスが 31 マスになります。

二つの長さが違うときは、その差の分の編集がどうしても必要です。寄り道に使えるのは、k からそれを引いた残りだけで、その半分は帰り道に使います。

これは、Esko Ukkonen の 1985 年の論文にあります。表全体の計算は「長さ × 長さ」ですが、この方法なら、およそ「k × 短いほうの長さ」で済みます。

## k がわからないとき

とりあえず、小さい数で始めます。まず k = 1。「もっと遠い」とわかったら、2、4、8 と増やします。

むだが多そうに見えますが、そうでもありません。1 + 2 + 4 + 8 は 15 で、最後の 1 回の 2 倍もありません。失敗した分を全部合わせても、成功した 1 回より少ないのです。これも、Ukkonen の論文にあります。

## いちばん先の点

今度は、問いを逆にします。「このマスまで、編集は何回か」ではなく、**「この回数の編集で、どこまで行けるか」** を考えます。

もとになるのは、表の二つの性質です。

- 対角線に沿って進むと、値は減ることがなく、増えるときも 1 ずつです。理由は [Learn 8](learn-why-no-word-is-missed.md#共通する先頭と末尾を省いてよい理由) で説明します。
- だから、対角線ごと、編集の回数ごとに、一つの数だけ知っていれば十分です。その値が続く最後のマスです。これを**いちばん先の点**（furthest point）と呼ぶことにします。

`successful` と `sucessfull` でやってみます。

![図：successful と sucessfull のマス目に引いた道。編集 0 回では、対角線を 3 文字目まで進む。編集 1 回で 1 行下がり、同じ文字が続くので最後の行まで進む。編集 2 回で右下の隅に着く。文字を比べた回数は 14 回、帯の中は 49 マス。](../../images/learn/learn-furthest.ja.svg)

1. **編集 0 回。** 左上の隅から始めて、文字が同じあいだ、対角線を進みます。`s`、`u`、`c` と進めます。4 文字目は `c` と `e` なので、ここで止まります。
2. **編集 1 回。** 止まったところから、3 種類の編集を全部試します。置き換えなら 1 文字だけ進めます。追加でも、それより先へは行けません。二つ目の `c` を削除すると、隣の対角線に移り、そこからは `essful` と `essful` が一致します。一つ目の単語の終わりまで来ました。
3. **編集 2 回。** 二つ目の単語には、`l` がもう一つあります。それを追加すれば、右下の隅に着きます。距離は 2 です。

同じ文字が続くところは、編集なしで一気に進めます。手間がかかるのは、文字が違うところだけです。そこでは、それぞれのいちばん先の点から、3 種類の編集を試します。

次の回に必要なのは、前の回の点だけです。編集を k 回にしても隅に着かなければ、答えは「k より遠い」です。そこでやめます。

```js
function within(first, second, limit) {
  const end = second.length - first.length; // どちらの文字列も、この対角線で終わる
  const row = (points, diagonal) => points.get(diagonal) ?? -Infinity;
  let reached = new Map([[0, -1]]); // 対角線ごとの、いちばん先の行
  for (let edits = 0; edits <= limit; edits++) {
    const next = new Map();
    for (let d = -edits; d <= edits; d++) {
      // 編集をもう 1 回：置き換え、追加、削除
      let i = Math.max(row(reached, d) + 1, row(reached, d - 1), row(reached, d + 1) + 1);
      i = Math.min(i, first.length, second.length - d);
      if (i < 0 || i + d < 0) continue;
      // 同じ文字が続くあいだは、編集なしで進む
      while (i < first.length && i + d < second.length && first[i] === second[i + d]) i++;
      next.set(d, i);
    }
    if (next.get(end) === first.length) return edits;
    reached = next;
  }
  return undefined; // 上限より遠い
}

console.log(within("successful", "sucessfull", 2));
// 2
console.log(within("kitten", "sitting", 2));
// undefined
console.log(within("kitten", "sitting", 3));
// 3
```

## 長い文章でも、違いが少なければ速い

ランダムな 1 万文字の文章を作り、そのうち 3 文字を変えました。二つの文章の表は、1 億マスになります。上のプログラムが文字を比べた回数は、10,012 回でした。1 文字に 1 回ずつと、3 か所の違いを越えるための 12 回です。

まったく似ていない文章でも、**上限があれば**速く終わります。k = 3 なら、アルファベット 26 文字で作ったランダムな 1,000 文字の文章二つは、16〜18 回文字を比べただけで「3 文字違いより遠い」とわかりました。

遅いのは、その中間です。違うところが多く、上限もない場合です。同じように作った文章 30 組を、上限なしで比べてみました。編集距離は 879〜893 で、どの組でも約 730,000 回の比較が必要でした。表の 100 万マスとあまり変わらず、ほとんど得になりません。こういう組には、[1 列を一つの数に詰める方法](learn-fast-comparison.md#1-列を一つの数に詰める)のほうが向いています。

Ukkonen によると、いちばんうまくいく場合の時間は、「短いほうの長さ + 編集の回数の 2 乗」に比例します。長さが 2 倍になれば、前の項が 2 倍になります。編集の回数が 2 倍になれば、後の項が 4 倍になります。

## git diff も同じ考え方

`git diff` は、何も指定しなければこの考え方で動きます。1986 年に Eugene Myers が、編集を追加と削除の二つだけにして、同じ方法を発表しました。`git diff` では、文字の代わりにファイルの行を比べます。ファイルの新しい版と古い版は、ほとんどの行が同じです。だから、ほとんどの行は一気に進めます。

## このライブラリでは

検索には、どれも上限を指定できます。上限があるほうが速くなります。

```ts
import { closest } from "@johnmorrisdotca/ludishtein-match";

console.log(closest("sucessfull", ["successful", "successive", "stressful"], 2));
// { word: 'successful', index: 0, distance: 2 }
console.log(closest("sucessfull", ["successive", "stressful"], 2));
// undefined
```

`distance` と `osaDistance` にも、上限を指定できます。上限より遠いときは、上限 + 1 が返ってきます。「上限より遠い」という意味で、本当の距離ではありません。

```ts
import { distance } from "@johnmorrisdotca/ludishtein-match";

console.log(distance("comit", "branch"), distance("comit", "branch", 2));
// 6 3
```

単語の長さに合わせた上限は、[上限の決め方](choosing-a-limit.md)にあります。上限で時間がどう変わるかは、[速さとメモリー](performance.md)をご覧ください。

## 出典

- Esko Ukkonen, "Algorithms for Approximate String Matching", *Information and Control* 64, 1985, 100–118 ページ。[著者による公開版](https://www.cs.helsinki.fi/u/ukkonen/InfCont85.PDF)。細い帯は 104–106 ページ、上限を 2 倍ずつ増やす方法は 107 ページ、いちばん先の点は 108–111 ページ、いちばんうまくいく場合は 112 ページです。
- Eugene W. Myers, "An O(ND) difference algorithm and its variations", *Algorithmica* 1, 1986, 251–266 ページ。[doi:10.1007/BF01840446](https://doi.org/10.1007/BF01840446)
- [`git diff` の説明書](https://git-scm.com/docs/git-diff)。Myers の方法が標準の設定だと書いてあります。
- マスの数と比較の回数は、プログラムで数えました。上の関数は、ランダムな単語 20,000 組で表の答えと比べ、すべて一致することを確かめました。
