---
title: "Learn 11：用語集と、もっと読みたい人のために"
section: learn
order: 38
description: "Learn の各ページに出てくる言葉を、日本語と英語の名前を並べて、1 行で説明します。元になった論文と、無料で読める解説も紹介します。"
---

言葉ごとに、英語と 1 行の説明を付けました。リンク先は、くわしく説明しているページです。

## 比べ方

| 日本語 | English | 説明 |
|---|---|---|
| 編集 | Edit | 小さな変更一つ。[1 文字の追加、削除、置き換え](learn-edit-distance.md#3-種類の編集)。 |
| 編集距離 | Edit distance | 片方をもう片方に変えるのに必要な、いちばん少ない編集の回数。 |
| 計算方法 | Measure | 二つの文字列から、違いや近さを表す数を出す決まり。 |
| スコア | Score | 計算して出てきた数。たいていは、1 か 100 がいちばん高い類似度。 |
| レーベンシュタイン距離 | Levenshtein distance | 上の 3 種類の編集を、どれも 1 回と数える編集距離。 |
| 隣り合う文字の入れ替え | Swap, transposition | 隣り合う 2 文字の順番が逆になること。[1 回の編集と数える](learn-damerau-levenshtein.md#入れ替えは-1-回の間違い)ことがある。 |
| 最適文字列アライメント（OSA） | Optimal string alignment | 入れ替えを 1 回と数える。入れ替えた文字には、もう手を加えない。 |
| ダメラウ・レーベンシュタイン距離 | Damerau-Levenshtein distance | 入れ替えを 1 回と数える。入れ替えた文字の間も編集してよい。 |
| ハミング距離 | Hamming distance | [同じ長さの文字列](learn-other-measures.md#ハミング距離違う位置を数える)で、文字が違う位置の数。 |
| 最長共通部分列（LCS） | Longest common subsequence | それぞれから文字を消していって、両方に同じように残せる、いちばん長い並び。 |
| Indel 距離 | Indel distance | 追加と削除だけを使う編集距離。 |
| ジャロ | Jaro | [近い位置にある同じ文字](learn-jaro-winkler.md#ジャロを手で計算するmartha-と-marhta)から計算する、0 から 1 の類似度。 |
| ジャロ・ウィンクラー | Jaro-Winkler | ジャロに、先頭が同じときの加点を足したもの。 |
| ウィンドウ | Window | ジャロで、2 文字がどのくらい離れていても一致とみなすか。 |
| 転置（ジャロ） | Transpositions | 一致した文字のうち、順番が違うものの数の半分。 |
| 類似度 | Similarity | 似ているほど大きくなる数。 |
| 比率（レシオ） | Ratio | Indel 距離から計算する、[100 までの類似度](learn-other-measures.md#距離から類似度へ)。 |
| トークン | Token | 文を区切ってできた単語。 |
| 単語誤り率（WER） | Word error rate | [単語ごとの編集の回数](learn-where-it-is-used.md#使われている場面)を、正しい文の単語の数で割ったもの。 |
| 三角不等式 | Triangle inequality | まっすぐ行く道は、[寄り道より長くならない](learn-damerau-levenshtein.md#三角形の決まり)という決まり。 |

## 計算のしかた

| 日本語 | English | 説明 |
|---|---|---|
| 動的計画法 | Dynamic programming | 小さい問題から先に解いて答えを書いておき、それを使って[大きい問題を解く](learn-edit-distance.md#いつでも使える表)方法。 |
| マス、行、列 | Cell, row, column | 表の値一つと、その横と縦の並び。 |
| 対角線 | Diagonal | 右へ一つ、下へ一つずつ進む、斜めのマスの並び。 |
| 帯 | Band | 対角線に近いマス。上限があれば、[ここだけを計算すればよい](learn-fast-comparison.md#帯だけを計算する)。 |
| いちばん先の点 | Furthest point | [決まった回数の編集](learn-within-k-edits.md#いちばん先の点)で、対角線の上で届く、いちばん先のマス。 |
| 編集距離の上限、k | Limit | 許す編集の回数。 |
| 下限 | Lower bound | 答えがそれより小さくなることはない、という数。 |
| ビット並列 | Bit-parallel | たくさんのマスを[一つの数のビットに入れて](learn-fast-comparison.md#1-列を一つの数に詰める)、一度に計算すること。 |
| SIMD | SIMD | 一つの命令で、並んだ数をまとめて計算するしくみ。 |

## リストの探し方

| 日本語 | English | 説明 |
|---|---|---|
| あいまい検索 | Fuzzy search | 少し違う書き方のものも見つける検索。 |
| 候補 | Candidate | まだ外れていない単語。これから比べる必要がある。 |
| ふるい分け | Filter | 比べる前に、[簡単な問い](learn-searching-a-list.md#手間のかからない二つの問い)で単語を外すこと。 |
| BK 木 | BK-tree | 枝ごとに距離を書いた[木](learn-searching-a-list.md#距離でつくる木)。 |
| トライ木 | Trie | 文字の木。先頭が同じ単語は、その部分をいっしょに使う。 |
| レーベンシュタイン・オートマトン | Levenshtein automaton | 単語を読んで、上限以内かどうかを答える小さな機械。 |
| 文字を抜いた形の一覧 | Deletion list | 単語から文字を抜いた形を、[前もって全部覚えておいたもの](learn-searching-a-list.md#文字を抜いた形の一覧)。 |
| 断片 | Piece, segment | 元のまま残っているかを調べる、[単語の一部分](learn-searching-a-list.md#断片)。 |
| 鳩の巣原理 | Pigeonhole principle | ここでは、k 回の編集で [k + 1 個の断片を全部壊すことはできない](learn-why-no-word-is-missed.md#断片が一つは元のまま残る理由)、ということ。ただし、入れ替えは 2 回の編集と数える。 |
| 重複の候補 | Near-duplicates | 一つのリストの中で、[同じものらしい](finding-duplicates.md)単語の組。 |
| 名寄せ | Record linkage | 二つの名簿から、同じ人や同じものを見つけること。 |

## 文字

| 日本語 | English | 説明 |
|---|---|---|
| コード単位 | Code unit | JavaScript が [1 文字](notes-and-limits.md#1-文字の数え方)と数えるもの。16 ビット。 |
| 正規化 | Normalization | [見た目が同じ文字](learn-where-it-is-used.md#1-文字とは何か)を、同じ保存のしかたにそろえること。 |
| Soundex（サウンデックス） | Soundex | 英語の名前の音を、1 文字と 3 桁の数字で表す符号。 |
| 読み | Reading | 単語の発音を仮名で書いたもの。 |

## もっと読む

### 論文

発表された順に並べました。無料で読めるものは、そこにリンクしています。どれも英語です（レーベンシュタインの原文はロシア語）。

- R. W. Hamming, "Error Detecting and Error Correcting Codes", *Bell System Technical Journal* 29(2), 1950, 147–160 ページ。[archive.org](https://archive.org/details/bstj29-2-147)
- Fred J. Damerau, "A technique for computer detection and correction of spelling errors", *Communications of the ACM* 7(3), 1964, 171–176 ページ。[doi:10.1145/363958.363994](https://doi.org/10.1145/363958.363994)
- V. I. Levenshtein, "Binary codes capable of correcting deletions, insertions, and reversals"。ロシア語の原文は *Doklady Akademii Nauk SSSR* 163(4), 1965, 845–848 ページ：[mathnet.ru](https://www.mathnet.ru/eng/dan31411)。英訳は *Soviet Physics Doklady* 10(8), 1966, 707–710 ページ。
- T. K. Vintsyuk, "Speech discrimination by dynamic programming", *Cybernetics* 4(1), 1968, 52–57 ページ。[doi:10.1007/BF01074755](https://doi.org/10.1007/BF01074755)
- Saul B. Needleman, Christian D. Wunsch, "A general method applicable to the search for similarities in the amino acid sequence of two proteins", *Journal of Molecular Biology* 48(3), 1970, 443–453 ページ。[doi:10.1016/0022-2836(70)90057-4](https://doi.org/10.1016/0022-2836%2870%2990057-4)
- W. A. Burkhard, R. M. Keller, "Some approaches to best-match file searching", *Communications of the ACM* 16(4), 1973, 230–236 ページ。[doi:10.1145/362003.362025](https://doi.org/10.1145/362003.362025)
- Robert A. Wagner, Michael J. Fischer, "The String-to-String Correction Problem", *Journal of the ACM* 21(1), 1974, 168–173 ページ。[doi:10.1145/321796.321811](https://doi.org/10.1145/321796.321811)
- Roy Lowrance, Robert A. Wagner, "An Extension of the String-to-String Correction Problem", *Journal of the ACM* 22(2), 1975, 177–183 ページ。[無料で読める版](https://www.lemoda.net/text-fuzzy/lowrance-wagner/lowrance-wagner.pdf)
- William J. Masek, Michael S. Paterson, "A faster algorithm computing string edit distances", *Journal of Computer and System Sciences* 20(1), 1980, 18–31 ページ。[doi:10.1016/0022-0000(80)90002-1](https://doi.org/10.1016/0022-0000%2880%2990002-1)
- M. Mor, A. S. Fraenkel, "A hash code method for detecting and correcting spelling errors", *Communications of the ACM* 25(12), 1982, 935–938 ページ。[doi:10.1145/358728.358752](https://doi.org/10.1145/358728.358752)
- Esko Ukkonen, "Algorithms for Approximate String Matching", *Information and Control* 64, 1985, 100–118 ページ。[著者による公開版](https://www.cs.helsinki.fi/u/ukkonen/InfCont85.PDF)
- Eugene W. Myers, "An O(ND) difference algorithm and its variations", *Algorithmica* 1, 1986, 251–266 ページ。[doi:10.1007/BF01840446](https://doi.org/10.1007/BF01840446)
- Matthew A. Jaro, "Advances in Record-Linkage Methodology as Applied to Matching the 1985 Census of Tampa, Florida", *Journal of the American Statistical Association* 84(406), 1989, 414–420 ページ。[doi:10.1080/01621459.1989.10478785](https://doi.org/10.1080/01621459.1989.10478785)
- William E. Winkler, "String Comparator Metrics and Enhanced Decision Rules in the Fellegi-Sunter Model of Record Linkage", 1990. [eric.ed.gov](https://files.eric.ed.gov/fulltext/ED325505.pdf)
- Karen Kukich, "Techniques for automatically correcting words in text", *ACM Computing Surveys* 24(4), 1992, 377–439 ページ。[doi:10.1145/146370.146380](https://doi.org/10.1145/146370.146380)。それまでのつづり訂正の研究と、人がする間違いについてわかっていたことのまとめ。
- Gene Myers, "A fast bit-vector algorithm for approximate string matching based on dynamic programming", *Journal of the ACM* 46(3), 1999, 395–415 ページ。[doi:10.1145/316542.316550](https://doi.org/10.1145/316542.316550)
- Gonzalo Navarro, "A guided tour to approximate string matching", *ACM Computing Surveys* 33(1), 2001, 31–88 ページ。[著者による公開版](https://users.dcc.uchile.cl/~gnavarro/ps/acmcs01.1.pdf)
- Klaus U. Schulz, Stoyan Mihov, "Fast string correction with Levenshtein automata", *International Journal on Document Analysis and Recognition* 5(1), 2002, 67–85 ページ。[doi:10.1007/s10032-002-0082-8](https://doi.org/10.1007/s10032-002-0082-8)
- Heikki Hyyrö, "A Bit-Vector Algorithm for Computing Levenshtein and Damerau Edit Distances", *Nordic Journal of Computing* 10(1), 2003. [会議で発表された版](https://gwern.net/doc/cs/algorithm/2003-hyyro.pdf)
- T. Bocek, E. Hunt, B. Stiller, "Fast similarity search in large dictionaries"、チューリッヒ大学の技術報告書、2007 年。[arXiv:1008.1191](https://arxiv.org/abs/1008.1191) で紹介されています。
- Guoliang Li, Dong Deng, Jiannan Wang, Jianhua Feng, "Pass-Join: A Partition-based Method for Similarity Joins", *Proceedings of the VLDB Endowment* 5(3), 2011, 253–264 ページ。[arXiv:1111.7171](https://arxiv.org/abs/1111.7171)
- Wolf Garbe, "1000x Faster Spelling Correction algorithm", 2012. [seekstorm.com](https://seekstorm.com/blog/1000x-spelling-correction/)
- Mark P. J. van der Loo, "The stringdist Package for Approximate String Matching", *The R Journal* 6(1), 2014, 111–122 ページ。[journal.r-project.org](https://journal.r-project.org/articles/RJ-2014-011/)
- Arturs Backurs, Piotr Indyk, "Edit Distance Cannot Be Computed in Strongly Subquadratic Time (unless SETH is false)", *STOC 2015*, 51–58 ページ。[arXiv:1412.0348](https://arxiv.org/abs/1412.0348)

このライブラリが何をもとにしているかは、[参考文献と謝辞](references.md)にあります。

### 無料で読める解説

- **Peter Norvig, [How to Write a Spelling Corrector](https://norvig.com/spell-correct.html)**（英語）。つづりを直すプログラムが、丸ごと 1 ページにおさまっています。単語がどのくらいよく使われるかも考えに入れています。Learn の次に読むなら、まずこれです。
- **Daniel Jurafsky, James H. Martin, [*Speech and Language Processing*, 第 2 章](https://web.stanford.edu/~jurafsky/slp3/2.pdf)**（英語）。同じ表を、大学の教科書がどう説明しているかがわかります。
- **Nick Johnson, [BK-Trees](http://blog.notdot.net/2007/4/Damn-Cool-Algorithms-Part-1-BK-Trees) と [Levenshtein Automata](http://blog.notdot.net/2010/07/Damn-Cool-Algorithms-Levenshtein-Automata)**（英語）。リストを探す二つの方法を、プログラムつきで説明しています。
- **ウィキペディア：** [レーベンシュタイン距離](https://ja.wikipedia.org/wiki/%E3%83%AC%E3%83%BC%E3%83%99%E3%83%B3%E3%82%B7%E3%83%A5%E3%82%BF%E3%82%A4%E3%83%B3%E8%B7%9D%E9%9B%A2)、[ダメラウ・レーベンシュタイン距離](https://ja.wikipedia.org/wiki/%E3%83%80%E3%83%A1%E3%83%A9%E3%82%A6%E3%83%BB%E3%83%AC%E3%83%BC%E3%83%99%E3%83%B3%E3%82%B7%E3%83%A5%E3%82%BF%E3%82%A4%E3%83%B3%E8%B7%9D%E9%9B%A2)、[ジャロ・ウィンクラー距離](https://ja.wikipedia.org/wiki/%E3%82%B8%E3%83%A3%E3%83%AD%E3%83%BB%E3%82%A6%E3%82%A3%E3%83%B3%E3%82%AF%E3%83%A9%E3%83%BC%E8%B7%9D%E9%9B%A2)、[ハミング距離](https://ja.wikipedia.org/wiki/%E3%83%8F%E3%83%9F%E3%83%B3%E3%82%B0%E8%B7%9D%E9%9B%A2)、[最長共通部分列問題](https://ja.wikipedia.org/wiki/%E6%9C%80%E9%95%B7%E5%85%B1%E9%80%9A%E9%83%A8%E5%88%86%E5%88%97%E5%95%8F%E9%A1%8C)、[動的計画法](https://ja.wikipedia.org/wiki/%E5%8B%95%E7%9A%84%E8%A8%88%E7%94%BB%E6%B3%95)、[トライ木](https://ja.wikipedia.org/wiki/%E3%83%88%E3%83%A9%E3%82%A4_%28%E3%83%87%E3%83%BC%E3%82%BF%E6%A7%8B%E9%80%A0%29)、[鳩の巣原理](https://ja.wikipedia.org/wiki/%E9%B3%A9%E3%81%AE%E5%B7%A3%E5%8E%9F%E7%90%86)、[三角不等式](https://ja.wikipedia.org/wiki/%E4%B8%89%E8%A7%92%E4%B8%8D%E7%AD%89%E5%BC%8F)、[名寄せ](https://ja.wikipedia.org/wiki/%E5%90%8D%E5%AF%84%E3%81%9B)。英語版は参考文献がずっと多く、[Edit distance](https://en.wikipedia.org/wiki/Edit_distance) や [Approximate string matching](https://en.wikipedia.org/wiki/Approximate_string_matching) の記事もあります。
