# The benchmarks / ベンチマーク

ludishtein compared with other packages that do the same work. The figures are in [`results/`](https://github.com/johnmorrisdotca/ludishtein/tree/main/compare/results) in the repository, one file for each computer, and every graph and table is made from them. Every test in which another package is faster is listed in `results/slower.json` and on the [Benchmarks](../docs/guides/comparison.md#where-other-packages-are-faster) page.

ludishtein と、同じことができるほかのライブラリを比べます。結果は、リポジトリの [`results/`](https://github.com/johnmorrisdotca/ludishtein/tree/main/compare/results) にパソコンごとに 1 ファイルずつあり、グラフと表はすべてそこから作ります。ほかのライブラリのほうが速いテストは、すべて `results/slower.json` と[ベンチマーク](../docs/guides/ja/comparison.md#ほかのライブラリのほうが速いテスト)のページに載せています。

## Run it yourself / 自分で実行する

For a look in less than a minute, without a copy of the repository ([`quick.mjs`](quick.mjs)):

リポジトリを取得せずに、1 分以内で試すには（[`quick.mjs`](quick.mjs)）：

```sh
npx -p @johnmorrisdotca/ludishtein -p fastest-levenshtein@1.0.16 -p leven@4.1.0 -p js-levenshtein@1.1.6 -p rapidfuzz-js@0.13.0 -p symspell-ts@0.0.2 ludishtein-bench
```

With Bun or Deno, which have no command like this for several packages, install them into a folder and run `node_modules/@johnmorrisdotca/ludishtein/compare/quick.mjs` there.

Bun と Deno には、このように複数のパッケージをまとめて指定できるコマンドがありません。パッケージをどこかのフォルダーにインストールして、そのフォルダーで `node_modules/@johnmorrisdotca/ludishtein/compare/quick.mjs` を実行してください。

The full benchmarks:

ベンチマーク一式：

```sh
pnpm install && pnpm build                                     # not in the npm package, which is built already
npm ci --prefix compare --ignore-scripts                       # the other packages, at exact versions
python3 -m venv .bench && .bench/bin/pip install RapidFuzz==4.0.1 numpy==2.5.5

node compare/all.mjs --python .bench/bin/python                # everything, and in the repository the graphs and the tables too
node compare/bench.mjs --python .bench/bin/python real-lists     # one benchmark
node compare/bench.mjs --words my-words.txt real-lists          # with a list of your own
node compare/bench.mjs --packages mine.mjs --only ludishtein,mine short
```

`--resume` continues a run that was stopped. `--add --save <file> <name>` measures only the tests of a benchmark that are not in the file yet. `--quick` runs everything in two minutes on small lists. Use it to test the scripts, not to measure. For Linux in a container, see [`linux.sh`](linux.sh).

All of these except the first line also work in the folder of the npm package. Our results and the [large English dictionary](https://github.com/johnmorrisdotca/ludishtein/tree/main/compare/scowl) are only in the repository, so without `--words` the package leaves out the tests that need the dictionary.

途中で止めたベンチマークは `--resume` で続けられます。`--add --save <ファイル> <名前>` を付けると、指定したベンチマークのうち、ファイルにまだ結果がないテストだけを測定します。`--quick` は全体を 2 分ほどで試すもので、結果としては使えません。Linux のコンテナで実行する方法は [`linux.sh`](linux.sh) にあります。

どのコマンドも、npm パッケージのフォルダーの中で同じように使えます（ビルドは済んでいるので、最初の行は要りません）。こちらで測定した結果と[大きな英語の辞書](https://github.com/johnmorrisdotca/ludishtein/tree/main/compare/scowl)は、リポジトリにだけあります。そのため、パッケージでは、`--words` を付けずに実行すると、この辞書を使うテストは省かれます。

## What keeps it fair / 公平にするための決まり

- Results are checked against [`plain.mjs`](plain.mjs), a simple reference implementation that shares no code with any package: the first 100 queries or pairs of each test, and 20 to 30 where the reference is slow. A package with different results is marked. It is never counted as the fastest, and never left out.
- Every package is used in the fastest way its documentation gives. Where there are several, all are tried and the fastest one counts. RapidFuzz is called one at a time, many at once, and on every core.
- Where a package has a distance but no function for lists, it gets a carefully written loop: the loop skips words whose length is too different, and lowers the limit after every match.
- The first count compares like with like: JavaScript packages, each on one core. RapidFuzz, which is C++, is measured as well and counted separately. The C++ and Rust versions are compared with packages of their own languages in [`languages.mjs`](languages.mjs).
- One clock for all: a warm-up, up to five rounds, and the median counts. Every query is used once, because a processor quickly learns a few that repeat. Tests of two strings use 1,000 different pairs. A package that needs more than 0.6 seconds for all of them gets as many as it can do in that time, and the graph says how many.
- Each package runs in a process of its own, one after another, and each benchmark starts with a different one. For each kind of score it gets a new process, so that a package with many functions is not slowed by the tests before. ludishtein runs first and again at the end, and the slower of the two counts.
- Factors are rounded against ludishtein: "faster" down, "slower" up. A difference of less than a tenth is called about the same.
- How busy the computer was is saved with each benchmark. Over 15%, the graphs and tables say "provisional".
- If a package fails at a task, that is recorded, with its error message.
- The overall ranking comes from [`overall.mjs`](overall.mjs), with its weights in [`weights.json`](weights.json). Change the weights and run it to see what happens to the order.

<!-- -->

- 答えは [`plain.mjs`](plain.mjs) で確かめます。どのライブラリともコードを共有していない、単純な参照実装です。確かめるのは、各テストの最初の 100 件の入力または組で、参照実装が遅いテストでは 20〜30 件です。違う答えを返したライブラリは印を付けて載せ、最速には数えません。
- どのライブラリも、ドキュメントにあるいちばん速い方法で使います。いくつかあるときは全部試して、いちばん速いものを採ります。RapidFuzz は、1 組ずつ、まとめて、全コアの 3 通りで測定します。
- 距離の計算だけでリスト用の機能がないものは、ていねいに書いたループで使います。長さが違いすぎる単語は飛ばし、見つかるたびに上限を下げます。
- まず同じ条件どうしで数えます。相手は JavaScript のライブラリで、どれも 1 コアです。C++ で書かれた RapidFuzz とも比べますが、別に数えます。C++ 版と Rust 版の ludishtein は、[`languages.mjs`](languages.mjs) で同じ言語のライブラリと比べます。
- 時間は、どのライブラリも同じ時計で測ります。ウォームアップのあと最大 5 回測定し、中央値を採ります。入力した単語は一度しか使いません。同じ単語をくり返すと、プロセッサーが覚えてしまうためです。二つの文字列を比べるテストでは、それぞれ違う 1,000 組の文字列を使います。全部に 0.6 秒以上かかるライブラリは、その時間でできる数だけにして、その数をグラフに書きます。
- ライブラリごとに別のプロセスで、一つずつ順番に動かします。始める順番はテストごとに変えます。スコアの種類ごとにも新しいプロセスを使い、関数の多いライブラリが前のテストのせいで遅くならないようにしています。ludishtein は最初と最後に測定し、遅いほうを採ります。
- 倍率の端数は、こちらに不利なほうへ丸めます。差が 10% 未満なら「ほぼ同じ」とします。
- 測定中にパソコンがどれだけ忙しかったかも記録します。15% を超えたら、グラフと表に「仮の結果」と書きます。
- 計算できなかったものは、エラーの内容といっしょに残します。
- 総合順位は [`overall.mjs`](overall.mjs) で計算します。処理の種類ごとの重みは [`weights.json`](weights.json) に書いてあります。重みを変えて実行すると、順位がどう変わるかを確かめられます。

## What it does not show / ベンチマークではわからないこと

- Your computer, your words and your strings. Run it with them.
- RapidFuzz without Python. It is a C++ library, and the time to call it from Python is included.
- How good a suggestion is. All of them look for the same thing, the fewest edits, and `found.mjs` counts how often that is the intended word.
- Everything the packages can do. Many have more than what is measured here.

<!-- -->

- お使いのパソコン、お使いの単語や文章での速さ。ぜひ手元で実行してみてください。
- Python を通さない RapidFuzz の速さ。C++ のライブラリですが、Python から呼ぶ時間も含まれています。
- 候補の良さ。どれも「編集がいちばん少ない単語」を探しています。それが入力したかった単語だった割合は、`found.mjs` で数えています。
- それぞれのライブラリの全機能。ここで比べていない機能もたくさんあります。

## Perl / Perl 版

`sh compare/perl/run.sh` compares `Text::Ludishtein` with the CPAN modules that do the same work, in Docker. Every answer is checked against a textbook implementation, each module runs in a process of its own, and wrong answers and crashes are reported apart from times. The results are in [`perl/results.md`](perl/results.md). `Text::Levenshtein::Flexible` is faster on pairs of short strings of Japanese or emoji. The times there are provisional.

`sh compare/perl/run.sh` は、`Text::Ludishtein` と、同じことができる CPAN のモジュールを Docker で比べます。すべての答えを単純な参照実装で確かめ、モジュールごとに別のプロセスで測り、誤答や異常終了は時間とは分けて記録します。結果は [`perl/results.md`](perl/results.md)（英語）にあります。短い日本語や絵文字の文字列の組では、`Text::Levenshtein::Flexible` のほうが速いです。時間は暫定の値です。

## The words / 単語

| List / リスト | From / 出典 | Licence / ライセンス |
| --- | --- | --- |
| The large English dictionary / 大きな英語の辞書 | SCOWL 2020.12.07, in [`scowl/`](scowl) | [its own licence / 独自のライセンス](scowl/Copyright) |
| English words / 英単語 | SCOWL, in `@johnmorrisdotca/kotoba` | its own licence / 独自のライセンス |
| French words / フランス語 | Lexique 3.83, in `@johnmorrisdotca/kotoba` | CC BY-SA 4.0 |
| German words / ドイツ語 | german-pos-dict, in `@johnmorrisdotca/kotoba` | CC BY-SA 4.0 |
| Japanese words / 日本語 | JMdict, in `@johnmorrisdotca/jisho` | CC BY-SA 4.0 |
| Japanese names / 日本人の名前 | Wikidata, in `@johnmorrisdotca/nanori` | CC0 1.0 |
| Cities / 都市 | Wikidata, in `@johnmorrisdotca/kuni` | CC0 1.0 |

The large dictionary has every size and spelling of SCOWL, but no possessives such as "dog's". Made-up words are used only where the benchmark needs an exact number or length.

大きな辞書には、SCOWL のすべての大きさとつづりが入っています（「dog's」のような所有格を除く）。架空の単語は、数や長さをぴったりそろえたいときだけ使います。

## Packages not included / 載せていないもの

- **No edit distance in the npm package:** StringZilla 5.3.2.
- **The same code or method as one that is here:** node-symspell-new, @maieuticallabs/symspell-wasm, @nlptools/distance.
- **Small packages that do the same as several here:** damerau-levenshtein-js, @crob/damerau-levenshtein, fuzzykit.
- **Needs an install script, and none are run here:** symspell-ex.
- **Rank by their own rules, so there is no correct result to check against:** similr's index, cspell-trie-lib, dawg-text, spellcore-core, and search engines such as Fuse.js, quickfuse, uFuzzy, MiniSearch and fuzzysort.
- **A different task:** approx-string-match, which searches inside a text.

<!-- -->

- **npm 版に編集距離がない：** StringZilla 5.3.2。
- **ここにあるものと同じコード、または同じ方法：** node-symspell-new、@maieuticallabs/symspell-wasm、@nlptools/distance。
- **ここにあるいくつかと同じ用途の小さなもの：** damerau-levenshtein-js、@crob/damerau-levenshtein、fuzzykit。
- **インストール時にスクリプトの実行が必要（ここでは実行しません）：** symspell-ex。
- **独自の決まりで順位を付けるため、正しい答えを確かめられない：** similr の索引、cspell-trie-lib、dawg-text、spellcore-core、Fuse.js・quickfuse・uFuzzy・MiniSearch・fuzzysort などの検索エンジン。
- **用途が違う：** 文章の中を探す approx-string-match。

Is yours missing, or used in a slower way than it could be? Please [open an issue](https://github.com/johnmorrisdotca/ludishtein/issues): adding one takes a few lines in [`packages.mjs`](packages.mjs).

足りないライブラリや、もっと速い使い方があれば、[Issue](https://github.com/johnmorrisdotca/ludishtein/issues) で教えてください。追加は [`packages.mjs`](packages.mjs) に数行です。
