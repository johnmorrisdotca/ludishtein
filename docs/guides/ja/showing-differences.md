---
title: "違いを表示する"
section: how-to
order: 11
description: "二つの文字列の間の編集を取り出し、変わった文字を、色に頼らずに読めるようにページに表示します。"
---

編集距離でわかるのは、何文字変わったかです。どの文字が変わったかは、`editBlocks` と `editOperations` でわかります。

## 変わった部分をまとめて取り出す

`editBlocks` は、両方の文字列をいくつかの部分に分けます。それぞれに、`equal`（同じ）、`replace`（置き換え）、`insert`（追加）、`delete`（削除）のどれかが付きます。

```ts
import { editBlocks } from "@johnmorrisdotca/ludishtein-match";

const from = "Winnepeg MB";
const to = "Winnipeg";

for (const { kind, fromStart, fromEnd, toStart, toEnd } of editBlocks(from, to)) {
  console.log(kind, JSON.stringify(from.slice(fromStart, fromEnd)), JSON.stringify(to.slice(toStart, toEnd)));
}
// equal "Winn" "Winn"
// replace "e" "i"
// equal "peg" "peg"
// delete " MB" ""
```

![図：Winnepeg MB と Winnipeg を上下に並べ、四つの部分に分けたもの。Winn は同じ、e は i に置き換え、peg は同じ、空白と MB は削除。](../../images/learn/edit-blocks.ja.svg)

分けた部分は、両方の文字列を最初から最後までカバーします。`to` の側をつなげると、2 番目の文字列になります。

## ページに表示する

HTML には、このための要素が二つあります。`<del>` は消えた部分、`<ins>` は加わった部分です。ブラウザーは、`<del>` に取り消し線、`<ins>` に下線を引くので、赤と緑を見分けられなくても読めます。

```ts
import { editBlocks } from "@johnmorrisdotca/ludishtein-match";

const safe = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

function marked(from: string, to: string) {
  return editBlocks(from, to)
    .map(({ kind, fromStart, fromEnd, toStart, toEnd }) => {
      const out = safe(from.slice(fromStart, fromEnd));
      const into = safe(to.slice(toStart, toEnd));
      if (kind === "equal") return into;
      return (out && `<del>${out}</del>`) + (into && `<ins>${into}</ins>`);
    })
    .join("");
}

console.log(marked("Winnepeg MB", "Winnipeg"));
// Winn<del>e</del><ins>i</ins>peg<del> MB</del>
```

色を付けるときも、線は残してください。赤と緑を見分けにくい人は、たくさんいます。また、`<ins>` と `<del>` を読み上げないスクリーンリーダーも多いので、両方の文字列の全文を近くに載せておきます。

## 編集を一つずつ取り出す

`editOperations` は、編集を 1 文字ずつ返します。その数は `distance` と同じです。

```ts
import { distance, editOperations } from "@johnmorrisdotca/ludishtein-match";

const edits = editOperations("kitten", "sitting");

console.log(edits);
// [
//   { kind: 'replace', fromIndex: 0, toIndex: 0 },
//   { kind: 'replace', fromIndex: 4, toIndex: 4 },
//   { kind: 'insert', fromIndex: 6, toIndex: 6 }
// ]
console.log(edits.length === distance("kitten", "sitting"));
// true
```

`fromIndex` と `toIndex` は、渡した文字列の中の位置で、0 から数えます。

![図：kitten が 3 回の編集で sitting になる様子。1 行に一つずつ文字が変わり、横に回数が書いてある。](../../images/learn/learn-kitten-steps.ja.svg)

## 編集を適用する

`applyEdits` は、渡された編集を実際に行います。すべての編集を渡すと、2 番目の文字列になります。最初のいくつかだけを渡すと、途中の文字列になります。

```ts
import { applyEdits, editOperations } from "@johnmorrisdotca/ludishtein-match";

const edits = editOperations("kitten", "sitting");

for (let count = 0; count <= edits.length; count++) console.log(applyEdits(edits.slice(0, count), "kitten", "sitting"));
// kitten
// sitten
// sittin
// sitting
```

`applyEdits` には、`editOperations` に渡したものと同じ二つの文字列を渡してください。編集が文字列に合わないときは `RangeError`、種類のわからない編集があるときは `TypeError` を出します。

## 正解は一つとは限らない

いちばん短い編集のしかたが、いくつもあることがあります。`aa` を `a` にするとき、消えたのはどちらの文字とも言えます。これらの関数はいつも同じものを選び、それは RapidFuzz が選ぶものと同じです。

## 行ごとに比べたいとき

比べる単位は文字です。ソースコードや長い文書では、変わった行を知りたいはずです。その場合は、`diff` や [jsdiff](https://github.com/kpdecker/jsdiff) のように行ごとに比べるツールのほうが読みやすくなります。`editBlocks` は、変わった行の中をくわしく見るときに使ってください。

## ベンチマーク

<!-- bench:edit-operations -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。

| 内容 | ludishtein-match | ほかのライブラリ（かっこ内は ludishtein-match と比べた速さ） |
| --- | ---: | --- |
| 一つずつ、単語 | **69.2** | RapidFuzz（1 組ずつ）117 (1.6 倍速い)、rapidfuzz-js 159 (2.3 倍速い) |
| 一つずつ、名前 | **134** | RapidFuzz（1 組ずつ）161 (1.2 倍速い)、rapidfuzz-js 267 (1.9 倍速い) |
| 一つずつ、文 | **780** | RapidFuzz（1 組ずつ）573 (1.4 倍遅い)、rapidfuzz-js 2,352 (3.0 倍速い) |
| まとまりごと、単語 | **90.5** | RapidFuzz（1 組ずつ）170 (1.8 倍速い)、rapidfuzz-js 224 (2.4 倍速い) |
| まとまりごと、名前 | **162** | RapidFuzz（1 組ずつ）238 (1.4 倍速い)、rapidfuzz-js 386 (2.3 倍速い) |
| まとまりごと、文 | **905** | RapidFuzz（1 組ずつ）734 (1.3 倍遅い)、rapidfuzz-js 2,729 (3.0 倍速い) |

<!-- /bench:edit-operations -->

![グラフ：二つの文字列の間の編集を取り出す時間を、対応しているライブラリごとに示したもの。](../../images/edit-operations.ja.svg)
