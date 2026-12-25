---
title: "概要"
section: tutorial
order: 1
description: "このライブラリでできること、インストール、最初の例、速さ、次に読むページ。"
---

Ludishtein は、入力にいちばん近い単語をリストの中から探す、JavaScript と TypeScript 用のあいまい検索ライブラリです。[C++、Python、Rust、Perl 版](languages.md)もあります。たとえば `comit` と入力されたとき、リストに `commit` があれば、`commit` を見つけ、二つが何文字違うかを返します。

名前は冗談で、レーベンシュタイン距離を[「とんでもない速さ」](questions.md#名前の由来は何ですか)で計算する、という意味です。

## 主な機能

- **検索と比較。** リストの中から、いちばん近い単語、スコアがいちばん高いもの、二重に登録されていそうな項目を見つけます。二つの文字列を、[レーベンシュタイン距離、ジャロ・ウィンクラー、RapidFuzz と同じスコアなど](choosing-a-measure.md)で比べることもできます。
- **長いリストでも速い。** 索引を使って、リストの大部分を省きます。[ベンチマーク](comparison.md)には、ほかのライブラリのほうが速いテストも載せています。
- **短いリストなら索引は不要。** `closest` は、索引を作らずに単語を直接比べます。長いリストや、何度も検索するリストには `matcher` を使います。
- **依存パッケージなし。** Node 22 以降、Bun、Deno、最新のブラウザーで動きます。データをどこかに送ることはありません。TypeScript の型も付いています。WebAssembly は、長い文字列の比較、大きな表の計算、`ranker` を速くするためだけに使います。WebAssembly を許可していないページでは、代わりに JavaScript が同じ結果を出します。
- **どの版でも同じ結果。** C++、Python、Rust、Perl 版は、TypeScript 版の結果と一致するかをテストしています。版によって数え方が違うことがあるのは、[絵文字とまれな文字](languages.md#1-文字の数え方)だけです。
- **Unicode に対応。** どの言語の文字でも使えます。文字は [UTF-16 のコード単位](notes-and-limits.md#1-文字の数え方)で数えます。[日本語](japanese-words.md)については、専用のページがあります。

## ライブラリの比較

![グラフ：JavaScript/TypeScript のライブラリを一対一で比べ、速かったテストの割合を示したもの。](../../images/head-to-head-javascript.ja.svg)

すべてのライブラリの表と総合順位、C++、Rust、Python の表は、[ライブラリの比較](how-the-packages-compare.md)にあります。

## ふつうのノートパソコンでは

速いパソコンも、たくさんのコアも、GPU も必要ありません。次の表は、簡単な処理を小型のデスクトップパソコンで測ったものです。使ったのは Mac mini で、チップは 2022 年の MacBook Air と同じ Apple M2、メモリーは 8 GB です。比較のため、単語を二つずつ比べる、広く使われているライブラリ fastest-levenshtein の時間も載せています。

<!-- bench:everyday -->

| 処理 | ludishtein | fastest-levenshtein | ludishtein は | 違いを感じるか |
| --- | ---: | ---: | ---: | ---: |
| 二つの単語を比べる | **0.01 ミリ秒未満** | 0.01 ミリ秒未満 | 1.6 倍速い | いいえ。どちらも一瞬です |
| 英単語 20,377 語から、いちばん近い単語を探す | **0.01 ミリ秒未満** | 0.502 ミリ秒 | 682 倍速い | いいえ。どちらも一瞬です |
| 10,000 語のリストを使って、1,000 語を直す | **1.79 ミリ秒** | 656 ミリ秒 | 365 倍速い | はい |
| 1,000 件の名前から、よく似た組を探す | **0.659 ミリ秒** | 31.7 ミリ秒 | 48 倍速い | いいえ。どちらも一瞬です |
| 10,000 件の名前から、よく似た組を探す | **10.9 ミリ秒** | 3.12 秒 | 286 倍速い | はい |

測定環境：Apple M2、macOS 27.2、Node 26.13.0、2026 年 12 月 24 日。使ったのは CPU の 1 コアだけです。待ち時間が 0.1 秒未満なら「一瞬」としています。英単語の索引を作るのは最初の 1 回だけで、1.83 ミリ秒かかります。10,000 語の索引が使うメモリーは 0.785 MB です。検索機能を入れると、Web ページは圧縮後で 11.3 kB 大きくなります。

<!-- /bench:everyday -->

![グラフ：Apple M2 の Mac mini で、いろいろな処理の全体にかかる時間を、ライブラリごとの点と 0.1 秒の線で示したもの。](../../images/wait.ja.svg)

短いリストなら、どのライブラリでも十分に速いので、[できること](comparison.md#機能の比較)で選んでください。速さが大切になるのは、リストが長いとき、たくさんの単語をまとめて調べるとき、よく似た組を探すときです。

## インストール

```sh
npm install @johnmorrisdotca/ludishtein
```

ほかの言語のコマンドと、ビルドしないウェブページでの使い方は、[インストール](installation.md)にあります。

## 使い方

```ts
import { matcher } from "@johnmorrisdotca/ludishtein";

const didYouMean = matcher(["add", "commit", "push", "pull"]);

console.log(didYouMean("comit", 2));
// { word: 'commit', index: 1, distance: 1 }
console.log(didYouMean("xyzzy", 2));
// undefined
```

`2` は上限で、何回までの編集（文字の追加、削除、置き換え）を許すかを表します。そこまで近い単語がなければ `undefined` が返るので、画面には何も出さずに済みます。

何も指定しなければ、大文字と小文字、アクセント、文字の入れ替えの違いも、すべて編集と数えます。[オプション](forgiving-matching.md)を指定すれば、無視できます。

## ベンチマーク

約 2 万語の英単語のリストから、2 文字違いまでの範囲で、いちばん近い単語を探しました。ほかのライブラリの何倍速かったかを示します。1 台のパソコンで測った結果です。

<!-- bench:headline -->

英単語 20,377 語から、入力にいちばん近い単語を、2 文字違いまでの範囲で探します。時間は入力 1 語あたりです。

| ライブラリ | 言語 | 時間 | ludishtein は |
| --- | --- | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | 0.523 µs |  |
| RapidFuzz（全コア） | C++, Python | 3.40 µs | **6.5 倍速い** |
| symspell-ts | TypeScript | 20.1 µs | **38 倍速い** |
| node-symspell | JavaScript | 23.1 µs | **44 倍速い** |
| RapidFuzz（まとめて計算） | C++, Python | 46.5 µs | **88 倍速い** |
| mnemonist (Pass-Join) | JavaScript | 48.9 µs | **93 倍速い** |
| mnemonist (SymSpell) | JavaScript | 65.9 µs | **125 倍速い** |
| spellchecker-wasm | Rust, WebAssembly | 110 µs | **209 倍速い** |
| RapidFuzz（1 組ずつ） | C++, Python | 186 µs | **355 倍速い** |
| fastest-levenshtein | TypeScript | 358 µs | **683 倍速い** |
| levenjs | JavaScript | 363 µs | **694 倍速い** |
| liblevenshtein | CoffeeScript | 395 µs | **755 倍速い** |
| rapidfuzz-js | TypeScript | 470 µs | **899 倍速い** |
| mnemonist (BK-tree) | JavaScript | 487 µs | **932 倍速い** |
| distance-wasm | Rust, WebAssembly | 520 µs | **995 倍速い** |
| js-levenshtein | JavaScript | 587 µs | **1,123 倍速い** |
| leven | JavaScript | 605 µs | **1,156 倍速い** |
| didyoumean2 | TypeScript | 678 µs | **1,296 倍速い** |
| ukkonen | JavaScript | 709 µs | **1,356 倍速い** |
| talisman | JavaScript | 790 µs | **1,510 倍速い** |
| string-metrics-wasm | Rust, WebAssembly | 1,105 µs | **2,114 倍速い** |
| rapid-fuzzy | Rust, native | 1,395 µs | **2,668 倍速い** |

かなで書いた日本語 23,101 語では、ここでも ludishtein が最速で、次の RapidFuzz（全コア）の 5.0 倍の速さです。

単語の出典：英単語：SCOWL（独自のライセンス）、`@johnmorrisdotca/kotoba` 1.15.1。日本語の単語（かな）：JMdict（CC BY-SA 4.0）、`@johnmorrisdotca/jisho` 2.13.0。

<!-- /bench:headline -->

ほかのライブラリの多くは、入力をリストのすべての単語と比べます。そのため、リストが長いほど差が開きます。ほかの処理の結果は[ベンチマーク](comparison.md)のページにあり、[ほかのライブラリのほうが速いテスト](comparison.md#ほかのライブラリのほうが速いテスト)も載せています。

## ドキュメント

| したいこと | 関数 | ガイド |
|---|---|---|
| 検索欄、フォーム、コマンドラインに「もしかして」を出す | `matcher`、`closest` | [はじめに](getting-started.md) |
| 題名、商品名、住所から、いちばん合うものを探す | `ranker` | [スコアと順位](scores-and-ranking.md) |
| リストの中の二重に登録されていそうな項目を見つける | `nearDuplicates` | [重複チェック](finding-duplicates.md) |
| 二つの文字列がどのくらい違うかを測る | `distance`、`similarity`、`jaroWinkler`、`ratio` など | [計算方法の選び方](choosing-a-measure.md) |
| どの文字が変わったかを示す | `editBlocks`、`editOperations` | [違いを表示する](showing-differences.md) |
| Web ページに、距離の計算か、いちばん近い単語の検索だけを、2 kB 未満で加える | `/small` の関数 | [小さいサイズの import](api.md#小さいサイズの-import) |
| アラインメント、n-gram などの特殊な計算方法を使う | `/extra` の関数 | [追加の計算方法](extra-measures.md) |

- **コピーして使える例：** HTML だけのページ、React、Vue、Svelte、Angular の例は[ウェブページで使う](in-a-web-page.md)に、コマンドの例は[コマンドラインの「もしかして」](command-line-suggestions.md)にあります。
- **ほかのライブラリからの移行：** [呼び出し方の対応表](coming-from-another-package.md)があります。
- **しくみ：** [図を使った説明](how-it-works.md)、[計算量とメモリー使用量](time-and-memory.md)、[参考文献](references.md)があります。
- **基礎からの学習：** [Learn 1：編集距離](learn-edit-distance.md)から順に読んでください。中学校の数学がわかれば読めます。

## そのほかのテキスト処理ライブラリ

それぞれ役割が違います。

- [Kirimoji](https://johnmorrisdotca.github.io/kirimoji/)：日本語の文章を単語に分け、読みと辞書形を調べます。ふりがなも付けられます。
