---
title: "Learn 9：使われている場面と、向いていない場面"
section: learn
order: 36
description: "つづりの訂正、検索、コマンド、名簿、DNA、音声認識。音や意味、日本語の読みを比べるときの方法と、文字によって違う「1 文字」の考え方。"
---

小さな表が、思いがけないほどいろいろな場所で使われています。このページでは、まず使われている場面を、次に向いていない場面を見ていきます。

## 60 年を 1 枚の図に

![図：1950 年から 2012 年までの年表。ハミング 1950 年、ダメラウ 1964 年、レーベンシュタイン 1965 年、Burkhard と Keller 1973 年、Wagner と Fischer 1974 年、Lowrance と Wagner 1975 年、Mor と Fraenkel 1982 年、Ukkonen 1985 年、ジャロ 1989 年、ウィンクラー 1990 年、Myers 1999 年、Pass-Join 2011 年、SymSpell 2012 年。それぞれに、比べ方、計算のしかた、リストの探し方のどれかの印が付いている。](../../images/learn/learn-timeline.ja.svg)

符号、索引語のつづり間違い、国勢調査。同じ問題を考えていた人は、ほとんどいません。表そのものも、何度も別々に発見されています。音声の研究（Vintsyuk、1968 年）、タンパク質の研究（Needleman と Wunsch、1970 年）、文字列の研究（Wagner と Fischer、1974 年）です。

## 使われている場面

**つづりの訂正。** ダメラウが始めたのも、これでした。辞書にない単語があれば、近い単語を候補として出します。よくできたソフトは、距離だけではわからないことも使います。よく使われる単語はどれか、文に合うのはどれか、人がよくする間違いはどれか、といったことです。

**検索。** 多くのサイトの検索を動かしている Elasticsearch と Lucene には、あいまい検索があります。何も指定しなければ、文字の入れ替えを 1 回と数えます。

**コマンド。** `git comit` と打つと、git は `commit` のことかと聞いてきます。git は、編集の種類ごとに違う重みをつけています。打った単語から見て、追加は 1、置き換えは 2、削除は 3、入れ替えは 0 です。人がコマンドをどう打ち間違えるかについての考えを、四つの数で表したものです。

**名簿。** 顧客、患者、有権者などの名簿が二つあり、両方に載っている人を探します。[ジャロとウィンクラー](learn-jaro-winkler.md)が取り組んだ問題です。比べるのは名前だけではありません。誕生日や住所も手がかりになります。

**DNA とタンパク質。** Needleman と Wunsch は、1970 年に、タンパク質どうしを並べて比べ、似ているところを調べる方法を発表しました。ここでの編集は、長い世代のあいだに起きた変化を表します。起こりやすい置き換えと起こりにくい置き換えがあるので、重みを変えます。1981 年には、Temple Smith と Michael Waterman が、長い並び二つの中から、いちばんよく合う**部分**を見つけられるようにしました。

