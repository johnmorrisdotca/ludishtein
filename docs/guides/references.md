---
title: "References and credits"
section: explanation
order: 40
description: "The papers and standards behind the package, and the packages in the benchmarks, with their authors and licences."
---

The [Learn pages](learn-edit-distance.md) explain what is in these papers, and each ends with the sources it used.

## The distance

- Vladimir I. Levenshtein, "Binary codes capable of correcting deletions, insertions, and reversals", *Soviet Physics Doklady* 10(8), 1966, pages 707–710. First published in Russian in 1965: [mathnet.ru](https://www.mathnet.ru/eng/dan31411).
- Fred J. Damerau, "A technique for computer detection and correction of spelling errors", *Communications of the ACM* 7(3), 1964, pages 171–176. [doi:10.1145/363958.363994](https://doi.org/10.1145/363958.363994)
- Robert A. Wagner and Michael J. Fischer, "The String-to-String Correction Problem", *Journal of the ACM* 21(1), 1974, pages 168–173. [doi:10.1145/321796.321811](https://doi.org/10.1145/321796.321811)
- Roy Lowrance and Robert A. Wagner, "An Extension of the String-to-String Correction Problem", *Journal of the ACM* 22(2), 1975, pages 177–183. [doi:10.1145/321879.321880](https://doi.org/10.1145/321879.321880) This is `damerauDistance`.
- Richard W. Hamming, "Error Detecting and Error Correcting Codes", *Bell System Technical Journal* 29(2), 1950, pages 147–160. [doi:10.1002/j.1538-7305.1950.tb00463.x](https://doi.org/10.1002/j.1538-7305.1950.tb00463.x)

## Making it fast

- Gene Myers, "A fast bit-vector algorithm for approximate string matching based on dynamic programming", *Journal of the ACM* 46(3), 1999, pages 395–415. [doi:10.1145/316542.316550](https://doi.org/10.1145/316542.316550)
- Heikki Hyyrö, "A bit-vector algorithm for computing Levenshtein and Damerau edit distances", *Nordic Journal of Computing* 10(1), 2003, pages 29–39.
- Heikki Hyyrö, "Bit-parallel LCS-length computation revisited", *Proceedings of the 15th Australasian Workshop on Combinatorial Algorithms*, 2004, pages 16–27. This is behind `lcsLength`, `indelDistance` and `ratio`.
- Chunchun Zhao and Sartaj Sahni, "String correction using the Damerau-Levenshtein distance", *BMC Bioinformatics* 20(S11), 2019, article 277. [doi:10.1186/s12859-019-2819-0](https://doi.org/10.1186/s12859-019-2819-0) `damerauDistance` uses a rule from it.
- Guoliang Li, Dong Deng, Jiannan Wang and Jianhua Feng, "Pass-Join: A Partition-based Method for Similarity Joins", *Proceedings of the VLDB Endowment* 5(3), 2011, pages 253–264. [arXiv:1111.7171](https://arxiv.org/abs/1111.7171)
- M. Mor and A. S. Fraenkel, "A hash code method for detecting and correcting spelling errors", *Communications of the ACM* 25(12), 1982, pages 935–938. [doi:10.1145/358728.358752](https://doi.org/10.1145/358728.358752) Searching a list with one letter removed, on both sides.
- T. Bocek, E. Hunt and B. Stiller, "Fast similarity search in large dictionaries", technical report, University of Zurich, 2007. The same for several letters. We have read neither of these two. Both are described by Daniel Karch, Dennis Luxen and Peter Sanders in "Improved Fast Similarity Search in Dictionaries", 2010, [arXiv:1008.1191](https://arxiv.org/abs/1008.1191). SymSpell, one of the packages below, searches this way.
- Eugene W. Myers, "An O(ND) difference algorithm and its variations", *Algorithmica* 1, 1986, pages 251–266. [doi:10.1007/BF01840446](https://doi.org/10.1007/BF01840446) Two long strings that are nearly the same are compared from both ends, as in this paper.
- William J. Masek and Michael S. Paterson, "A faster algorithm computing string edit distances", *Journal of Computer and System Sciences* 20(1), 1980, pages 18–31. [doi:10.1016/0022-0000(80)90002-1](https://doi.org/10.1016/0022-0000%2880%2990002-1) Its method rests on neighbouring cells that differ by at most one.
- Esko Ukkonen, "Algorithms for approximate string matching", *Information and Control* 64, 1985, pages 100–118. [doi:10.1016/S0019-9958(85)80046-2](https://doi.org/10.1016/S0019-9958%2885%2980046-2)
- Gad M. Landau and Uzi Vishkin, "Fast string matching with k differences", *Journal of Computer and System Sciences* 37(1), 1988, pages 63–78. [doi:10.1016/0022-0000(88)90045-1](https://doi.org/10.1016/0022-0000%2888%2990045-1) With Ukkonen's paper, this is the idea behind comparing within a small limit.
- Jorma Tarhio and Esko Ukkonen, "Approximate Boyer–Moore String Matching", *SIAM Journal on Computing* 22(2), 1993, pages 243–260. [doi:10.1137/0222018](https://doi.org/10.1137/0222018) It counts the characters that have no equal character near the same position in the other string, and proves that there are never more of them than edits. The C++ and Python versions use this, with a narrower window, to rule out pairs that need more edits than the limit.
- Petteri Jokinen, Jorma Tarhio and Esko Ukkonen, "A comparison of approximate string matching algorithms", *Software: Practice and Experience* 26(12), 1996, pages 1439–1458. [doi.org](https://doi.org/10.1002/%28SICI%291097-024X%28199612%2926%3A12%3C1439%3A%3AAID-SPE71%3E3.0.CO%3B2-1) It describes the same method beside six others.
- Heikki Hyyrö, Kimmo Fredriksson and Gonzalo Navarro, "Increased bit-parallelism for approximate and multiple string matching", *ACM Journal of Experimental Algorithmics* 10, 2005. [doi:10.1145/1064546.1180617](https://doi.org/10.1145/1064546.1180617)
- Torbjørn Rognes, "Faster Smith-Waterman database searches with inter-sequence SIMD parallelisation", *BMC Bioinformatics* 12, 2011, article 221. [doi:10.1186/1471-2105-12-221](https://doi.org/10.1186/1471-2105-12-221) The C++ version compares many strings at once, each in a lane of its own. The idea was published in this paper and the one above it. We have not read either in full.
- Gonzalo Navarro, "A guided tour to approximate string matching", *ACM Computing Surveys* 33(1), 2001, pages 31–88. [doi:10.1145/375360.375365](https://doi.org/10.1145/375360.375365) The best place to start reading.

## Common words and splitting

- Peter Norvig, "Natural Language Corpus Data", in *Beautiful Data*, edited by Toby Segaran and Jeff Hammerbacher, O'Reilly, 2009, chapter 14. [norvig.com](https://norvig.com/ngrams/) `splitter` prices a way of splitting a text by how common its words are, as this chapter does.
- Mark D. Kernighan, Kenneth W. Church and William A. Gale, "A spelling correction program based on a noisy channel model", *Proceedings of COLING-90*, 1990, pages 205–210. [aclanthology.org](https://aclanthology.org/C90-2036/) The idea of weighing how common a word is against how likely its typing mistake is.

## Names and phrases

- Matthew A. Jaro, "Advances in Record-Linkage Methodology as Applied to Matching the 1985 Census of Tampa, Florida", *Journal of the American Statistical Association* 84(406), 1989, pages 414–420. [doi:10.1080/01621459.1989.10478785](https://doi.org/10.1080/01621459.1989.10478785)
- William E. Winkler, "String Comparator Metrics and Enhanced Decision Rules in the Fellegi-Sunter Model of Record Linkage", *Proceedings of the Section on Survey Research Methods*, American Statistical Association, 1990, pages 354–359. [ERIC ED325505](https://eric.ed.gov/?id=ED325505)
- SeatGeek, "FuzzyWuzzy: Fuzzy String Matching in Python", 2011. [seatgeek.com](https://chairnerd.seatgeek.com/fuzzywuzzy-fuzzy-string-matching-in-python/) The ratios come from here, through RapidFuzz.
- Carlos E. R. Alves, Edson N. Cáceres and Siang Wun Song, "An all-substrings common subsequence algorithm", *Discrete Applied Mathematics* 156(7), 2008, pages 1025–1035. [doi:10.1016/j.dam.2007.05.056](https://doi.org/10.1016/j.dam.2007.05.056) `partialRatio` uses it for strings that repeat so often that the usual method would be slow.

## The extra measures

- Saul B. Needleman and Christian D. Wunsch, "A general method applicable to the search for similarities in the amino acid sequence of two proteins", *Journal of Molecular Biology* 48(3), 1970, pages 443–453. [doi:10.1016/0022-2836(70)90057-4](https://doi.org/10.1016/0022-2836%2870%2990057-4)
- T. F. Smith and M. S. Waterman, "Identification of common molecular subsequences", *Journal of Molecular Biology* 147(1), 1981, pages 195–197. [doi:10.1016/0022-2836(81)90087-5](https://doi.org/10.1016/0022-2836%2881%2990087-5)
- Osamu Gotoh, "An improved algorithm for matching biological sequences", *Journal of Molecular Biology* 162(3), 1982, pages 705–708. [doi:10.1016/0022-2836(82)90398-9](https://doi.org/10.1016/0022-2836%2882%2990398-9)
- Joshua Loving, Yozen Hernandez and Gary Benson, "BitPAl: a bit-parallel, general integer-scoring sequence alignment algorithm", *Bioinformatics* 30(22), 2014, pages 3166–3173. [doi:10.1093/bioinformatics/btu507](https://doi.org/10.1093/bioinformatics/btu507) The default alignment scores are computed 32 cells at a time by this idea.
- Amos Tversky, "Features of similarity", *Psychological Review* 84(4), 1977, pages 327–352. [doi:10.1037/0033-295X.84.4.327](https://doi.org/10.1037/0033-295X.84.4.327)
- Lee R. Dice, "Measures of the Amount of Ecologic Association Between Species", *Ecology* 26(3), 1945, pages 297–302. [doi:10.2307/1932409](https://doi.org/10.2307/1932409) This is `dice`.
- Paul Jaccard, "The Distribution of the Flora in the Alpine Zone", *New Phytologist* 11(2), 1912, pages 37–50. [doi:10.1111/j.1469-8137.1912.tb05611.x](https://doi.org/10.1111/j.1469-8137.1912.tb05611.x) This is `jaccard`. We have not read this paper or the one by Dice.
- Ilaria Bartolini, Paolo Ciaccia and Marco Patella, "String Matching with Metric Trees Using an Approximate Distance", *String Processing and Information Retrieval*, 2002, pages 271–283. [doi:10.1007/3-540-45735-6_24](https://doi.org/10.1007/3-540-45735-6_24) This is `bagDistance`.
- Gwendolyn B. Moore, John L. Kuhns, Jeffrey L. Trefftzs and Christine A. Montgomery, "Accessing Individual Records from Personal Data Files Using Non-Unique Identifiers", *National Bureau of Standards Special Publication* 500-2, 1977. [doi:10.6028/NBS.SP.500-2](https://doi.org/10.6028/NBS.SP.500-2) Usually given as the source of the Match Rating. We have not read it.
- Alvaro E. Monge and Charles P. Elkan, "The field matching problem: algorithms and applications", *Proceedings of the Second International Conference on Knowledge Discovery and Data Mining*, 1996, pages 267–270. [aaai.org](https://cdn.aaai.org/KDD/1996/KDD96-044.pdf)
- John W. Ratcliff and David E. Metzener, "Pattern Matching: The Gestalt Approach", *Dr. Dobb's Journal*, July 1988, page 46.
- Ronald Fagin, Amnon Lotem and Moni Naor, "Optimal aggregation algorithms for middleware", *Journal of Computer and System Sciences* 66(4), 2003, pages 614–656. [doi:10.1016/S0022-0000(03)00026-6](https://doi.org/10.1016/S0022-0000%2803%2900026-6) `recordRanker` uses it to skip records.
- Siderite Zackwehdex, "Super Fast and Accurate string distance algorithm: Sift4", 2014. [siderite.dev](https://siderite.dev/blog/super-fast-and-accurate-string-distance.html)

## Standards

- [ECMAScript](https://tc39.es/ecma262/), for what a string and its length are.
- [Unicode Normalization Forms](https://www.unicode.org/reports/tr15/), for `fold`.

## The packages in the benchmarks

Thank you to the people who wrote these packages.

| Package | Author | Written in | Licence |
|---|---|---|---|
| [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz) | Max Bachmann | C++, for Python | MIT |
| [rapidfuzz-js](https://github.com/sarunast/rapidfuzz-js) | Sarunas Tamasauskas | TypeScript | MIT |
| [rapid-fuzzy](https://github.com/derodero24/rapid-fuzzy) | derodero24 | Rust, as a native addon and WebAssembly | MIT |
| [fastest-levenshtein](https://github.com/ka-weihe/fastest-levenshtein) | Kasper U. Weihe | TypeScript | MIT |
| [js-levenshtein](https://github.com/gustf/js-levenshtein) | Gustaf Andersson | JavaScript | MIT |
| [leven](https://github.com/sindresorhus/leven) | Sindre Sorhus | JavaScript | MIT |
| [fast-levenshtein](https://github.com/hiddentao/fast-levenshtein) | Ramesh Nair | JavaScript | MIT |
| [levenshtein-edit-distance](https://github.com/words/levenshtein-edit-distance) | Titus Wormer | JavaScript | MIT |
| [levenjs](https://github.com/mammothb/levenjs) | mammothb | JavaScript | MIT |
| [ukkonen](https://github.com/sunesimonsen/ukkonen) | Sune Simonsen | JavaScript | MIT |
| [damerau-levenshtein](https://github.com/tad-lispy/node-damerau-levenshtein) | Tadeusz Łazurski and others | JavaScript | BSD-2-Clause |
| [fastest-damerau-levenshtein](https://github.com/nadalaba/fastest-damerau-levenshtein) | Nad Alaba | TypeScript | MIT |
| [didyoumean2](https://github.com/foray1010/didyoumean2) | foray1010 | TypeScript | MIT |
| [Talisman](https://github.com/Yomguithereal/talisman) | Guillaume Plique | JavaScript | MIT |
| [Mnemonist](https://github.com/Yomguithereal/mnemonist) | Guillaume Plique | JavaScript | MIT |
| [liblevenshtein](https://github.com/dylon/liblevenshtein-coffeescript) | Dylon Edwards | CoffeeScript | MIT |
| [SymSpell](https://github.com/wolfgarbe/SymSpell) | Wolf Garbe | C#, and Rust as symspell_rs | MIT |
| [symspell-ts](https://github.com/pjlsergeant/symspell-ts) | Peter Sergeant | TypeScript | MIT |
| [node-symspell](https://www.npmjs.com/package/node-symspell) | Mathieu Triay | JavaScript | MIT |
| [spellchecker-wasm](https://github.com/justinwilaby/spellchecker-wasm) | Justin Wilaby | Rust, as WebAssembly | MIT |
| [string-metrics-wasm](https://github.com/3leaps/string-metrics-wasm) | 3 Leaps | Rust, as WebAssembly | MIT |
| [distance-wasm](https://github.com/DemoMacro/nlptools) | DemoMacro | Rust, as WebAssembly | MIT |
| [strsim](https://github.com/rapidfuzz/strsim-rs) | Danny Guo, Max Bachmann | Rust | MIT |
| [rapidfuzz-rs](https://github.com/rapidfuzz/rapidfuzz-rs) | Max Bachmann | Rust | MIT or Apache-2.0 |
| [triple_accel](https://github.com/Daniel-Liu-c0deb0t/triple_accel) | Daniel Liu | Rust | MIT |
| [levenshtein-rs](https://github.com/wooorm/levenshtein-rs) | Titus Wormer | Rust | MIT |
| [edit-distance](https://github.com/febeling/edit-distance) | Florian Ebeling | Rust | Apache-2.0 |
| [editdistancek](https://github.com/nkkarpov/editdistancek) | Nikolai Karpov | Rust | MIT |
| [levenshtein_automata](https://github.com/tantivy-search/levenshtein-automata) | Paul Masurel | Rust | MIT |
| [fst](https://github.com/BurntSushi/fst) | Andrew Gallant | Rust | MIT or Unlicense |
| [bk-tree](https://github.com/eugene-bulkin/rust-bk-tree) | Eugene Bulkin | Rust | MIT |
| [symspell](https://github.com/reneklacan/symspell) | René Klačan | Rust | MIT |

Two of them deserve a special mention. The scores in this package follow **RapidFuzz**. The tests compare them with the results of RapidFuzz 4.0.1 for 20,000 generated pairs of strings. **fastest-levenshtein** showed how fast plain JavaScript can compare two words, and `distance` uses the method that it is known for, by Myers, for words of up to 32 characters.

StringZilla is not in the JavaScript benchmarks, because its npm package has no edit distance.
