# Ludishtein Match for C++ / C++ 版 Ludishtein Match

Ludishtein Match (LDM) is a fuzzy string matching library for C++20 that finds the closest word in a list, with versions for JavaScript, TypeScript, Python and Rust.

Ludishtein Match（LDM）は、入力にいちばん近い単語をリストの中から探す、C++20 用のあいまい検索ライブラリです。JavaScript、TypeScript、Python、Rust 版もあります。

## Key features / 主な機能

- **Search and compare.** Finds the closest words, the best matches by score and near-duplicates in a list, and compares two strings by Levenshtein, Damerau-Levenshtein, Jaro-Winkler, the RapidFuzz ratios and other measures.
- **Fast.** An index lets a search skip most of the list, and searches can run on several cores. See the [benchmarks](#benchmarks--ベンチマーク).
- **No dependencies.** Header files only, with nothing to build.
- **Same results in every language.** The tests compare the functions with the results of the TypeScript version.
- **Unicode.** Takes `std::string`, `std::u16string` and `std::u32string`, for text in any script.

<!-- -->

- **検索と比較。** リストの中から、いちばん近い単語、スコアがいちばん高いもの、二重に登録されていそうな項目を見つけます。二つの文字列を、レーベンシュタイン距離、ダメラウ・レーベンシュタイン距離、ジャロ・ウィンクラー、RapidFuzz と同じスコアなど、いろいろな計算方法で比べることもできます。
- **速い。** 索引を使って、リストの大部分を省きます。複数のコアでも検索できます。[ベンチマーク](#benchmarks--ベンチマーク)をご覧ください。
- **依存パッケージなし。** ヘッダーファイルだけなので、ビルドはいりません。
- **どの版でも同じ結果。** 関数の結果を、TypeScript 版の結果と比べてテストしています。
- **Unicode に対応。** `std::string`、`std::u16string`、`std::u32string` を渡せます。どの言語の文字でも使えます。

## Installation / インストール

With CMake, directly from the repository:

CMake で、リポジトリから直接使う方法です。

```cmake
include(FetchContent)
FetchContent_Declare(ludishtein_match
    GIT_REPOSITORY https://github.com/johnmorrisdotca/ludishtein-match.git
    GIT_TAG main
    SOURCE_SUBDIR native)
FetchContent_MakeAvailable(ludishtein_match)
target_link_libraries(your_program PRIVATE ludishtein_match::ludishtein_match)
```

Or install it first, and use `find_package`:

先にインストールしてから使う方法もあります。

```sh
cmake -S native -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build
cmake --install build --prefix /usr/local
```

```cmake
find_package(ludishtein_match 1.0 REQUIRED)
target_link_libraries(your_program PRIVATE ludishtein_match::ludishtein_match)
```

Without CMake, add `native/include` to the include path. On x86-64, compile with `-march=x86-64-v2` or higher, because the code uses the instruction that counts bits (POPCNT), and is slower without it. On Linux with glibc older than 2.34, also add `-pthread`.

On 32-bit x86, add `-msse2 -mfpmath=sse`. Without these options the processor rounds differently, so the last digits of a score can differ from the other versions. Distances are the same either way.

One program can contain files compiled for different processors, but a `Matcher` or `Ranker` created in one of them cannot be passed to another. The linker then reports it as missing.

CMake を使わないときは、`native/include` をインクルードパスに加えてください。x86-64 では `-march=x86-64-v2` 以上を付けてください。ビットの数を数える命令（POPCNT）を使うので、これがないと遅くなります。glibc が 2.34 より古い Linux では、`-pthread` も付けてください。

32 ビットの x86 では、`-msse2 -mfpmath=sse` を付けてください。これがないと小数の丸め方が違うので、スコアの最後の桁がほかの版と違うことがあります。距離はどちらでも同じです。

違うプロセッサー向けにコンパイルしたファイルを、一つのプログラムにまとめてもかまいません。ただし、片方で作った `Matcher` や `Ranker` を、もう片方に渡すことはできません（リンクのときに「見つからない」というエラーになります）。

## Other languages / ほかの言語

ludishtein-match is also available for these languages. [Languages](https://johnmorrisdotca.github.io/ludishtein-match/docs/guides/languages.html) compares what each version can do.

ほかの言語でも使えます。それぞれの版でできることは、[対応言語](https://johnmorrisdotca.github.io/ludishtein-match/docs/ja/guides/languages.html)のページにまとめています。

| Language / 言語 | Install / 入手方法 | Page / ページ |
|---|---|---|
| JavaScript, TypeScript | `npm install @johnmorrisdotca/ludishtein-match` | [npm](https://www.npmjs.com/package/@johnmorrisdotca/ludishtein-match) |
| Python 3.10+ | `pip install ludishtein-match` | [PyPI](https://pypi.org/project/ludishtein-match/) |
| Rust 1.77+ | `cargo add ludishtein-match` | [crates.io](https://crates.io/crates/ludishtein-match) |

## Usage / 使い方

```cpp
#include <cctype>
#include <iostream>
#include <string>
#include <string_view>
#include <vector>

#include <ludishtein_match.hpp>

namespace ldm = ludishtein_match;

int main() {
    // Index a list once, then look up as many words as you like
    const std::vector<std::string> commands{"add", "commit", "comment", "push", "pull"};
    const ldm::Matcher matcher(commands);
    const auto found = matcher.closest("comit");
    std::cout << found->word << ' ' << found->index << ' ' << found->distance << '\n';
    // commit 1 1

    // With a limit of 2 edits: std::nullopt when there is no close match
    std::cout << matcher.closest("xyzzy", 2).has_value() << '\n';
    // 0

    // The 2 closest words within 2 edits
    for (const auto& match : matcher.search("commt", 2, 2)) std::cout << match.word << '\n';
    // commit
    // comment

    // Count a swap of two adjacent characters as one edit
    const ldm::Matcher with_swaps(commands, {.swaps = true});
    std::cout << with_swaps.closest("psuh", 1)->word << '\n';
    // push

    // Ignore case
    const auto lower = [](std::string_view text) {
        std::string changed(text);
        for (char& one : changed) one = static_cast<char>(std::tolower(static_cast<unsigned char>(one)));
        return changed;
    };
    const ldm::Matcher any_case(commands, {.normalize = lower});
    std::cout << any_case.closest("COMMIT", 0)->word << '\n';
    // commit

    // Phrases: the best score from 0 to 100
    const std::vector<std::string> teams{"Montreal Canadiens", "Toronto Maple Leafs", "Vancouver Canucks"};
    const ldm::Ranker ranker(teams);
    std::cout << ranker.best("maple leafs toronto")->word << '\n';
    // Toronto Maple Leafs

    // Near-duplicates within 1 edit, as pairs of indexes
    const std::vector<std::string> people{"Jon Smith", "Ann Lee", "John Smith"};
    for (const auto& pair : ldm::near_duplicates(people, 1)) std::cout << pair.first << ' ' << pair.second << '\n';
    // 0 2

    // Two strings: an edit distance and a score
    std::cout << ldm::distance("kitten", "sitting") << '\n';
    // 3
    std::cout << ldm::token_sort_ratio("Atwood Margaret", "Margaret Atwood") << '\n';
    // 100
}
```

For several lookups in one call there are `closest_many` and `best_many`. They and `near_duplicates` take a number of threads as their last argument; 0 means all cores. `Matcher` and `Ranker` keep a copy of the list, and can be used from several threads at once.

The words in their results point into that copy, and those from `closest` point into your own list. A list that creates its strings while it is read, such as `words | std::views::transform(to_lower)`, does not compile. Store the strings in a `std::vector` first.

`Ranker` accepts any of the scores, or a function of your own that returns a higher number for more similar strings. A distance does not compile. A function that is empty or returns NaN throws `std::invalid_argument`.

The function names are the same as in the [Python version](python/README.md), which is built on these headers.

たくさんの検索を一度の呼び出しで行うには、`closest_many` と `best_many` を使います。この二つと `near_duplicates` は、最後の引数でスレッドの数を指定できます。0 にすると、すべてのコアを使います。`Matcher` と `Ranker` はリストのコピーを持ち、複数のスレッドから同時に使えます。

`Matcher` と `Ranker` が返す単語は、このコピーの中を指しています。`closest` の結果は、渡したリストの中を指しています。`words | std::views::transform(to_lower)` のように、読み出すたびに文字列を作るリストを渡すと、コンパイルエラーになります。先に文字列を `std::vector` に入れてください。

`Ranker` には、どのスコアでも、自分で書いた関数でも渡せます。関数は、似ているほど大きい数を返すようにしてください。距離の関数を渡すと、コンパイルエラーになります。空の関数を渡したときや、関数が NaN を返したときは、`std::invalid_argument` を投げます。

関数の名前は [Python 版](python/README.md)と同じです。Python 版は、このヘッダーファイルをもとに作られています。

A `Matcher` has a separate index for each number of edits, up to 5. It builds them when lookups need them: immediately for 1 and 2 edits, and after ten lookups for 3, 4 and 5. `ldm::Matcher(commands, {.prepare_for = 3})` builds those for up to 3 edits when it is created, so that no lookup has to wait. Values above 5 are treated as 5. For 100,000 words, each index takes about 3 milliseconds to build and uses 25 to 75 bytes per word.

`Matcher` は、編集の回数ごとに別々の索引を持ちます（5 回まで）。索引は、検索で必要になったときに作られます。1 回と 2 回の分はすぐに、3 回から 5 回の分は、それを必要とする検索が 10 回になってから作られます。`ldm::Matcher(commands, {.prepare_for = 3})` とすると、`Matcher` を作るときに編集 3 回までの索引も作るので、検索で待たされることがありません。5 より大きい値は、5 とみなします。10 万語の場合、索引一つを作るのに約 3 ミリ秒かかり、その索引は 1 語あたり 25〜75 バイトのメモリーを使います。

### What counts as a character / 1 文字の数え方

One element of the string. In a `std::string` that is one byte of UTF-8, and most characters outside English take two to four bytes. For other languages, use `std::u16string` or `std::u32string`.

文字列の要素一つを 1 文字と数えます。`std::string` では要素一つが UTF-8 の 1 バイトで、英語以外の文字の多くは 2〜4 バイトになります。英語以外の言語には `std::u16string` か `std::u32string` を使ってください。

```cpp
#include <ludishtein_match.hpp>

int main() {
    return ludishtein_match::distance(u"とうきょう", u"とうきよう") == 1 ? 0 : 1;
}
```

### Not in this version / この版にないもの

The C++ version does not have everything that the JavaScript version has. It is missing:

- `fold`, which ignores case and accents. Pass a function of your own as `normalize`, as in the example above.
- `add` and `clear` on a ranker. When the list changes, create a new `Ranker`.
- The [extra measures](https://github.com/johnmorrisdotca/ludishtein-match/blob/main/docs/guides/extra-measures.md): alignment, n-grams, names that sound alike, records ranked by several fields, and the others on that page.

JavaScript 版にあって、C++ 版にないものは次のとおりです。

- 大文字と小文字、アクセントの違いを無視する `fold`。上の例のように、自分で書いた関数を `normalize` に渡してください。
- `Ranker` の `add` と `clear`。リストが変わったら、`Ranker` を作り直してください。
- [追加の計算方法](https://github.com/johnmorrisdotca/ludishtein-match/blob/main/docs/guides/ja/extra-measures.md)。アラインメント、n-gram、発音の似た名前の比較、複数の項目による順位づけなどです。

## Benchmarks / ベンチマーク

The C++ version is measured through the Python version, against packages that are also written in C or C++.

C++ 版は、Python 版を通して測ります。比べるライブラリも、C か C++ で書かれています。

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

<!-- benchmark:more -->
The [Python page](python/README.md#benchmarks--ベンチマーク) lists every benchmark in which another package is faster.

ほかのライブラリのほうが速いベンチマークは、すべて [Python 版のページ](python/README.md#benchmarks--ベンチマーク)に載せています。
<!-- /benchmark:more -->

## Documentation / ドキュメント

- [Languages](https://github.com/johnmorrisdotca/ludishtein-match/blob/main/docs/guides/languages.md): what each version has
- [Guides](https://johnmorrisdotca.github.io/ludishtein-match/docs/), written for the JavaScript version: choosing a limit, scores and ranking, how it works
- [The algorithms and papers](python/README.md#how-it-works--しくみ)

<!-- -->

- [対応言語](https://github.com/johnmorrisdotca/ludishtein-match/blob/main/docs/guides/ja/languages.md)：それぞれの版で使える機能
- [ガイド](https://johnmorrisdotca.github.io/ludishtein-match/docs/ja/)：上限の決め方、スコアと順位、しくみなど（JavaScript 版の説明です）
- [アルゴリズムと論文](python/README.md#how-it-works--しくみ)

## Contributing / 開発への参加

```sh
sh native/test/run.sh          # plain, and with the address, undefined-behaviour and thread sanitizers
ctest --test-dir build         # after the CMake build above
sh native/test/style.sh        # layout and lint, for C++ and Python
```

The tests compare every function with a simple reference implementation, and with the results of the TypeScript version if Node and a build of it are available.

テストでは、すべての関数を、単純な参照実装と比べます。Node と TypeScript 版のビルドがあれば、TypeScript 版の結果とも比べます。

## Licence / ライセンス

MIT
