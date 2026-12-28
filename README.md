<h1 align="center">Ludishtein <sub>ルーディシュタイン</sub></h1>

<p align="center">
  <a href="https://github.com/johnmorrisdotca/ludishtein/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/johnmorrisdotca/ludishtein/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://www.npmjs.com/package/@johnmorrisdotca/ludishtein"><img alt="npm" src="https://img.shields.io/npm/v/@johnmorrisdotca/ludishtein?color=2f5d4a"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-2f5d4a"></a>
  <img alt="No dependencies" src="https://img.shields.io/badge/dependencies-0-2f5d4a">
  <img alt="TypeScript" src="https://img.shields.io/badge/types-TypeScript-3178c6">
</p>

<p align="center"><a href="https://johnmorrisdotca.github.io/ludishtein/">Try it / 試す</a> · <a href="https://johnmorrisdotca.github.io/ludishtein/docs/">Documentation / ドキュメント</a> · <a href="docs/guides/how-the-packages-compare.md">How the packages compare / ライブラリの比較</a> · <a href="docs/guides/comparison.md">Benchmarks / ベンチマーク</a> · <a href="CHANGELOG.md">Changelog / 変更履歴</a></p>

Ludishtein is a fuzzy string matching library for JavaScript, TypeScript, Python, C++, Rust and Perl that finds the closest word in a list: the "Did you mean?" of a search box or a command line.

Ludishtein は、入力にいちばん近い単語をリストの中から探す、JavaScript、TypeScript、Python、C++、Rust、Perl 用のあいまい検索ライブラリです。検索欄やコマンドラインの「もしかして」機能に使えます。

<!-- bench:at-a-glance -->

| Package / ライブラリ | Cores / コア数 | One lookup / 1 回の検索時間 | ludishtein is faster by / ludishtein は何倍速いか |
| --- | ---: | ---: | ---: |
| **ludishtein** | 1 | 0.523 µs |  |
| RapidFuzz (C++) | 18 | 3.40 µs | **6.5×** |
| symspell-ts | 1 | 20.1 µs | **38×** |
| fastest-levenshtein | 1 | 358 µs | **683×** |
| leven | 1 | 605 µs | **1,156×** |

