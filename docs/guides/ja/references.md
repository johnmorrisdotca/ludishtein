---
title: "参考文献と謝辞"
section: explanation
order: 40
description: "もとになった論文と規格、速さを比べたライブラリの作者とライセンス。"
---

論文の内容は、[Learn のページ](learn-edit-distance.md)で説明しています。どのページも、最後に出典を載せています。

## 編集距離

- Vladimir I. Levenshtein, "Binary codes capable of correcting deletions, insertions, and reversals", *Soviet Physics Doklady* 10(8), 1966, pages 707–710. 1965 年にロシア語で発表されたもの： [mathnet.ru](https://www.mathnet.ru/eng/dan31411).
- Fred J. Damerau, "A technique for computer detection and correction of spelling errors", *Communications of the ACM* 7(3), 1964, pages 171–176. [doi:10.1145/363958.363994](https://doi.org/10.1145/363958.363994)
- Robert A. Wagner and Michael J. Fischer, "The String-to-String Correction Problem", *Journal of the ACM* 21(1), 1974, pages 168–173. [doi:10.1145/321796.321811](https://doi.org/10.1145/321796.321811)
- Roy Lowrance and Robert A. Wagner, "An Extension of the String-to-String Correction Problem", *Journal of the ACM* 22(2), 1975, pages 177–183. [doi:10.1145/321879.321880](https://doi.org/10.1145/321879.321880) `damerauDistance` は、この距離です。
- Richard W. Hamming, "Error Detecting and Error Correcting Codes", *Bell System Technical Journal* 29(2), 1950, pages 147–160. [doi:10.1002/j.1538-7305.1950.tb00463.x](https://doi.org/10.1002/j.1538-7305.1950.tb00463.x)

## 速く計算する方法

- Gene Myers, "A fast bit-vector algorithm for approximate string matching based on dynamic programming", *Journal of the ACM* 46(3), 1999, pages 395–415. [doi:10.1145/316542.316550](https://doi.org/10.1145/316542.316550)
- Heikki Hyyrö, "A bit-vector algorithm for computing Levenshtein and Damerau edit distances", *Nordic Journal of Computing* 10(1), 2003, pages 29–39.
- Heikki Hyyrö, "Bit-parallel LCS-length computation revisited", *Proceedings of the 15th Australasian Workshop on Combinatorial Algorithms*, 2004, pages 16–27. `lcsLength`、`indelDistance`、`ratio` で使っています。
- Chunchun Zhao and Sartaj Sahni, "String correction using the Damerau-Levenshtein distance", *BMC Bioinformatics* 20(S11), 2019, article 277. [doi:10.1186/s12859-019-2819-0](https://doi.org/10.1186/s12859-019-2819-0) `damerauDistance` で、この論文の規則を一つ使っています。
- Guoliang Li, Dong Deng, Jiannan Wang and Jianhua Feng, "Pass-Join: A Partition-based Method for Similarity Joins", *Proceedings of the VLDB Endowment* 5(3), 2011, pages 253–264. [arXiv:1111.7171](https://arxiv.org/abs/1111.7171)
- M. Mor and A. S. Fraenkel, "A hash code method for detecting and correcting spelling errors", *Communications of the ACM* 25(12), 1982, pages 935–938. [doi:10.1145/358728.358752](https://doi.org/10.1145/358728.358752) リストの単語と入力の両方から 1 文字を抜いて探す方法です。
- T. Bocek, E. Hunt and B. Stiller, "Fast similarity search in large dictionaries", technical report, University of Zurich, 2007. 何文字か抜く場合に広げたものです。この 2 点は直接読んでいません。どちらも、次の論文で説明されています：Daniel Karch, Dennis Luxen and Peter Sanders, "Improved Fast Similarity Search in Dictionaries", 2010, [arXiv:1008.1191](https://arxiv.org/abs/1008.1191)。下の表の SymSpell も、この方法で探します。
- Eugene W. Myers, "An O(ND) difference algorithm and its variations", *Algorithmica* 1, 1986, pages 251–266. [doi:10.1007/BF01840446](https://doi.org/10.1007/BF01840446) よく似た長い文字列二つは、この論文のように両端から比べています。
- William J. Masek and Michael S. Paterson, "A faster algorithm computing string edit distances", *Journal of Computer and System Sciences* 20(1), 1980, pages 18–31. [doi:10.1016/0022-0000(80)90002-1](https://doi.org/10.1016/0022-0000%2880%2990002-1) 隣り合うマスの差が 1 を超えないことを使った方法です。
- Esko Ukkonen, "Algorithms for approximate string matching", *Information and Control* 64, 1985, pages 100–118. [doi:10.1016/S0019-9958(85)80046-2](https://doi.org/10.1016/S0019-9958%2885%2980046-2)
- Gad M. Landau and Uzi Vishkin, "Fast string matching with k differences", *Journal of Computer and System Sciences* 37(1), 1988, pages 63–78. [doi:10.1016/0022-0000(88)90045-1](https://doi.org/10.1016/0022-0000%2888%2990045-1) 上限が小さいときの比べ方は、この論文と Ukkonen の論文の考え方がもとになっています。
- Jorma Tarhio and Esko Ukkonen, "Approximate Boyer–Moore String Matching", *SIAM Journal on Computing* 22(2), 1993, pages 243–260. [doi:10.1137/0222018](https://doi.org/10.1137/0222018) 一方の文字列の文字のうち、もう一方の近い位置に同じ文字がないものを数える方法です。その数が編集の回数より多くならないことも証明しています。C++ 版と Python 版は、この方法を、範囲をさらに狭くして使い、編集の回数が上限を超える組を先に除いています。
- Petteri Jokinen, Jorma Tarhio and Esko Ukkonen, "A comparison of approximate string matching algorithms", *Software: Practice and Experience* 26(12), 1996, pages 1439–1458. [doi.org](https://doi.org/10.1002/%28SICI%291097-024X%28199612%2926%3A12%3C1439%3A%3AAID-SPE71%3E3.0.CO%3B2-1) 同じ方法を、ほかの六つの方法と並べて説明しています。
- Heikki Hyyrö, Kimmo Fredriksson and Gonzalo Navarro, "Increased bit-parallelism for approximate and multiple string matching", *ACM Journal of Experimental Algorithmics* 10, 2005. [doi:10.1145/1064546.1180617](https://doi.org/10.1145/1064546.1180617)
- Torbjørn Rognes, "Faster Smith-Waterman database searches with inter-sequence SIMD parallelisation", *BMC Bioinformatics* 12, 2011, article 221. [doi:10.1186/1471-2105-12-221](https://doi.org/10.1186/1471-2105-12-221) C++ 版では、たくさんの文字列を一つずつ別のレーンに入れて、同時に比べます。この考え方は、この論文と一つ上の論文で発表されたものです。どちらも全文は読んでいません。
- Gonzalo Navarro, "A guided tour to approximate string matching", *ACM Computing Surveys* 33(1), 2001, pages 31–88. [doi:10.1145/375360.375365](https://doi.org/10.1145/375360.375365) 最初に読むなら、この論文をおすすめします。

## よく使う単語と単語の分割

- Peter Norvig, "Natural Language Corpus Data", *Beautiful Data*（Toby Segaran、Jeff Hammerbacher 編）, O'Reilly, 2009, 第 14 章。[norvig.com](https://norvig.com/ngrams/) `splitter` は、この章と同じように、単語がどのくらいよく使われるかで、分け方を比べます。
- Mark D. Kernighan, Kenneth W. Church, William A. Gale, "A spelling correction program based on a noisy channel model", *Proceedings of COLING-90*, 1990, 205–210 ページ。[aclanthology.org](https://aclanthology.org/C90-2036/) 単語の使われやすさと、打ち間違いの起こりやすさを合わせて考える方法です。

## 人名と文

- Matthew A. Jaro, "Advances in Record-Linkage Methodology as Applied to Matching the 1985 Census of Tampa, Florida", *Journal of the American Statistical Association* 84(406), 1989, pages 414–420. [doi:10.1080/01621459.1989.10478785](https://doi.org/10.1080/01621459.1989.10478785)
- William E. Winkler, "String Comparator Metrics and Enhanced Decision Rules in the Fellegi-Sunter Model of Record Linkage", *Proceedings of the Section on Survey Research Methods*, American Statistical Association, 1990, pages 354–359. [ERIC ED325505](https://eric.ed.gov/?id=ED325505)
- SeatGeek, "FuzzyWuzzy: Fuzzy String Matching in Python", 2011. [seatgeek.com](https://chairnerd.seatgeek.com/fuzzywuzzy-fuzzy-string-matching-in-python/) スコアの計算方法は、ここから RapidFuzz を通して受け継いだものです。
- Carlos E. R. Alves, Edson N. Cáceres and Siang Wun Song, "An all-substrings common subsequence algorithm", *Discrete Applied Mathematics* 156(7), 2008, pages 1025–1035. [doi:10.1016/j.dam.2007.05.056](https://doi.org/10.1016/j.dam.2007.05.056) `partialRatio` は、同じ文字の繰り返しが多く、いつもの方法では時間がかかるときに、この方法へ切り替えます。

## 追加の計算方法

- Saul B. Needleman and Christian D. Wunsch, "A general method applicable to the search for similarities in the amino acid sequence of two proteins", *Journal of Molecular Biology* 48(3), 1970, pages 443–453. [doi:10.1016/0022-2836(70)90057-4](https://doi.org/10.1016/0022-2836%2870%2990057-4)
- T. F. Smith and M. S. Waterman, "Identification of common molecular subsequences", *Journal of Molecular Biology* 147(1), 1981, pages 195–197. [doi:10.1016/0022-2836(81)90087-5](https://doi.org/10.1016/0022-2836%2881%2990087-5)
- Osamu Gotoh, "An improved algorithm for matching biological sequences", *Journal of Molecular Biology* 162(3), 1982, pages 705–708. [doi:10.1016/0022-2836(82)90398-9](https://doi.org/10.1016/0022-2836%2882%2990398-9)
- Joshua Loving, Yozen Hernandez and Gary Benson, "BitPAl: a bit-parallel, general integer-scoring sequence alignment algorithm", *Bioinformatics* 30(22), 2014, pages 3166–3173. [doi:10.1093/bioinformatics/btu507](https://doi.org/10.1093/bioinformatics/btu507) 既定の設定のアラインメントは、この考え方で 32 マスずつ計算しています。
- Lee R. Dice, "Measures of the Amount of Ecologic Association Between Species", *Ecology* 26(3), 1945, pages 297–302. [doi:10.2307/1932409](https://doi.org/10.2307/1932409) `dice` は、この計算方法です。
- Paul Jaccard, "The Distribution of the Flora in the Alpine Zone", *New Phytologist* 11(2), 1912, pages 37–50. [doi:10.1111/j.1469-8137.1912.tb05611.x](https://doi.org/10.1111/j.1469-8137.1912.tb05611.x) `jaccard` は、この計算方法です。この論文と Dice の論文は、直接読んでいません。
- Ilaria Bartolini, Paolo Ciaccia and Marco Patella, "String Matching with Metric Trees Using an Approximate Distance", *String Processing and Information Retrieval*, 2002, pages 271–283. [doi:10.1007/3-540-45735-6_24](https://doi.org/10.1007/3-540-45735-6_24) `bagDistance` は、この距離です。
- Gwendolyn B. Moore, John L. Kuhns, Jeffrey L. Trefftzs and Christine A. Montgomery, "Accessing Individual Records from Personal Data Files Using Non-Unique Identifiers", *National Bureau of Standards Special Publication* 500-2, 1977. [doi:10.6028/NBS.SP.500-2](https://doi.org/10.6028/NBS.SP.500-2) マッチレーティング法（Match Rating）の出典として、よく挙げられるものです。直接読んでいません。
- Amos Tversky, "Features of similarity", *Psychological Review* 84(4), 1977, pages 327–352. [doi:10.1037/0033-295X.84.4.327](https://doi.org/10.1037/0033-295X.84.4.327)
- Alvaro E. Monge and Charles P. Elkan, "The field matching problem: algorithms and applications", *Proceedings of the Second International Conference on Knowledge Discovery and Data Mining*, 1996, pages 267–270. [aaai.org](https://cdn.aaai.org/KDD/1996/KDD96-044.pdf)
- John W. Ratcliff and David E. Metzener, "Pattern Matching: The Gestalt Approach", *Dr. Dobb's Journal*, July 1988, page 46.
- Ronald Fagin, Amnon Lotem and Moni Naor, "Optimal aggregation algorithms for middleware", *Journal of Computer and System Sciences* 66(4), 2003, pages 614–656. [doi:10.1016/S0022-0000(03)00026-6](https://doi.org/10.1016/S0022-0000%2803%2900026-6) `recordRanker` で、調べるデータを減らすために使っています。
- Siderite Zackwehdex, "Super Fast and Accurate string distance algorithm: Sift4", 2014. [siderite.dev](https://siderite.dev/blog/super-fast-and-accurate-string-distance.html)

## 規格

- [ECMAScript](https://tc39.es/ecma262/)：文字列とその長さの決まり。
- [Unicode Normalization Forms](https://www.unicode.org/reports/tr15/)：`fold` で使っている正規化。

## 比べたライブラリ

作者のみなさんに感謝します。

| ライブラリ | 作者 | 書かれている言語 | ライセンス |
|---|---|---|---|
| [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz) | Max Bachmann | C++（Python 用） | MIT |
| [rapidfuzz-js](https://github.com/sarunast/rapidfuzz-js) | Sarunas Tamasauskas | TypeScript | MIT |
| [rapid-fuzzy](https://github.com/derodero24/rapid-fuzzy) | derodero24 | Rust（ネイティブアドオンと WebAssembly） | MIT |
| [fastest-levenshtein](https://github.com/ka-weihe/fastest-levenshtein) | Kasper U. Weihe | TypeScript | MIT |
| [js-levenshtein](https://github.com/gustf/js-levenshtein) | Gustaf Andersson | JavaScript | MIT |
| [leven](https://github.com/sindresorhus/leven) | Sindre Sorhus | JavaScript | MIT |
| [fast-levenshtein](https://github.com/hiddentao/fast-levenshtein) | Ramesh Nair | JavaScript | MIT |
| [levenshtein-edit-distance](https://github.com/words/levenshtein-edit-distance) | Titus Wormer | JavaScript | MIT |
| [levenjs](https://github.com/mammothb/levenjs) | mammothb | JavaScript | MIT |
| [ukkonen](https://github.com/sunesimonsen/ukkonen) | Sune Simonsen | JavaScript | MIT |
| [damerau-levenshtein](https://github.com/tad-lispy/node-damerau-levenshtein) | Tadeusz Łazurski ほか | JavaScript | BSD-2-Clause |
| [fastest-damerau-levenshtein](https://github.com/nadalaba/fastest-damerau-levenshtein) | Nad Alaba | TypeScript | MIT |
| [didyoumean2](https://github.com/foray1010/didyoumean2) | foray1010 | TypeScript | MIT |
| [Talisman](https://github.com/Yomguithereal/talisman) | Guillaume Plique | JavaScript | MIT |
| [Mnemonist](https://github.com/Yomguithereal/mnemonist) | Guillaume Plique | JavaScript | MIT |
| [liblevenshtein](https://github.com/dylon/liblevenshtein-coffeescript) | Dylon Edwards | CoffeeScript | MIT |
| [SymSpell](https://github.com/wolfgarbe/SymSpell) | Wolf Garbe | C#（Rust 版は symspell_rs） | MIT |
| [symspell-ts](https://github.com/pjlsergeant/symspell-ts) | Peter Sergeant | TypeScript | MIT |
| [node-symspell](https://www.npmjs.com/package/node-symspell) | Mathieu Triay | JavaScript | MIT |
| [spellchecker-wasm](https://github.com/justinwilaby/spellchecker-wasm) | Justin Wilaby | Rust（WebAssembly） | MIT |
| [string-metrics-wasm](https://github.com/3leaps/string-metrics-wasm) | 3 Leaps | Rust（WebAssembly） | MIT |
| [distance-wasm](https://github.com/DemoMacro/nlptools) | DemoMacro | Rust（WebAssembly） | MIT |
| [strsim](https://github.com/rapidfuzz/strsim-rs) | Danny Guo、Max Bachmann | Rust | MIT |
| [rapidfuzz-rs](https://github.com/rapidfuzz/rapidfuzz-rs) | Max Bachmann | Rust | MIT または Apache-2.0 |
| [triple_accel](https://github.com/Daniel-Liu-c0deb0t/triple_accel) | Daniel Liu | Rust | MIT |
| [levenshtein-rs](https://github.com/wooorm/levenshtein-rs) | Titus Wormer | Rust | MIT |
| [edit-distance](https://github.com/febeling/edit-distance) | Florian Ebeling | Rust | Apache-2.0 |
| [editdistancek](https://github.com/nkkarpov/editdistancek) | Nikolai Karpov | Rust | MIT |
| [levenshtein_automata](https://github.com/tantivy-search/levenshtein-automata) | Paul Masurel | Rust | MIT |
| [fst](https://github.com/BurntSushi/fst) | Andrew Gallant | Rust | MIT または Unlicense |
| [bk-tree](https://github.com/eugene-bulkin/rust-bk-tree) | Eugene Bulkin | Rust | MIT |
| [symspell](https://github.com/reneklacan/symspell) | René Klačan | Rust | MIT |

特に二つを挙げておきます。このライブラリのスコアは、**RapidFuzz** に合わせています。テストでは、プログラムで作った 20,000 組の文字列について、RapidFuzz 4.0.1 の結果と比べています。**fastest-levenshtein** は、JavaScript だけで単語二つをどれだけ速く比べられるかを示しました。32 文字までの単語では、`distance` も、fastest-levenshtein で知られている Myers の方法を使っています。

StringZilla は比べていません。JavaScript 用のパッケージに、編集距離の関数がないためです。