**ファイルの変更点。** `git diff` は、1 行を 1 文字のように扱い、[追加と削除](learn-within-k-edits.md#git-diff-も同じ考え方)だけで片方の版をもう片方に変える、短い手順を探します。

**丸写しの発見。** これは、距離だけではうまくいきません。段落を一つ動かすと、丸写しでも、編集は何百回にもなります。プログラムの丸写しを調べる Moss というサービスでは、文章を、少しずつ重なる短い部分に切り、その中から選んだものどうしを比べます。編集距離が役に立つのは、その後、見つかった 2 か所をくわしく比べるときです。

**音声認識と文字認識。** 話した言葉を文字にするプログラムは、どのくらい正確でしょうか。正しい文と、文字ではなく単語ごとに比べます。編集の回数を、**正しい**文の単語の数で割ったものが、**単語誤り率**です。

- 正しい文：`the ferry to Victoria leaves at nine`
- 聞き取った文：`the fairy to Victoria leaves nine`

一つが別の単語になり、一つが抜けました。7 語に対して編集が 2 回なので、28.6% です。だれも言っていない単語がたくさん加わると、100% を超えることもあります。

**データベース。** PostgreSQL には `fuzzystrmatch` という拡張機能があり、`levenshtein` という関数と、上限を指定できる関数が入っています。

## 向いていない場面

編集距離が見ているのは、文字だけです。音は聞こえませんし、意味もわかりません。

| 知りたいこと | うまくいかない例 | 代わりに使うもの |
|---|---|---|
| **音**が似ているか | `Smith` と `Schmidt` は 4 文字違い | Soundex や Metaphone、または発音の比較 |
| **意味**が同じか | `car`（車）は、`automobile`（自動車）とは 10 文字違い、`cat`（猫）とは 1 文字違い | 同じ意味の言葉の一覧、または意味を比べる言語モデル |
| **指がすべった**のか | `e` を `r` と打っても、`p` と打っても、同じ 1 回。`r` は隣のキーなのに | 文字ごとに違う重み。実際の間違いから決める |
| **近い数**か | `100` と `900` は 1 文字違い | 引き算 |
| 片方がもう片方の**一部**か | `ice cream` から `green tea ice cream` は 10 文字違い | 部分の検索、または[単語ごとの比較](learn-other-measures.md#文を単語ごとに比べる) |

**音**を符号で表す方法は、コンピューターより前からあります。Robert Russell は 1918 年に、名前を音で並べる索引の特許を取りました。それをもとにした Soundex では、最初の文字を残し、残りを、似た音のグループ分けに沿って 3 桁の数字にします。足りない桁は 0 で埋めます。`Smith`、`Smyth`、`Schmidt` は、どれも S530 になります。英語の名前のために作られたものなので、ほかの言語にはあまり向きません。

**間違いから重みを決める**方法は、2000 年に Eric Brill と Robert Moore が試しました。間違いと正しいつづりの組をたくさん使って、ある文字の並びが別の並びに（たとえば `ph` が `f` に）書き間違えられる確率を、プログラムに学ばせました。その結果、それまでの方法よりも、はっきりと正確に訂正できました。

### 日本語の読み

日本語は、読みを打ってから漢字に変換します。ですから、よくある間違いは、1 文字の打ち間違いではなく、変換の間違いです。読みは合っているのに、単語が違います。

`以外` と `意外` は、どちらも「いがい」と読みます。文字で比べると 1 文字違いで、2 文字の単語なので、半分が違うことになります。読みで比べれば、同じです。`田中` と `山中` も 1 文字違いですが、こちらは別の名字です。

ですから、単語といっしょに読みも保存しておき、読みでも比べてください。やり方は、[日本語の単語を探す](japanese-words.md#読みと表記の両方で探す)にあります。

## 「1 文字」とは何か

ここまで、「文字」という言葉を、わかりきったもののように使ってきました。英語なら、それで困りません。ほかの文字では、何を 1 文字とするかを決める必要があります。

**アクセント記号。** `é` には、二つの保存のしかたがあります。1 文字として保存する方法と、`e` の後に、上に重なるアクセント記号を続ける方法です。見た目は同じでも、2 文字違います。Unicode には、これを同じ形にそろえる決まりがあります。**正規化**といいます。比べる前に、必ずそろえてください。`resume` で `résumé` が見つかってもよいかどうかは、別の話です。フランス語では、`ou`（または）と `où`（どこ）は別の単語です。でも、検索では、アクセント記号を省いて打つ人がたくさんいます。ブラジルのポルトガル語の文章で間違いを数えた研究では、およそ半分が、アクセント記号などに関係していました。

**韓国語。** ハングルの 1 文字は、二つ以上の字母を組み合わせたものです。`한국`（韓国）と `미국`（米国）は、2 文字のうち 1 文字が違うので、距離は 1 です。字母に分けて比べると、3 になります。打ち間違いを見つけたいなら、分けて比べてください。キーボードでは、字母を一つずつ打つからです。

**日本語。** 漢字 1 文字には、アルファベット数文字分の情報があります。その分、1 文字の違いも重くなります。仮名は、アルファベットに近いものです。先に決めておきたいことが、三つあります。

- `カレー` と `かれー` は、同じでしょうか。片仮名と平仮名は、同じ音を表します。何も決めなければ、2 文字違いです。
- `か` と `が` は、濁点が付いただけの同じ文字でしょうか、別の文字でしょうか。ふつうの保存のしかたでは、1 文字違いです。
- 長音記号は、付いたり付かなかったりします。`サーバー` と `サーバ` は、どちらもよく見かけます。1 文字違いです。

打ち方の癖も、間違いに表れます。キー入力を調べた研究によると、日本語では、`tokoro` を `kotoro` と打つように、仮名 1 文字分をまるごと入れ替える間違いもよくあるそうです。仮名なら、`ところ` が `ことろ` になるので、入れ替え 1 回です。ローマ字では 2 回の編集になり、隣り合う文字の入れ替えにはなりません。

**絵文字。** 🍣 は 1 文字に見えます。JavaScript では、二つの単位（コード単位）で保存されています。三人家族の 👩‍👩‍👧 は、八つです。このライブラリは、JavaScript の `length` と同じように、この単位で数えます。ですから、絵文字を一つ別のものに変えると、距離が 1 になることも、それより大きくなることもあります。くわしくは、[注意点と制限](notes-and-limits.md#1-文字の数え方)をご覧ください。

```ts
import { distance, fold, osaDistance } from "@johnmorrisdotca/ludishtein-match";

console.log(distance("résumé", "resume"), distance(fold("résumé"), fold("resume")));
// 2 0
console.log(distance("한국", "미국"), distance("한국".normalize("NFD"), "미국".normalize("NFD")));
// 1 3
console.log(osaDistance("ことろ", "ところ"), osaDistance("kotoro", "tokoro"));
// 1 2
```

## 出典

- Elasticsearch, [Fuzzy query](https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-fuzzy-query)、Apache Lucene, [FuzzyQuery](https://lucene.apache.org/core/10_0_0/core/org/apache/lucene/search/FuzzyQuery.html)
- git のソースコード。四つの重みは [help.c](https://github.com/git/git/blob/master/help.c)、計算方法は [levenshtein.c](https://github.com/git/git/blob/master/levenshtein.c) にあります。
- Saul B. Needleman, Christian D. Wunsch, *Journal of Molecular Biology* 48(3), 1970, 443–453 ページ。[doi:10.1016/0022-2836(70)90057-4](https://doi.org/10.1016/0022-2836%2870%2990057-4)
- Temple F. Smith, Michael S. Waterman, "Identification of common molecular subsequences", *Journal of Molecular Biology* 147(1), 1981, 195–197 ページ。[doi:10.1016/0022-2836(81)90087-5](https://doi.org/10.1016/0022-2836%2881%2990087-5)
- Saul Schleimer, Daniel S. Wilkerson, Alex Aiken, "Winnowing: Local Algorithms for Document Fingerprinting", *SIGMOD 2003*. [著者による公開版](https://theory.stanford.edu/~aiken/publications/papers/sigmod03.pdf)。Moss のしくみ。
- Daniel Jurafsky, James H. Martin, [*Speech and Language Processing*](https://web.stanford.edu/~jurafsky/slp3/)、第 3 版の草稿。単語誤り率は、音声認識の章にあります。
- PostgreSQL, [fuzzystrmatch](https://www.postgresql.org/docs/current/fuzzystrmatch.html)
- Esko Ukkonen, "Algorithms for Approximate String Matching", *Information and Control* 64, 1985. [著者による公開版](https://www.cs.helsinki.fi/u/ukkonen/InfCont85.PDF)。表を見つけた人たちの名前は、102 ページにあります。
- [`git diff` の説明書](https://git-scm.com/docs/git-diff)。いちばん短い道を必ず見つけたいときは、`--minimal` を付けます。
- Soundex の規則：アメリカ国立公文書館, [Soundex System](https://www.archives.gov/research/census/soundex)
- Robert C. Russell, "Index"、米国特許 1,261,167、1918 年。[patents.google.com](https://patents.google.com/patent/US1261167A/en)
- Eric Brill, Robert C. Moore, "An Improved Error Model for Noisy Channel Spelling Correction", *ACL 2000*. [aclanthology.org](https://aclanthology.org/P00-1037.pdf)
- Priscila A. Gimenes, Norton T. Roman, Ariadne M. B. R. Carvalho, "Spelling Error Patterns in Brazilian Portuguese", *Computational Linguistics* 41(1), 2015, 175–183 ページ。[aclanthology.org](https://aclanthology.org/J15-1011.pdf)
- Yukino Baba, Hisami Suzuki, "How Are Spelling Errors Generated and Corrected?", *ACL 2012*. [aclanthology.org](https://aclanthology.org/P12-2073.pdf)
- [Unicode Normalization Forms](https://www.unicode.org/reports/tr15/)、Unicode Standard Annex 15。
- 年表の年は、ほかのページと[用語集](learn-glossary.md#もっと読む)に挙げた論文のものです。
