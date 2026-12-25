# Ludishtein for Perl / Perl 版 Ludishtein

Ludishtein is a fuzzy string matching library for Perl that finds the closest word in a list, with versions for JavaScript, TypeScript, Python, C++ and Rust. The module is `Text::Ludishtein`.

Ludishtein は、入力にいちばん近い単語をリストの中から探す、Perl 用のあいまい検索ライブラリです。JavaScript、TypeScript、Python、C++、Rust 版もあります。モジュール名は `Text::Ludishtein` です。

```perl
use Text::Ludishtein qw(closest);

my $found = closest('comit', [qw(add commit push)]);
print "did you mean $found->{word}?\n";
```

```text
did you mean commit?
```

## Key features / 主な機能

- **Search and compare.** Finds the closest words and near-duplicates in a list, and compares two strings by Levenshtein, Damerau-Levenshtein, Jaro-Winkler, the RapidFuzz ratios and other measures.
- **Same results in every language.** The tests compare every function with the results of the TypeScript version.
- **Unicode.** Counts characters as `length` does, with or without Perl's UTF-8 flag.
- **Nothing outside the Perl core.** A C++20 compiler is needed to install it.

<!-- -->

- **検索と比較。** リストの中から、いちばん近い単語や、二重に登録されていそうな項目を見つけます。二つの文字列を、レーベンシュタイン距離、ダメラウ・レーベンシュタイン距離、ジャロ・ウィンクラー、RapidFuzz と同じスコアなどで比べることもできます。
- **どの版でも同じ結果。** テストでは、すべての関数の結果を TypeScript 版の結果と比べています。
- **Unicode に対応。** 文字は、Perl の UTF-8 フラグがあってもなくても、`length` と同じように数えます。
- **Perl コア以外のモジュールは不要。** インストールには C++20 のコンパイラーが必要です。

## Installation / インストール

It is not on CPAN yet. From a copy of the repository:

まだ CPAN では公開していません。リポジトリのコピーからインストールします。

```sh
cd perl
perl Makefile.PL
make
make test
make install
```

