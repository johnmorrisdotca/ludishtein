---
title: "Other packages' benchmarks"
section: explanation
order: 24
description: "The benchmarks that other packages publish, run on the same data, with this package added."
---

Most fast packages publish a benchmark that shows what they are good at. This page runs each of those benchmarks on all the packages, with the data and the task its author chose. Where another package is faster than this one, the table shows it.

Two things are different here: every package is timed the same way, and its results are checked. Everything ran on one computer, so the times differ from the ones the authors published:

<!-- bench:machine -->

Apple M5 Max with 18 cores, macOS 27.0.1, Node 26.15.1, 25 December 2026. ludishtein 1.1.0, RapidFuzz 4.0.1 on Python 3.15.3, fastest-levenshtein 1.0.16, js-levenshtein 1.1.6, leven 4.1.0, levenjs 0.2.0, ukkonen 2.2.0, talisman 1.1.6, rapidfuzz-js 0.13.0, rapid-fuzzy 2.3.2, @3leaps/string-metrics-wasm 0.3.11, @nlptools/distance-wasm 0.0.8, didyoumean2 7.0.4, symspell-ts 0.0.2, node-symspell 0.1.0, mnemonist 0.40.8, spellchecker-wasm 0.4.0, liblevenshtein 2.0.4, fastest-damerau-levenshtein 2.0.3, damerau-levenshtein 1.0.8, fast-levenshtein 3.0.0, levenshtein-edit-distance 3.0.1.

<!-- /bench:machine -->