Finding the closest of 20,377 English words, within 2 edits. RapidFuzz, fastest-levenshtein and leven have no index, so each lookup goes through the whole list; ludishtein and SymSpell make an index once and skip most of it. [Every package in this test](#benchmarks--ベンチマーク), and [the tests where another package is faster](docs/guides/comparison.md#where-other-packages-are-faster).

英単語 20,377 語から、2 文字違いまでの範囲でいちばん近い単語を探す時間です。RapidFuzz、fastest-levenshtein、leven には索引がないので、毎回リスト全体を調べます。ludishtein と SymSpell は、最初に一度だけ索引を作り、リストの大部分を省きます。[このテストのすべてのライブラリ](#benchmarks--ベンチマーク)と、[ほかのライブラリのほうが速いテスト](docs/guides/ja/comparison.md#ほかのライブラリのほうが速いテスト)もご覧ください。

<!-- /bench:at-a-glance -->

## Key features / 主な機能

- **Search and compare.** Finds the closest words, the best matches by score and near-duplicates in a list, and compares two strings by Levenshtein, Damerau-Levenshtein, Jaro-Winkler, the RapidFuzz ratios and [other measures](#distances-and-scores--計算方法).
- **Fast.** An index lets a search skip most of the list. Making one for 10,000 words takes about 2 ms.
- **No index for a small list.** `closest` compares the words directly. `matcher` is for a longer list, or one that is searched often.
- **Many at once.** [`/parallel`](docs/guides/api.md#many-at-once-on-every-core) computes a large batch of distances or lookups on every core.
- **No dependencies.** ES modules with TypeScript types, for Node, Bun, Deno and browsers. WebAssembly only speeds up long strings, large tables and `ranker`: where a page does not allow it, JavaScript gives the same results.
- **The same results in every language.** The Python, C++, Rust and Perl versions are tested against the results of the TypeScript version. Only [emoji and rare characters](docs/guides/languages.md#what-counts-as-a-character) can be counted differently.
- **Unicode.** Works with text in any script, counted in [UTF-16 units](docs/guides/notes-and-limits.md#what-counts-as-a-character), and has a guide for [Japanese words](docs/guides/japanese-words.md).

<!-- -->

- **検索と比較。** リストの中から、いちばん近い単語、スコアがいちばん高いもの、二重に登録されていそうな項目を見つけます。二つの文字列を、レーベンシュタイン距離、ダメラウ・レーベンシュタイン距離、ジャロ・ウィンクラー、RapidFuzz と同じスコアなど、[いろいろな計算方法](#distances-and-scores--計算方法)で比べることもできます。
- **速い。** 索引を使って、リストの大部分を省きます。10,000 語の索引は、約 2 ミリ秒で作れます。
- **短いリストなら索引は不要。** `closest` は、索引を作らずに単語を直接比べます。長いリストや、何度も検索するリストには `matcher` を使います。
- **まとめて計算。** [`/parallel`](docs/guides/ja/api.md#たくさんの計算を全コアで行う) は、大量の距離の計算や検索を、全コアで行います。
- **依存パッケージなし。** TypeScript の型が付いた ES モジュールで、Node、Bun、Deno、ブラウザーで動きます。WebAssembly は、長い文字列の比較、大きな表の計算、`ranker` を速くするためだけに使います。WebAssembly を許可していないページでは、代わりに JavaScript が同じ結果を出します。
- **どの版でも同じ結果。** Python、C++、Rust、Perl 版は、TypeScript 版の結果と一致するかをテストしています。版によって数え方が違うことがあるのは、[絵文字とまれな文字](docs/guides/ja/languages.md#1-文字の数え方)だけです。
- **Unicode に対応。** どの言語の文字でも使えます。文字は [UTF-16 のコード単位](docs/guides/ja/notes-and-limits.md#1-文字の数え方)で数えます。[日本語の単語を探す](docs/guides/ja/japanese-words.md)ためのガイドもあります。

## How the packages compare / ライブラリの比較

Every test, against the fastest of all the other packages, RapidFuzz in C++ included. [How the packages compare](docs/guides/how-the-packages-compare.md) has every package against every other, the overall ranking, and the tables for C++, Rust and Python. The same tests are also there [as a chart](https://johnmorrisdotca.github.io/ludishtein/docs/guides/how-the-packages-compare.html#every-test).

<!-- bench:every-test -->

| Task | Faster than every other npm package | Faster than RapidFuzz's C++ on 18 cores as well |
| --- | --- | --- |
| Closest word | `███████████████████░` 96% | `██████████████░░░░░░` 70% |
| Two strings | `█████████████░░░░░░░` 64% | `█████████░░░░░░░░░░░` 43% |
| With a limit | `██████████████████░░` 91% | `█████████░░░░░░░░░░░` 44% |
| Scores | `███████████████████░` 97% | `█████████░░░░░░░░░░░` 46% |
| Batches | `████████████████░░░░` 80% | `████████░░░░░░░░░░░░` 40% |
| Edits | `████████████████████` 100% | `█████████████░░░░░░░` 67% |
| Extra measures | `███████████████████░` 97% | `██████████████████░░` 92% |
| Other packages' benchmarks | `███████████████████░` 96% | `███████████████░░░░░` 73% |
| **All tests** | `███████████████████░` 95% | `█████████████░░░░░░░` 66% |

Against the npm packages: faster in 402 of 425 tests, about the same in 21 and slower in 2. With RapidFuzz: faster in 282 of 428 tests, about the same in 43 and slower in 103. A difference of less than 10% counts as about the same.

<!-- /bench:every-test -->

すべてのテストで、ほかのライブラリのうち最も速いものと比べました。C++ で書かれた RapidFuzz も入れています。すべてのライブラリを一対一で比べた表と総合順位、C++、Rust、Python の表は、[ライブラリの比較](docs/guides/ja/how-the-packages-compare.md)にあります。[グラフ](https://johnmorrisdotca.github.io/ludishtein/docs/ja/guides/how-the-packages-compare.html#全テストの結果)でも見られます。

<!-- bench:every-test:ja -->

| 処理 | npm のどのライブラリよりも速かったテスト | 18 コアを使う C++ の RapidFuzz も加えた場合 |
| --- | --- | --- |
| リスト検索 | `███████████████████░` 96% | `██████████████░░░░░░` 70% |
| 二つの文字列 | `█████████████░░░░░░░` 64% | `█████████░░░░░░░░░░░` 43% |
| 上限あり | `██████████████████░░` 91% | `█████████░░░░░░░░░░░` 44% |
| スコア | `███████████████████░` 97% | `█████████░░░░░░░░░░░` 46% |
| 一括計算 | `████████████████░░░░` 80% | `████████░░░░░░░░░░░░` 40% |
| 編集の内容 | `████████████████████` 100% | `█████████████░░░░░░░` 67% |
| 追加の計算方法 | `███████████████████░` 97% | `██████████████████░░` 92% |
| ほかのライブラリのベンチマーク | `███████████████████░` 96% | `███████████████░░░░░` 73% |
| **全テスト** | `███████████████████░` 95% | `█████████████░░░░░░░` 66% |

npm のライブラリとの比較：425 件のテストのうち、速かったのが 402 件、ほぼ同じだったのが 21 件、遅かったのが 2 件。RapidFuzz も加えた比較：428 件のテストのうち、速かったのが 282 件、ほぼ同じだったのが 43 件、遅かったのが 103 件。差が 10% 未満なら「ほぼ同じ」に数えています。

<!-- /bench:every-test:ja -->

## On an ordinary laptop / ふつうのノートパソコンでは

You do not need a fast computer, several cores or a graphics card (GPU). These simple jobs were measured on a small desktop computer: a Mac mini with an Apple M2, the chip of the 2022 MacBook Air, and 8 GB of memory. fastest-levenshtein, a widely used package that compares two words at a time, is shown for comparison.

<!-- bench:everyday -->

| Job | ludishtein | fastest-levenshtein | ludishtein is | Would you notice? |
| --- | ---: | ---: | ---: | ---: |
| Compare two words | **under 0.01 ms** | under 0.01 ms | 1.6× faster | No, both feel instant |
| Find the closest of 20,377 English words | **under 0.01 ms** | 0.502 ms | 682× faster | No, both feel instant |
| Correct 1,000 words with a list of 10,000 | **1.79 ms** | 656 ms | 365× faster | Yes |
| Find near-duplicates in 1,000 names | **0.659 ms** | 31.7 ms | 48× faster | No, both feel instant |
| Find near-duplicates in 10,000 names | **10.9 ms** | 3.12 seconds | 286× faster | Yes |

Measured on one core of an Apple M2, macOS 27.2, Node 26.13.0, 24 December 2026. A wait of less than a tenth of a second counts as instant. The English words are indexed once, in 1.83 ms. An index of 10,000 words takes 0.785 MB of memory, and the search adds 11.3 kB to a web page (gzipped).

<!-- /bench:everyday -->

In most lists, an index saves more time than extra cores do. In this table, many words are looked up in one call with the Python version, on one core and on all of them:

<!-- bench:one-core -->

| List | ludishtein, 1 core | RapidFuzz, 1 core | RapidFuzz, 18 cores | ludishtein on 1 core, against RapidFuzz on 18 |
| --- | ---: | ---: | ---: | ---: |
| 1,000 made-up words | 0.261 µs | 2.46 µs | 0.198 µs | 1.4× slower |
| 10,000 made-up words | 0.336 µs | 25.6 µs | 1.70 µs | **5.0× faster** |
| 10,000 order numbers | 0.661 µs | 71.7 µs | 4.80 µs | **7.2× faster** |
| 20,377 English words | 0.259 µs | 48.5 µs | 3.28 µs | **12× faster** |
| 46,059 Japanese words | 0.466 µs | 109 µs | 7.07 µs | **15× faster** |
| 100,000 made-up words | 0.504 µs | 286 µs | 18.6 µs | **36× faster** |
| 527,291 words from SCOWL | 0.520 µs | 1,572 µs | 102 µs | **196× faster** |

<!-- /bench:one-core -->

For a short list, any package is fast enough, so choose by [what it can do](docs/guides/comparison.md#features). Speed matters with long lists, many words at once, or a search for near-duplicates.

速いパソコンも、たくさんのコアも、GPU も必要ありません。次の表は、簡単な処理を小型のデスクトップパソコンで測ったものです。使ったのは Mac mini で、チップは 2022 年の MacBook Air と同じ Apple M2、メモリーは 8 GB です。比較のため、単語を二つずつ比べる、広く使われているライブラリ fastest-levenshtein の時間も載せています。

<!-- bench:everyday:ja -->

| 処理 | ludishtein | fastest-levenshtein | ludishtein は | 違いを感じるか |
| --- | ---: | ---: | ---: | ---: |
| 二つの単語を比べる | **0.01 ミリ秒未満** | 0.01 ミリ秒未満 | 1.6 倍速い | いいえ。どちらも一瞬です |
| 英単語 20,377 語から、いちばん近い単語を探す | **0.01 ミリ秒未満** | 0.502 ミリ秒 | 682 倍速い | いいえ。どちらも一瞬です |
| 10,000 語のリストを使って、1,000 語を直す | **1.79 ミリ秒** | 656 ミリ秒 | 365 倍速い | はい |
| 1,000 件の名前から、よく似た組を探す | **0.659 ミリ秒** | 31.7 ミリ秒 | 48 倍速い | いいえ。どちらも一瞬です |
| 10,000 件の名前から、よく似た組を探す | **10.9 ミリ秒** | 3.12 秒 | 286 倍速い | はい |

測定環境：Apple M2、macOS 27.2、Node 26.13.0、2026 年 12 月 24 日。使ったのは CPU の 1 コアだけです。待ち時間が 0.1 秒未満なら「一瞬」としています。英単語の索引を作るのは最初の 1 回だけで、1.83 ミリ秒かかります。10,000 語の索引が使うメモリーは 0.785 MB です。検索機能を入れると、Web ページは圧縮後で 11.3 kB 大きくなります。

<!-- /bench:everyday:ja -->

たいていのリストでは、コアを増やすより、索引を使うほうが時間を節約できます。次の表は、Python 版でたくさんの単語をまとめて調べた時間を、1 コアと全コアで比べたものです。

<!-- bench:one-core:ja -->

| リスト | ludishtein、1 コア | RapidFuzz、1 コア | RapidFuzz、18 コア | 1 コアの ludishtein は、18 コアの RapidFuzz より |
| --- | ---: | ---: | ---: | ---: |
| 架空の単語 1,000 語 | 0.261 µs | 2.46 µs | 0.198 µs | 1.4 倍遅い |
| 架空の単語 10,000 語 | 0.336 µs | 25.6 µs | 1.70 µs | **5.0 倍速い** |
| 注文番号 10,000 件 | 0.661 µs | 71.7 µs | 4.80 µs | **7.2 倍速い** |
| 英単語 20,377 語 | 0.259 µs | 48.5 µs | 3.28 µs | **12 倍速い** |
| 日本語の単語 46,059 語 | 0.466 µs | 109 µs | 7.07 µs | **15 倍速い** |
| 架空の単語 100,000 語 | 0.504 µs | 286 µs | 18.6 µs | **36 倍速い** |
| SCOWL の英単語 527,291 語 | 0.520 µs | 1,572 µs | 102 µs | **196 倍速い** |

<!-- /bench:one-core:ja -->

短いリストなら、どのライブラリでも十分に速いので、[できること](docs/guides/ja/comparison.md#機能の比較)で選んでください。速さが大切になるのは、リストが長いとき、たくさんの単語をまとめて調べるとき、よく似た組を探すときです。

## Installation / インストール

```sh
npm install @johnmorrisdotca/ludishtein
```

| Language / 言語 | Install / 入手方法 | Page / ページ |
|---|---|---|
| Python 3.10+ | `pip install ludishtein` | [PyPI](https://pypi.org/project/ludishtein/) · [README](native/python/README.md) |
| Rust 1.77+ | `cargo add ludishtein` | [crates.io](https://crates.io/crates/ludishtein) · [README](rust/README.md) |
| C++20 | [Header files](docs/guides/installation.md#c) / [ヘッダーファイル](docs/guides/ja/installation.md#c) | [README](native/README.md) |
| Perl 5.16+ | [From source](docs/guides/installation.md#perl) / [ソースから](docs/guides/ja/installation.md#perl) | [README](perl/README.md) |

The npm package needs Node 22 or later, Bun, Deno or a current browser. [Installation](docs/guides/installation.md) covers Yarn, pnpm, a script tag and building from source, with a fix for each error.

npm パッケージは、Node 22 以降、Bun、Deno、最新のブラウザーで動きます。Yarn、pnpm、script タグ、ソースからのビルドなど、ほかの方法と、エラーごとの直し方は、[インストール](docs/guides/ja/installation.md)にあります。

## Usage / 使い方

One edit adds, removes or replaces one character. The number of edits between two strings is their edit distance (Levenshtein distance).

1 文字の追加、削除、置き換えを、それぞれ 1 回の編集と数えます。一方の文字列をもう一方に変えるのに必要な編集の回数が、編集距離（レーベンシュタイン距離）です。

```ts
import { distance, fold, matcher, nearDuplicates, ranker, splitter } from "@johnmorrisdotca/ludishtein";

// Index a list once, then look up as many words as you like
const didYouMean = matcher(["add", "commit", "comment", "push", "pull"]);
console.log(didYouMean("comit"));
// { word: 'commit', index: 1, distance: 1 }

// With a limit of 2 edits: undefined when there is no close match
console.log(didYouMean("xyzzy", 2));
// undefined

// The 2 closest words within 2 edits
console.log(didYouMean.search("commt", 2, 2).map(({ word }) => word));
// [ 'commit', 'comment' ]

// Count two swapped characters as one edit
const withSwaps = matcher(["pull", "push"], { swaps: true });
console.log(withSwaps("psuh", 1)?.word);
// push

// Ignore case and accents
const findCity = matcher(["Montréal", "Québec", "Toronto"], { normalize: fold });
console.log(findCity("QUEBEC")?.word);
// Québec

// Phrases: the best score from 0 to 100, and at least 60
const products = ["Pure maple syrup, 500 ml", "Maple candy, 100 g", "Pancake mix, 1 kg"];
const findProduct = ranker(products, { normalize: fold });
console.log(findProduct("mapel sirup", 60)?.word);
// Pure maple syrup, 500 ml

// Near-duplicates within 1 edit, as pairs of indexes
console.log(nearDuplicates(["Jon Smith", "Mary Jones", "John Smith"], 1));
// [ { first: 0, second: 2, distance: 1 } ]

// The edit distance between two strings
console.log(distance("kitten", "sitting"));
// 3

// Of words equally close, the commonest: a count for each word
console.log(matcher(["cart", "care"], { counts: [3, 90] })("car")?.word);
// care

// Words typed without spaces, with a mistake
console.log(splitter(["the", "quick", "brown", "fox"])("thequikbrownfox").text);
// the quick brown fox
```

For a single lookup, `closest(query, words, limit)` returns the same result without building an index. The [API quick reference](docs/guides/api.md) lists every function, and [In a web page](docs/guides/in-a-web-page.md) has a complete text field with a suggestion for plain HTML, React, Vue, Svelte and Angular.

一度だけ調べるなら、`closest(query, words, limit)` を使います。索引を作らずに、同じ結果を返します。すべての関数は、[API 早見表](docs/guides/ja/api.md)にあります。候補を表示する入力欄の完成した例は、[ウェブページで使う](docs/guides/ja/in-a-web-page.md)にあり、HTML だけのページ、React、Vue、Svelte、Angular の例を載せています。

### Distances and scores / 計算方法

[Choosing a measure](docs/guides/choosing-a-measure.md) says which one to use for what.

どれが何に向いているかは、[計算方法の選び方](docs/guides/ja/choosing-a-measure.md)で説明しています。

| Measure / 計算方法 | Function / 関数 | What it counts / 数えるもの |
|---|---|---|
| Levenshtein<br>レーベンシュタイン距離 | `distance` | Characters added, removed or replaced<br>文字の追加、削除、置き換え |
| Optimal string alignment (OSA)<br>OSA 距離 | `osaDistance` | The same, and two adjacent characters swapped<br>上の三つと、隣り合う文字の入れ替え |
| Damerau-Levenshtein<br>ダメラウ・レーベンシュタイン距離 | `damerauDistance` | The same, and swapped characters may be edited again<br>OSA と同じ。入れ替えた文字も、もう一度編集できる |
| Indel | `indelDistance` | Characters added or removed only<br>文字の追加と削除だけ |
| Longest common subsequence (LCS)<br>最長共通部分列 | `lcsLength` | Characters that both strings have in the same order<br>同じ順で両方にある文字 |
| Hamming<br>ハミング距離 | `hammingDistance` | Positions that differ<br>違っている位置 |
| Jaro, Jaro-Winkler<br>ジャロ、ジャロ・ウィンクラー | `jaro`, `jaroWinkler` | Matching characters at similar positions, for names<br>近い位置にある同じ文字。人名向き |
| RapidFuzz ratios<br>RapidFuzz と同じスコア | `ratio`, `partialRatio`, `tokenSortRatio`, `tokenSetRatio`, `weightedRatio` … | A score from 0 to 100, for phrases<br>0 から 100 のスコア。文や商品名向き |

## Command line / コマンドライン

The `ludishtein` command has two jobs: `closest <word>` finds the closest lines in a word list, and `duplicates` finds the lines that are the same or nearly the same. Give it files with one entry on each line, or send the list to standard input. Two swapped letters count as one mistake, and capitals and accents are ignored. `--distance` sets the most typing mistakes allowed, `--limit` sets how many lines `closest` writes (5 if you do not give it), `--json` writes JSON, and `--help` shows the rest.

`ludishtein` コマンドでできることは 2 つです。`closest <word>` は単語のリストからいちばん近い行を探し、`duplicates` は同じ行やよく似た行を探します。1 行に 1 件ずつ書いたファイルを指定するか、リストを標準入力に渡します。隣り合う 2 文字の入れ替えは 1 文字の打ち間違いと数え、大文字と小文字、アクセントの違いは無視します。`--distance` で打ち間違いを何文字まで許すか、`--limit` で `closest` が何行出すか（指定しないと 5 行）を決めます。`--json` を付けると JSON で出力し、そのほかの使い方は `--help` で表示します。

```console
$ printf 'add\ncommit\ncomment\npush\npull\n' | npx @johnmorrisdotca/ludishtein closest comit
commit
$ printf 'Jon Smith\nMary Jones\nJohn Smith\nMary Jones\n' | npx @johnmorrisdotca/ludishtein duplicates
Jon Smith	John Smith
Mary Jones	Mary Jones
```

## When to use another package / ほかのライブラリが向く場合

| You need / 必要なもの | Try / おすすめ |
|---|---|
| Python or C++ with years of use behind it, arrays, or many cores for every score<br>長く使われてきた Python や C++ のライブラリ、配列の比較、全コアを使ったスコア計算 | [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz) |
| A download of the fewest possible bytes, where size matters more than speed. For a distance or a closest word in under 2 kB, this package has [`/small`](docs/guides/comparison.md#the-small-import)<br>速さよりも、1 バイトでも小さいことを優先する場合。2 kB 未満で距離やいちばん近い単語を求めるなら、このライブラリにも [`/small`](docs/guides/ja/comparison.md#小さいサイズの-import) があります | [leven](https://github.com/sindresorhus/leven), [js-levenshtein](https://github.com/gustf/js-levenshtein) |
| A whole line corrected, with spaces typed in the wrong places. For common words first and words written without spaces, this package has [`counts` and `splitter`](docs/guides/comparison.md#splitting-words-and-common-words)<br>空白の位置を間違えた文を丸ごと直す場合。よく使う単語を先に出したり、続けて書いた単語を分けたりするなら、このライブラリの [`counts` と `splitter`](docs/guides/ja/comparison.md#単語の分割とよく使う単語) が使えます | [SymSpell](https://github.com/wolfgarbe/SymSpell) |
| Search in documents<br>文書の検索 | [MiniSearch](https://github.com/lucaong/minisearch), [Fuse.js](https://github.com/krisk/Fuse) |

## More text processing packages / そのほかのテキスト処理ライブラリ

Each one does a different job.

それぞれ役割が違います。

| Package / ライブラリ | What it does / できること |
|---|---|
| [Kirimoji](https://github.com/johnmorrisdotca/kirimoji) | Splits Japanese text into words, with their readings, dictionary forms and furigana<br>日本語の文章を単語に分け、読みと辞書形を調べます。ふりがなも付けられます |

## Benchmarks / ベンチマーク

To see it on your own computer, this command measures this package beside five others. It takes well under a minute and prints one table, with the rows where another package is ahead:

お使いのパソコンで速さを確かめるには、次のコマンドを使います。このライブラリと、ほかの五つのライブラリの速さを測って比べます。1 分もかからず、表を一つ表示します。ほかのライブラリのほうが速い行も、そのまま表示します。

```sh
npx -p @johnmorrisdotca/ludishtein -p fastest-levenshtein@1.0.16 -p leven@4.1.0 -p js-levenshtein@1.1.6 -p rapidfuzz-js@0.13.0 -p symspell-ts@0.0.2 ludishtein-bench
```

JavaScript and TypeScript packages that can both search a list and compare two strings, ranked by speed in the kinds of task that all of them can do. 1.0 would be the fastest in every test, and 2.0 means twice as long on average. Packages that only search lists are not ranked here. The fastest of them, Pass-Join and SymSpell, are second only to ludishtein at that task among the JavaScript and TypeScript packages: see [all the tables](docs/guides/how-the-packages-compare.md).

リストの検索と、二つの文字列の比較の両方ができる JavaScript/TypeScript のライブラリの順位です。そのすべてが対応している種類の処理について、速さを比べました。どのテストでも最速なら 1.0 です。2.0 は、平均で 2 倍の時間がかかるという意味です。リストの検索しかできないライブラリは、ここには入れていません。その中で最速の Pass-Join と SymSpell は、リストの検索では、JavaScript/TypeScript のライブラリの中で ludishtein に次ぐ速さです。[すべての表](docs/guides/ja/how-the-packages-compare.md)もご覧ください。

<!-- bench:overall-short -->

| Rank | Package | Written in | Score | Tasks covered | Fastest in |
| --- | --- | --- | ---: | ---: | ---: |
| 1 | **ludishtein** | TypeScript, WebAssembly | **1.01** | 100% | 195 of 203 |
| 2 | rapidfuzz-js | TypeScript | 27.0 | 100% | 0 of 202 |
| 3 | levenjs | JavaScript | 27.6 | 70% | 0 of 118 |
| 4 | fastest-levenshtein | TypeScript | 49.7 | 70% | 0 of 124 |
| 5 | ukkonen | JavaScript | 55.2 | 70% | 0 of 118 |
| 6 | distance-wasm | Rust, WebAssembly | 60.0 | 70% | 0 of 124 |
| 7 | rapid-fuzzy | Rust, native | 67.1 | 90% | 0 of 153 |
| 8 | string-metrics-wasm | Rust, WebAssembly | 70.4 | 90% | 0 of 160 |
| 9 | leven | JavaScript | 88.5 | 70% | 0 of 118 |
| 10 | js-levenshtein | JavaScript | 100 | 70% | 7 of 118 |
| 11 | talisman | JavaScript | 140 | 70% | 1 of 136 |

Where two scores differ by less than 10%, the two are about the same: rapidfuzz-js and levenjs; ukkonen and distance-wasm; rapid-fuzzy and string-metrics-wasm.

<!-- /bench:overall-short -->

<!-- bench:overall-short:ja -->

| 順位 | ライブラリ | 言語 | スコア | 対応している処理 | 最速だったテスト数 |
| --- | --- | --- | ---: | ---: | ---: |
| 1 | **ludishtein** | TypeScript, WebAssembly | **1.01** | 100% | 203 件中 195 件 |
| 2 | rapidfuzz-js | TypeScript | 27.0 | 100% | 202 件中 0 件 |
| 3 | levenjs | JavaScript | 27.6 | 70% | 118 件中 0 件 |
| 4 | fastest-levenshtein | TypeScript | 49.7 | 70% | 124 件中 0 件 |
| 5 | ukkonen | JavaScript | 55.2 | 70% | 118 件中 0 件 |
| 6 | distance-wasm | Rust, WebAssembly | 60.0 | 70% | 124 件中 0 件 |
| 7 | rapid-fuzzy | Rust, native | 67.1 | 90% | 153 件中 0 件 |
| 8 | string-metrics-wasm | Rust, WebAssembly | 70.4 | 90% | 160 件中 0 件 |
| 9 | leven | JavaScript | 88.5 | 70% | 118 件中 0 件 |
| 10 | js-levenshtein | JavaScript | 100 | 70% | 118 件中 7 件 |
| 11 | talisman | JavaScript | 140 | 70% | 136 件中 1 件 |

スコアの差が 10% 未満の次の組は、ほぼ同じ速さです：rapidfuzz-js と levenjs、ukkonen と distance-wasm、rapid-fuzzy と string-metrics-wasm。

<!-- /bench:overall-short:ja -->

[How it is scored](docs/guides/how-the-packages-compare.md#how-it-is-scored), and the rankings for [C++](docs/guides/how-the-packages-compare.md#c), [Rust](docs/guides/how-the-packages-compare.md#rust) and [Python](docs/guides/how-the-packages-compare.md#python).

[採点方法](docs/guides/ja/how-the-packages-compare.md#採点方法)と、[C++](docs/guides/ja/how-the-packages-compare.md#c)、[Rust](docs/guides/ja/how-the-packages-compare.md#rust)、[Python](docs/guides/ja/how-the-packages-compare.md#python) の順位もあります。

How many times faster it found the closest word within 2 edits, in a list of about 20,000 English words on one computer:

約 2 万語の英単語のリストから、2 文字違いまでの範囲でいちばん近い単語を探す速さが、ほかのライブラリの何倍だったかを示します。1 台のパソコンで測った結果です。

<!-- bench:headline -->

The closest of 20,377 English words to a misspelled one, within 2 edits. The time is for one lookup.

| Package | Written in | Time | ludishtein is |
| --- | --- | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | 0.523 µs |  |
| RapidFuzz (all cores) | C++, Python | 3.40 µs | **6.5× faster** |
| symspell-ts | TypeScript | 20.1 µs | **38× faster** |
| node-symspell | JavaScript | 23.1 µs | **44× faster** |
| RapidFuzz (many at once) | C++, Python | 46.5 µs | **88× faster** |
| mnemonist (Pass-Join) | JavaScript | 48.9 µs | **93× faster** |
| mnemonist (SymSpell) | JavaScript | 65.9 µs | **125× faster** |
| spellchecker-wasm | Rust, WebAssembly | 110 µs | **209× faster** |
| RapidFuzz (one at a time) | C++, Python | 186 µs | **355× faster** |
| fastest-levenshtein | TypeScript | 358 µs | **683× faster** |
| levenjs | JavaScript | 363 µs | **694× faster** |
| liblevenshtein | CoffeeScript | 395 µs | **755× faster** |
| rapidfuzz-js | TypeScript | 470 µs | **899× faster** |
| mnemonist (BK-tree) | JavaScript | 487 µs | **932× faster** |
| distance-wasm | Rust, WebAssembly | 520 µs | **995× faster** |
| js-levenshtein | JavaScript | 587 µs | **1,123× faster** |
| leven | JavaScript | 605 µs | **1,156× faster** |
| didyoumean2 | TypeScript | 678 µs | **1,296× faster** |
| ukkonen | JavaScript | 709 µs | **1,356× faster** |
| talisman | JavaScript | 790 µs | **1,510× faster** |
| string-metrics-wasm | Rust, WebAssembly | 1,105 µs | **2,114× faster** |
| rapid-fuzzy | Rust, native | 1,395 µs | **2,668× faster** |

On 23,101 Japanese words in kana, ludishtein is again the fastest, 5.0× faster than RapidFuzz (all cores).

Words: English words: SCOWL (its own licence), from `@johnmorrisdotca/kotoba` 1.15.1; Japanese words in kana: JMdict (CC BY-SA 4.0), from `@johnmorrisdotca/jisho` 2.13.0.

<!-- /bench:headline -->

<!-- bench:headline:ja -->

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

<!-- /bench:headline:ja -->

It is not the fastest at everything:

<!-- bench:not-fastest -->

| Faster package | Written in | Faster in | Widest gap | How much faster |
| --- | --- | --- | --- | ---: |
| RapidFuzz on all 18 cores | C++, Python | 29 of 429 tests | Batch distances: One word against 20,377 | **174×** |
| RapidFuzz on 1 core | C++, Python | 91 of 429 tests | Preparing the list: 1,000 words, within 2 edits | **55×** |
| js-levenshtein | JavaScript | 5 of 429 tests | Are two strings within a limit? 8 characters, a few typos, limit 1 | **1.3×** |
| talisman | JavaScript | 1 of 429 tests | Every measure, on two strings: Hamming, words | **1.1×** |

In 13 more tests, another package was faster by less than 5%. Two runs of the same code can differ by as much.

An index of 100,000 words takes 7.84 MB of memory, and 1.61 MB with rapidfuzz-js.

<!-- /bench:not-fastest -->

すべての処理で最速というわけではありません。

<!-- bench:not-fastest:ja -->

| 速かったライブラリ | 言語 | 速かったテスト | 差が最大のテスト | 何倍速いか |
| --- | --- | --- | --- | ---: |
| RapidFuzz（全 18 コア） | C++, Python | 429 件中 29 件 | たくさんの距離をまとめて：1 語を 20,377 語すべてと比較 | **174 倍** |
| RapidFuzz（1 コア） | C++, Python | 429 件中 91 件 | リストの下準備：1,000 語、2 文字違いまで | **55 倍** |
| js-levenshtein | JavaScript | 429 件中 5 件 | 二つの文字列は、上限以内か：8 文字、少し打ち間違えた文字列、上限 1 | **1.3 倍** |
| talisman | JavaScript | 429 件中 1 件 | 計算方法ごとの速さ：ハミング距離、単語 | **1.1 倍** |

このほか 13 件のテストでもほかのライブラリのほうが速く、その差は 5% 未満でした。同じコードを 2 回測っても、それくらいの差は出ます。

100,000 語の索引が使うメモリーは、このライブラリが 7.84 MB、rapidfuzz-js が 1.61 MB です。

<!-- /bench:not-fastest:ja -->

<!-- bench:score -->

On an Apple M5 Max (macOS 27.0), ludishtein was fastest in 418 of 429 timed tests against the other npm packages, and in 302 of 429 when RapidFuzz's C++ on all 18 cores is included.

<!-- /bench:score -->

[Where other packages are faster](docs/guides/comparison.md#where-other-packages-are-faster) has a row for each benchmark with such a test, and a link to the full list.

<!-- bench:score:ja -->

Apple M5 Max（macOS 27.0）で測った 429 件のテストのうち、ludishtein が最速だったのは、ほかの npm のライブラリとの比較では 418 件、全 18 コアを使う C++ の RapidFuzz も加えると 302 件です。

<!-- /bench:score:ja -->

[ほかのライブラリのほうが速いテスト](docs/guides/ja/comparison.md#ほかのライブラリのほうが速いテスト)には、そのようなテストを含むベンチマークを 1 行ずつ載せています。該当するテストをすべて並べた一覧へのリンクもあります。

<!-- bench:by-size -->

| Task | Size | ludishtein | Fastest other package | ludishtein is |
| --- | --- | ---: | ---: | ---: |
| Closest word, within 2 edits | 100 words | 0.246 µs | RapidFuzz (all cores), 0.070 µs | 3.6× slower |
| Closest word, within 2 edits | 1,000 words | 0.414 µs | RapidFuzz (all cores), 0.232 µs | 1.8× slower |
| Closest word, within 2 edits | 10,000 words | 0.548 µs | RapidFuzz (all cores), 1.77 µs | **3.2× faster** |
| Closest word, within 2 edits | 100,000 words | 1.24 µs | RapidFuzz (all cores), 18.4 µs | **14× faster** |
| Every near-duplicate | 1,000 Japanese names | 0.299 ms | RapidFuzz (all cores), 0.233 ms | 1.3× slower |
| Every near-duplicate | 10,000 Japanese names | 7.49 ms | RapidFuzz (all cores), 11.7 ms | **1.5× faster** |
| Every near-duplicate | 100,000 made-up names | 73.7 ms | RapidFuzz (all cores), 1,080 ms | **14× faster** |
| Two unrelated strings | 4 characters | 15.6 ns | fastest-levenshtein, 16.2 ns | about the same |
| Two unrelated strings | 8 characters | 29.8 ns | fastest-levenshtein, 38.3 ns | **1.2× faster** |
| Two unrelated strings | 16 characters | 50.7 ns | fastest-levenshtein, 74.4 ns | **1.4× faster** |
| Two unrelated strings | 31 characters | 99.5 ns | fastest-levenshtein, 140 ns | **1.4× faster** |
| Two unrelated strings | 64 characters | 0.270 µs | RapidFuzz (many at once), 0.239 µs | 1.2× slower |
| Two unrelated strings | 256 characters | 2.22 µs | RapidFuzz (many at once), 2.16 µs | about the same |
| Two unrelated strings | 1,024 characters | 19.8 µs | RapidFuzz (many at once), 26.2 µs | **1.3× faster** |

<!-- /bench:by-size -->

<!-- bench:by-size:ja -->

| 処理 | 大きさ | ludishtein | ほかで最も速いもの | ludishtein は |
| --- | --- | ---: | ---: | ---: |
| いちばん近い単語（2 文字違いまで） | 100 語 | 0.246 µs | RapidFuzz（全コア）、0.070 µs | 3.6 倍遅い |
| いちばん近い単語（2 文字違いまで） | 1,000 語 | 0.414 µs | RapidFuzz（全コア）、0.232 µs | 1.8 倍遅い |
| いちばん近い単語（2 文字違いまで） | 10,000 語 | 0.548 µs | RapidFuzz（全コア）、1.77 µs | **3.2 倍速い** |
| いちばん近い単語（2 文字違いまで） | 100,000 語 | 1.24 µs | RapidFuzz（全コア）、18.4 µs | **14 倍速い** |
| よく似た組をすべて探す | 日本人の名前 1,000 件 | 0.299 ms | RapidFuzz（全コア）、0.233 ms | 1.3 倍遅い |
| よく似た組をすべて探す | 日本人の名前 10,000 件 | 7.49 ms | RapidFuzz（全コア）、11.7 ms | **1.5 倍速い** |
| よく似た組をすべて探す | 架空の名前 100,000 件 | 73.7 ms | RapidFuzz（全コア）、1,080 ms | **14 倍速い** |
| 共通点のない二つの文字列 | 4 文字 | 15.6 ns | fastest-levenshtein、16.2 ns | ほぼ同じ |
| 共通点のない二つの文字列 | 8 文字 | 29.8 ns | fastest-levenshtein、38.3 ns | **1.2 倍速い** |
| 共通点のない二つの文字列 | 16 文字 | 50.7 ns | fastest-levenshtein、74.4 ns | **1.4 倍速い** |
| 共通点のない二つの文字列 | 31 文字 | 99.5 ns | fastest-levenshtein、140 ns | **1.4 倍速い** |
| 共通点のない二つの文字列 | 64 文字 | 0.270 µs | RapidFuzz（まとめて計算）、0.239 µs | 1.2 倍遅い |
| 共通点のない二つの文字列 | 256 文字 | 2.22 µs | RapidFuzz（まとめて計算）、2.16 µs | ほぼ同じ |
| 共通点のない二つの文字列 | 1,024 文字 | 19.8 µs | RapidFuzz（まとめて計算）、26.2 µs | **1.3 倍速い** |

<!-- /bench:by-size:ja -->

<!-- bench:machine -->

Apple M5 Max with 18 cores, macOS 27.0.1, Node 26.15.1, 25 December 2026. ludishtein 1.2.0, RapidFuzz 4.0.1 on Python 3.15.3, fastest-levenshtein 1.0.16, js-levenshtein 1.1.6, leven 4.1.0, levenjs 0.2.0, ukkonen 2.2.0, talisman 1.1.6, rapidfuzz-js 0.13.0, rapid-fuzzy 2.3.2, @3leaps/string-metrics-wasm 0.3.11, @nlptools/distance-wasm 0.0.8, didyoumean2 7.0.4, symspell-ts 0.0.2, node-symspell 0.1.0, mnemonist 0.40.8, spellchecker-wasm 0.4.0, liblevenshtein 2.0.4, fastest-damerau-levenshtein 2.0.3, damerau-levenshtein 1.0.8, fast-levenshtein 3.0.0, levenshtein-edit-distance 3.0.1.

<!-- /bench:machine -->

<!-- bench:machine:ja -->

Apple M5 Max（18 コア）、macOS 27.0.1、Node 26.15.1、2026 年 12 月 25 日。ludishtein 1.2.0、RapidFuzz 4.0.1（Python 3.15.3）、fastest-levenshtein 1.0.16、js-levenshtein 1.1.6、leven 4.1.0、levenjs 0.2.0、ukkonen 2.2.0、talisman 1.1.6、rapidfuzz-js 0.13.0、rapid-fuzzy 2.3.2、@3leaps/string-metrics-wasm 0.3.11、@nlptools/distance-wasm 0.0.8、didyoumean2 7.0.4、symspell-ts 0.0.2、node-symspell 0.1.0、mnemonist 0.40.8、spellchecker-wasm 0.4.0、liblevenshtein 2.0.4、fastest-damerau-levenshtein 2.0.3、damerau-levenshtein 1.0.8、fast-levenshtein 3.0.0、levenshtein-edit-distance 3.0.1。

<!-- /bench:machine:ja -->

[Benchmarks](docs/guides/comparison.md) has every table, the method, results from [other computers](docs/guides/comparison.md#on-other-computers) and the command to run it yourself. [Performance](docs/guides/performance.md) explains how to get the best speed.

すべての表、測り方、[ほかのパソコンで測った結果](docs/guides/ja/comparison.md#ほかのパソコンで測った結果)、手元で試すコマンドは、[ベンチマーク](docs/guides/ja/comparison.md)にあります。速く使う方法は、[速さとメモリー](docs/guides/ja/performance.md)で説明しています。

### Other packages' benchmarks / ほかのライブラリのベンチマークで

This is [fastest-levenshtein's own benchmark](https://github.com/ka-weihe/fastest-levenshtein#benchmark), unchanged, with this package added.

[fastest-levenshtein が公開しているベンチマーク](https://github.com/ka-weihe/fastest-levenshtein#benchmark)を、内容を変えずに、このライブラリも加えて実行した結果です。

<!-- bench:their-benchmark -->

Times a second through all 500 pairs, by the length of the strings. Higher is better.

| Package | Written in | N=4 | N=8 | N=16 | N=32 | N=64 | N=128 | N=256 | N=512 | N=1,024 | ludishtein is |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **134,436** | **66,587** | **37,316** | **19,109** | **7,078** | **2,794** | **895** | **318** | **101** |  |
| RapidFuzz (many at once) | C++, Python | 39,255 | 31,251 | 22,194 | 14,502 | 8,617 | 2,487 | 923 | 285 | 80 | 1.3× slower to 3.4× faster |
| RapidFuzz (one at a time) | C++, Python | 26,470 | 23,040 | 17,817 | 12,498 | 7,794 | 2,365 | 906 | 282 | 79 | 1.2× slower to 5.0× faster |
| rapid-fuzzy | Rust, native | 22,360 | 12,234 | 13,771 | 8,816 | 5,787 | 1,892 | 688 | 223 | 64 | 1.2× faster to 6.0× faster |
| string-metrics-wasm | Rust, WebAssembly | 29,718 | 13,626 | 13,878 | 8,628 | 4,435 | 1,555 | 569 | 196 | 60 | 1.5× faster to 4.8× faster |
| rapidfuzz-js | TypeScript | 47,893 | 31,067 | 19,015 | 10,330 | 3,305 | 1,088 | 385 | 125 | 36 | 1.8× faster to 2.8× faster |
| fast-levenshtein | JavaScript | 136,138 | 57,537 | 29,008 | 14,683 | 3,817 | 798 | 186 | 49 | 12 | about the same to 8.2× faster |
| fastest-levenshtein | TypeScript | 135,080 | 58,796 | 29,107 | 14,411 | 3,857 | 762 | 189 | 48 | 12 | about the same to 8.2× faster |
| levenjs | JavaScript | 104,767 | 57,374 | 24,793 | 12,525 | 3,267 | 750 | 178 | 46 | 12 | 1.1× faster to 8.5× faster |
| distance-wasm | Rust, WebAssembly | 54,730 | 35,767 | 21,530 | 12,618 | 3,273 | 757 | 182 | 47 | 12 | 1.5× faster to 8.4× faster |
| js-levenshtein | JavaScript | 74,538 | 32,634 | 10,294 | 3,032 | 672 | 160 | 41 | 10 | 3 | 1.8× faster to 38× faster |
| talisman | JavaScript | 65,015 | 22,726 | 7,265 | 1,567 | 374 | 95 | 24 | 6 | 2 | 2.0× faster to 65× faster |
| levenshtein-edit-distance | JavaScript | 83,306 | 24,022 | 6,728 | 1,262 | 301 | 77 | 19 | 5 | 1 | 1.6× faster to 83× faster |
| leven | JavaScript | 31,870 | 15,624 | 5,557 | 1,241 | 299 | 76 | 19 | 5 | 1 | 4.2× faster to 83× faster |
| ukkonen | JavaScript | 19,902 | 9,211 | 3,176 | 1,004 | 283 | 75 | 19 | 5 | 1 | 6.7× faster to 81× faster |

RapidFuzz is C++, called through Python: that is part of its time.

The benchmark published by [fastest-levenshtein](https://github.com/ka-weihe/fastest-levenshtein). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 500 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

fast-levenshtein 3 calls fastest-levenshtein inside.

<!-- /bench:their-benchmark -->

<!-- bench:their-benchmark:ja -->

500 組すべてを 1 秒に何回処理できるかを、文字列の長さごとに示します。大きいほど速いです。

| ライブラリ | 言語 | N=4 | N=8 | N=16 | N=32 | N=64 | N=128 | N=256 | N=512 | N=1,024 | ludishtein は |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **134,436** | **66,587** | **37,316** | **19,109** | **7,078** | **2,794** | **895** | **318** | **101** |  |
| RapidFuzz（まとめて計算） | C++, Python | 39,255 | 31,251 | 22,194 | 14,502 | 8,617 | 2,487 | 923 | 285 | 80 | 1.3 倍遅い〜3.4 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 26,470 | 23,040 | 17,817 | 12,498 | 7,794 | 2,365 | 906 | 282 | 79 | 1.2 倍遅い〜5.0 倍速い |
| rapid-fuzzy | Rust, native | 22,360 | 12,234 | 13,771 | 8,816 | 5,787 | 1,892 | 688 | 223 | 64 | 1.2 倍速い〜6.0 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 29,718 | 13,626 | 13,878 | 8,628 | 4,435 | 1,555 | 569 | 196 | 60 | 1.5 倍速い〜4.8 倍速い |
| rapidfuzz-js | TypeScript | 47,893 | 31,067 | 19,015 | 10,330 | 3,305 | 1,088 | 385 | 125 | 36 | 1.8 倍速い〜2.8 倍速い |
| fast-levenshtein | JavaScript | 136,138 | 57,537 | 29,008 | 14,683 | 3,817 | 798 | 186 | 49 | 12 | ほぼ同じ〜8.2 倍速い |
| fastest-levenshtein | TypeScript | 135,080 | 58,796 | 29,107 | 14,411 | 3,857 | 762 | 189 | 48 | 12 | ほぼ同じ〜8.2 倍速い |
| levenjs | JavaScript | 104,767 | 57,374 | 24,793 | 12,525 | 3,267 | 750 | 178 | 46 | 12 | 1.1 倍速い〜8.5 倍速い |
| distance-wasm | Rust, WebAssembly | 54,730 | 35,767 | 21,530 | 12,618 | 3,273 | 757 | 182 | 47 | 12 | 1.5 倍速い〜8.4 倍速い |
| js-levenshtein | JavaScript | 74,538 | 32,634 | 10,294 | 3,032 | 672 | 160 | 41 | 10 | 3 | 1.8 倍速い〜38 倍速い |
| talisman | JavaScript | 65,015 | 22,726 | 7,265 | 1,567 | 374 | 95 | 24 | 6 | 2 | 2.0 倍速い〜65 倍速い |
| levenshtein-edit-distance | JavaScript | 83,306 | 24,022 | 6,728 | 1,262 | 301 | 77 | 19 | 5 | 1 | 1.6 倍速い〜83 倍速い |
| leven | JavaScript | 31,870 | 15,624 | 5,557 | 1,241 | 299 | 76 | 19 | 5 | 1 | 4.2 倍速い〜83 倍速い |
| ukkonen | JavaScript | 19,902 | 9,211 | 3,176 | 1,004 | 283 | 75 | 19 | 5 | 1 | 6.7 倍速い〜81 倍速い |

RapidFuzz は Python から呼ぶ C++ で、その呼び出しも時間に含まれます。

[fastest-levenshtein](https://github.com/ka-weihe/fastest-levenshtein) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。

テストで使う文字列は 500 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

fast-levenshtein 3 は、中で fastest-levenshtein を呼んでいます。

<!-- /bench:their-benchmark:ja -->

[More benchmarks from other packages](docs/guides/their-benchmarks.md) / [ほかのライブラリのベンチマーク](docs/guides/ja/their-benchmarks.md)

## How it works / しくみ

1. `matcher` splits every word into short pieces, and builds an index of which words contain which piece.
2. A word with a few typos still has at least one piece intact, so a lookup compares only the words that share a piece with the query.
3. Each comparison handles many characters at once, as the bits of a number.
4. It stops as soon as a word is certain to be outside the limit.
5. If the index finds no match and the limit goes further than the index does, every word of a possible length is compared. The result is always exact.

One mistake can break only one of the two halves of `commit`:

| Typed | `com` | `mit` |
| --- | :---: | :---: |
| `commt` | **whole** | broken |
| `commix` | **whole** | broken |
| `xommit` | broken | **whole** |
| `comit` | **whole** | **whole** |

<!-- -->

1. `matcher` は、リストの単語をいくつかの断片に分け、どの断片がどの単語にあるかを索引に記録します。
2. 打ち間違いが少なければ、断片のどれか一つは元のまま残ります。そこで、入力と同じ断片を持つ単語だけを比べます。
3. 比べるときは、数値のビットを使って、何文字もまとめて処理します。
4. 上限を超えるとわかった単語は、途中で計算をやめます。
5. 索引で見つからず、索引が対応する範囲より上限が大きいときは、長さの合う単語をすべて比べます。結果はいつも正確です。

`commit` を半分に分けると、1 文字まちがえても、少なくとも片方はそのまま残ります。

| 入力 | `com` | `mit` |
| --- | :---: | :---: |
| `commt` | **残る** | 残らない |
| `commix` | **残る** | 残らない |
| `xommit` | 残らない | **残る** |
| `comit` | **残る** | **残る** |

[How it works](docs/guides/how-it-works.md) has the details and the papers. A matcher keeps a copy of your list and its index in memory: see [Performance](docs/guides/performance.md#memory) for how much. The package contains no dictionary and sends nothing over the network.

くわしい説明と論文は、[しくみ](docs/guides/ja/how-it-works.md)にあります。`matcher` は、リストのコピーと索引をメモリーに持ちます。その量は、[速さとメモリー](docs/guides/ja/performance.md#メモリー)にあります。辞書は入っていません。データをネットワークに送ることもありません。

### The name / 名前

"Ludicrous" plus "Levenshtein": edit distance at ludicrous speed. It also looks like a typo for Levenshtein, which is the kind of mistake this package corrects:

名前は、英語の ludicrous（とんでもない）と Levenshtein（レーベンシュタイン）を合わせたものです。「とんでもない速さのレーベンシュタイン」という冗談です。Levenshtein のつづり間違いにも見えます。このライブラリが直すのは、ちょうどそのような間違いです。

```ts
import { closest } from "@johnmorrisdotca/ludishtein";

console.log(closest("Ludishtein", ["Einstein", "Levenshtein", "Rubinstein"])?.word);
// Levenshtein
```

## Documentation / ドキュメント

| You want to / したいこと | Use / 使うもの | Guide / ガイド |
|---|---|---|
| Look up many words in the same list<br>同じリストを何度も調べる | `matcher` | [Getting started](docs/guides/getting-started.md)<br>[はじめに](docs/guides/ja/getting-started.md) |
| Look up a single word<br>一度だけ調べる | `closest` | [Command-line suggestions](docs/guides/command-line-suggestions.md)<br>[コマンドラインの「もしかして」](docs/guides/ja/command-line-suggestions.md) |
| Show no suggestion when there is no close match<br>近い単語がなければ何も出さない | a limit / 上限 | [Choosing a limit](docs/guides/choosing-a-limit.md)<br>[上限の決め方](docs/guides/ja/choosing-a-limit.md) |
| Ignore case, accents, swapped letters or word order<br>大文字と小文字、アクセント、文字の入れ替え、語順を気にしない | `swaps`, `fold`, `sortWords` | [Case, accents and swapped letters](docs/guides/forgiving-matching.md)<br>[大文字と小文字、アクセント、文字の入れ替え](docs/guides/ja/forgiving-matching.md) |
| Search titles, products or addresses<br>題名、商品名、住所を探す | `ranker` | [Scores and ranking](docs/guides/scores-and-ranking.md)<br>[スコアと順位](docs/guides/ja/scores-and-ranking.md) |
| Find duplicates<br>重複を見つける | `nearDuplicates` | [Finding duplicates](docs/guides/finding-duplicates.md)<br>[重複チェック](docs/guides/ja/finding-duplicates.md) |
| Compare two strings<br>二つの文字列を比べる | `distance`, `similarity`, `jaroWinkler`, `ratio` … | [Choosing a measure](docs/guides/choosing-a-measure.md)<br>[計算方法の選び方](docs/guides/ja/choosing-a-measure.md) |
| Show what changed between two strings<br>どこが違うかを示す | `editBlocks`, `editOperations` | [Showing differences](docs/guides/showing-differences.md)<br>[違いを表示する](docs/guides/ja/showing-differences.md) |
| Only `distance` and `closest`, in under 2 kB<br>2 kB 未満で `distance` と `closest` だけを使う | the `/small` import<br>`/small` の関数 | [API](docs/guides/api.md#the-small-import)<br>[API](docs/guides/ja/api.md#小さいサイズの-import) |
| Align strings, count shared characters, match names by sound<br>文字列を並べて比べる、共通する文字を数える、発音の近い名前を探す | the `/extra` import<br>`/extra` の関数 | [Extra measures](docs/guides/extra-measures.md)<br>[追加の計算方法](docs/guides/ja/extra-measures.md) |

| English | 日本語 |
|---|---|
| [Overview](docs/guides/overview.md) · [Installation](docs/guides/installation.md) · [Platforms](docs/guides/platforms.md) · [Languages](docs/guides/languages.md) | [概要](docs/guides/ja/overview.md) · [インストール](docs/guides/ja/installation.md) · [動作環境](docs/guides/ja/platforms.md) · [対応言語](docs/guides/ja/languages.md) |
| [In a web page](docs/guides/in-a-web-page.md) · [Japanese words](docs/guides/japanese-words.md) · [Migrating from another package](docs/guides/coming-from-another-package.md) · [API quick reference](docs/guides/api.md) | [ウェブページで使う](docs/guides/ja/in-a-web-page.md) · [日本語の単語を探す](docs/guides/ja/japanese-words.md) · [ほかのライブラリからの移行](docs/guides/ja/coming-from-another-package.md) · [API 早見表](docs/guides/ja/api.md) |
| [How it works](docs/guides/how-it-works.md) · [Benchmarks](docs/guides/comparison.md) · [Other packages' benchmarks](docs/guides/their-benchmarks.md) · [Performance](docs/guides/performance.md) · [Complexity and memory use](docs/guides/time-and-memory.md) | [しくみ](docs/guides/ja/how-it-works.md) · [ベンチマーク](docs/guides/ja/comparison.md) · [ほかのライブラリのベンチマーク](docs/guides/ja/their-benchmarks.md) · [速さとメモリー](docs/guides/ja/performance.md) · [計算量とメモリー使用量](docs/guides/ja/time-and-memory.md) |
| [FAQ](docs/guides/questions.md) · [Troubleshooting](docs/guides/troubleshooting.md) · [Notes and limitations](docs/guides/notes-and-limits.md) · [Upgrading](docs/guides/upgrading.md) · [References and credits](docs/guides/references.md) · [Licence](docs/guides/licence.md) | [よくある質問](docs/guides/ja/questions.md) · [困ったときは](docs/guides/ja/troubleshooting.md) · [注意点と制限](docs/guides/ja/notes-and-limits.md) · [アップグレード](docs/guides/ja/upgrading.md) · [参考文献と謝辞](docs/guides/ja/references.md) · [ライセンス](docs/guides/ja/licence.md) |

If edit distance is new to you, start with [Learn 1: Edit distance](docs/guides/learn-edit-distance.md). It is the first of eleven short lessons with figures and small programs, from the basic idea to a proof.

編集距離を基礎から知りたい方には、[Learn 1：編集距離](docs/guides/ja/learn-edit-distance.md) があります。基本の考え方から証明までを、図と短いプログラムで説明する 11 ページです。

## Contributing / 開発への参加

Every function is tested against a simple reference implementation that shares no code with it. [Contributing](CONTRIBUTING.md) has the commands. To cite the package, use [CITATION.cff](CITATION.cff) or "Cite this repository" on GitHub.

すべての関数を、コードを共有していない単純な参照実装と照らし合わせてテストしています。テストの実行方法と参加のしかたは [CONTRIBUTING.md](CONTRIBUTING.md)（英語）にあります。引用するときは、[CITATION.cff](CITATION.cff) か、GitHub の "Cite this repository" を使ってください。

### Credits / 謝辞

The algorithms are by Gene Myers, Heikki Hyyrö, and Guoliang Li and his co-authors. The scores follow [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz) by Max Bachmann. Thanks also to the authors of [rapidfuzz-js](https://github.com/sarunast/rapidfuzz-js), [fastest-levenshtein](https://github.com/ka-weihe/fastest-levenshtein), [js-levenshtein](https://github.com/gustf/js-levenshtein), [leven](https://github.com/sindresorhus/leven), [didyoumean2](https://github.com/foray1010/didyoumean2), [Talisman](https://github.com/Yomguithereal/talisman), [Mnemonist](https://github.com/Yomguithereal/mnemonist), [string-metrics-wasm](https://github.com/3leaps/string-metrics-wasm) and [distance-wasm](https://github.com/DemoMacro/nlptools), who showed how fast this kind of code can be.

アルゴリズムは、Gene Myers、Heikki Hyyrö、Guoliang Li らの論文によるものです。スコアの計算は、Max Bachmann の [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz) に合わせています。[rapidfuzz-js](https://github.com/sarunast/rapidfuzz-js)、[fastest-levenshtein](https://github.com/ka-weihe/fastest-levenshtein)、[js-levenshtein](https://github.com/gustf/js-levenshtein)、[leven](https://github.com/sindresorhus/leven)、[didyoumean2](https://github.com/foray1010/didyoumean2)、[Talisman](https://github.com/Yomguithereal/talisman)、[Mnemonist](https://github.com/Yomguithereal/mnemonist)、[string-metrics-wasm](https://github.com/3leaps/string-metrics-wasm)、[distance-wasm](https://github.com/DemoMacro/nlptools) の作者のみなさんにも感謝します。この種のコードをどれだけ速くできるかを示してくれました。

## The family / ファミリー

<!-- family:start (made by kazoku-family-readme from @johnmorrisdotca/kazoku-ui/family-template; change that, not this) -->
Ludishtein is one of a family of small packages, all made for the same site. [See them all](https://johnmorrisdotca.github.io/).
Each is at [github.com/johnmorrisdotca](https://github.com/johnmorrisdotca) or [github.com/spxis](https://github.com/spxis). Each is MIT unless it says otherwise.

Ludishtein は、同じサイトのために作られた小さなパッケージのファミリーの一つです。すべてのパッケージは[一覧ページ](https://johnmorrisdotca.github.io/)で見られます。どのパッケージも上の2つのアカウントのどちらかにあります。特に書かれていなければ、ライセンスは MIT です。

**Text tools / テキストツール**

- [Address Plus](https://github.com/johnmorrisdotca/address-plus) (アドレスプラス), [demo](https://johnmorrisdotca.github.io/address-plus/): address parsing and formatting.
  住所の解析と整形。
- [Dokokana](https://github.com/johnmorrisdotca/dokokana) (どこかな), [demo](https://johnmorrisdotca.github.io/dokokana/): Japanese name search.
  日本人の名前の検索。
- [Hikidashi](https://github.com/johnmorrisdotca/hikidashi) (引き出し), [demo](https://johnmorrisdotca.github.io/hikidashi/): tools for Japanese text.
  日本語の文章に使える小さなツール。
- [Kirimoji](https://github.com/johnmorrisdotca/kirimoji) (切り文字), [demo](https://johnmorrisdotca.github.io/kirimoji/): a Japanese word splitter, with readings.
  日本語の文章の分かち書きと読み。
- [Korasiku](https://github.com/johnmorrisdotca/korasiku) (コラシック), [demo](https://johnmorrisdotca.github.io/korasiku/): many terms found in a text at once.
  文章の中の多くの語をまとめて検索。
- [Ludishtein](https://github.com/johnmorrisdotca/ludishtein) (ルーディシュタイン), [demo](https://johnmorrisdotca.github.io/ludishtein/): the closest word in a list.
  いちばん近い単語の検索。

**Games / ゲーム**

- [Domino](https://github.com/johnmorrisdotca/domino) (ドミノ), [demo](https://johnmorrisdotca.github.io/domino/): dominoes and Mexican Train.
  ドミノとメキシカントレイン。
- [Gunjin](https://github.com/johnmorrisdotca/gunjin) (軍人), [demo](https://johnmorrisdotca.github.io/gunjin/): hidden-rank strategy games.
  駒の階級を隠して遊ぶ戦略ゲーム。
- [Hitotsu](https://github.com/johnmorrisdotca/hitotsu) (一つ), [demo](https://johnmorrisdotca.github.io/hitotsu/): a coloured-card shedding game.
  色つきのカードを出し切るゲーム。
- [Houseki](https://github.com/johnmorrisdotca/houseki) (宝石), [demo](https://johnmorrisdotca.github.io/houseki/): gem matching puzzles.
  宝石をそろえるパズル。
- [Jarajara](https://github.com/johnmorrisdotca/jarajara) (ジャラジャラ), [demo](https://johnmorrisdotca.github.io/jarajara/): mahjong tiles as SVG.
  SVG の麻雀牌。
- [Jirai](https://github.com/johnmorrisdotca/jirai) (地雷), [demo](https://johnmorrisdotca.github.io/jirai/): minesweeper with no guessing.
  当てずっぽうに頼らず解けるマインスイーパー。
- [Karakuri](https://github.com/johnmorrisdotca/karakuri) (からくり), [demo](https://johnmorrisdotca.github.io/karakuri/): eight hyper-casual puzzles.
  手軽に遊べる8種類のパズル。
- [Kazu](https://github.com/johnmorrisdotca/kazu) (数), [demo](https://johnmorrisdotca.github.io/kazu/): Sudoku and other number puzzles.
  ナンプレなどの数字パズル。
- [Korokoro](https://github.com/johnmorrisdotca/korokoro) (コロコロ), [demo](https://johnmorrisdotca.github.io/korokoro/): dice and their odds.
  ダイスと出目の確率。
- [Kumimoji](https://github.com/johnmorrisdotca/kumimoji) (組み文字), [demo](https://johnmorrisdotca.github.io/kumimoji/): a fast crossword tile game.
  文字タイルをクロスワードのように並べて速さを競うゲーム。
- [Kyuubu](https://github.com/johnmorrisdotca/kyuubu) (キューブ), [demo](https://johnmorrisdotca.github.io/kyuubu/): a cube puzzle, 2×2 to 7×7.
  回して遊ぶキューブパズル（2×2〜7×7）。
- [Meikyuu](https://github.com/johnmorrisdotca/meikyuu) (迷宮), [demo](https://johnmorrisdotca.github.io/meikyuu/): mazes on grids of many shapes.
  さまざまな形のマスで作る迷路。
- [Narabe](https://github.com/johnmorrisdotca/narabe) (並べ), [demo](https://johnmorrisdotca.github.io/narabe/): abstract board games on one engine.
  一つのエンジンで動くアブストラクトゲーム。
- [Sugoroku](https://github.com/johnmorrisdotca/sugoroku) (双六), [demo](https://johnmorrisdotca.github.io/sugoroku/): backgammon and its variants.
  バックギャモンとその派生ルール。
- [Suido](https://github.com/johnmorrisdotca/suido) (水道), [demo](https://johnmorrisdotca.github.io/suido/): a pipe puzzle.
  パイプをつなぐパズル。
- [Tenka](https://github.com/johnmorrisdotca/tenka) (天下), [demo](https://johnmorrisdotca.github.io/tenka/): a conquest game on a real map.
  実際の地図で遊ぶ征服ゲーム。
- [Tobiishi](https://github.com/johnmorrisdotca/tobiishi) (飛び石), [demo](https://johnmorrisdotca.github.io/tobiishi/): peg solitaire.
  ペグ・ソリティア。
- [Toranpu](https://github.com/johnmorrisdotca/toranpu) (トランプ), [demo](https://johnmorrisdotca.github.io/toranpu/): playing cards and solitaire.
  トランプとソリティア。
- [Tsunagi](https://github.com/johnmorrisdotca/tsunagi) (繋ぎ), [demo](https://johnmorrisdotca.github.io/tsunagi/): a connect-the-pairs puzzle.
  線をつなぐ論理パズル。

**Drawings / 図とイラスト**

- [Chizu](https://github.com/johnmorrisdotca/chizu) (地図), [demo](https://johnmorrisdotca.github.io/chizu/): maps of the world and its regions.
  世界と各地域の地図。
- [Dougu Sports](https://github.com/johnmorrisdotca/dougu-sports) (道具), [demo](https://johnmorrisdotca.github.io/dougu-sports/): sports emblems and gear as SVG.
  SVG のスポーツのエンブレムと用具。
- [Fuda Cards](https://github.com/johnmorrisdotca/fuda-cards) (札), [demo](https://johnmorrisdotca.github.io/fuda-cards/): frames for collectible cards.
  コレクション用のカード枠。
- [Hako Devices](https://github.com/johnmorrisdotca/hako-devices) (箱), [demo](https://johnmorrisdotca.github.io/hako-devices/): computer, phone and console drawings.
  コンピューター、携帯電話、ゲーム機の図。
- [Hata](https://github.com/johnmorrisdotca/hata) (旗), [demo](https://johnmorrisdotca.github.io/hata/): flags as SVG.
  SVG の旗。
- [Kamon Crests](https://github.com/johnmorrisdotca/kamon-crests) (家紋), [demo](https://johnmorrisdotca.github.io/kamon-crests/): Japanese family crests as SVG.
  日本の家紋を SVG で。
- [Koyomi Calendars](https://github.com/johnmorrisdotca/koyomi-calendars) (暦), [demo](https://johnmorrisdotca.github.io/koyomi-calendars/): calendar icons and calendars as SVG.
  SVG のカレンダーアイコンと月間カレンダー。
- [Kyogijo Stadiums](https://github.com/johnmorrisdotca/kyogijo-stadiums) (競技場), [demo](https://johnmorrisdotca.github.io/kyogijo-stadiums/): sports venues drawn to scale.
  縮尺どおりに描いた競技場。
- [Senshu Jerseys](https://github.com/johnmorrisdotca/senshu-jerseys) (選手), [demo](https://johnmorrisdotca.github.io/senshu-jerseys/): sports jerseys and kits as SVG.
  SVG のスポーツ用ジャージとユニフォーム。
- [Taisen Brackets](https://github.com/johnmorrisdotca/taisen-brackets) (対戦), [demo](https://johnmorrisdotca.github.io/taisen-brackets/): tournament brackets as SVG.
  SVG のトーナメント表。

**Look-ups / 辞典・データ**

- [Bushu](https://github.com/johnmorrisdotca/bushu) (部首), [demo](https://johnmorrisdotca.github.io/bushu/): find a kanji by its parts.
  漢字を部品から探す。
- [Darekana](https://github.com/johnmorrisdotca/darekana) (誰かな), [demo](https://johnmorrisdotca.github.io/darekana/): Japanese family names looked up.
  日本の名字を調べる。
- [Jisho](https://github.com/johnmorrisdotca/jisho) (辞書), [demo](https://johnmorrisdotca.github.io/jisho/): Japanese words and kanji.
  日本語の単語と漢字。
- [Kinshu](https://github.com/johnmorrisdotca/kinshu) (金種), [demo](https://johnmorrisdotca.github.io/kinshu/): currencies, cash and exchange rates.
  通貨、現金、為替レート。
- [Kotoba](https://github.com/johnmorrisdotca/kotoba) (言葉), [demo](https://johnmorrisdotca.github.io/kotoba/): word lists and word-game rules.
  単語リストとことば遊びのルール。
- [Kuni](https://github.com/johnmorrisdotca/kuni) (国), [demo](https://johnmorrisdotca.github.io/kuni/): countries and their regions.
  世界の国と行政区画。
- [Meigen Sports](https://github.com/johnmorrisdotca/meigen-sports) (名言), [demo](https://johnmorrisdotca.github.io/meigen-sports/): sports quotations and history.
  スポーツの名言と歴史。
- [Nanori](https://github.com/johnmorrisdotca/nanori) (名乗り), [demo](https://johnmorrisdotca.github.io/nanori/): Japanese names for test data.
  テストデータ用の日本人の名前。

**Developer tools / 開発ツール**

- [REST in Pieces](https://github.com/spxis/rest-in-pieces) (レスト・イン・ピーシーズ), [demo](https://spxis.github.io/rest-in-pieces/): seeded test data and REST APIs.
  シード値で再現できるテストデータと REST API。
- [SumiLabu Client](https://github.com/johnmorrisdotca/sumilabu-client) (スミラブ・クライアント), [demo](https://johnmorrisdotca.github.io/sumilabu-client/): a ticket and telemetry client.
  チケットとテレメトリーのクライアント。
- [Tane](https://github.com/johnmorrisdotca/tane) (種), [demo](https://johnmorrisdotca.github.io/tane/): seeded random numbers.
  シード値で再現できる乱数。

**Fonts / フォント**

- [Asanova](https://github.com/johnmorrisdotca/asanova) (アサノヴァ), [demo](https://johnmorrisdotca.github.io/asanova/): a single-case Latin and kana display font.
  欧文大文字とかなの見出し用書体。
- [Dotastra](https://github.com/johnmorrisdotca/dotastra) (ドタストラ), [demo](https://johnmorrisdotca.github.io/dotastra/): an alphabet of bars and dots.
  棒と点だけのアルファベットのフォント。
- [Kamon Font](https://github.com/johnmorrisdotca/kamon-font) (家紋フォント), [demo](https://johnmorrisdotca.github.io/kamon-font/): Japanese family crests as a font. Not on npm yet.
  日本の家紋を収録したフォント。npm ではまだ公開していません。
- [Microma JP](https://github.com/johnmorrisdotca/michroma-jp) (ミクロマ), [demo](https://johnmorrisdotca.github.io/michroma-jp/): a wide Latin and kana display font.
  横長の欧文・かなの見出し用書体。
- [Moji Editor](https://github.com/johnmorrisdotca/moji-editor) (文字エディター), [demo](https://johnmorrisdotca.github.io/moji-editor/): an open-source glyph editor.
  フォントの字形を描くオープンソースのエディター。

**Space Program X**

- [Chikyu Earth](https://github.com/johnmorrisdotca/chikyu-earth) (地球), [demo](https://johnmorrisdotca.github.io/chikyu-earth/): a line-drawn globe.
  線画の地球儀。
- [Hoshi Stars](https://github.com/johnmorrisdotca/hoshi-stars) (星), [demo](https://johnmorrisdotca.github.io/hoshi-stars/): stars, constellations and sky maps.
  恒星、星座、星図。
- [Uchusen Rockets](https://github.com/johnmorrisdotca/uchusen-rockets) (宇宙船), [demo](https://johnmorrisdotca.github.io/uchusen-rockets/): rocket drawings and 3D views.
  ロケットの図と3D表示。
- [Wakusei Planets](https://github.com/johnmorrisdotca/wakusei-planets) (惑星), [demo](https://johnmorrisdotca.github.io/wakusei-planets/): the Sun, planets and moons.
  太陽、惑星、衛星。


**This package is Ludishtein.** All the demos share one header and footer and link to each other.

**このパッケージは Ludishtein です。** デモはすべて同じヘッダーとフッターを使っていて、どのデモからもほかのデモに移れます。
<!-- family:end -->

## Licence / ライセンス

[MIT](LICENSE) © John Morris