It needs Perl 5.16 or later and GCC 11, Clang 14 (Apple's: Xcode 14) or a later version of either. On Windows, use Strawberry Perl 5.38 or later. To name the compiler, set `CXX`, for example `CXX=g++-13 perl Makefile.PL`.

Perl 5.16 以降と、GCC 11 か Clang 14（Apple 版は Xcode 14）以降のコンパイラーが必要です。Windows では、Strawberry Perl 5.38 以降を使ってください。コンパイラーを指定するときは、`CXX=g++-13 perl Makefile.PL` のように `CXX` を設定します。

## Usage / 使い方

Index a list once, then look up as many words as you like.

リストの索引を一度作れば、単語をいくつでも調べられます。

```perl
use Text::Ludishtein;

my $commands = Text::Ludishtein::Matcher->new([qw(add commit comment push pull)]);

my $best = $commands->closest('comit');
print "$best->{word} $best->{index} $best->{distance}\n";

print join(' ', map { $_->{word} } $commands->search('commt', 2, 2)), "\n";

print defined $commands->closest('xyzzy', 2) ? 'found' : 'nothing', "\n";
```

```text
commit 1 1
commit comment
nothing
```

The functions on two strings, and the options for a swap of two characters and for ignoring case:

二つの文字列を比べる関数と、文字の入れ替えや大文字と小文字の扱いを指定するオプションです。

```perl
use Text::Ludishtein qw(:all);

print distance('kitten', 'sitting'), "\n";
print token_sort_ratio('Atwood Margaret', 'Margaret Atwood'), "\n";
print closest('psuh', [qw(pull push)], swaps => 1)->{word}, "\n";
print closest('TORONTO', ['Toronto'], normalize => sub { lc $_[0] })->{word}, "\n";
print scalar near_duplicates(['Jon Smith', 'Ann Lee', 'John Smith'], 1), "\n";
```

```text
3
100
push
Toronto
1
```

Every function and option is in the module's documentation: `perldoc Text::Ludishtein`.

すべての関数とオプションの説明は、モジュールのドキュメント（`perldoc Text::Ludishtein`、英語）にあります。

## Comparison with other CPAN modules / ほかの CPAN モジュールとの比較

The time for one pair of strings, or for one query. Lower is better, and the fastest in a column is bold.

文字列の組一つ、または検索一回にかかる時間です。短いほど速く、各列で最も速いものを太字にしています。

| Module / モジュール | English words / 英単語 | Japanese words / 日本語の単語 | 200 characters / 200 文字 | Closest of 20,000 words, within 2 edits / 2 万語から検索（編集 2 回以内） |
|---|---:|---:|---:|---:|
| Text::Ludishtein | **170 ns** | 251 ns | **640 ns** | **1.36 µs** (Matcher), 375 µs (`closest`) |
| Text::Levenshtein::Flexible 0.10 | 179 ns | **178 ns** | 38.1 µs | 638 µs |
| Text::LevenshteinXS 0.03 | 330 ns | wrong answers / 誤答 | 110 µs | — |
| Text::Fuzzy 0.29 | 646 ns | 728 ns | 104 µs | 438 µs |
| Text::Levenshtein::XS 0.503 | 1.16 µs | 710 ns | 169 µs | — |
| Text::Levenshtein::BV 0.08 | 4.18 µs | 2.79 µs | 312 µs | — |

- **Where another module is faster:** `Text::Levenshtein::Flexible` compares two short strings of Japanese or emoji faster, in about 70% to 80% of the time, with or without a limit. On short English words the two are about the same.
- A Matcher builds an index first, which takes about 3 ms for these 20,000 words. For a handful of lookups, `closest` is enough.
- The times are provisional: the computer was not quiet. Perl 5.42 on arm64 Linux, in Docker.

<!-- -->

- **ほかのモジュールのほうが速い場合：** 短い日本語や絵文字の文字列二つを比べるときは、`Text::Levenshtein::Flexible` のほうが速く、上限の有無にかかわらず、かかる時間は 7〜8 割ほどです。短い英単語では、ほぼ同じです。
- Matcher は最初に索引を作ります。この 2 万語では約 3 ミリ秒かかります。数回だけ調べるなら、`closest` で十分です。
- 時間は暫定の値です。ほかの処理が動いているコンピューターで測りました。環境は、Docker の Perl 5.42（arm64 の Linux）です。

Every table, with the versions and how it was measured: [compare/perl/results.md](https://github.com/johnmorrisdotca/ludishtein/blob/main/compare/perl/results.md).

すべての表と、バージョンや測り方は、[compare/perl/results.md](https://github.com/johnmorrisdotca/ludishtein/blob/main/compare/perl/results.md)（英語）にあります。

## What counts as a character / 1 文字の数え方

A code point, as `length` counts, as in the Python version. Decode text that you read as bytes first. A combining accent counts as a character of its own.

Python 版と同じく、コードポイント一つを 1 文字と数えます。`length` と同じ数え方です。バイト列として読み込んだテキストは、先にデコードしてください。アクセント記号が別の文字になっているときは、その分も 1 文字と数えます。

## Not in this version / この版にないもの

Ranking by score (`Ranker`), scoring many pairs or a table in one call, looking up many queries on several cores, and edit blocks are in some other versions and not yet in this one.

スコアによる順位づけ（`Ranker`）、たくさんの組のスコアや、スコアの表を一度に計算する関数、複数のコアを使ったまとめての検索、編集ブロックは、ほかの一部の版にはありますが、この版にはまだありません。

## Threads / スレッド

Functions can be called from any thread. A Matcher belongs to the thread that made it, so make it in the thread that uses it.

関数はどのスレッドからでも呼べます。Matcher は作ったスレッドでしか使えないので、使うスレッドで作ってください。

## Contributing / 開発への参加

`make test` uses a sample of the results of the TypeScript version. For all of them, build the JavaScript package, write the file and name it:

`make test` では、TypeScript 版の結果の一部を使います。すべての結果と比べるには、JavaScript 版をビルドし、結果のファイルを作って指定します。

```sh
pnpm build
node native/test/vectors.mjs /tmp/vectors.txt
cd perl && LUDISHTEIN_CASES=/tmp/vectors.txt make test
```

`sh perl/tools/dist.sh` builds the CPAN archive. [PUBLISHING.md](https://github.com/johnmorrisdotca/ludishtein/blob/main/perl/PUBLISHING.md) says how it is uploaded.

`sh perl/tools/dist.sh` で CPAN 用のアーカイブを作ります。アップロードの手順は [PUBLISHING.md](https://github.com/johnmorrisdotca/ludishtein/blob/main/perl/PUBLISHING.md)（英語）にあります。

## Licence / ライセンス

MIT
