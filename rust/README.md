# ludishtein

Ludishtein is a fuzzy string matching library for Rust that finds the closest word in a list, with versions for JavaScript, TypeScript, Python and C++.

Ludishtein は、入力にいちばん近い単語をリストの中から探す、Rust 用のあいまい検索ライブラリです。JavaScript、TypeScript、Python、C++ 版もあります。

## Key features / 主な機能

- **Search.** The closest word in a list, the closest few, the best matches by score, and every pair of near-duplicates. Results are exact, the same as comparing every word.
- **Distances and scores.** Levenshtein, optimal string alignment (OSA), Damerau-Levenshtein, Indel, Hamming, longest common subsequence, Jaro and Jaro-Winkler, and the `RapidFuzz` ratios. With a limit, the Levenshtein and OSA distances stop early.
- **Edit operations.** The list of edits that turns one string into another, or the difference as blocks to show on a page.
- **Fast.** An index lets a search skip most of the list. The [benchmarks](#benchmarks--ベンチマーク) compare it with other crates.
- **No dependencies.** No `unsafe` code. Without its default feature `std`, the crate is `no_std` and needs only `alloc`. The same code runs on every platform.
- **Same results in every language.** The crate is tested against the results of the TypeScript version, for text in any script.

<!-- -->

- **検索。** リストの中から、いちばん近い単語、近い順に上位のいくつか、スコアがいちばん高いもの、二重に登録されていそうな項目の組を見つけます。結果は正確で、すべての単語と比べたときと同じです。
- **距離とスコア。** レーベンシュタイン距離、OSA 距離、ダメラウ・レーベンシュタイン距離、Indel、ハミング距離、最長共通部分列、ジャロ、ジャロ・ウィンクラー、RapidFuzz と同じスコアを計算します。レーベンシュタイン距離と OSA 距離は、上限を決めておくと、途中で計算をやめられます。
- **編集操作。** 一つの文字列をもう一つの文字列に変えるための編集を、順番に並べて返します。違いを画面に表示しやすいように、まとまりごとに返すこともできます。
- **速い。** 索引を使って、リストの大部分を省きます。[ベンチマーク](#benchmarks--ベンチマーク)で、ほかのクレートと比べています。
- **依存クレートなし。** `unsafe` なコードは含みません。既定の機能 `std` を外すと `no_std` になり、必要なのは `alloc` だけです。どの環境でも同じコードが動きます。
- **どの版でも同じ結果。** どの言語の文字でも、TypeScript 版の結果と一致するかをテストしています。

## Installation / インストール

```sh
cargo add ludishtein
```

It needs Rust 1.77 or newer.

Rust 1.77 以降が必要です。

## Other languages / ほかの言語

ludishtein is also available for these languages. [Languages](https://johnmorrisdotca.github.io/ludishtein/docs/guides/languages.html) compares what each version can do.

ほかの言語でも使えます。それぞれの版でできることは、[対応言語](https://johnmorrisdotca.github.io/ludishtein/docs/ja/guides/languages.html)のページにまとめています。

| Language / 言語 | Install / 入手方法 | Page / ページ |
|---|---|---|
| JavaScript, TypeScript | `npm install @johnmorrisdotca/ludishtein` | [npm](https://www.npmjs.com/package/@johnmorrisdotca/ludishtein) |
| Python 3.10+ | `pip install ludishtein` | [PyPI](https://pypi.org/project/ludishtein/) |
| C++20 | Header files / ヘッダーファイル | [GitHub](https://github.com/johnmorrisdotca/ludishtein/tree/main/native) |

## Usage / 使い方

```rust
use ludishtein::{closest, distance, distance_within, near_duplicates, osa_distance};
use ludishtein::{jaro_winkler, token_sort_ratio, Matcher, MatchOptions, RankOptions, Ranker};

// The edit distance between two strings
assert_eq!(distance("kitten", "sitting"), 3);

// With a limit, it can stop early: None if the distance is greater than 2
assert_eq!(distance_within("kitten", "sitting", 2), None);

// Count a swap of two adjacent characters as one edit, not two
assert_eq!(osa_distance("psuh", "push"), 1);

// The closest word in a list, for a single lookup
let words = ["add", "commit", "comment", "push"];
let found = closest("comit", &words, 2).unwrap();
assert_eq!((words[found.index], found.distance), ("commit", 1));

// For many lookups in the same list, create a Matcher. It builds an index once
let matcher = Matcher::new(&words);
assert_eq!(matcher.closest("pish", 2).unwrap().index, 3);
assert_eq!(matcher.closest("xyzzy", 2), None);

// The 2 closest words, closest first
let found = matcher.search("commt", 2, None);
assert_eq!((found[0].index, found[1].index), (1, 2));

// Ignore case, and count a swap as one edit
let options = MatchOptions::new().swaps(true).normalize(|text| text.to_lowercase());
let matcher = Matcher::with_options(&words, options);
assert_eq!(matcher.closest("PSUH", 1).unwrap().index, 3);

// The near-duplicates in a list, within 1 edit
let names = ["Jon Smith", "Mary Jones", "John Smith"];
let pairs = near_duplicates(&names, 1);
assert_eq!((pairs[0].first, pairs[0].second), (0, 2));

// The similarity of two strings: Jaro-Winkler from 0 to 1, the ratios from 0 to 100
assert!(jaro_winkler("Gordy Howe", "Gordie Howe") > 0.89);
assert_eq!(token_sort_ratio("Atwood Margaret", "Margaret Atwood"), 100.0);

// For names, titles and addresses, a Ranker returns the entry with the best score
let teams = ["Montreal Expos", "Toronto Maple Leafs", "Toronto Blue Jays"];
let options = RankOptions::new().normalize(|text| text.to_lowercase());
let ranker = Ranker::with_options(&teams, options);
let found = ranker.best("blue jays", None).unwrap();
assert_eq!((teams[found.index], found.score), ("Toronto Blue Jays", 90.0));
```

To show what changed between two strings, `edit_blocks` divides them into blocks that are equal, replaced, inserted or deleted:

二つの文字列の違いを表示するには、`edit_blocks` を使います。同じ部分、置き換えた部分、追加した部分、削除した部分に分けて返します。

```rust
use ludishtein::{edit_blocks, Change};

let (from, to) = ("colour", "color");
for block in edit_blocks(from, to) {
    let (old, new) = (&from[block.from_start..block.from_end], &to[block.to_start..block.to_end]);
    match block.kind {
        Change::Equal => print!("{old}"),
        _ => print!("[-{old}-]{{+{new}+}}"),
    }
}
// colo[-u-]{++}r
```

The limit is the largest edit distance to accept; `None` means no limit. When two words are equally close, the first in the list is returned, so put the most common words first. A `Matcher` keeps its own copy of the words and can be used from several threads at once.

上限は、許す編集距離の最大値です。`None` は、上限なしという意味です。同じ近さの単語が二つ以上あるときは、リストで先にあるものを返すので、よく使う単語ほど前に並べてください。`Matcher` は単語のコピーを持ち、複数のスレッドから同時に使えます。

| You have / 手元にあるもの | Use / 使うもの |
| --- | --- |
| Two strings<br>二つの文字列 | [`distance`](https://docs.rs/ludishtein/latest/ludishtein/fn.distance.html) or [`osa_distance`](https://docs.rs/ludishtein/latest/ludishtein/fn.osa_distance.html) |
| Two strings, and a limit<br>二つの文字列と上限 | [`distance_within`](https://docs.rs/ludishtein/latest/ludishtein/fn.distance_within.html) or [`osa_distance_within`](https://docs.rs/ludishtein/latest/ludishtein/fn.osa_distance_within.html) |
| A list and one lookup<br>リストを一度だけ調べる | [`closest`](https://docs.rs/ludishtein/latest/ludishtein/fn.closest.html) |
| A list and many lookups<br>同じリストを何度も調べる | [`Matcher`](https://docs.rs/ludishtein/latest/ludishtein/struct.Matcher.html) |
| A list of names, titles or addresses<br>名前、題名、住所のリスト | [`Ranker`](https://docs.rs/ludishtein/latest/ludishtein/struct.Ranker.html) |
| A list that may contain duplicates<br>同じ項目が二重に登録されていそうなリスト | [`near_duplicates`](https://docs.rs/ludishtein/latest/ludishtein/fn.near_duplicates.html) |
| Two strings, to show what changed<br>二つの文字列。どこが違うかを示す | [`edit_blocks`](https://docs.rs/ludishtein/latest/ludishtein/fn.edit_blocks.html) or [`edit_operations`](https://docs.rs/ludishtein/latest/ludishtein/fn.edit_operations.html) |

Create a `Matcher` when you look up many words in the same list. Creating it takes longer than one call of `closest`, but each lookup is then faster.

同じリストを何度も調べるときは、`Matcher` を作ってください。作るには `closest` を一回呼び出すより時間がかかりますが、その後は一回ごとの検索が速くなります。

A `Matcher` has the indexes for 1 and 2 edits from the start. It builds those for 3, 4 and 5 edits after 32 lookups that need them; with swaps, only the one for 3 edits, and only in lists of 16,000 words or more. With `MatchOptions::new().prepare_for(3)`, it builds those for up to 3 edits when it is created, so that no lookup has to wait. Values above 5 are treated as 5. Without the feature `std`, it builds the indexes for 3 edits and more only with `prepare_for`.

`Matcher` は、編集 1 回と 2 回の索引を最初に作ります。3 回、4 回、5 回の索引は、それを必要とする検索が 32 回になってから作ります。入れ替えを 1 回の編集と数える場合、このとき作るのは編集 3 回の索引だけで、16,000 語以上のリストに限ります。`MatchOptions::new().prepare_for(3)` とすると、`Matcher` を作るときに編集 3 回までの索引も作るので、検索で待たされることがありません。5 より大きい値は、5 とみなします。機能 `std` を外した場合、3 回以上の索引は、`prepare_for` を使ったときだけ作ります。

### Many at once / まとめて計算

With the `threads` feature (`cargo add ludishtein --features threads`), `score_table` computes every query with every choice, `distance_table` does that for the edit distance, many words at once and several times faster where the words have no more than 256 different characters, and `Matcher::closest_many` looks up many words. All share the work over cores only when that is likely to save time, and the answers are those of one thread, in the same order. On a busy computer that can be misjudged; 1 thread rules it out.

`threads` 機能を有効にすると（`cargo add ludishtein --features threads`）、`score_table` は検索語と候補のすべての組み合わせを計算します。`distance_table` は同じ計算を編集距離で行うもので、単語全体で使われる文字が 256 種類以下なら、たくさんの単語をまとめて比べるため、何倍も速くなります。`Matcher::closest_many` はたくさんの単語をまとめて調べます。どれも、速くなりそうな場合だけ複数のコアに分けます。答えと順番は、1 スレッドのときと同じです。忙しいパソコンでは判断が外れることがあります。スレッド数を 1 にすれば、その心配はありません。

```rust,ignore
use ludishtein::{distance, distance_table, score_table, Matcher};

// 0 threads means one for each core
let table = score_table(distance, &["comit", "psh"], &["commit", "push"], 0);
assert_eq!(table, [1, 5, 6, 1]);

assert_eq!(distance_table(&["comit", "psh"], &["commit", "push"], 0), table);

let matcher = Matcher::new(&["commit", "push"]);
let found = matcher.closest_many(&["comit", "psh"], 2, 0);
assert_eq!(found.iter().flatten().count(), 2);
```

### Distances and scores / 距離とスコア

| Measure / 計算方法 | Function / 関数 | What it counts / 数えるもの |
|---|---|---|
| Levenshtein<br>レーベンシュタイン距離 | `distance` | Characters added, removed or replaced<br>文字の追加、削除、置き換え |
| Optimal string alignment (OSA)<br>OSA 距離 | `osa_distance` | The same, and two adjacent characters swapped<br>上の三つと、隣り合う文字の入れ替え |
| Damerau-Levenshtein<br>ダメラウ・レーベンシュタイン距離 | `damerau_distance` | The same, and swapped characters may be edited again<br>OSA と同じ。入れ替えた文字も、もう一度編集できる |
| Indel | `indel_distance` | Characters added or removed only<br>文字の追加と削除だけ |
| Longest common subsequence (LCS)<br>最長共通部分列 | `lcs_length` | Characters that both strings have in the same order<br>同じ順で両方にある文字 |
| Hamming<br>ハミング距離 | `hamming_distance` | Positions that differ<br>違っている位置 |
| Similarity<br>類似度 | `similarity` | The Levenshtein distance as a score from 0 to 1<br>レーベンシュタイン距離を 0 から 1 のスコアにしたもの |
| Jaro, Jaro-Winkler<br>ジャロ、ジャロ・ウィンクラー | `jaro`, `jaro_winkler` | Matching characters at similar positions, for names<br>近い位置にある同じ文字。人名向き |
| `RapidFuzz` ratios<br>`RapidFuzz` と同じスコア | `ratio`, `partial_ratio`, `token_sort_ratio`, `token_set_ratio`, `weighted_ratio` … | A score from 0 to 100, for phrases<br>0 から 100 のスコア。文や商品名向き |

`Ranker` uses `weighted_ratio` unless you choose another score with `RankOptions::score`.

`Ranker` は、`RankOptions::score` で別のスコアを選ばないかぎり、`weighted_ratio` を使います。

### Case, accents and word order / 大文字と小文字、アクセント、語順

By default, strings are compared as they are. `normalize` takes a function that is applied to the words of the list and to the query. For word order there is `sort_words`:

何も指定しなければ、文字列をそのまま比べます。`normalize` に渡した関数は、リストの単語と入力の両方に使われます。語順の違いをなくすには、`sort_words` を使います。

```rust
use ludishtein::{sort_words, Matcher, MatchOptions};

let options = MatchOptions::new().normalize(sort_words);
let people = Matcher::with_options(&["Ann Lee", "John Smith"], options);
assert_eq!(people.closest("Smith Jon", 1).unwrap().index, 1);
```

Removing accents needs Unicode tables, which this crate does not include. With the [unicode-normalization](https://crates.io/crates/unicode-normalization) crate it takes one function:

アクセントを取り除くには Unicode の表が必要ですが、このクレートには入っていません。[unicode-normalization](https://crates.io/crates/unicode-normalization) クレートを使えば、関数を一つ書くだけです。

```rust,ignore
use unicode_normalization::{char::is_combining_mark, UnicodeNormalization};

fn fold(text: &str) -> String {
    text.nfd().filter(|letter| !is_combining_mark(*letter)).collect::<String>().to_lowercase()
}
```

### What counts as a character / 1 文字の数え方

A UTF-16 code unit, so that the results are the same as in JavaScript. In Latin, Greek and Cyrillic letters, and in Chinese, Japanese and Korean, that is nearly always one unit for each character. There are two exceptions:

- An emoji, or a rare character beyond the first 65,536, counts as two.
- A combining accent counts as a character of its own. If your strings mix `é` as one character and as two, use `normalize` to bring them to one form.

The positions that `edit_blocks`, `edit_operations` and `partial_match` return are counted in the same units. In ASCII text they are also byte positions.

JavaScript 版と同じ結果になるように、UTF-16 のコード単位 1 つを 1 文字と数えます。ラテン文字、ギリシャ文字、キリル文字と、日本語、中国語、韓国語の文字では、ほとんどの場合、1 文字がコード単位 1 つに当たります。例外は二つあります。

- 絵文字と、最初の 65,536 文字に入らないまれな文字は、2 文字と数えます。
- アクセント記号が別の文字になっているときは、それも 1 文字と数えます。1 文字の `é` と 2 文字の `é` が混ざっているときは、`normalize` でどちらかにそろえてください。

`edit_blocks`、`edit_operations`、`partial_match` が返す位置も、同じ単位で数えます。ASCII だけの文字列では、バイト単位の位置と同じです。

### Not in this version / この版にないもの

A function that removes accents, a search that uses several cores, and the extra measures of the JavaScript version, such as alignment and n-grams. [Languages](https://github.com/johnmorrisdotca/ludishtein/blob/main/docs/guides/languages.md) compares the versions.

アクセントを取り除く関数、複数のコアを使う検索、JavaScript 版の追加の計算方法（アラインメントや n-gram など）はありません。版ごとの違いは、[対応言語](https://github.com/johnmorrisdotca/ludishtein/blob/main/docs/guides/ja/languages.md)のページにまとめています。

## Benchmarks / ベンチマーク

The [benchmark page](https://github.com/johnmorrisdotca/ludishtein/blob/main/docs/guides/languages.md#benchmarks) compares this crate with other Rust crates. To run the benchmarks on your own computer, from the `rust` folder of the repository:

Rust のほかのクレートと比べた結果は、[対応言語](https://github.com/johnmorrisdotca/ludishtein/blob/main/docs/guides/ja/languages.md#ベンチマーク)のページにあります。お使いのパソコンで測るには、リポジトリの `rust` フォルダーで次のコマンドを実行してください。

```sh
cargo run --release --manifest-path benchmark/Cargo.toml -- pairs limits list duplicates scores ranking edits
```

The program prints the times and checks the results. Every result of another crate is compared with that of this one, and the results of this one with those of a simple reference implementation: all distances, limits and edits of two strings, and a sample of the rest, which the top of [`main.rs`](https://github.com/johnmorrisdotca/ludishtein/blob/main/rust/benchmark/src/main.rs) describes. Add `--swaps` to count a swap as one edit, `--words` with a file to use your own list, or `--json` for JSON output.

時間を表示し、結果も確かめます。ほかのクレートの結果は、すべてこのクレートの結果と比べます。このクレートの結果は、単純な参照実装の結果と照らし合わせます。二つの文字列の距離、上限を付けた距離、編集操作はすべて調べ、そのほかは一部を抜き出して調べます。調べる範囲は、[`main.rs`](https://github.com/johnmorrisdotca/ludishtein/blob/main/rust/benchmark/src/main.rs) の先頭に書いてあります。`--swaps` を付けると、入れ替えを 1 回の編集と数えます。`--words` にファイルを渡すと、自分のリストで測れます。`--json` を付けると、JSON で出力します。

On ARM processors, such as Apple chips, `triple_accel` runs its plain code, because its SIMD code is only for x86.

Apple シリコンなどの ARM プロセッサーでは、`triple_accel` は SIMD を使わないコードで動きます。SIMD のコードが x86 用しかないからです。

Searching a long list with no limit is the slowest case: when there is no close match, the time grows with the length of the list.

いちばん時間がかかるのは、長いリストを上限なしで検索するときです。近い単語がなければ、リストが長いほど時間がかかります。

## How it works / しくみ

- **Two strings:** a whole column of the distance table is computed at once in the bits of a 64-bit word (Myers, 1999, with the swaps of Hyyrö, 2003). For long strings, only a band around the diagonal is computed, and it is widened when needed (Ukkonen, 1985).
- **Scores:** the ratios come from the longest common subsequence, which is computed with bits in the same way (Hyyrö, 2004). Jaro uses bits as well.
- **Ranking:** entries of the same length are scored many at a time. For the scores that take longer, an upper bound is worked out first, and entries that cannot be the best are skipped.
- **A list:** for a limit of k edits, each word is split into k + 1 pieces. Then at least one piece is unchanged in any word within k edits, and only the words that share a piece with the query are candidates (Li and others, "Pass-Join", 2011). One swap can change two pieces, so when a swap counts as one edit, the index is also searched for the query with the two letters at each possible cut swapped. Where all words start or end the same, as order numbers and web addresses do, the pieces are taken where the characters differ. There is a separate index for each number of edits up to 5, and with swaps up to 2, or 3 in lists of 16,000 words or more. Beyond that, the whole list is scanned.
- **Candidates:** they are first filtered by which characters they contain, sixteen at a time, and then compared.
- **Memory:** the letters of a list of plain ASCII words take half the memory of those of other lists, and such a list is compared faster.

<!-- -->

- **二つの文字列：** 編集距離の表の 1 列を、64 ビットの数値のビットを使って一度に計算します（Myers、1999 年。入れ替えは Hyyrö、2003 年）。長い文字列では、対角線に沿った帯の部分だけを計算し、必要になったら帯を広げます（Ukkonen、1985 年）。
- **スコア：** ratio 系のスコアは、最長共通部分列から計算します。これも、ビットを使って一度に計算します（Hyyrö、2004 年）。ジャロの計算にもビットを使います。
- **順位づけ：** 同じ長さの項目は、まとめてスコアを計算します。計算に時間がかかるスコアでは、先に上限を見積もり、いちばんになれない項目は計算しません。
- **リスト：** 上限が k 回の編集なら、それぞれの単語を k + 1 個の断片に分けます。入力との編集距離が k までの単語なら、断片の少なくとも一つは元のままなので、入力と同じ断片を持つ単語だけを候補にします（Li らの Pass-Join、2011 年）。入れ替え 1 回で断片が二つ壊れることがあります。そのため、入れ替えを 1 回の編集と数える場合は、入力の 2 文字を入れ替えた形でも索引を調べます。入れ替えるのは、断片の境目になりうる位置をはさむ 2 文字で、そのような位置のすべてについて調べます。注文番号や URL のように、どの単語も始まりか終わりが同じリストでは、文字が違っている部分から断片を取ります。索引は、編集の回数ごとに別々に作り、5 回分まであります。ただし、入れ替えを 1 回の編集と数える場合は 2 回分まで（16,000 語以上のリストでは 3 回分まで）です。上限がそれより大きいときは、リスト全体を調べます。
- **候補：** まず、どの文字を含むかを 16 語ずつ調べて絞り込み、残った単語を比べます。
- **メモリー：** ASCII の文字だけのリストでは、単語の文字を入れておくメモリーが、ほかのリストの半分ですみます。比べるのも速くなります。

## Documentation / ドキュメント

- [API reference](https://docs.rs/ludishtein)
- [Guides](https://johnmorrisdotca.github.io/ludishtein/docs/), written for the JavaScript version: choosing a limit, how it works, and lessons on edit distance
- [Changelog](https://github.com/johnmorrisdotca/ludishtein/blob/main/rust/CHANGELOG.md)

<!-- -->

- [API リファレンス](https://docs.rs/ludishtein)（英語）
- [ガイド](https://johnmorrisdotca.github.io/ludishtein/docs/ja/)：上限の決め方、しくみ、編集距離の解説など（JavaScript 版の説明です）
- [変更履歴](https://github.com/johnmorrisdotca/ludishtein/blob/main/rust/CHANGELOG.md)（英語）

## Contributing / 開発への参加

`cargo test` runs the tests. They compare every function with a simple reference implementation on random strings, and with results saved from the TypeScript version. Report problems in the [issues](https://github.com/johnmorrisdotca/ludishtein/issues).

`cargo test` でテストを実行できます。すべての関数の結果を、ランダムな文字列を使って、単純な参照実装の結果と比べます。保存してある TypeScript 版の結果とも比べます。問題を見つけたら、[Issue](https://github.com/johnmorrisdotca/ludishtein/issues) で知らせてください。

## Licence / ライセンス

MIT
