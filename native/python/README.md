# Ludishtein Match for Python / Python 版 Ludishtein Match

Ludishtein Match (LDM) is a fuzzy string matching library for Python that finds the closest word in a list, with versions for JavaScript, TypeScript, C++ and Rust.

Ludishtein Match（LDM）は、入力にいちばん近い単語をリストの中から探す、Python 用のあいまい検索ライブラリです。JavaScript、TypeScript、C++、Rust 版もあります。

## Key features / 主な機能

- **Search and compare.** Finds the closest words, the best matches by score and near-duplicates in a list, and compares two strings by Levenshtein, Damerau-Levenshtein, Jaro-Winkler, the RapidFuzz ratios and [other measures](#distances-and-scores--距離とスコア).
- **Fast.** Written in C++, with an index that lets a search skip most of the list. See the [benchmarks](#benchmarks--ベンチマーク), which include the tests where other packages are faster.
- **No dependencies.** NumPy can use the score tables without a copy, but is not needed.
- **Same results in every language.** The C++ code under it is tested against the results of the TypeScript version.
- **Unicode.** Works with text in any script, and counts characters as `len` does.

<!-- -->

- **検索と比較。** リストの中から、いちばん近い単語、スコアがいちばん高いもの、二重に登録されていそうな項目を見つけます。二つの文字列を、レーベンシュタイン距離、ダメラウ・レーベンシュタイン距離、ジャロ・ウィンクラー、RapidFuzz と同じスコアなど、[いろいろな計算方法](#distances-and-scores--距離とスコア)で比べることもできます。
- **速い。** C++ で書かれていて、索引を使ってリストの大部分を省きます。[ベンチマーク](#benchmarks--ベンチマーク)には、ほかのライブラリのほうが速いテストも載せています。
- **依存パッケージなし。** スコアの表は NumPy でもコピーせずに使えますが、NumPy がなくても動きます。
- **どの版でも同じ結果。** もとになっている C++ のコードは、TypeScript 版の結果と一致するかをテストしています。
- **Unicode に対応。** どの言語の文字でも使えます。文字は、`len` と同じように数えます。

## Installation / インストール

```sh
pip install ludishtein-match
```

It needs Python 3.10 or later. There are prebuilt wheels for Linux and macOS on x86-64 and arm64, and for Windows on x86-64. On any other system, pip builds the package from source, which needs a C++20 compiler, and on Linux the Python headers as well (`python3-dev` on Debian and Ubuntu). On 32-bit x86, set `CFLAGS="-msse2 -mfpmath=sse"`, or the last digits of the scores can differ from the other versions.

Python 3.10 以降が必要です。ビルド済みのパッケージ（wheel）は、Linux と macOS の x86-64 と arm64、Windows の x86-64 に用意しています。そのほかの環境では pip がソースからビルドするので、C++20 のコンパイラーが必要です。Linux では、Python のヘッダーファイルも必要です（Debian と Ubuntu では `python3-dev`）。32 ビットの x86 では、`CFLAGS="-msse2 -mfpmath=sse"` を指定してください。指定しないと、スコアの最後の桁がほかの版と違うことがあります。

## Other languages / ほかの言語

ludishtein-match is also available for these languages. [Languages](https://johnmorrisdotca.github.io/ludishtein-match/docs/guides/languages.html) compares what each version can do.

ほかの言語でも使えます。それぞれの版でできることは、[対応言語](https://johnmorrisdotca.github.io/ludishtein-match/docs/ja/guides/languages.html)のページにまとめています。

| Language / 言語 | Install / 入手方法 | Page / ページ |
|---|---|---|
| JavaScript, TypeScript | `npm install @johnmorrisdotca/ludishtein-match` | [npm](https://www.npmjs.com/package/@johnmorrisdotca/ludishtein-match) |
| Rust 1.77+ | `cargo add ludishtein-match` | [crates.io](https://crates.io/crates/ludishtein-match) |
| C++20 | Header files / ヘッダーファイル | [GitHub](https://github.com/johnmorrisdotca/ludishtein-match/tree/main/native) |

## Usage / 使い方

```python
>>> import ludishtein_match as ldm

>>> # Index a list once, then look up as many words as you like
>>> did_you_mean = ldm.Matcher(["add", "commit", "comment", "push", "pull"])
>>> did_you_mean.closest("comit")
Match(word='commit', index=1, distance=1)

>>> # With a limit of 2 edits: None when there is no close match
>>> did_you_mean.closest("xyzzy", 2) is None
True

>>> # The 2 closest words within 2 edits
>>> [match.word for match in did_you_mean.search("commt", 2, 2)]
['commit', 'comment']

>>> # Count a swap of two adjacent characters as one edit
>>> ldm.Matcher(["pull", "push"], swaps=True).closest("psuh", 1)
Match(word='push', index=1, distance=1)

>>> # Ignore case and accents
>>> ldm.Matcher(["Montréal", "Québec", "Toronto"], normalize=ldm.fold).closest("QUEBEC")
Match(word='Québec', index=1, distance=0)

>>> # Phrases: the best score from 0 to 100
>>> teams = ldm.Ranker(["Montreal Canadiens", "Toronto Maple Leafs", "Vancouver Canucks"])
>>> teams.best("maple leafs toronto").word
'Toronto Maple Leafs'

>>> # Near-duplicates within 1 edit, as pairs of indexes
>>> ldm.near_duplicates(["Jon Smith", "Ann Lee", "John Smith"], 1)
[Pair(first=0, second=2, distance=1)]

>>> # The edit distance between two strings
>>> ldm.distance("kitten", "sitting")
3

```

When two words are equally close, the first in the list is returned, so put the most common words first.

同じ近さの単語が二つあるときは、リストで先にあるほうを返します。そのため、よく使う単語を先に置いてください。

| You have / 手元にあるもの | Use / 使うもの |
|---|---|
| A list and many lookups<br>何度も調べるリスト | `Matcher` |
| A list and one lookup<br>一度だけ調べるリスト | `closest` |
| Titles, products or names to rank by a score<br>スコアで順位をつけたい題名、商品名、名前 | `Ranker` |
| A list that may contain duplicates<br>同じものが重複して入っているかもしれないリスト | `near_duplicates` |
| Two strings<br>文字列が二つ | `distance`, `ratio` and the others below<br>`distance`、`ratio` など（下の表） |
| Two strings, and what changed between them<br>二つの文字列と、その違い | `edit_operations`, `edit_blocks` |
| Two long lists of strings<br>文字列の長いリストが二つ | `score_pairs`, `score_table` |

### Many lookups in one call / 一度にたくさん検索する

`closest_many` and `best_many` take a list of queries. `threads=None` uses all cores.

`closest_many` と `best_many` には、入力をリストにして渡します。`threads=None` にすると、すべてのコアを使います。

```python
>>> [match and match.word for match in did_you_mean.closest_many(["ad", "psh", "zzzzzz"], 2, threads=None)]
['add', 'push', None]

```

In most lists, the index saves more time than extra cores do.

たいていのリストでは、コアを増やすより、索引を使うほうが時間を節約できます。

<!-- bench:one-core -->

| List | ludishtein-match, 1 core | RapidFuzz, 1 core | RapidFuzz, 18 cores | ludishtein-match on 1 core, against RapidFuzz on 18 |
| --- | ---: | ---: | ---: | ---: |
| 1,000 made-up words | 0.261 µs | 2.46 µs | 0.198 µs | 1.4× slower |
| 10,000 made-up words | 0.336 µs | 25.6 µs | 1.70 µs | **5.0× faster** |
| 10,000 order numbers | 0.661 µs | 71.7 µs | 4.80 µs | **7.2× faster** |
| 20,377 English words | 0.259 µs | 48.5 µs | 3.28 µs | **12× faster** |
| 46,059 Japanese words | 0.466 µs | 109 µs | 7.07 µs | **15× faster** |
| 100,000 made-up words | 0.504 µs | 286 µs | 18.6 µs | **36× faster** |
| 527,291 words from SCOWL | 0.520 µs | 1,572 µs | 102 µs | **196× faster** |

<!-- /bench:one-core -->

<!-- bench:one-core:ja -->

| リスト | ludishtein-match、1 コア | RapidFuzz、1 コア | RapidFuzz、18 コア | 1 コアの ludishtein-match は、18 コアの RapidFuzz より |
| --- | ---: | ---: | ---: | ---: |
| 架空の単語 1,000 語 | 0.261 µs | 2.46 µs | 0.198 µs | 1.4 倍遅い |
| 架空の単語 10,000 語 | 0.336 µs | 25.6 µs | 1.70 µs | **5.0 倍速い** |
| 注文番号 10,000 件 | 0.661 µs | 71.7 µs | 4.80 µs | **7.2 倍速い** |
| 英単語 20,377 語 | 0.259 µs | 48.5 µs | 3.28 µs | **12 倍速い** |
| 日本語の単語 46,059 語 | 0.466 µs | 109 µs | 7.07 µs | **15 倍速い** |
| 架空の単語 100,000 語 | 0.504 µs | 286 µs | 18.6 µs | **36 倍速い** |
| SCOWL の英単語 527,291 語 | 0.520 µs | 1,572 µs | 102 µs | **196 倍速い** |

<!-- /bench:one-core:ja -->

### When the index is built / 索引を作るとき

A `Matcher` has a separate index for each number of edits, up to 5. It builds them when lookups need them: immediately for 1 and 2 edits, and after ten lookups for 3, 4 and 5. `prepare_for=3` builds those for up to 3 edits when the `Matcher` is created, so that no lookup has to wait. `None` and values above 5 are treated as 5. For 100,000 words, each index takes about 3 milliseconds to build and uses 25 to 75 bytes per word.

`Matcher` は、編集の回数ごとに別々の索引を持ちます（5 回まで）。索引は、検索で必要になったときに作られます。1 回と 2 回の分はすぐに、3 回から 5 回の分は、それを必要とする検索が 10 回になってから作られます。`prepare_for=3` とすると、`Matcher` を作るときに編集 3 回までの索引も作るので、検索で待たされることがありません。`None` と 5 より大きい値は、5 とみなします。10 万語の場合、索引一つを作るのに約 3 ミリ秒かかり、その索引は 1 語あたり 25〜75 バイトのメモリーを使います。

```python
>>> ldm.Matcher(["add", "commit", "push"], prepare_for=3).closest("compute", 3)
Match(word='commit', index=1, distance=3)

```

### Case, accents and word order / 大文字と小文字、アクセント、語順

`normalize` is a function that is applied to every string before it is compared. `fold` removes differences of case and accents, and `sort_words` ignores the order of the words. The result still has the word as it is in the list.

`normalize` は、比べる前にすべての文字列に使う関数です。`fold` は大文字と小文字、アクセントの違いをなくし、`sort_words` は語順の違いをなくします。結果の単語は、リストに書いたままの形で返ります。

```python
>>> ldm.Matcher(["Ann Lee", "John Smith"], normalize=ldm.sort_words).closest("Smith Jon", 1)
Match(word='John Smith', index=1, distance=1)

```

### Distances and scores / 距離とスコア

| Function / 関数 | Returns / 返すもの |
|---|---|
| `distance` | Edits to turn one string into the other (Levenshtein)<br>一方をもう一方に変えるための編集の回数（レーベンシュタイン距離） |
| `osa_distance` | The same, with a swap of two adjacent characters as one edit<br>上と同じ。隣り合う 2 文字の入れ替えも 1 回と数える |
| `damerau_distance` | The same, where swapped characters may be edited again<br>上と同じ。ただし、入れ替えた文字も、もう一度編集できる |
| `indel_distance`, `lcs_length`, `hamming_distance` | Edits without replacements, the characters in common in the same order, and the positions that differ<br>置き換えなしの編集の回数、同じ順で両方にある文字の数、違っている位置の数 |
| `similarity`, `jaro`, `jaro_winkler` | From 0 to 1<br>0 から 1 まで |
| `ratio`, `quick_ratio`, `partial_ratio`, `weighted_ratio` | From 0 to 100<br>0 から 100 まで |
| `token_sort_ratio`, `token_set_ratio`, `token_ratio` | From 0 to 100, with the words in any order<br>0 から 100 まで。語順は問わない |
| `partial_token_sort_ratio`, `partial_token_set_ratio`, `partial_token_ratio` | The same, for the best matching part of the longer string<br>上と同じ。ただし、長いほうの文字列の中の、いちばんよく合う部分と比べる |

```python
>>> ldm.token_sort_ratio("Atwood Margaret", "Margaret Atwood")
100.0
>>> ldm.score_table(ldm.distance, ["push", "pull"], ["push", "pul"], threads=None).tolist()
[[0, 2], [2, 1]]

```

The scores are the same as those of RapidFuzz, and the names are the same or similar. `score_pairs` and `score_table` return a `memoryview`, which NumPy can use without a copy.

`Ranker(words, score=None)` uses `weighted_ratio`. `score` can be any other score, or a function of your own that returns a higher number for more similar strings. A distance or a result of NaN raises `ValueError`, and a function that returns `None` raises `TypeError`.

スコアは RapidFuzz と同じ数値で、名前も同じか、よく似ています。`score_pairs` と `score_table` は `memoryview` を返します。NumPy ではコピーせずに使えます。`threads=None` にすると、すべてのコアを使います。

`Ranker(words, score=None)` は `weighted_ratio` を使います。`score` には、ほかのスコアや、似ているほど大きい数を返す、自分で書いた関数も渡せます。距離の関数を渡したときと、結果が NaN のときは `ValueError`、関数が `None` を返したときは `TypeError` になります。

### What counts as a character / 1 文字の数え方

A code point, as `len` counts. An emoji is one character here and two in the TypeScript version, so distances between strings with emoji can differ. A combining accent counts as a character of its own; `fold` or `unicodedata.normalize` takes care of that.

`len` と同じく、コードポイント一つを 1 文字と数えます。絵文字も 1 文字です。TypeScript 版では 2 文字と数えるので、絵文字の入った文字列では距離が違うことがあります。アクセント記号が別の文字になっているときは、その分も 1 文字と数えます。`fold` か `unicodedata.normalize` を使えば直せます。

### Not in this version / この版にないもの

The Python version does not have everything that the JavaScript version has. It is missing:

- `add` and `clear` on a ranker. When the list changes, create a new `Ranker`.
- The [extra measures](https://github.com/johnmorrisdotca/ludishtein-match/blob/main/docs/guides/extra-measures.md): alignment, n-grams, names that sound alike, records ranked by several fields, and the others on that page.

JavaScript 版にあって、Python 版にないものは次のとおりです。

- `Ranker` の `add` と `clear`。リストが変わったら、`Ranker` を作り直してください。
- [追加の計算方法](https://github.com/johnmorrisdotca/ludishtein-match/blob/main/docs/guides/ja/extra-measures.md)。アラインメント、n-gram、発音の似た名前の比較、複数の項目による順位づけなどです。

## Benchmarks / ベンチマーク

<!-- benchmark:about -->
Measured on 2026-12-24 on one computer (macOS, arm64, 18 cores) with Python 3.14.11, against RapidFuzz 4.0.1 and StringZilla 5.3.2, each used in the fastest way that its documentation gives. All results of every test were compared, not only a sample. The factor is how many times as long the fastest other package takes. Below 1, ludishtein-match is slower.

2026-12-24 に、1 台のパソコン（macOS、arm64、18 コア）で Python 3.14.11 を使って測りました。比較相手は RapidFuzz 4.0.1 と StringZilla 5.3.2 で、どちらもドキュメントにある中でいちばん速い方法で使いました。どのテストでも、一部だけではなく、すべての結果を照らし合わせて確かめました。倍率は、比較相手のうち速いほうにかかった時間が、このライブラリの何倍かを示します。1 より小さければ、このライブラリのほうが遅いという意味です。
<!-- /benchmark:about -->

<!-- benchmark:summary -->
| Benchmark / ベンチマーク | Cores / コア数 | Tests / 測定の数 | Lowest factor / 最小の倍率 | Median / 中央値 | Highest / 最大 | Factors below 1.05 / 1.05 未満の数 |
|---|---|---|---|---|---|---|
| The closest word in a list<br>リストの中でいちばん近い単語 | 1 | 62 | 0.25 | 69 | 32,420 | 9 |
| The closest word in a list<br>リストの中でいちばん近い単語 | 18 | 21 | 1.94 | 35 | 1,251 | 0 |
| The five closest words<br>近い順に五つの単語 | 1 | 14 | 0.92 | 10 | 470 | 1 |
| Near-duplicates in a list<br>リストの中の二重に登録されていそうな項目 | 1 | 10 | 1.96 | 23 | 166 | 0 |
| Near-duplicates in a list<br>リストの中の二重に登録されていそうな項目 | 18 | 10 | 0.88 | 4.51 | 35 | 1 |
| Distance between two strings<br>二つの文字列の距離 | 1 | 60 | 1.28 | 2.12 | 8.57 | 0 |
| Distance between two strings<br>二つの文字列の距離 | 18 | 30 | 1.39 | 5.09 | 8.06 | 0 |
| Every measure and ratio<br>すべての計算方法とスコア | 1 | 179 | 0.96 | 2.71 | 33 | 2 |
| Every measure and ratio<br>すべての計算方法とスコア | 18 | 65 | 1.42 | 3.42 | 24 | 0 |
| Ranking by a score<br>スコアによる順位 | 1 | 48 | 1.15 | 8.22 | 406 | 0 |
| Ranking by a score<br>スコアによる順位 | 18 | 24 | 1.01 | 7.86 | 122 | 1 |
| Distance, compared with StringZilla as well<br>距離（StringZilla とも比較） | 1 | 27 | 1.41 | 1.92 | 7.58 | 0 |
| Distance, compared with StringZilla as well<br>距離（StringZilla とも比較） | 18 | 11 | 1.32 | 1.86 | 3.20 | 0 |
<!-- /benchmark:summary -->

<!-- benchmark:slower -->
In these tests, another package is faster or about as fast:

次のテストでは、ほかのライブラリのほうが速いか、ほぼ同じ速さです。

| Test / 測定 | Cores / コア数 | ludishtein-match | Fastest other package / ほかで最速 | Factor / 倍率 |
|---|---|---|---|---|
| 100,000 made-up words, building the index | 1 | 2.51 ms | 0.622 ms | 0.25 |
| 527,291 words from SCOWL, building the index | 1 | 11.6 ms | 2.99 ms | 0.26 |
| 10,000 order numbers, building the index | 1 | 0.143 ms | 0.0478 ms | 0.33 |
| 20,377 English words, building the index | 1 | 0.184 ms | 0.0948 ms | 0.51 |
| 1,000 made-up words, building the index | 1 | 0.00788 ms | 0.00409 ms | 0.52 |
| 10,000 made-up words, building the index | 1 | 0.102 ms | 0.053 ms | 0.52 |
| 46,059 Japanese words, building the index | 1 | 0.451 ms | 0.241 ms | 0.53 |
| 20,377 English words, creating the matcher and 1 lookup within 2 | 1 | 0.37 ms | 0.283 ms | 0.76 |
| 20,377 English words, creating the matcher and 5 lookups within 2 | 1 | 0.505 ms | 0.518 ms | 1.03 |
| 1,000 made-up words, the five closest, no limit | 1 | 4.98 µs per word | 4.59 µs per word | 0.92 |
| 1,000 made-up words, pairs within 2 | 18 | 0.299 ms | 0.264 ms | 0.88 |
| lcs_length, two names, 100 x 100 table | 1 | 1.57 ns per pair | 1.5 ns per pair | 0.96 |
| lcs_length, two words, 100 x 100 table | 1 | 0.886 ns per pair | 0.857 ns per pair | 0.97 |
| jaro_winkler, 2,000 sentences, best one | 18 | 15.7 µs per query | 15.8 µs per query | 1.01 |

Creating a `Matcher` takes longer than in packages without an index. With 20,377 English words and a limit of 2 edits, the total time is shorter from 2 lookups on (measured with 1, 2, 5, 10, 20, 50).

`Matcher` を作るには、索引を使わないライブラリより時間がかかります。英単語 20,377 語、上限 2 では、2 回以上検索すれば、合計の時間は、索引を使わないライブラリより短くなります（1、2、5、10、20、50 回で測定）。
<!-- /benchmark:slower -->

To run the benchmarks yourself, make the word lists first, which needs Node.js and pnpm. Then run the script. Both commands are for a copy of the repository. For one part only, add its name, for example `pairs`.

自分で測るには、まず単語のリストを作り、それからスクリプトを実行してください。リストを作るには Node.js と pnpm がいります。どちらのコマンドも、リポジトリのコピーの中で実行します。一部だけを測るときは、`pairs` のように、その名前を後ろに付けてください。

```sh
pnpm install && pnpm site
sh native/benchmark/run.sh
```

## How it works / しくみ

The algorithms come from published papers, and the choice between them from measurements.

アルゴリズムは、発表された論文のものです。どれを使うかは、測定の結果で決めました。

- **Two strings / 二つの文字列:** a column of the distance table in the bits of one number (Myers, 1999), swaps and a band around the diagonal (Hyyrö, 2003), the longest common subsequence (Hyyrö, 2004), and the full Damerau-Levenshtein distance (Zhao and Sahni, 2019). With a limit, a count of the characters that have no equal one nearby rules out many pairs early (Tarhio and Ukkonen, 1993).
- **A few edits / 少ない回数の編集:** how far each number of edits can reach along each diagonal (Ukkonen, 1985; Landau and Vishkin, 1988), from both ends at once (Myers, 1986).
- **A list / リスト:** an index of pieces of the words (Li, Deng, Wang and Feng, "Pass-Join", 2011).
- **Many strings at once / 多くの文字列を一度に:** side by side in one register, an idea published by Hyyrö, Fredriksson and Navarro ("Increased bit-parallelism for approximate and multiple string matching", 2005) and Rognes ("Faster Smith-Waterman database searches with inter-sequence SIMD parallelisation", 2011).
- **Names / 名前:** Jaro (1989) and Winkler (1990).

<!-- -->

- **二つの文字列：** 編集距離の表の 1 列を、一つの数値のビットで表します（Myers、1999 年）。文字の入れ替えと、対角線に沿った帯の部分だけの計算（Hyyrö、2003 年）、最長共通部分列（Hyyrö、2004 年）、本来のダメラウ・レーベンシュタイン距離（Zhao と Sahni、2019 年）の方法も使います。上限があるときは、一方の文字列の文字のうち、もう一方の近い位置に同じ文字がないものを数えて、上限を超える組の多くを先に除きます（Tarhio と Ukkonen、1993 年）。
- **少ない回数の編集：** それぞれの編集の回数で、対角線ごとにどこまで進めるかを調べます（Ukkonen、1985 年。Landau と Vishkin、1988 年）。文字列の両端から同時に進めます（Myers、1986 年）。
- **リスト：** 単語を分けた断片の索引を使います（Li、Deng、Wang、Feng の Pass-Join、2011 年）。
- **多くの文字列を一度に：** 一つのレジスターに並べて、同時に計算します。Hyyrö、Fredriksson、Navarro（2005 年）と Rognes（2011 年）が論文で発表した考え方です。
- **名前：** Jaro（1989 年）と Winkler（1990 年）の方法を使います。

Two things to know with very long strings and lists: a call is not interrupted, so Ctrl-C takes effect when it returns, and comparing two long strings with n different characters needs about n²/8 bytes of memory (110 MB for 30,000).

とても長い文字列やリストでは、次の二つに注意してください。呼び出しは途中で中断できないので、Ctrl-C は呼び出しが終わってから効きます。また、文字の種類が n 個の長い文字列を二つ比べるときは、約 n²/8 バイトのメモリーを使います（3 万種類で約 110 MB）。

## Documentation / ドキュメント

- [Languages](https://github.com/johnmorrisdotca/ludishtein-match/blob/main/docs/guides/languages.md): what each version has
- [Guides](https://johnmorrisdotca.github.io/ludishtein-match/docs/), written for the JavaScript version: choosing a limit, scores and ranking, how it works

<!-- -->

- [対応言語](https://github.com/johnmorrisdotca/ludishtein-match/blob/main/docs/guides/ja/languages.md)：それぞれの版で使える機能
- [ガイド](https://johnmorrisdotca.github.io/ludishtein-match/docs/ja/)：上限の決め方、スコアと順位、しくみなど（JavaScript 版の説明です）

## Contributing / 開発への参加

To build the package from source and run the tests:

ソースからビルドしてテストを実行するには、次のコマンドを使います。

```sh
pip install ./native/python
python -m unittest discover -s native/python/tests
```

If RapidFuzz is installed, the tests also compare every measure with its results.

RapidFuzz が入っていれば、テストでは、すべての計算方法の結果を RapidFuzz の結果とも比べます。

## Licence / ライセンス

MIT
