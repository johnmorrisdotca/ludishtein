---
title: "日本語の単語を探す"
section: how-to
order: 13
description: "かなと漢字の上限、ひらがなとカタカナ、全角と半角、長音と小さい「っ」、読みと表記、ローマ字の扱い方。"
---

特別な設定はいりません。ほかの言語の文字と同じように、かなも漢字も 1 文字と数えます。

```ts
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["図書館", "美術館", "博物館", "映画館"]);

console.log(didYouMean("図書間", 1));
// { word: '図書館', index: 0, distance: 1 }
```

このページでは、上限の決め方と、同じ単語のいろいろな書き方の扱い方を説明します。

## 上限

英語と[同じ表](choosing-a-limit.md#目安の表)で始めてください。1〜2 文字なら 0、3〜5 文字なら 1、6 文字以上なら 2 です。[Jisho](https://github.com/johnmorrisdotca/jisho) に入っている、かなで書いた日常語 23,101 語で、上限ごとの結果を調べました。上限が 2 のとき、意図した単語が最初に出た割合は、打ち間違いが 1 か所の入力では 65%、2 か所の入力では 48% でした。英単語では、52% と 33% でした。表の全体は、[上限ごとの見つかりやすさ](choosing-a-limit.md#上限ごとの見つかりやすさ)にあります。

違うのは単語の長さです。英語の library は 7 文字ですが、「図書館」は 3 文字、「としょかん」は 5 文字です。そのため、英語なら上限が 2 になる単語も、日本語ではたいてい 1 になります。

日常語の多くは、2〜3 文字で書きます。2 文字の単語には、1 文字違いの単語が何十もあります。上限を 1 にすると、意図した単語よりも、関係のない単語が見つかることのほうが多くなります。

```ts
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["会社", "会議", "会話", "会館", "社会"]);

console.log(didYouMean.search("会員", 9, 1).map(({ word }) => word));
// [ '会社', '会議', '会話', '会館' ]
```

読みで探すと、この問題は軽くなります。読みのほうが長く、手がかりが多いからです。

## 読みと表記の両方で探す

読みと表記を同じリストに入れ、`index` で元の項目を取り出します。

```ts
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const entries = [
  { reading: "としょかん", written: "図書館", meaning: "library" },
  { reading: "びょういん", written: "病院", meaning: "hospital" },
  { reading: "しんかんせん", written: "新幹線", meaning: "bullet train" },
];
const find = matcher(entries.flatMap(({ reading, written }) => [reading, written]), { swaps: true });

for (const typed of ["としょうかん", "図書間"]) {
  const found = find(typed, 1);
  if (found) console.log(typed, entries[Math.floor(found.index / 2)].meaning);
}
// としょうかん library
// 図書間 library
```

本物の辞書で試すなら、Jisho の単語データをインストールします。

```sh
npm install @johnmorrisdotca/jisho
```

```ts
import { matcher } from "@johnmorrisdotca/ludishtein-match";
import { COMMON_WORDS } from "@johnmorrisdotca/jisho/words-common";

const entries = COMMON_WORDS.rows.map((row) => row.split("\t"));
const byReading = matcher(entries.map(([reading]) => reading), { swaps: true });

const found = byReading("しんかせん", 1);
console.log(found && entries[found.index].slice(0, 2));
// [ 'しんかんせん', '新幹線' ]
```

この単語データは JMdict のものです。JMdict のライセンスでは、使っていることをページに書くよう求められています。書き方は [Jisho の NOTICE](https://github.com/johnmorrisdotca/jisho/blob/main/NOTICE.md)（英語）にあります。

## 同じ単語のいろいろな書き方

ここで紹介するのは、どれも `normalize` に渡す関数です。リストの単語と入力の両方に使われますが、返ってくる単語はリストに書いたままです。

### 全角と半角、濁点

「ｶﾞｸｾｲ」と「ガクセイ」、それに「カ」と濁点の 2 文字でできた「ガ」は、同じに見えても別の文字です。半角カナは、古いシステムからコピーした文字列によくあります。濁点が分かれた文字は、Mac のファイル名に出てくることがあります。`normalize("NFKC")` をかけると、すべて同じ文字になります。`fold` は、これに加えて大文字を小文字にします。

```ts
import { distance, fold } from "@johnmorrisdotca/ludishtein-match";

const halfWidth = "ｶﾞｸｾｲ";
const separateMark = "カ\u3099クセイ";

console.log(distance("ガクセイ", halfWidth), distance("ガクセイ", separateMark));
// 5 2
console.log(distance("ガクセイ", fold(halfWidth)), distance("ガクセイ", fold(separateMark)));
// 0 0
```

`fold` は、「か」と「が」を区別します。「かき」と「かぎ」は違う単語だからです。

### ひらがなとカタカナを区別しない

```ts
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const kana = (text: string) => fold(text).replace(/[ァ-ヶ]/g, (one) => String.fromCharCode(one.charCodeAt(0) - 0x60));
const didYouMean = matcher(["ラーメン", "うどん", "そば"], { normalize: kana });

console.log(didYouMean("らーめん", 0)?.word, didYouMean("ｳﾄﾞﾝ", 0)?.word);
// ラーメン うどん
```

### 長音と小さい「っ」

「コンピューター」を「コンピュータ」と書いたり、「ー」を付け忘れたりするのは、よくあることです。上限が 1 なら、そのままでも見つかります。違いとして数えたくないときは、この文字を取り除きます。

```ts
import { closest } from "@johnmorrisdotca/ludishtein-match";

const loose = (text: string) => text.normalize("NFKC").replace(/[ーっッ]/g, "");

console.log(closest("サーバ", ["ユーザー", "サーバー"], 0, { normalize: loose })?.word);
// サーバー
console.log(closest("ビル", ["ビール", "ビル"], 0, { normalize: loose })?.word);
// ビール
```

ただし、二つ目の答えのように、「ビル」と「ビール」が同じ単語になります。「きて」と「きって」も同じです。検索には使えますが、二つの項目が重複かどうかを決めるときには使わないでください。

### 小さい「ゃ」「ゅ」「ょ」

「びょういん」と「びよういん」は 1 文字違いで、どちらも実際にある単語です。これは区別したままにし、両方が近いときは両方を見せてください。

## ローマ字

Tokyo という入力で「東京」を見つけるには、読みをローマ字に変えて比べます。[Nanori](https://github.com/johnmorrisdotca/nanori) に、そのための関数があります。`romajiKey` を使うと、*Tōkyō*、*Toukyou*、*tokyo* が同じ文字列になります。

```sh
npm install @johnmorrisdotca/nanori
```

```js no-check
import { matcher } from "@johnmorrisdotca/ludishtein-match";
import { romajiKey, toRomaji } from "@johnmorrisdotca/nanori/romaji";

const cities = [
  { reading: "とうきょう", written: "東京" },
  { reading: "おおさか", written: "大阪" },
  { reading: "さっぽろ", written: "札幌" },
];
const find = matcher(cities.map(({ reading }) => toRomaji(reading)), { swaps: true, normalize: romajiKey });

console.log(cities[find("toukyuo", 1).index].written, cities[find("Saporo", 1).index].written);
// 東京 札幌
```

ローマ字はかなより長いので、上限は英語と同じで構いません。

## 人名と地名

検索やテストに使うリストが必要なら、Nanori で、漢字、かな、ローマ字の日本人名を作れます。[Kuni](https://github.com/johnmorrisdotca/kuni) には、都市と国の名前が日本語でも入っています。どちらも必須ではありません。文字列のリストなら何でも使えます。

人名は難しい例です。斉藤、斎藤、齊藤、齋藤は、1 文字違いの別の名字で、どれも「さいとう」と読みます。読みを比べても区別できないので、同じ人だと決める前に、住所や生年月日など、ほかの項目も比べてください。

## 文

日本語は単語の間に空白がありません。そのため、`tokenSetRatio` のように単語ごとに比べる関数では、文全体が一つの単語になります。`ratio` か `partialRatio` を使うか、先に単語に分けてください。

```ts
import { partialRatio } from "@johnmorrisdotca/ludishtein-match";

console.log(partialRatio("美術館", "東京国立近代美術館"));
// 100

const words = [...new Intl.Segmenter("ja", { granularity: "word" }).segment("東京の美術館")].map(({ segment }) => segment);
console.log(words.join(" "));
// 東京 の 美術館
```

## ベンチマーク

<!-- bench:japanese -->

入力した単語一つにかかる時間（マイクロ秒）。小さいほど速いです。

| 内容 | ludishtein-match | ほかで最速 | RapidFuzz（最速の呼び方） | ludishtein-match は |
| --- | ---: | ---: | ---: | ---: |
| 日本語の単語（かな）（23,101 語）、1 文字違いまで | **0.279** | symspell-ts 2.16 | RapidFuzz（全コア）2.98 · 10 倍速い | **7.7 倍速い** |
| 日本語の単語（かな）（23,101 語）、2 文字違いまで | **0.744** | RapidFuzz（全コア）3.60 | RapidFuzz（全コア）3.60 · 4.8 倍速い | **4.8 倍速い** |
| 日本語の単語（漢字かな交じり）（29,518 語）、1 文字違いまで | **0.264** | symspell-ts 2.45 | RapidFuzz（全コア）3.70 · 14 倍速い | **9.2 倍速い** |
| 日本語の単語（漢字かな交じり）（29,518 語）、2 文字違いまで | **0.510** | RapidFuzz（全コア）4.44 | RapidFuzz（全コア）4.44 · 8.7 倍速い | **8.7 倍速い** |
| 日本人の名前（漢字）（10,000 語）、1 文字違いまで | **0.194** | symspell-ts 1.23 | RapidFuzz（全コア）1.62 · 8.3 倍速い | **6.3 倍速い** |
| 日本人の名前（漢字）（10,000 語）、2 文字違いまで | **0.492** | RapidFuzz（全コア）1.90 | RapidFuzz（全コア）1.90 · 3.8 倍速い | **3.8 倍速い** |
| 世界の都市（日本語）（4,341 語）、1 文字違いまで | **0.191** | RapidFuzz（全コア）0.581 | RapidFuzz（全コア）0.581 · 3.0 倍速い | **3.0 倍速い** |
| 世界の都市（日本語）（4,341 語）、2 文字違いまで | **0.440** | RapidFuzz（全コア）0.692 | RapidFuzz（全コア）0.692 · 1.5 倍速い | **1.5 倍速い** |

\* 答えの一部が違ったもの。最速には数えていません：spellchecker-wasm（8 件中 3 件）。

一部を計算できなかったもの：distance-wasm："unreachable"、spellchecker-wasm："its list is split at spaces, so it cannot hold these names"。

単語の出典：日本語の単語（かな）：JMdict（CC BY-SA 4.0）、`@johnmorrisdotca/jisho` 2.13.0。日本語の単語（漢字かな交じり）：JMdict（CC BY-SA 4.0）、`@johnmorrisdotca/jisho` 2.13.0。日本人の名前（漢字）：Wikidata（CC0 1.0）、`@johnmorrisdotca/nanori` 0.4.0。世界の都市（日本語）：Wikidata（CC0 1.0）、`@johnmorrisdotca/kuni` 1.23.0。

<!-- /bench:japanese -->

![グラフ：日本語の単語、人名、都市名のリストから、いちばん近い単語を探す時間を、ライブラリごとに示したもの。](../../images/japanese.ja.svg)