| Package | What its benchmark compares |
|---|---|
| [fastest-levenshtein](#fastest-levenshtein) | pairs of random strings, by length |
| [js-levenshtein](#js-levenshtein) | words, sentences and paragraphs |
| [leven](#leven) | a few pairs, short to long |
| [levenjs](#levenjs) | words, sentences and long texts, with and without a limit |
| [ukkonen](#ukkonen) | words, sentences and paragraphs, with and without a limit |
| [rapidfuzz-js](#rapidfuzz-js) | pairs a few letters apart, by length |
| [rapid-fuzzy](#rapid-fuzzy) | a few pairs for each of six measures |
| [RapidFuzz](#rapidfuzz) | every distance between two lists, and its ratios |
| [string-metrics-wasm](#string-metrics-wasm) | one pair for each of its measures |
| [distance-wasm](#distance-wasm) | short, medium and long texts, by measure |
| [fastest-damerau-levenshtein](#fastest-damerau-levenshtein) | random strings with a swap as one edit |
| [SymSpell](#symspell) | misspelled words in a dictionary |
| [mnemonist](#mnemonist) | every word within a limit |

## fastest-levenshtein

[Its README](https://github.com/ka-weihe/fastest-levenshtein#benchmark) has a table: 500 pairs of random letters and digits, all of one length, from 4 letters to 1,024.

<!-- bench:their-benchmark -->

Times a second through all 500 pairs, by the length of the strings. Higher is better.

| Package | Written in | N=4 | N=8 | N=16 | N=32 | N=64 | N=128 | N=256 | N=512 | N=1,024 | ludishtein is |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **134,436** | **66,587** | **37,316** | **19,109** | **7,078** | **2,794** | **895** | **318** | **101** |  |
| RapidFuzz (many at once) | C++, Python | 39,255 | 31,251 | 22,194 | 14,502 | 8,617 | 2,487 | 923 | 285 | 80 | 1.3× slower to 3.4× faster |
| RapidFuzz (one at a time) | C++, Python | 26,470 | 23,040 | 17,817 | 12,498 | 7,794 | 2,365 | 906 | 282 | 79 | 1.2× slower to 5.0× faster |
| rapid-fuzzy | Rust, native | 22,360 | 12,234 | 13,771 | 8,816 | 5,787 | 1,892 | 688 | 223 | 64 | 1.2× faster to 6.0× faster |
| string-metrics-wasm | Rust, WebAssembly | 29,718 | 13,626 | 13,878 | 8,628 | 4,435 | 1,555 | 569 | 196 | 60 | 1.5× faster to 4.8× faster |
| rapidfuzz-js | TypeScript | 47,893 | 31,067 | 19,015 | 10,330 | 3,305 | 1,088 | 385 | 125 | 36 | 1.8× faster to 2.8× faster |
| fast-levenshtein | JavaScript | 136,138 | 57,537 | 29,008 | 14,683 | 3,817 | 798 | 186 | 49 | 12 | about the same to 8.2× faster |
| fastest-levenshtein | TypeScript | 135,080 | 58,796 | 29,107 | 14,411 | 3,857 | 762 | 189 | 48 | 12 | about the same to 8.2× faster |
| levenjs | JavaScript | 104,767 | 57,374 | 24,793 | 12,525 | 3,267 | 750 | 178 | 46 | 12 | 1.1× faster to 8.5× faster |
| distance-wasm | Rust, WebAssembly | 54,730 | 35,767 | 21,530 | 12,618 | 3,273 | 757 | 182 | 47 | 12 | 1.5× faster to 8.4× faster |
| js-levenshtein | JavaScript | 74,538 | 32,634 | 10,294 | 3,032 | 672 | 160 | 41 | 10 | 3 | 1.8× faster to 38× faster |
| talisman | JavaScript | 65,015 | 22,726 | 7,265 | 1,567 | 374 | 95 | 24 | 6 | 2 | 2.0× faster to 65× faster |
| levenshtein-edit-distance | JavaScript | 83,306 | 24,022 | 6,728 | 1,262 | 301 | 77 | 19 | 5 | 1 | 1.6× faster to 83× faster |
| leven | JavaScript | 31,870 | 15,624 | 5,557 | 1,241 | 299 | 76 | 19 | 5 | 1 | 4.2× faster to 83× faster |
| ukkonen | JavaScript | 19,902 | 9,211 | 3,176 | 1,004 | 283 | 75 | 19 | 5 | 1 | 6.7× faster to 81× faster |

RapidFuzz is C++, called through Python: that is part of its time.

The benchmark published by [fastest-levenshtein](https://github.com/ka-weihe/fastest-levenshtein). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 500 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

fast-levenshtein 3 calls fastest-levenshtein inside.

<!-- /bench:their-benchmark -->

![Graph: the speed over 500 pairs of random strings, by the length of the strings, one line for each package.](../images/their-benchmark.svg)

It also has a chart named "Relative Performance": how many times faster it is than the next package, at each length. The table below does the same for this package.

<!-- bench:relative -->

How many times as fast ludishtein is, by the length of the strings. Under 1×, the other package is faster.

| Compared with | N=4 | N=8 | N=16 | N=32 | N=64 | N=128 | N=256 | N=512 | N=1,024 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| RapidFuzz (many at once) | 3.4× | 2.1× | 1.6× | 1.3× | 0.82× | 1.1× | 0.96× | 1.1× | 1.2× |
| RapidFuzz (one at a time) | 5.0× | 2.8× | 2.0× | 1.5× | 0.90× | 1.1× | 0.98× | 1.1× | 1.2× |
| rapid-fuzzy | 6.0× | 5.4× | 2.7× | 2.1× | 1.2× | 1.4× | 1.3× | 1.4× | 1.5× |
| string-metrics-wasm | 4.5× | 4.8× | 2.6× | 2.2× | 1.5× | 1.7× | 1.5× | 1.6× | 1.6× |
| rapidfuzz-js | 2.8× | 2.1× | 1.9× | 1.8× | 2.1× | 2.5× | 2.3× | 2.5× | 2.7× |
| fast-levenshtein | 0.98× | 1.1× | 1.2× | 1.3× | 1.8× | 3.4× | 4.8× | 6.5× | 8.2× |
| fastest-levenshtein | 0.99× | 1.1× | 1.2× | 1.3× | 1.8× | 3.6× | 4.7× | 6.6× | 8.2× |
| levenjs | 1.2× | 1.1× | 1.5× | 1.5× | 2.1× | 3.7× | 5.0× | 6.8× | 8.5× |
| distance-wasm | 2.4× | 1.8× | 1.7× | 1.5× | 2.1× | 3.6× | 4.9× | 6.7× | 8.4× |
| js-levenshtein | 1.8× | 2.0× | 3.6× | 6.3× | 10× | 17× | 21× | 30× | 38× |
| talisman | 2.0× | 2.9× | 5.1× | 12× | 18× | 29× | 37× | 53× | 65× |
| levenshtein-edit-distance | 1.6× | 2.7× | 5.5× | 15× | 23× | 36× | 46× | 66× | 83× |
| leven | 4.2× | 4.2× | 6.7× | 15× | 23× | 36× | 46× | 65× | 83× |
| ukkonen | 6.7× | 7.2× | 11× | 19× | 25× | 37× | 46× | 64× | 81× |

<!-- /bench:relative -->

**What it leaves out.** Random strings have no common prefix or suffix. A word and a typo of it share most of their characters, and a good package skips those. So this measures the algorithm alone, and not ordinary typos. It does not search a list either.

## js-levenshtein

[Its benchmark](https://github.com/gustf/js-levenshtein#benchmark) takes 2,000 words, 100 sentences and 50 paragraphs, and compares them in pairs.

<!-- bench:their-benchmark-js-levenshtein -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | 50 paragraphs | 100 sentences | 2,000 words |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **4,063** | **281** | **35.4** |
| RapidFuzz (many at once) | C++, Python | 4,544 · 1.1× faster | 283 · about the same | 78.3 · 2.2× faster |
| RapidFuzz (one at a time) | C++, Python | 4,561 · 1.1× faster | 310 · 1.1× faster | 106 · 2.9× faster |
| distance-wasm | Rust, WebAssembly | could not | could not | 69.3 · 1.9× faster |
| rapidfuzz-js | TypeScript | 9,517 · 2.3× faster | 465 · 1.6× faster | 78.9 · 2.2× faster |
| fastest-levenshtein | TypeScript | 19,859 · 4.8× faster | 504 · 1.7× faster | 35.4 · about the same |
| fast-levenshtein | JavaScript | 20,073 · 4.9× faster | 512 · 1.8× faster | 41.0 · 1.1× faster |
| rapid-fuzzy | Rust, native | 5,938 · 1.4× faster | 444 · 1.5× faster | 170 · 4.7× faster |
| levenjs | JavaScript | 20,188 · 4.9× faster | 521 · 1.8× faster | 44.8 · 1.2× faster |
| string-metrics-wasm | Rust, WebAssembly | 6,899 · 1.6× faster | 528 · 1.8× faster | 151 · 4.2× faster |
| js-levenshtein | JavaScript | 150,640 · 37× faster | 2,137 · 7.6× faster | 92.6 · 2.6× faster |
| talisman | JavaScript | 257,090 · 63× faster | 4,474 · 15× faster | 131 · 3.7× faster |
| levenshtein-edit-distance | JavaScript | 275,780 · 67× faster | 4,039 · 14× faster | 140 · 3.9× faster |
| leven | JavaScript | 285,470 · 70× faster | 4,551 · 16× faster | 179 · 5.0× faster |
| ukkonen | JavaScript | 282,840 · 69× faster | 6,105 · 21× faster | 306 · 8.6× faster |

Could not do some of it: distance-wasm: "unreachable".

The benchmark published by [js-levenshtein](https://github.com/gustf/js-levenshtein). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 25 to 46 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

fast-levenshtein 3 calls fastest-levenshtein inside.

<!-- /bench:their-benchmark-js-levenshtein -->

![Graph: the time for words, for sentences and for paragraphs, one row for each and one mark for each package.](../images/their-benchmark-js-levenshtein.svg)

**What it leaves out.** Similar strings. The two in a pair are unrelated.

## leven

[Its benchmark](https://github.com/sindresorhus/leven) is a short list of pairs, from one letter to a paragraph, compared one after another.

<!-- bench:their-benchmark-leven -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | 15 pairs, from one letter to a paragraph |
| --- | --- | ---: |
| **ludishtein** | TypeScript, WebAssembly | **35.4** |
| RapidFuzz (many at once) | C++, Python | 47.8 · 1.3× faster |
| RapidFuzz (one at a time) | C++, Python | 73.8 · 2.0× faster |
| levenjs | JavaScript | 92.0 · 2.5× faster |
| rapidfuzz-js | TypeScript | 120 · 3.3× faster |
| js-levenshtein | JavaScript | 121 · 3.4× faster |
| talisman | JavaScript | 130 · 3.6× faster |
| rapid-fuzzy | Rust, native | 153 · 4.3× faster |
| leven | JavaScript | 166 · 4.6× faster |
| ukkonen | JavaScript | 180 · 5.0× faster |
| string-metrics-wasm | Rust, WebAssembly | 203 · 5.7× faster |
| fast-levenshtein | JavaScript | 2,151 · 60× faster |
| fastest-levenshtein | TypeScript | 2,154 · 60× faster |
| levenshtein-edit-distance | JavaScript | 21,374 · 603× faster |
| distance-wasm | Rust, WebAssembly | could not |

Could not do some of it: distance-wasm: "unreachable".

The benchmark published by [leven](https://github.com/sindresorhus/leven). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 15 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

fast-levenshtein 3 calls fastest-levenshtein inside.

<!-- /bench:their-benchmark-leven -->

**What it leaves out.** The paragraph takes most of the time, so the result says little about short words.

## levenjs

[Its benchmark](https://github.com/mammothb/levenjs#benchmark) has eight pairs, from one word to a long text, some of them with a limit. A limit lets a package stop as soon as two strings are certain to be too far apart.

<!-- bench:their-benchmark-levenjs -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | One word | A short sentence | A short sentence, same start and end | A long text, few differences |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **26.4** | **81.5** | **79.0** | **1,060** |
| levenjs | JavaScript | 33.6 · 1.2× faster | 101 · 1.2× faster | 93.8 · 1.1× faster | 55,970 · 52× faster |
| rapidfuzz-js | TypeScript | 58.2 · 2.2× faster | 144 · 1.7× faster | 131 · 1.6× faster | 29,380 · 27× faster |
| RapidFuzz (one at a time) | C++, Python | 87.9 · 3.3× faster | 170 · 2.0× faster | 147 · 1.8× faster | 15,934 · 15× faster |
| ukkonen | JavaScript | 122 · 4.6× faster | 255 · 3.1× faster | 316 · 3.9× faster | 4,303 · 4.0× faster |
| fastest-levenshtein | TypeScript | 30.5 · 1.1× faster | 90.6 · 1.1× faster | 231 · 2.9× faster | 72,013 · 67× faster |
| string-metrics-wasm | Rust, WebAssembly | 106 · 3.9× faster | 193 · 2.3× faster | 205 · 2.5× faster | 21,793 · 20× faster |
| rapid-fuzzy | Rust, native | 122 · 4.6× faster | 197 · 2.4× faster | 194 · 2.4× faster | 20,001 · 18× faster |
| distance-wasm | Rust, WebAssembly | could not | 125 · 1.5× faster | 173 · 2.1× faster | 76,592 · 72× faster |
| js-levenshtein | JavaScript | 60.2 · 2.2× faster | 454 · 5.5× faster | 213 · 2.6× faster | 308,230 · 290× faster |
| talisman | JavaScript | 73.8 · 2.7× faster | 648 · 7.9× faster | 285 · 3.6× faster | 585,960 · 552× faster |
| leven | JavaScript | 110 · 4.1× faster | 704 · 8.6× faster | 314 · 3.9× faster | 602,740 · 568× faster |

| Package | Written in | A long text, few differences, limit 3 | A long text, few differences, limit 20 | A long text, many differences | A long text, many differences, limit 40 |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **532** | **1,104** | **13,447** | **372** |
| RapidFuzz (one at a time) | C++, Python | 382 · 1.4× slower | 1,690 · 1.5× faster | 17,972 · 1.3× faster | 957 · 2.5× faster |
| rapidfuzz-js | TypeScript | 1,614 · 3.0× faster | 10,046 · 9.1× faster | 32,818 · 2.4× faster | 639 · 1.7× faster |
| levenjs | JavaScript | 1,357 · 2.5× faster | 30,589 · 27× faster | 58,932 · 4.3× faster | 3,501 · 9.4× faster |
| ukkonen | JavaScript | 2,622 · 4.9× faster | 3,185 · 2.8× faster | 1,242,500 · 92× faster | 5,359 · 14× faster |
| rapid-fuzzy | Rust, native | 21,538 · 40× faster | 19,963 · 18× faster | 22,493 · 1.6× faster | 21,131 · 56× faster |
| string-metrics-wasm | Rust, WebAssembly | 23,429 · 44× faster | 21,792 · 19× faster | 24,251 · 1.8× faster | 23,240 · 62× faster |
| fastest-levenshtein | TypeScript | 70,610 · 132× faster | 71,613 · 64× faster | 60,382 · 4.4× faster | 57,534 · 154× faster |
| distance-wasm | Rust, WebAssembly | 75,956 · 142× faster | 76,482 · 69× faster | 62,245 · 4.6× faster | 60,701 · 163× faster |
| leven | JavaScript | 674,810 · 1,268× faster | 590,490 · 535× faster | 1,215,800 · 90× faster | 54,218 · 145× faster |
| js-levenshtein | JavaScript | 347,340 · 653× faster | 306,270 · 277× faster | 555,670 · 41× faster | 555,100 · 1,491× faster |
| talisman | JavaScript | 668,300 · 1,256× faster | 582,400 · 527× faster | 1,140,600 · 84× faster | 1,173,700 · 3,153× faster |

Could not do some of it: distance-wasm: "unreachable".

The benchmark published by [levenjs](https://github.com/mammothb/levenjs). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package. Changed: leven is given the limit in the way its present version takes it, { maxDistance }.

Its tests have only 1 to 14 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

leven, levenjs, ukkonen return the limit itself when the distance is over it, so the result does not say which of the two it is.

<!-- /bench:their-benchmark-levenjs -->

![Graph: the time for each of its pairs, one row for each and one mark for each package.](../images/their-benchmark-levenjs.svg)

**What it leaves out.** Packages that take no limit have to compute the whole distance. In those rows they do more work than the task needs.

## ukkonen

[Its benchmark](https://github.com/sunesimonsen/ukkonen#benchmark) compares words, sentences and paragraphs with small and large differences, and some of them again with a limit. The algorithm it is named after computes only a band along the diagonal of the table, which suits long strings that are nearly the same.

![Figure: the table for two spellings of successful with a limit of 2. Only a band along the diagonal is computed, and the rest is left empty.](../images/learn/learn-band.svg)

<!-- bench:their-benchmark-ukkonen -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | One word | A sentence, few differences | Paragraphs, few differences | Longer texts, few differences |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **27.2** | **258** | **649** | **1,109** |
| ukkonen | JavaScript | 122 · 4.4× faster | 520 · 2.0× faster | 1,905 · 2.9× faster | 4,224 · 3.8× faster |
| RapidFuzz (one at a time) | C++, Python | 81.3 · 2.9× faster | 258 · about the same | 4,989 · 7.6× faster | 15,935 · 14× faster |
| rapidfuzz-js | TypeScript | 57.6 · 2.1× faster | 264 · about the same | 8,467 · 13× faster | 29,385 · 26× faster |
| rapid-fuzzy | Rust, native | 124 · 4.5× faster | 359 · 1.3× faster | 6,504 · 10× faster | 20,068 · 18× faster |
| string-metrics-wasm | Rust, WebAssembly | 111 · 4.0× faster | 463 · 1.7× faster | 7,668 · 11× faster | 23,060 · 20× faster |
| levenjs | JavaScript | 36.2 · 1.3× faster | 430 · 1.6× faster | 15,299 · 23× faster | 55,996 · 50× faster |
| fastest-levenshtein | TypeScript | 30.1 · 1.1× faster | 773 · 2.9× faster | 29,496 · 45× faster | 73,177 · 65× faster |
| distance-wasm | Rust, WebAssembly | could not | 893 · 3.4× faster | 31,838 · 49× faster | 76,384 · 68× faster |
| js-levenshtein | JavaScript | 60.3 · 2.2× faster | 1,765 · 6.8× faster | 82,345 · 126× faster | 302,500 · 272× faster |
| talisman | JavaScript | 74.2 · 2.7× faster | 2,987 · 11× faster | 152,650 · 235× faster | 622,240 · 561× faster |
| leven | JavaScript | 108 · 3.9× faster | 2,763 · 10× faster | 165,130 · 254× faster | 620,340 · 559× faster |

| Package | Written in | Longer texts, many differences | Longer texts, few differences, limit 20 | Longer texts, many differences, limit 40 |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **13,908** | **1,157** | **380** |
| RapidFuzz (one at a time) | C++, Python | 17,943 · 1.2× faster | 1,689 · 1.4× faster | 943 · 2.4× faster |
| rapidfuzz-js | TypeScript | 32,477 · 2.3× faster | 10,234 · 8.8× faster | 632 · 1.6× faster |
| levenjs | JavaScript | 62,094 · 4.4× faster | 29,032 · 25× faster | 3,408 · 8.9× faster |
| rapid-fuzzy | Rust, native | 22,621 · 1.6× faster | 20,600 · 17× faster | 21,352 · 56× faster |
| string-metrics-wasm | Rust, WebAssembly | 25,196 · 1.8× faster | 22,979 · 19× faster | 22,848 · 60× faster |
| ukkonen | JavaScript | 1,269,200 · 91× faster | 3,193 · 2.7× faster | 5,283 · 13× faster |
| fastest-levenshtein | TypeScript | 61,745 · 4.4× faster | 73,545 · 63× faster | 57,610 · 151× faster |
| distance-wasm | Rust, WebAssembly | 62,666 · 4.5× faster | 78,810 · 68× faster | 60,618 · 159× faster |
| leven | JavaScript | 1,168,500 · 84× faster | 597,800 · 516× faster | 54,494 · 143× faster |
| js-levenshtein | JavaScript | 575,210 · 41× faster | 306,550 · 264× faster | 535,320 · 1,408× faster |
| talisman | JavaScript | 1,137,200 · 81× faster | 626,300 · 541× faster | 1,168,500 · 3,075× faster |

Could not do some of it: distance-wasm: "unreachable".

The benchmark published by [ukkonen](https://github.com/sunesimonsen/ukkonen). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 1 to 14 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

leven, levenjs, ukkonen return the limit itself when the distance is over it, so the result does not say which of the two it is.

<!-- /bench:their-benchmark-ukkonen -->

![Graph: the time for each of its texts, one row for each and one mark for each package.](../images/their-benchmark-ukkonen.svg)

## rapidfuzz-js

[Its benchmarks](https://github.com/sarunast/rapidfuzz-js/blob/main/BENCHMARKS.md) use pairs that are a few letters apart, from 8 letters to 1,024. That is closer to real use than random strings.

<!-- bench:their-benchmark-rapidfuzz-js -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | 8 characters | 32 characters | 128 characters | 1,024 characters |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **15.2** | **71.5** | **449** | **8,344** |
| RapidFuzz (many at once) | C++, Python | 51.1 · 3.3× faster | 81.3 · 1.1× faster | 650 · 1.4× faster | 25,266 · 3.0× faster |
| ukkonen | JavaScript | 58.6 · 3.8× faster | 138 · 1.9× faster | 676 · 1.5× faster | 14,182 · 1.6× faster |
| RapidFuzz (one at a time) | C++, Python | 75.5 · 4.9× faster | 111 · 1.5× faster | 684 · 1.5× faster | 25,305 · 3.0× faster |
| rapidfuzz-js | TypeScript | 39.6 · 2.6× faster | 104 · 1.4× faster | 1,031 · 2.2× faster | 50,021 · 5.9× faster |
| levenjs | JavaScript | 21.4 · 1.4× faster | 81.6 · 1.1× faster | 1,388 · 3.0× faster | 98,357 · 11× faster |
| rapid-fuzzy | Rust, native | 87.4 · 5.7× faster | 180 · 2.5× faster | 909 · 2.0× faster | 31,209 · 3.7× faster |
| string-metrics-wasm | Rust, WebAssembly | 66.2 · 4.3× faster | 196 · 2.7× faster | 1,138 · 2.5× faster | 33,728 · 4.0× faster |
| fastest-levenshtein | TypeScript | 35.9 · 2.3× faster | 135 · 1.8× faster | 1,754 · 3.9× faster | 100,630 · 12× faster |
| distance-wasm | Rust, WebAssembly | 51.1 · 3.3× faster | 163 · 2.2× faster | 1,950 · 4.3× faster | 106,200 · 12× faster |
| js-levenshtein | JavaScript | 15.7 · about the same | 191 · 2.6× faster | 6,453 · 14× faster | 547,820 · 65× faster |
| talisman | JavaScript | 23.2 · 1.5× faster | 257 · 3.5× faster | 13,965 · 31× faster | 1,145,200 · 137× faster |
| leven | JavaScript | 51.9 · 3.4× faster | 306 · 4.2× faster | 11,991 · 26× faster | 996,500 · 119× faster |

The benchmark published by [rapidfuzz-js](https://github.com/sarunast/rapidfuzz-js/blob/main/BENCHMARKS.md). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 25 to 200 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

<!-- /bench:their-benchmark-rapidfuzz-js -->

![Graph: the time for pairs a few letters apart, by length, one line for each package.](../images/their-benchmark-rapidfuzz-js.svg)

**What it leaves out.** Searching a list.

## rapid-fuzzy

[Its benchmark](https://github.com/derodero24/rapid-fuzzy#benchmarks) compares a few pairs of strings by six measures, one of them Levenshtein. rapid-fuzzy is written in Rust. It is not RapidFuzz: the [FAQ](questions.md#is-this-rapidfuzz-rapidfuzz-js-or-rapid-fuzzy) explains the difference.

<!-- bench:their-benchmark-rapid-fuzzy -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | Levenshtein | Levenshtein similarity | Damerau-Levenshtein | Jaro-Winkler | Dice, pairs of characters | Hamming |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **64.1** | **68.3** | **107** | **89.4** | **95.0** | **22.7** |
| levenjs | JavaScript | 88.2 · 1.3× faster | – | – | – | – | – |
| fastest-levenshtein | TypeScript | 117 · 1.8× faster | – | – | – | – | – |
| RapidFuzz (one at a time) | C++, Python | 131 · 2.0× faster | 225 · 3.2× faster | 820 · 7.6× faster | 197 · 2.2× faster | – | 36.9 · 1.6× faster |
| distance-wasm | Rust, WebAssembly | 150 · 2.3× faster | 153 · 2.2× faster | 1,127 · 10× faster | 230\* · 2.5× faster | – | 45.9 · 2.0× faster |
| rapidfuzz-js | TypeScript | 104 · 1.6× faster | 125 · 1.8× faster | 925 · 8.6× faster | 305 · 3.4× faster | 801 · 8.4× faster | 36.9 · 1.6× faster |
| string-metrics-wasm | Rust, WebAssembly | 169 · 2.6× faster | 174 · 2.5× faster | 869 · 8.0× faster | 198 · 2.2× faster | – | – |
| talisman | JavaScript | 370 · 5.7× faster | – | – | 472 · 5.2× faster | – | 27.4 · 1.2× faster |
| rapid-fuzzy | Rust, native | 173 · 2.6× faster | 185 · 2.7× faster | 825 · 7.6× faster | 206 · 2.3× faster | 345\* · 3.6× faster | 86.1 · 3.7× faster |
| js-levenshtein | JavaScript | 258 · 4.0× faster | – | – | – | – | – |
| fastest-damerau-levenshtein | TypeScript | – | – | 445 · 4.1× faster | – | – | – |
| leven | JavaScript | 444 · 6.9× faster | – | – | – | – | – |
| ukkonen | JavaScript | 559 · 8.7× faster | – | – | – | – | – |

\* Some results were different, so it is not counted as the fastest: distance-wasm in 1 of 6, rapid-fuzzy in 1 of 6.

The benchmark published by [rapid-fuzzy](https://github.com/derodero24/rapid-fuzzy). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 6 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

<!-- /bench:their-benchmark-rapid-fuzzy -->

![Graph: the time of each of the six measures, one row for each and one mark for each package.](../images/their-benchmark-rapid-fuzzy.svg)

**What is left out here.** Its searches. rapid-fuzzy also times searches like the ones in `fzf`, and this package has no function for that.

## RapidFuzz

[Its README](https://github.com/rapidfuzz/RapidFuzz#benchmark) compares 1,000 words with 100,000 others and computes every distance: a hundred million of them. This is what RapidFuzz is built for. Its C++ code compares many strings in one step, and can use every core.

<!-- bench:their-benchmark-rapidfuzz -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | 1,000 words against 100,000 |
| --- | --- | ---: |
| RapidFuzz (all cores) | C++, Python | 0.389 · 121× slower |
| RapidFuzz (many at once) | C++, Python | 5.02 · 9.4× slower |
| **ludishtein** | TypeScript, WebAssembly | **47.0** |
| fastest-levenshtein | TypeScript | 67.6 · 1.4× faster |
| distance-wasm | Rust, WebAssembly | 74.1 · 1.5× faster |
| levenjs | JavaScript | 82.5 · 1.7× faster |
| rapid-fuzzy | Rust, native | 83.7 · 1.7× faster |
| RapidFuzz (one at a time) | C++, Python | 111 · 2.3× faster |
| rapidfuzz-js | TypeScript | 128 · 2.7× faster |
| string-metrics-wasm | Rust, WebAssembly | 139 · 2.9× faster |
| js-levenshtein | JavaScript | 175 · 3.7× faster |
| talisman | JavaScript | 230 · 4.8× faster |
| leven | JavaScript | 301 · 6.3× faster |
| ukkonen | JavaScript | 479 · 10× faster |

The benchmark published by [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz#benchmark). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package. Changed: Those that take one pair at a time do 10 of the 1,000 words, and the time is for each distance.

<!-- /bench:their-benchmark-rapidfuzz -->

The index of this package does not help here, because no word may be skipped. Finding only the closest word is a [different benchmark](comparison.md#the-closest-word-in-a-list).

[Another of its benchmarks](https://github.com/rapidfuzz/RapidFuzz/blob/main/bench/benchmark_fuzz.py) times each ratio on random strings of increasing length:

<!-- bench:their-benchmark-rapidfuzz-ratios -->

Nanoseconds for each pair. Lower is better.

| Task | ludishtein | The others, and how ludishtein compares |
| --- | ---: | --- |
| Ratio, 1 character | **10.8** | RapidFuzz (many at once) 15.5 (1.4× faster), rapidfuzz-js 27.8 (2.5× faster), string-metrics-wasm 46.2 (4.2× faster), rapid-fuzzy 64.0 (5.9× faster), RapidFuzz (one at a time) 120 (11× faster) |
| Ratio, 3 characters | **23.0** | rapidfuzz-js 47.9 (2.0× faster), RapidFuzz (many at once) 55.5 (2.4× faster), string-metrics-wasm 80.4 (3.4× faster), rapid-fuzzy 91.4 (3.9× faster), RapidFuzz (one at a time) 161 (6.9× faster) |
| Ratio, 7 characters | **37.1** | RapidFuzz (many at once) 60.1 (1.6× faster), rapidfuzz-js 62.8 (1.6× faster), string-metrics-wasm 103 (2.7× faster), rapid-fuzzy 118 (3.1× faster), RapidFuzz (one at a time) 164 (4.4× faster) |
| Ratio, 15 characters | **48.3** | RapidFuzz (many at once) 71.7 (1.4× faster), rapidfuzz-js 101 (2.0× faster), string-metrics-wasm 126 (2.6× faster), rapid-fuzzy 154 (3.1× faster), RapidFuzz (one at a time) 175 (3.6× faster) |
| Ratio, 31 characters | **77.5** | RapidFuzz (many at once) 83.8 (about the same), rapidfuzz-js 165 (2.1× faster), string-metrics-wasm 175 (2.2× faster), RapidFuzz (one at a time) 182 (2.3× faster), rapid-fuzzy 223 (2.8× faster) |
| Ratio, 63 characters | **173** | RapidFuzz (many at once) 117 (1.5× slower), RapidFuzz (one at a time) 215 (1.2× faster), rapidfuzz-js 236 (1.3× faster), string-metrics-wasm 308 (1.7× faster), rapid-fuzzy 364 (2.1× faster) |
| Ratio, 95 characters | **346** | RapidFuzz (many at once) 188 (1.9× slower), RapidFuzz (one at a time) 283 (1.3× slower), rapidfuzz-js 482 (1.3× faster), rapid-fuzzy 515 (1.4× faster), string-metrics-wasm 528 (1.5× faster) |
| Ratio, 127 characters | **422** | RapidFuzz (many at once) 207 (2.1× slower), RapidFuzz (one at a time) 323 (1.4× slower), rapid-fuzzy 638 (1.5× faster), string-metrics-wasm 655 (1.5× faster), rapidfuzz-js 703 (1.6× faster) |
| Ratio, 191 characters | **784** | RapidFuzz (many at once) 325 (2.5× slower), RapidFuzz (one at a time) 443 (1.8× slower), rapid-fuzzy 947 (1.2× faster), string-metrics-wasm 1,100 (1.4× faster), rapidfuzz-js 1,381 (1.7× faster) |
| Ratio, 255 characters | **1,091** | RapidFuzz (many at once) 468 (2.4× slower), RapidFuzz (one at a time) 598 (1.9× slower), rapid-fuzzy 1,303 (1.1× faster), string-metrics-wasm 1,571 (1.4× faster), rapidfuzz-js 2,073 (1.8× faster) |
| Ratio, 383 characters | **1,959** | RapidFuzz (many at once) 788 (2.5× slower), RapidFuzz (one at a time) 926 (2.2× slower), rapid-fuzzy 2,058 (about the same), string-metrics-wasm 2,642 (1.3× faster), rapidfuzz-js 4,368 (2.2× faster) |
| Ratio, 511 characters | **3,160** | RapidFuzz (many at once) 1,212 (2.7× slower), RapidFuzz (one at a time) 1,330 (2.4× slower), rapid-fuzzy 3,542 (1.1× faster), string-metrics-wasm 4,102 (1.2× faster), rapidfuzz-js 7,228 (2.2× faster) |
| Partial ratio, 1 character | **20.9** | string-metrics-wasm 56.1 (2.6× faster), rapid-fuzzy 94.1 (4.5× faster), RapidFuzz (many at once) 105 (5.0× faster), RapidFuzz (one at a time) 209 (10× faster), rapidfuzz-js 556 (26× faster) |
| Partial ratio, 3 characters | **35.6** | string-metrics-wasm 89.0\* (2.4× faster), RapidFuzz (many at once) 118 (3.3× faster), rapid-fuzzy 140\* (3.9× faster), RapidFuzz (one at a time) 219 (6.1× faster), rapidfuzz-js 595 (16× faster) |
| Partial ratio, 7 characters | **79.9** | string-metrics-wasm 107\* (1.3× faster), RapidFuzz (many at once) 152 (1.9× faster), rapid-fuzzy 218\* (2.7× faster), RapidFuzz (one at a time) 271 (3.3× faster), rapidfuzz-js 662 (8.2× faster) |
| Partial ratio, 15 characters | **207** | string-metrics-wasm 132\* (1.6× slower), RapidFuzz (many at once) 251 (1.2× faster), rapid-fuzzy 285\* (1.3× faster), RapidFuzz (one at a time) 363 (1.7× faster), rapidfuzz-js 902 (4.3× faster) |
| Partial ratio, 31 characters | **304** | string-metrics-wasm 187\* (1.7× slower), rapid-fuzzy 413\* (1.3× faster), RapidFuzz (many at once) 643 (2.1× faster), RapidFuzz (one at a time) 754 (2.4× faster), rapidfuzz-js 2,039 (6.7× faster) |
| Partial ratio, 63 characters | **1,246** | string-metrics-wasm 320\* (3.9× slower), rapid-fuzzy 781\* (1.6× slower), RapidFuzz (many at once) 1,939 (1.5× faster), RapidFuzz (one at a time) 1,978 (1.5× faster), rapidfuzz-js 10,985 (8.8× faster) |
| Partial ratio, 95 characters | **1,860** | string-metrics-wasm 539\* (3.5× slower), rapid-fuzzy 1,718\* (about the same), RapidFuzz (many at once) 3,162 (1.6× faster), RapidFuzz (one at a time) 3,256 (1.7× faster), rapidfuzz-js 30,491 (16× faster) |
| Partial ratio, 127 characters | **2,730** | string-metrics-wasm 673\* (4.1× slower), rapid-fuzzy 2,846\* (about the same), RapidFuzz (many at once) 4,491 (1.6× faster), RapidFuzz (one at a time) 4,612 (1.6× faster), rapidfuzz-js 68,859 (25× faster) |
| Partial ratio, 191 characters | **4,137** | string-metrics-wasm 1,092\* (3.8× slower), rapid-fuzzy 4,055\* (about the same), RapidFuzz (many at once) 7,703 (1.8× faster), RapidFuzz (one at a time) 8,079 (1.9× faster), rapidfuzz-js 349,580 (84× faster) |
| Partial ratio, 255 characters | **6,189** | string-metrics-wasm 1,621\* (3.9× slower), rapid-fuzzy 12,076\* (1.9× faster), RapidFuzz (many at once) 12,273 (1.9× faster), RapidFuzz (one at a time) 12,491 (2.0× faster), rapidfuzz-js 851,880 (137× faster) |
| Partial ratio, 383 characters | **11,175** | string-metrics-wasm 2,745\* (4.1× slower), rapid-fuzzy 13,046\* (1.1× faster), RapidFuzz (many at once) 23,917 (2.1× faster), RapidFuzz (one at a time) 24,547 (2.1× faster), rapidfuzz-js 2,942,500 (263× faster) |
| Partial ratio, 511 characters | **16,604** | string-metrics-wasm 4,196\* (4.0× slower), rapid-fuzzy 20,599\* (1.2× faster), RapidFuzz (many at once) 40,419 (2.4× faster), RapidFuzz (one at a time) 41,435 (2.4× faster), rapidfuzz-js 6,860,000 (413× faster) |
| Token sort ratio, 1 character | **38.7** | RapidFuzz (many at once) 59.2 (1.5× faster), rapidfuzz-js 101 (2.6× faster), rapid-fuzzy 117 (3.0× faster), string-metrics-wasm 140 (3.6× faster), RapidFuzz (one at a time) 162 (4.1× faster) |
| Token sort ratio, 3 characters | **58.8** | RapidFuzz (many at once) 102 (1.7× faster), rapid-fuzzy 146\* (2.4× faster), rapidfuzz-js 147 (2.4× faster), string-metrics-wasm 183 (3.1× faster), RapidFuzz (one at a time) 209 (3.5× faster) |
| Token sort ratio, 7 characters | **85.9** | RapidFuzz (many at once) 118 (1.3× faster), rapidfuzz-js 190 (2.2× faster), RapidFuzz (one at a time) 223 (2.5× faster), string-metrics-wasm 224 (2.6× faster), rapid-fuzzy 226\* (2.6× faster) |
| Token sort ratio, 15 characters | **153** | RapidFuzz (many at once) 177 (1.1× faster), RapidFuzz (one at a time) 290 (1.8× faster), rapid-fuzzy 296\* (1.9× faster), rapidfuzz-js 368 (2.4× faster), string-metrics-wasm 383 (2.5× faster) |
| Token sort ratio, 31 characters | **236** | RapidFuzz (many at once) 221 (about the same), RapidFuzz (one at a time) 328 (1.3× faster), rapid-fuzzy 411\* (1.7× faster), string-metrics-wasm 502 (2.1× faster), rapidfuzz-js 548 (2.3× faster) |
| Token sort ratio, 63 characters | **521** | RapidFuzz (many at once) 334 (1.6× slower), RapidFuzz (one at a time) 451 (1.2× slower), rapid-fuzzy 712\* (1.3× faster), string-metrics-wasm 859 (1.6× faster), rapidfuzz-js 1,409 (2.7× faster) |
| Token sort ratio, 95 characters | **702** | RapidFuzz (many at once) 457 (1.6× slower), RapidFuzz (one at a time) 552 (1.3× slower), string-metrics-wasm 1,092 (1.5× faster), rapid-fuzzy 1,289\* (1.8× faster), rapidfuzz-js 1,907 (2.7× faster) |
| Token sort ratio, 127 characters | **1,160** | RapidFuzz (many at once) 725 (1.7× slower), RapidFuzz (one at a time) 871 (1.4× slower), string-metrics-wasm 1,840 (1.5× faster), rapid-fuzzy 1,925\* (1.6× faster), rapidfuzz-js 2,613 (2.2× faster) |
| Token sort ratio, 191 characters | **1,631** | RapidFuzz (many at once) 1,008 (1.7× slower), RapidFuzz (one at a time) 1,130 (1.5× slower), string-metrics-wasm 2,566 (1.5× faster), rapid-fuzzy 3,018\* (1.8× faster), rapidfuzz-js 4,451 (2.7× faster) |
| Token sort ratio, 255 characters | **2,222** | RapidFuzz (many at once) 1,417 (1.6× slower), RapidFuzz (one at a time) 1,535 (1.5× slower), string-metrics-wasm 3,839 (1.7× faster), rapid-fuzzy 4,660\* (2.0× faster), rapidfuzz-js 6,043 (2.7× faster) |
| Token sort ratio, 383 characters | **3,712** | RapidFuzz (many at once) 2,460 (1.6× slower), RapidFuzz (one at a time) 2,614 (1.5× slower), string-metrics-wasm 6,716 (1.8× faster), rapid-fuzzy 8,230\* (2.2× faster), rapidfuzz-js 10,817 (2.9× faster) |
| Token sort ratio, 511 characters | **5,482** | RapidFuzz (many at once) 3,565 (1.6× slower), RapidFuzz (one at a time) 3,698 (1.5× slower), string-metrics-wasm 9,315 (1.6× faster), rapid-fuzzy 13,141\* (2.3× faster), rapidfuzz-js 15,671 (2.8× faster) |
| Token set ratio, 1 character | **33.9** | RapidFuzz (many at once) 21.8 (1.6× slower), string-metrics-wasm 41.6\* (1.2× faster), rapid-fuzzy 80.4\* (2.3× faster), RapidFuzz (one at a time) 128 (3.7× faster), rapidfuzz-js 141 (4.1× faster) |
| Token set ratio, 3 characters | **77.3** | RapidFuzz (many at once) 159 (2.0× faster), RapidFuzz (one at a time) 263 (3.4× faster), rapid-fuzzy 267\* (3.4× faster), rapidfuzz-js 289 (3.7× faster), string-metrics-wasm 305\* (3.9× faster) |
| Token set ratio, 7 characters | **142** | RapidFuzz (many at once) 208 (1.4× faster), RapidFuzz (one at a time) 315 (2.2× faster), rapid-fuzzy 418\* (2.9× faster), rapidfuzz-js 441 (3.1× faster), string-metrics-wasm 470\* (3.3× faster) |
| Token set ratio, 15 characters | **194** | RapidFuzz (many at once) 241 (1.2× faster), RapidFuzz (one at a time) 360 (1.8× faster), rapid-fuzzy 475\* (2.4× faster), rapidfuzz-js 591 (3.0× faster), string-metrics-wasm 613\* (3.1× faster) |
| Token set ratio, 31 characters | **392** | RapidFuzz (many at once) 372 (about the same), RapidFuzz (one at a time) 485 (1.2× faster), rapid-fuzzy 870\* (2.2× faster), string-metrics-wasm 1,012\* (2.5× faster), rapidfuzz-js 1,161 (2.9× faster) |
| Token set ratio, 63 characters | **640** | RapidFuzz (many at once) 413 (1.6× slower), RapidFuzz (one at a time) 537 (1.2× slower), string-metrics-wasm 1,149\* (1.7× faster), rapid-fuzzy 1,225\* (1.9× faster), rapidfuzz-js 1,960 (3.0× faster) |
| Token set ratio, 95 characters | **1,072** | RapidFuzz (many at once) 668 (1.7× slower), RapidFuzz (one at a time) 807 (1.4× slower), string-metrics-wasm 1,835\* (1.7× faster), rapid-fuzzy 2,290\* (2.1× faster), rapidfuzz-js 3,138 (2.9× faster) |
| Token set ratio, 127 characters | **1,267** | RapidFuzz (many at once) 762 (1.7× slower), RapidFuzz (one at a time) 863 (1.5× slower), string-metrics-wasm 2,064\* (1.6× faster), rapid-fuzzy 2,668\* (2.1× faster), rapidfuzz-js 3,867 (3.0× faster) |
| Token set ratio, 191 characters | **1,927** | RapidFuzz (many at once) 1,153 (1.7× slower), RapidFuzz (one at a time) 1,294 (1.5× slower), string-metrics-wasm 3,422\* (1.7× faster), rapid-fuzzy 4,486\* (2.3× faster), rapidfuzz-js 6,740 (3.4× faster) |
| Token set ratio, 255 characters | **2,798** | RapidFuzz (many at once) 1,829 (1.6× slower), RapidFuzz (one at a time) 1,970 (1.5× slower), string-metrics-wasm 5,714\* (2.0× faster), rapid-fuzzy 6,900\* (2.4× faster), rapidfuzz-js 9,951 (3.5× faster) |
| Token set ratio, 383 characters | **4,404** | RapidFuzz (many at once) 2,760 (1.6× slower), RapidFuzz (one at a time) 2,889 (1.6× slower), string-metrics-wasm 7,894\* (1.7× faster), rapid-fuzzy 11,483\* (2.6× faster), rapidfuzz-js 15,539 (3.5× faster) |
| Token set ratio, 511 characters | **6,457** | RapidFuzz (many at once) 3,959 (1.7× slower), RapidFuzz (one at a time) 4,064 (1.6× slower), string-metrics-wasm 11,196\* (1.7× faster), rapid-fuzzy 16,696\* (2.5× faster), rapidfuzz-js 21,595 (3.3× faster) |
| Partial token sort ratio, 1 character | **44.2** | RapidFuzz (many at once) 145 (3.2× faster), RapidFuzz (one at a time) 250 (5.6× faster), rapidfuzz-js 580 (13× faster) |
| Partial token sort ratio, 3 characters | **65.4** | RapidFuzz (many at once) 168 (2.5× faster), RapidFuzz (one at a time) 273 (4.1× faster), rapidfuzz-js 630 (9.6× faster) |
| Partial token sort ratio, 7 characters | **129** | RapidFuzz (many at once) 233 (1.8× faster), RapidFuzz (one at a time) 339 (2.6× faster), rapidfuzz-js 813 (6.3× faster) |
| Partial token sort ratio, 15 characters | **192** | RapidFuzz (many at once) 269 (1.4× faster), RapidFuzz (one at a time) 372 (1.9× faster), rapidfuzz-js 768 (4.0× faster) |
| Partial token sort ratio, 31 characters | **383** | RapidFuzz (many at once) 788 (2.0× faster), RapidFuzz (one at a time) 871 (2.2× faster), rapidfuzz-js 2,330 (6.0× faster) |
| Partial token sort ratio, 63 characters | **1,384** | RapidFuzz (many at once) 1,823 (1.3× faster), RapidFuzz (one at a time) 1,952 (1.4× faster), rapidfuzz-js 10,528 (7.6× faster) |
| Partial token sort ratio, 95 characters | **2,102** | RapidFuzz (many at once) 2,877 (1.3× faster), RapidFuzz (one at a time) 3,017 (1.4× faster), rapidfuzz-js 30,644 (14× faster) |
| Partial token sort ratio, 127 characters | **2,848** | RapidFuzz (many at once) 3,402 (1.1× faster), RapidFuzz (one at a time) 3,540 (1.2× faster), rapidfuzz-js 54,159 (19× faster) |
| Partial token sort ratio, 191 characters | **4,171** | RapidFuzz (many at once) 5,948 (1.4× faster), RapidFuzz (one at a time) 6,216 (1.4× faster), rapidfuzz-js 237,330 (56× faster) |
| Partial token sort ratio, 255 characters | **6,419** | RapidFuzz (many at once) 9,117 (1.4× faster), RapidFuzz (one at a time) 9,355 (1.4× faster), rapidfuzz-js 592,950 (92× faster) |
| Partial token sort ratio, 383 characters | **11,254** | RapidFuzz (many at once) 18,254 (1.6× faster), RapidFuzz (one at a time) 18,435 (1.6× faster), rapidfuzz-js 1,968,100 (174× faster) |
| Partial token sort ratio, 511 characters | **17,128** | RapidFuzz (many at once) 29,206 (1.7× faster), RapidFuzz (one at a time) 29,431 (1.7× faster), rapidfuzz-js 4,592,100 (268× faster) |
| Partial token set ratio, 1 character | **64.1** | RapidFuzz (many at once) 182 (2.8× faster), RapidFuzz (one at a time) 299 (4.6× faster), rapidfuzz-js 764 (11× faster) |
| Partial token set ratio, 3 characters | **93.1** | RapidFuzz (many at once) 208 (2.2× faster), RapidFuzz (one at a time) 327 (3.5× faster), rapidfuzz-js 851 (9.1× faster) |
| Partial token set ratio, 7 characters | **143** | RapidFuzz (many at once) 256 (1.7× faster), RapidFuzz (one at a time) 358 (2.5× faster), rapidfuzz-js 993 (6.9× faster) |
| Partial token set ratio, 15 characters | **273** | RapidFuzz (many at once) 416 (1.5× faster), RapidFuzz (one at a time) 531 (1.9× faster), rapidfuzz-js 1,472 (5.3× faster) |
| Partial token set ratio, 31 characters | **496** | RapidFuzz (many at once) 890 (1.7× faster), RapidFuzz (one at a time) 976 (1.9× faster), rapidfuzz-js 2,889 (5.8× faster) |
| Partial token set ratio, 63 characters | **1,443** | RapidFuzz (many at once) 1,552 (about the same), RapidFuzz (one at a time) 1,665 (1.1× faster), rapidfuzz-js 8,563 (5.9× faster) |
| Partial token set ratio, 95 characters | **2,238** | RapidFuzz (many at once) 2,535 (1.1× faster), RapidFuzz (one at a time) 2,630 (1.1× faster), rapidfuzz-js 26,439 (11× faster) |
| Partial token set ratio, 127 characters | **3,294** | RapidFuzz (many at once) 3,507 (about the same), RapidFuzz (one at a time) 3,719 (1.1× faster), rapidfuzz-js 57,034 (17× faster) |
| Partial token set ratio, 191 characters | **4,872** | RapidFuzz (many at once) 5,853 (1.2× faster), RapidFuzz (one at a time) 6,076 (1.2× faster), rapidfuzz-js 252,570 (51× faster) |
| Partial token set ratio, 255 characters | **7,634** | RapidFuzz (many at once) 9,804 (1.2× faster), RapidFuzz (one at a time) 10,021 (1.3× faster), rapidfuzz-js 629,910 (82× faster) |
| Partial token set ratio, 383 characters | **11,856** | RapidFuzz (many at once) 16,600 (1.4× faster), RapidFuzz (one at a time) 17,183 (1.4× faster), rapidfuzz-js 1,816,500 (153× faster) |
| Partial token set ratio, 511 characters | **18,770** | RapidFuzz (many at once) 28,617 (1.5× faster), RapidFuzz (one at a time) 30,876 (1.6× faster), rapidfuzz-js 4,419,600 (235× faster) |
| Weighted ratio, 1 character | **19.8** | rapidfuzz-js 51.5 (2.5× faster), RapidFuzz (many at once) 143 (7.2× faster), RapidFuzz (one at a time) 244 (12× faster), rapid-fuzzy 330\* (16× faster) |
| Weighted ratio, 3 characters | **43.8** | rapidfuzz-js 125 (2.8× faster), RapidFuzz (many at once) 265 (6.0× faster), RapidFuzz (one at a time) 363 (8.2× faster), rapid-fuzzy 459\* (10× faster) |
| Weighted ratio, 7 characters | **140** | RapidFuzz (many at once) 315 (2.2× faster), RapidFuzz (one at a time) 421 (3.0× faster), rapidfuzz-js 532 (3.8× faster), rapid-fuzzy 820\* (5.8× faster) |
| Weighted ratio, 15 characters | **215** | RapidFuzz (many at once) 384 (1.7× faster), RapidFuzz (one at a time) 495 (2.3× faster), rapidfuzz-js 940 (4.3× faster), rapid-fuzzy 980\* (4.5× faster) |
| Weighted ratio, 31 characters | **355** | RapidFuzz (many at once) 502 (1.4× faster), RapidFuzz (one at a time) 597 (1.6× faster), rapidfuzz-js 1,538 (4.3× faster), rapid-fuzzy 1,648\* (4.6× faster) |
| Weighted ratio, 63 characters | **795** | RapidFuzz (many at once) 734 (about the same), RapidFuzz (one at a time) 848 (about the same), rapid-fuzzy 3,047\* (3.8× faster), rapidfuzz-js 3,425 (4.3× faster) |
| Weighted ratio, 95 characters | **1,160** | RapidFuzz (many at once) 1,121 (about the same), RapidFuzz (one at a time) 1,247 (about the same), rapidfuzz-js 5,716 (4.9× faster), rapid-fuzzy 6,658\* (5.7× faster) |
| Weighted ratio, 127 characters | **1,472** | RapidFuzz (many at once) 1,374 (about the same), RapidFuzz (one at a time) 1,502 (about the same), rapidfuzz-js 7,420 (5.0× faster), rapid-fuzzy 8,571\* (5.8× faster) |
| Weighted ratio, 191 characters | **2,567** | RapidFuzz (many at once) 2,092 (1.3× slower), RapidFuzz (one at a time) 2,241 (1.2× slower), rapidfuzz-js 13,360 (5.2× faster), rapid-fuzzy 14,673\* (5.7× faster) |
| Weighted ratio, 255 characters | **3,366** | RapidFuzz (many at once) 2,626 (1.3× slower), RapidFuzz (one at a time) 2,827 (1.2× slower), rapidfuzz-js 16,393 (4.8× faster), rapid-fuzzy 22,320\* (6.6× faster) |
| Weighted ratio, 383 characters | **6,140** | RapidFuzz (many at once) 4,560 (1.4× slower), RapidFuzz (one at a time) 4,837 (1.3× slower), rapidfuzz-js 30,004 (4.8× faster), rapid-fuzzy 40,098\* (6.5× faster) |
| Weighted ratio, 511 characters | **9,351** | RapidFuzz (many at once) 6,653 (1.5× slower), RapidFuzz (one at a time) 7,157 (1.4× slower), rapidfuzz-js 43,720 (4.6× faster), rapid-fuzzy 69,990\* (7.4× faster) |

\* Some results were different, so it is not counted as the fastest: rapid-fuzzy in 46 of 84, string-metrics-wasm in 23 of 84.

The benchmark published by [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz/blob/main/bench/benchmark_fuzz.py). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package. Changed: 12 of its 256 lengths, against 200 others and not 1,000.

Its tests have only 81 to 200 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

<!-- /bench:their-benchmark-rapidfuzz-ratios -->

![Graph: the time of each ratio at three lengths of string, one mark for each package.](../images/their-benchmark-rapidfuzz-ratios.svg)

## string-metrics-wasm

[Its benchmark](https://github.com/3leaps/string-metrics-wasm) uses one well-known pair for each measure, such as `kitten` and `sitting`.

<!-- bench:their-benchmark-string-metrics-wasm -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | Ratio | Indel | LCSseq | Partial ratio |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **24.5** | **20.9** | **19.4** | **9.72** |
| distance-wasm | Rust, WebAssembly | – | – | 68.8 · 3.5× faster | – |
| RapidFuzz (many at once) | C++, Python | 65.4 · 2.6× faster | 57.5 · 2.7× faster | 56.5 · 2.9× faster | 92.3 · 9.5× faster |
| string-metrics-wasm | Rust, WebAssembly | 80.2 · 3.2× faster | 76.5 · 3.6× faster | 74.9 · 3.8× faster | 51.2 · 5.2× faster |
| rapidfuzz-js | TypeScript | 56.0 · 2.2× faster | 51.6 · 2.4× faster | 52.2 · 2.6× faster | 288 · 29× faster |
| RapidFuzz (one at a time) | C++, Python | 166 · 6.7× faster | 79.6 · 3.8× faster | 78.6 · 4.0× faster | 201 · 20× faster |
| rapid-fuzzy | Rust, native | 113 · 4.5× faster | 103 · 4.9× faster | – | 275 · 28× faster |

| Package | Written in | Token sort ratio | Token set ratio | Levenshtein | Jaro-Winkler |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **126** | **158** | **16.5** | **25.6** |
| fastest-levenshtein | TypeScript | – | – | 18.2 · about the same | – |
| levenjs | JavaScript | – | – | 19.7 · 1.1× faster | – |
| RapidFuzz (many at once) | C++, Python | 140 · 1.1× faster | 186 · 1.1× faster | 55.1 · 3.3× faster | 59.9 · 2.3× faster |
| talisman | JavaScript | – | – | 36.5 · 2.2× faster | 46.7 · 1.8× faster |
| js-levenshtein | JavaScript | – | – | 34.2 · 2.0× faster | – |
| distance-wasm | Rust, WebAssembly | – | – | 35.2 · 2.1× faster | 56.9 · 2.2× faster |
| rapid-fuzzy | Rust, native | 188 · 1.4× faster | 268 · 1.6× faster | 110 · 6.6× faster | 103 · 4.0× faster |
| RapidFuzz (one at a time) | C++, Python | 241 · 1.9× faster | 294 · 1.8× faster | 81.0 · 4.9× faster | 163 · 6.3× faster |
| rapidfuzz-js | TypeScript | 309 · 2.4× faster | 462 · 2.9× faster | 43.0 · 2.5× faster | 190 · 7.4× faster |
| string-metrics-wasm | Rust, WebAssembly | 366 · 2.9× faster | 839 · 5.3× faster | 79.2 · 4.7× faster | 84.6 · 3.3× faster |
| leven | JavaScript | – | – | 66.2 · 4.0× faster | – |
| ukkonen | JavaScript | – | – | 106 · 6.4× faster | – |

The benchmark published by [string-metrics-wasm](https://github.com/3leaps/string-metrics-wasm). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 1 different pair of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

<!-- /bench:their-benchmark-string-metrics-wasm -->

![Graph: the time of each measure on one pair, one row for each measure and one mark for each package.](../images/their-benchmark-string-metrics-wasm.svg)

**What it leaves out.** All but very short strings. For those, a WebAssembly package spends most of its time copying the strings into WebAssembly memory.

## distance-wasm

[Its benchmark](https://github.com/DemoMacro/nlptools) has short, medium and long texts and eleven measures. In this package, several of them are in the [`/extra` import](extra-measures.md).

<!-- bench:their-benchmark-distance-wasm -->

Nanoseconds for each pair. Lower is better.

| Task | ludishtein | The others, and how ludishtein compares |
| --- | ---: | --- |
| Levenshtein, short strings | **14.5** | levenjs 15.2 (about the same), fastest-levenshtein 17.7 (1.2× faster), js-levenshtein 18.8 (1.2× faster), talisman 21.3 (1.4× faster), rapidfuzz-js 33.7 (2.3× faster), distance-wasm 39.1 (2.7× faster), leven 45.5 (3.1× faster), string-metrics-wasm 64.8 (4.4× faster), RapidFuzz (one at a time) 64.9 (4.4× faster), ukkonen 74.4 (5.1× faster), rapid-fuzzy 87.1 (6.0× faster) |
| Levenshtein, medium strings | **65.8** | RapidFuzz (one at a time) 88.8 (1.3× faster), rapidfuzz-js 93.9 (1.4× faster), levenjs 109 (1.6× faster), rapid-fuzzy 147 (2.2× faster), string-metrics-wasm 169 (2.5× faster), distance-wasm 195 (2.9× faster), fastest-levenshtein 243 (3.6× faster), js-levenshtein 252 (3.8× faster), talisman 370 (5.6× faster), leven 421 (6.3× faster), ukkonen 590 (8.9× faster) |
| Levenshtein, long strings | **1,176** | RapidFuzz (one at a time) 1,297 (1.1× faster), rapid-fuzzy 1,798 (1.5× faster), rapidfuzz-js 2,196 (1.8× faster), string-metrics-wasm 2,223 (1.8× faster), levenjs 3,074 (2.6× faster), fastest-levenshtein 4,965 (4.2× faster), distance-wasm 5,532 (4.7× faster), js-levenshtein 18,013 (15× faster), talisman 31,808 (27× faster), leven 32,233 (27× faster), ukkonen 36,765 (31× faster) |
| LCSseq, short strings | **16.0** | rapidfuzz-js 38.7 (2.4× faster), distance-wasm 55.0 (3.4× faster), RapidFuzz (one at a time) 64.0 (3.9× faster), string-metrics-wasm 64.7 (4.0× faster) |
| LCSseq, medium strings | **58.1** | RapidFuzz (one at a time) 60.8 (about the same), rapidfuzz-js 89.7 (1.5× faster), string-metrics-wasm 143 (2.4× faster), distance-wasm 1,131 (19× faster) |
| LCSseq, long strings | **786** | RapidFuzz (one at a time) 339 (2.4× slower), string-metrics-wasm 1,180 (1.5× faster), rapidfuzz-js 1,586 (2.0× faster), distance-wasm 44,077 (56× faster) |
| Jaccard, single characters, short strings | **22.1** | distance-wasm 106 (4.7× faster) |
| Jaccard, single characters, medium strings | **108** | distance-wasm 187 (1.7× faster) |
| Jaccard, single characters, long strings | **279** | distance-wasm 636 (2.2× faster) |
| Cosine, single characters, short strings | **32.1** | distance-wasm 115 (3.5× faster), rapidfuzz-js 260 (8.1× faster) |
| Cosine, single characters, medium strings | **129** | distance-wasm 191\* (1.4× faster), rapidfuzz-js 1,449 (11× faster) |
| Cosine, single characters, long strings | **386** | distance-wasm 661\* (1.7× faster), rapidfuzz-js 6,952 (17× faster) |
| Dice, single characters, short strings | **21.6** | distance-wasm 76.3 (3.5× faster), rapidfuzz-js 263 (12× faster) |
| Dice, single characters, medium strings | **108** | distance-wasm 154 (1.4× faster), rapidfuzz-js 1,463 (13× faster) |
| Dice, single characters, long strings | **288** | distance-wasm 597 (2.0× faster), rapidfuzz-js 6,879 (23× faster) |
| Jaccard, pairs of characters, short strings | **30.0** | distance-wasm 241 (8.0× faster) |
| Jaccard, pairs of characters, medium strings | **132** | distance-wasm 2,485 (18× faster) |
| Jaccard, pairs of characters, long strings | **563** | distance-wasm 13,631 (24× faster) |
| Cosine, pairs of characters, short strings | **33.4** | rapidfuzz-js 202 (6.0× faster), distance-wasm 243 (7.2× faster) |
| Cosine, pairs of characters, medium strings | **173** | rapidfuzz-js 1,395 (8.0× faster), distance-wasm 2,487\* (14× faster) |
| Cosine, pairs of characters, long strings | **832** | rapidfuzz-js 6,989 (8.4× faster), distance-wasm 13,370\* (16× faster) |
| Damerau-Levenshtein, short strings | **20.9** | RapidFuzz (one at a time) 64.7 (3.0× faster), rapidfuzz-js 68.1 (3.2× faster), distance-wasm 83.9 (4.0× faster), string-metrics-wasm 101 (4.8× faster), rapid-fuzzy 124 (5.9× faster), fastest-damerau-levenshtein 248 (11× faster) |
| Damerau-Levenshtein, medium strings | **125** | fastest-damerau-levenshtein 385 (3.0× faster), string-metrics-wasm 819 (6.5× faster), RapidFuzz (one at a time) 830 (6.6× faster), rapidfuzz-js 851 (6.8× faster), rapid-fuzzy 927 (7.4× faster), distance-wasm 2,288 (18× faster) |
| Damerau-Levenshtein, long strings | **3,777** | fastest-damerau-levenshtein 7,771 (2.0× faster), string-metrics-wasm 67,012 (17× faster), rapid-fuzzy 67,308 (17× faster), RapidFuzz (one at a time) 78,244 (20× faster), rapidfuzz-js 80,672 (21× faster), distance-wasm 92,705 (24× faster) |
| Sift4, short strings | **21.8** | talisman 28.0 (1.2× faster), distance-wasm 34.5 (1.5× faster) |
| Sift4, medium strings | **110** | distance-wasm 107 (about the same), talisman 132 (1.1× faster) |
| Sift4, long strings | **315** | distance-wasm 664 (2.1× faster), talisman 1,996 (6.3× faster) |
| Smith-Waterman, short strings | **22.2** | distance-wasm 64.2 (2.8× faster), talisman 106 (4.7× faster), RapidFuzz (one at a time) 174 (7.8× faster) |
| Smith-Waterman, medium strings | **171** | RapidFuzz (one at a time) 1,291 (7.5× faster), distance-wasm 2,543 (14× faster), talisman 7,477 (43× faster) |
| Smith-Waterman, long strings | **6,158** | RapidFuzz (one at a time) 58,052 (9.4× faster), distance-wasm 70,433 (11× faster), talisman 299,090 (48× faster) |
| Ratcliff-Obershelp, short strings | **33.5** | distance-wasm 78.0 (2.3× faster), talisman 1,459 (43× faster) |
| Ratcliff-Obershelp, medium strings | **208** | distance-wasm 1,466 (7.0× faster), talisman 12,323\* (59× faster) |
| Ratcliff-Obershelp, long strings | **5,504** | distance-wasm 65,069 (11× faster), talisman 147,110\* (26× faster) |

\* Some results were different, so it is not counted as the fastest: distance-wasm in 4 of 33, talisman in 2 of 33.

The benchmark published by [distance-wasm](https://github.com/DemoMacro/nlptools). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 2 to 5 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

<!-- /bench:their-benchmark-distance-wasm -->

![Graph: the time of each measure on short, medium and long texts, one mark for each package.](../images/their-benchmark-distance-wasm.svg)

## fastest-damerau-levenshtein

[Its benchmark](https://github.com/nadalaba/fastest-damerau-levenshtein) compares random strings made of nine letters from three scripts: Latin, Arabic and Tibetan. A swap is one edit, as in `damerauDistance`.

<!-- bench:their-benchmark-fastest-damerau-levenshtein -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | 4 characters | 16 characters | 64 characters | 256 characters | 1,024 characters | 4,096 characters |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **26.8** | **92.7** | **675** | **7,720** | **113,840** | **1,786,200** |
| fastest-damerau-levenshtein | TypeScript | 288 · 10× faster | 428 · 4.6× faster | 3,886 · 5.7× faster | 29,929 · 3.8× faster | 355,390 · 3.1× faster | 5,140,400 · 2.8× faster |
| RapidFuzz (one at a time) | C++, Python | 112 · 4.2× faster | 1,362 · 14× faster | 14,263 · 21× faster | 172,460 · 22× faster | 2,573,900 · 22× faster | 40,607,000 · 22× faster |
| RapidFuzz (many at once) | C++, Python | 84.2 · 3.1× faster | 1,324 · 14× faster | 14,819 · 21× faster | 191,510 · 24× faster | 2,921,800 · 25× faster | 42,997,000 · 24× faster |
| rapidfuzz-js | TypeScript | 97.6 · 3.6× faster | 1,197 · 12× faster | 16,646 · 24× faster | 223,980 · 29× faster | 3,394,000 · 29× faster | 56,374,000 · 31× faster |
| rapid-fuzzy | Rust, native | 226 · 8.4× faster | 2,505 · 27× faster | 21,611 · 32× faster | 229,370 · 29× faster | 3,319,100 · 29× faster | 51,620,000 · 28× faster |
| string-metrics-wasm | Rust, WebAssembly | 297 · 11× faster | 2,919 · 31× faster | 29,221 · 43× faster | 322,290 · 41× faster | 4,624,500 · 40× faster | 103,720,000 · 58× faster |
| distance-wasm | Rust, WebAssembly | 279\* · 10× faster | 2,173\* · 23× faster | 34,176\* · 50× faster | 552,670\* · 71× faster | 8,916,100\* · 78× faster | 142,660,000\* · 79× faster |

\* Some results were different, so it is not counted as the fastest: distance-wasm in 6 of 6.

The benchmark published by [fastest-damerau-levenshtein](https://github.com/nadalaba/fastest-damerau-levenshtein). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package. Changed: No emoji, which some packages count as one character and others as two, and fewer pairs of the long strings.

Its tests have only 4 to 256 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

<!-- /bench:their-benchmark-fastest-damerau-levenshtein -->

![Graph: the time for random strings in three scripts, by length, one line for each package.](../images/their-benchmark-fastest-damerau-levenshtein.svg)

**What it leaves out.** Ordinary words. With only nine letters, two strings share many by chance.

## SymSpell

[Its benchmark](https://github.com/wolfgarbe/SymSpell/tree/master/SymSpell.Benchmark) looks up 1,000 misspelled words in two English dictionaries, one of 82,834 words and one of 500,000. Like this package, SymSpell skips most of the list, but in another way: it stores every word with letters taken out.

<!-- bench:their-benchmark-symspell -->

Microseconds for each word. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | 82,834 words, within 1 edit, a swap as one edit | 82,834 words, within 2 edits, a swap as one edit | 82,834 words, within 3 edits, a swap as one edit | 500,000 words, within 1 edit, a swap as one edit | 500,000 words, within 2 edits, a swap as one edit | 500,000 words, within 3 edits, a swap as one edit |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.311** | **1.29** | **3.04** | **0.620** | **2.43** | **6.23** |
| symspell-ts | TypeScript | 1.33 · 4.2× faster | 5.95 · 4.6× faster | 13.8 · 4.5× faster | 2.31 · 3.7× faster | 11.3 · 4.6× faster | 29.9 · 4.7× faster |
| node-symspell | JavaScript | 1.65 · 5.3× faster | 6.40 · 4.9× faster | 13.5 · 4.4× faster | 2.30 · 3.7× faster | 11.4 · 4.7× faster | 30.1 · 4.8× faster |
| mnemonist (SymSpell) | JavaScript | 1.98 · 6.3× faster | 7.62\* · 5.9× faster | 12.0\* · 3.9× faster | 2.88 · 4.6× faster | could not | could not |
| spellchecker-wasm | Rust, WebAssembly | 3.56 · 11× faster | 19.7 · 15× faster | 44.9\* · 14× faster | 5.02 · 8.1× faster | 34.2 · 14× faster | 115\* · 18× faster |
| RapidFuzz (many at once) | C++, Python | 179 · 573× faster | 199 · 154× faster | 208 · 68× faster | 1,091 · 1,761× faster | 1,113 · 458× faster | 1,179 · 189× faster |
| liblevenshtein | CoffeeScript | 55.4 · 177× faster | 589 · 457× faster | 2,931 · 962× faster | 230 · 372× faster | 2,616 · 1,077× faster | 13,978 · 2,242× faster |
| RapidFuzz (one at a time) | C++, Python | 1,140 · 3,659× faster | 1,155 · 896× faster | 1,163 · 381× faster | 3,570 · 5,761× faster | 3,734 · 1,538× faster | 3,602 · 577× faster |

\* Some results were different, so it is not counted as the fastest: mnemonist (SymSpell) in 2 of 6, spellchecker-wasm in 2 of 6.

Could not do some of it: mnemonist (SymSpell): "Too many properties to enumerate".

The benchmark published by [SymSpell](https://github.com/wolfgarbe/SymSpell). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package. Changed: The original is in C# and is not included: these are its JavaScript ports.

<!-- /bench:their-benchmark-symspell -->

![Graph: the time of one lookup in each dictionary, by limit, one mark for each package.](../images/their-benchmark-symspell.svg)

**What it leaves out.** The cost of the index. SymSpell stores many copies of each word with letters removed, and that takes time and memory. [Benchmarks](comparison.md#build-time-and-memory) measures both. SymSpell also comes with word counts to choose between words. This package uses counts only when you give them with the `counts` option.

## mnemonist

[Its benchmark](https://github.com/Yomguithereal/mnemonist) finds every word within a limit, and not only the closest.

<!-- bench:their-benchmark-mnemonist -->

Microseconds for each word. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | 102,305 words, every one within 1 edit | 102,305 words, every one within 2 edits | 102,305 words, every one within 3 edits |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.977** | **17.3** | **120** |
| symspell-ts | TypeScript | 3.93 · 4.0× faster | 25.4 · 1.4× faster | 209 · 1.7× faster |
| node-symspell | JavaScript | 4.28 · 4.3× faster | 24.4 · 1.4× faster | 205 · 1.7× faster |
| mnemonist (SymSpell) | JavaScript | 2.00 · 2.0× faster | 42.7 · 2.4× faster | could not |
| mnemonist (Pass-Join) | JavaScript | 6.18 · 6.3× faster | 105 · 6.0× faster | 555 · 4.6× faster |
| spellchecker-wasm | Rust, WebAssembly | 6.16 · 6.3× faster | 86.5 · 4.9× faster | 1,204\* · 10× faster |
| RapidFuzz (many at once) | C++, Python | 185 · 188× faster | 231 · 13× faster | 268 · 2.2× faster |
| liblevenshtein | CoffeeScript | 78.3 · 80× faster | 742 · 42× faster | 3,498 · 29× faster |
| mnemonist (BK-tree) | JavaScript | 250 · 255× faster | 2,280 · 131× faster | 5,386 · 44× faster |

\* Some results were different, so it is not counted as the fastest: spellchecker-wasm in 1 of 3.

Could not do some of it: mnemonist (SymSpell): "Too many properties to enumerate".

The benchmark published by [mnemonist](https://github.com/Yomguithereal/mnemonist). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package. Changed: Limits of 1, 2 and 3, on its list of words.

<!-- /bench:their-benchmark-mnemonist -->

![Graph: the time to find every word within one, two and three edits, one mark for each package.](../images/their-benchmark-mnemonist.svg)

## Run them yourself

```sh
pnpm install
npm ci --prefix compare --ignore-scripts
pnpm bench their-benchmark
```

The data is downloaded from the authors' repositories at a fixed version, and is not copied into this one. If your benchmark is not run the way you meant it, or is missing, please [open an issue](https://github.com/johnmorrisdotca/ludishtein/issues).
