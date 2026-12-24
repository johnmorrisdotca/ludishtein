---
title: "Learn 11: Glossary and further reading"
section: learn
order: 38
description: "Every term of the Learn pages in one line, in English and Japanese, and the papers and free explanations to read next."
---

One line for each term, with the Japanese beside it. The links go to the page that explains it.

## Measures

| English | 日本語 | In one line |
|---|---|---|
| Edit | 編集 | One small change: [add, remove or replace a letter](learn-edit-distance.md#three-small-changes). |
| Edit distance | 編集距離 | The smallest number of edits that turns one string into the other. |
| Measure | 計算方法 | A rule that turns two strings into one number. |
| Score | スコア | The number that a measure gives, usually a similarity with a maximum of 1 or 100. |
| Levenshtein distance | レーベンシュタイン距離 | The edit distance with only those three edits, each of which costs 1. |
| Swap, transposition | 隣り合う文字の入れ替え | Two neighbouring letters change places, [counted as one edit](learn-damerau-levenshtein.md#a-swap-is-one-mistake). |
| Optimal string alignment, OSA | 最適文字列アライメント（OSA） | Swaps count as one edit, and swapped letters are not touched again. |
| Damerau-Levenshtein distance | ダメラウ・レーベンシュタイン距離 | Swaps count as one edit, and editing may go on between the swapped letters. |
| Hamming distance | ハミング距離 | The number of positions that differ, for [strings of the same length](learn-other-measures.md#hamming-how-many-positions-differ). |
| Longest common subsequence, LCS | 最長共通部分列（LCS） | The longest text that is left in both when letters are crossed out. |
| Indel distance | Indel 距離 | The edit distance with only adding and removing. |
| Jaro | ジャロ | A similarity from 0 to 1, based on [the same letters at about the same position](learn-jaro-winkler.md#jaro-by-hand-martha-and-marhta). |
| Jaro-Winkler | ジャロ・ウィンクラー | Jaro with a bonus for the same start. |
| Window | ウィンドウ | How far apart two letters may be and still match, in Jaro. |
| Transpositions (in Jaro) | 転置 | Half the number of matching letters that are out of order. |
| Similarity | 類似度 | A number that is higher the closer two strings are. |
| Ratio | 比率（レシオ） | [A similarity out of 100](learn-other-measures.md#from-a-distance-to-a-similarity), calculated from the Indel distance. |
| Token | トークン | One word of a phrase, once the phrase has been split. |
| Word error rate, WER | 単語誤り率（WER） | [Edits by whole words](learn-where-it-is-used.md#where-it-is-used), divided by the number of words in the correct text. |
| Triangle inequality | 三角不等式 | Going straight is [never longer than a detour](learn-damerau-levenshtein.md#the-triangle-rule). |

## Calculating the distance

| English | 日本語 | In one line |
|---|---|---|
| Dynamic programming | 動的計画法 | Solve the small parts first, write the answers down, and [build the large answer](learn-edit-distance.md#a-table-that-always-works) from them. |
| Cell, row, column | マス、行、列 | One value of the table, and the lines it is in. |
| Diagonal | 対角線 | The cells that lie on a slanting line, one down and one to the right each time. |
| Band | 帯 | The cells near the diagonal, [the only ones needed](learn-fast-comparison.md#a-band-is-enough) when there is a limit. |
| Furthest point | いちばん先の点 | The last cell on a diagonal that [a given number of edits can reach](learn-within-k-edits.md#the-furthest-points). |
| Limit, k | 編集距離の上限、k | The largest number of edits you accept. |
| Lower bound | 下限 | A number that the answer cannot be below. |
| Bit-parallel | ビット並列 | [Many cells in the bits of one number](learn-fast-comparison.md#a-whole-column-in-one-number), processed at once. |
| SIMD | SIMD | One instruction that works on a row of numbers. |

## Searching a list

| English | 日本語 | In one line |
|---|---|---|
| Fuzzy search | あいまい検索 | A search that also finds words that are not spelled exactly the same. |
| Candidate | 候補 | A word that has not been ruled out yet, and still has to be compared. |
| Filter | ふるい分け | [A cheap question](learn-searching-a-list.md#two-cheap-questions) that rules words out before they are compared. |
| BK-tree | BK 木 | [A tree](learn-searching-a-list.md#a-tree-of-distances) in which every branch is marked with a distance. |
| Trie | トライ木 | A tree of letters, in which words with the same start share a branch. |
| Levenshtein automaton | レーベンシュタイン・オートマトン | A small machine that reads a word and says whether it is within the limit. |
| Deletion list | 文字を抜いた形の一覧 | Every word with letters taken out, [stored beforehand](learn-searching-a-list.md#lists-of-deletions). |
| Piece, segment | 断片 | [A part of a word](learn-searching-a-list.md#pieces) that is looked up whole. |
| Pigeonhole principle | 鳩の巣原理 | k edits [cannot spoil k + 1 pieces](learn-why-no-word-is-missed.md#one-piece-stays-whole), if a swap counts as two edits. |
| Near-duplicates | 重複の候補 | Entries of one list that are [probably the same thing](finding-duplicates.md). |
| Record linkage | 名寄せ | Finding the same person or thing in two lists. |

## Letters

| English | 日本語 | In one line |
|---|---|---|
| Code unit | コード単位 | What JavaScript counts as [one character](notes-and-limits.md#what-counts-as-a-character): 16 bits. |
| Normalization | 正規化 | Bringing [texts that look the same](learn-where-it-is-used.md#what-is-a-letter) to one stored form. |
| Soundex | Soundex（サウンデックス） | A code of one letter and three digits for how an English name sounds. |
| Reading | 読み | How a Japanese word is pronounced, written in kana. |

## Further reading

### The papers

In the order in which they appeared. Where there is a free copy, the link goes to it.

- R. W. Hamming, "Error Detecting and Error Correcting Codes", *Bell System Technical Journal* 29(2), 1950, pages 147–160. [archive.org](https://archive.org/details/bstj29-2-147)
- Fred J. Damerau, "A technique for computer detection and correction of spelling errors", *Communications of the ACM* 7(3), 1964, pages 171–176. [doi:10.1145/363958.363994](https://doi.org/10.1145/363958.363994)
- V. I. Levenshtein, "Binary codes capable of correcting deletions, insertions, and reversals", in Russian in *Doklady Akademii Nauk SSSR* 163(4), 1965, pages 845–848, [mathnet.ru](https://www.mathnet.ru/eng/dan31411); in English in *Soviet Physics Doklady* 10(8), 1966, pages 707–710.
- T. K. Vintsyuk, "Speech discrimination by dynamic programming", *Cybernetics* 4(1), 1968, pages 52–57. [doi:10.1007/BF01074755](https://doi.org/10.1007/BF01074755)
- Saul B. Needleman and Christian D. Wunsch, "A general method applicable to the search for similarities in the amino acid sequence of two proteins", *Journal of Molecular Biology* 48(3), 1970, pages 443–453. [doi:10.1016/0022-2836(70)90057-4](https://doi.org/10.1016/0022-2836%2870%2990057-4)
- W. A. Burkhard and R. M. Keller, "Some approaches to best-match file searching", *Communications of the ACM* 16(4), 1973, pages 230–236. [doi:10.1145/362003.362025](https://doi.org/10.1145/362003.362025)
- Robert A. Wagner and Michael J. Fischer, "The String-to-String Correction Problem", *Journal of the ACM* 21(1), 1974, pages 168–173. [doi:10.1145/321796.321811](https://doi.org/10.1145/321796.321811)
- Roy Lowrance and Robert A. Wagner, "An Extension of the String-to-String Correction Problem", *Journal of the ACM* 22(2), 1975, pages 177–183. [A free copy](https://www.lemoda.net/text-fuzzy/lowrance-wagner/lowrance-wagner.pdf)
- William J. Masek and Michael S. Paterson, "A faster algorithm computing string edit distances", *Journal of Computer and System Sciences* 20(1), 1980, pages 18–31. [doi:10.1016/0022-0000(80)90002-1](https://doi.org/10.1016/0022-0000%2880%2990002-1)
- M. Mor and A. S. Fraenkel, "A hash code method for detecting and correcting spelling errors", *Communications of the ACM* 25(12), 1982, pages 935–938. [doi:10.1145/358728.358752](https://doi.org/10.1145/358728.358752)
- Esko Ukkonen, "Algorithms for Approximate String Matching", *Information and Control* 64, 1985, pages 100–118. [Author's copy](https://www.cs.helsinki.fi/u/ukkonen/InfCont85.PDF)
- Eugene W. Myers, "An O(ND) difference algorithm and its variations", *Algorithmica* 1, 1986, pages 251–266. [doi:10.1007/BF01840446](https://doi.org/10.1007/BF01840446)
- Matthew A. Jaro, "Advances in Record-Linkage Methodology as Applied to Matching the 1985 Census of Tampa, Florida", *Journal of the American Statistical Association* 84(406), 1989, pages 414–420. [doi:10.1080/01621459.1989.10478785](https://doi.org/10.1080/01621459.1989.10478785)
- William E. Winkler, "String Comparator Metrics and Enhanced Decision Rules in the Fellegi-Sunter Model of Record Linkage", 1990. [eric.ed.gov](https://files.eric.ed.gov/fulltext/ED325505.pdf)
- Karen Kukich, "Techniques for automatically correcting words in text", *ACM Computing Surveys* 24(4), 1992, pages 377–439. [doi:10.1145/146370.146380](https://doi.org/10.1145/146370.146380). A survey of spelling correction up to then, with what was known about the mistakes people make.
- Gene Myers, "A fast bit-vector algorithm for approximate string matching based on dynamic programming", *Journal of the ACM* 46(3), 1999, pages 395–415. [doi:10.1145/316542.316550](https://doi.org/10.1145/316542.316550)
- Gonzalo Navarro, "A guided tour to approximate string matching", *ACM Computing Surveys* 33(1), 2001, pages 31–88. [Author's copy](https://users.dcc.uchile.cl/~gnavarro/ps/acmcs01.1.pdf)
- Klaus U. Schulz and Stoyan Mihov, "Fast string correction with Levenshtein automata", *International Journal on Document Analysis and Recognition* 5(1), 2002, pages 67–85. [doi:10.1007/s10032-002-0082-8](https://doi.org/10.1007/s10032-002-0082-8)
- Heikki Hyyrö, "A Bit-Vector Algorithm for Computing Levenshtein and Damerau Edit Distances", *Nordic Journal of Computing* 10(1), 2003. [The conference version](https://gwern.net/doc/cs/algorithm/2003-hyyro.pdf)
- T. Bocek, E. Hunt and B. Stiller, "Fast similarity search in large dictionaries", technical report, University of Zurich, 2007. Described in [arXiv:1008.1191](https://arxiv.org/abs/1008.1191).
- Guoliang Li, Dong Deng, Jiannan Wang and Jianhua Feng, "Pass-Join: A Partition-based Method for Similarity Joins", *Proceedings of the VLDB Endowment* 5(3), 2011, pages 253–264. [arXiv:1111.7171](https://arxiv.org/abs/1111.7171)
- Wolf Garbe, "1000x Faster Spelling Correction algorithm", 2012. [seekstorm.com](https://seekstorm.com/blog/1000x-spelling-correction/)
- Mark P. J. van der Loo, "The stringdist Package for Approximate String Matching", *The R Journal* 6(1), 2014, pages 111–122. [journal.r-project.org](https://journal.r-project.org/articles/RJ-2014-011/)
- Arturs Backurs and Piotr Indyk, "Edit Distance Cannot Be Computed in Strongly Subquadratic Time (unless SETH is false)", *STOC 2015*, pages 51–58. [arXiv:1412.0348](https://arxiv.org/abs/1412.0348)

[References and credits](references.md) lists what this library itself is built on.

### Free explanations

- **Peter Norvig, [How to Write a Spelling Corrector](https://norvig.com/spell-correct.html).** A complete spelling corrector on one page, which also takes into account how common each word is. The best thing to read after these pages.
- **Daniel Jurafsky and James H. Martin, [*Speech and Language Processing*, chapter 2](https://web.stanford.edu/~jurafsky/slp3/2.pdf).** The table again, as a university textbook teaches it.
- **Nick Johnson, [BK-Trees](http://blog.notdot.net/2007/4/Damn-Cool-Algorithms-Part-1-BK-Trees) and [Levenshtein Automata](http://blog.notdot.net/2010/07/Damn-Cool-Algorithms-Levenshtein-Automata).** Both ways of searching a list, with programs.
- **Wikipedia,** with many more references: [Edit distance](https://en.wikipedia.org/wiki/Edit_distance), [Levenshtein distance](https://en.wikipedia.org/wiki/Levenshtein_distance), [Damerau-Levenshtein distance](https://en.wikipedia.org/wiki/Damerau%E2%80%93Levenshtein_distance), [Jaro-Winkler distance](https://en.wikipedia.org/wiki/Jaro%E2%80%93Winkler_distance), [Hamming distance](https://en.wikipedia.org/wiki/Hamming_distance), [Longest common subsequence](https://en.wikipedia.org/wiki/Longest_common_subsequence), [Approximate string matching](https://en.wikipedia.org/wiki/Approximate_string_matching).
