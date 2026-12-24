---
title: "Other packages' benchmarks"
section: explanation
order: 24
description: "The benchmarks that other packages publish, run on the same data, with this package added."
---

Most fast packages publish a benchmark that shows what they are good at. This page runs each of those benchmarks on all the packages, with the data and the task its author chose. Where another package is faster than this one, the table shows it.

Two things are different here: every package is timed the same way, and its results are checked. Everything ran on one computer, so the times differ from the ones the authors published:

<!-- bench:machine -->

Apple M5 Max with 18 cores, macOS 27.0.1, Node 26.15.1, 24 December 2026. ludishtein-match 1.0.0, RapidFuzz 4.0.1 on Python 3.15.3, fastest-levenshtein 1.0.16, js-levenshtein 1.1.6, leven 4.1.0, levenjs 0.2.0, ukkonen 2.2.0, talisman 1.1.6, rapidfuzz-js 0.13.0, rapid-fuzzy 2.3.2, @3leaps/string-metrics-wasm 0.3.11, @nlptools/distance-wasm 0.0.8, didyoumean2 7.0.4, symspell-ts 0.0.2, node-symspell 0.1.0, mnemonist 0.40.8, spellchecker-wasm 0.4.0, liblevenshtein 2.0.4, fastest-damerau-levenshtein 2.0.3, damerau-levenshtein 1.0.8, fast-levenshtein 3.0.0, levenshtein-edit-distance 3.0.1.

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

| Package | Written in | N=4 | N=8 | N=16 | N=32 | N=64 | N=128 | N=256 | N=512 | N=1,024 | ludishtein-match is |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **140,115** | **69,495** | **41,502** | **20,654** | **7,661** | **2,913** | **938** | **343** | **108** |  |
| RapidFuzz (many at once) | C++, Python | 41,302 | 33,307 | 23,652 | 15,532 | 9,143 | 2,594 | 972 | 302 | 85 | 1.2× slower to 3.3× faster |
| RapidFuzz (one at a time) | C++, Python | 28,299 | 24,749 | 19,079 | 13,381 | 8,381 | 2,559 | 941 | 301 | 85 | about the same to 4.9× faster |
| rapid-fuzzy | Rust, native | 22,752 | 12,497 | 14,142 | 9,232 | 6,200 | 1,943 | 706 | 235 | 69 | 1.2× faster to 6.1× faster |
| rapidfuzz-js | TypeScript | 50,603 | 32,772 | 21,003 | 10,997 | 3,383 | 1,257 | 396 | 130 | 38 | 1.8× faster to 2.8× faster |
| string-metrics-wasm | Rust, WebAssembly | 30,215 | 13,949 | 14,698 | 8,929 | 4,680 | 1,571 | 586 | 203 | 62 | 1.6× faster to 4.9× faster |
| fastest-levenshtein | TypeScript | 142,025 | 62,336 | 30,988 | 15,291 | 3,804 | 824 | 195 | 51 | 13 | about the same to 8.3× faster |
| fast-levenshtein | JavaScript | 142,005 | 58,163 | 28,542 | 14,472 | 3,538 | 813 | 199 | 51 | 13 | about the same to 8.4× faster |
| levenjs | JavaScript | 110,791 | 54,730 | 27,830 | 13,382 | 3,573 | 760 | 187 | 50 | 13 | 1.2× faster to 8.5× faster |
| distance-wasm | Rust, WebAssembly | 55,409 | 35,931 | 22,827 | 13,078 | 3,514 | 786 | 197 | 50 | 13 | 1.5× faster to 8.4× faster |
| js-levenshtein | JavaScript | 77,214 | 34,496 | 10,903 | 3,140 | 701 | 172 | 43 | 11 | 3 | 1.8× faster to 39× faster |
| talisman | JavaScript | 71,329 | 23,151 | 7,667 | 1,653 | 405 | 103 | 26 | 7 | 2 | 1.9× faster to 67× faster |
| levenshtein-edit-distance | JavaScript | 88,370 | 25,218 | 6,858 | 1,361 | 329 | 83 | 21 | 5 | 1 | 1.5× faster to 81× faster |
| leven | JavaScript | 34,154 | 16,762 | 5,916 | 1,299 | 318 | 81 | 20 | 5 | 1 | 4.1× faster to 83× faster |
| ukkonen | JavaScript | 19,778 | 9,560 | 3,695 | 1,093 | 299 | 79 | 21 | 5 | 1 | 7.0× faster to 82× faster |

RapidFuzz is C++, called through Python: that is part of its time.

The benchmark published by [fastest-levenshtein](https://github.com/ka-weihe/fastest-levenshtein). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 500 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

fast-levenshtein 3 calls fastest-levenshtein inside.

<!-- /bench:their-benchmark -->

![Graph: the speed over 500 pairs of random strings, by the length of the strings, one line for each package.](../images/their-benchmark.svg)

It also has a chart named "Relative Performance": how many times faster it is than the next package, at each length. The table below does the same for this package.

<!-- bench:relative -->

How many times as fast ludishtein-match is, by the length of the strings. Under 1×, the other package is faster.

| Compared with | N=4 | N=8 | N=16 | N=32 | N=64 | N=128 | N=256 | N=512 | N=1,024 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| RapidFuzz (many at once) | 3.3× | 2.0× | 1.7× | 1.3× | 0.83× | 1.1× | 0.96× | 1.1× | 1.2× |
| RapidFuzz (one at a time) | 4.9× | 2.8× | 2.1× | 1.5× | 0.91× | 1.1× | 0.99× | 1.1× | 1.2× |
| rapid-fuzzy | 6.1× | 5.5× | 2.9× | 2.2× | 1.2× | 1.4× | 1.3× | 1.4× | 1.5× |
| rapidfuzz-js | 2.7× | 2.1× | 1.9× | 1.8× | 2.2× | 2.3× | 2.3× | 2.6× | 2.8× |
| string-metrics-wasm | 4.6× | 4.9× | 2.8× | 2.3× | 1.6× | 1.8× | 1.6× | 1.6× | 1.7× |
| fastest-levenshtein | 0.98× | 1.1× | 1.3× | 1.3× | 2.0× | 3.5× | 4.7× | 6.7× | 8.3× |
| fast-levenshtein | 0.98× | 1.1× | 1.4× | 1.4× | 2.1× | 3.5× | 4.7× | 6.7× | 8.4× |
| levenjs | 1.2× | 1.2× | 1.4× | 1.5× | 2.1× | 3.8× | 5.0× | 6.9× | 8.5× |
| distance-wasm | 2.5× | 1.9× | 1.8× | 1.5× | 2.1× | 3.7× | 4.7× | 6.8× | 8.4× |
| js-levenshtein | 1.8× | 2.0× | 3.8× | 6.5× | 10× | 16× | 21× | 31× | 39× |
| talisman | 1.9× | 3.0× | 5.4× | 12× | 18× | 28× | 36× | 52× | 67× |
| levenshtein-edit-distance | 1.5× | 2.7× | 6.0× | 15× | 23× | 34× | 44× | 64× | 81× |
| leven | 4.1× | 4.1× | 7.0× | 15× | 24× | 36× | 46× | 66× | 83× |
| ukkonen | 7.0× | 7.2× | 11× | 18× | 25× | 36× | 45× | 66× | 82× |

<!-- /bench:relative -->

**What it leaves out.** Random strings have no common prefix or suffix. A word and a typo of it share most of their characters, and a good package skips those. So this measures the algorithm alone, and not ordinary typos. It does not search a list either.

## js-levenshtein

[Its benchmark](https://github.com/gustf/js-levenshtein#benchmark) takes 2,000 words, 100 sentences and 50 paragraphs, and compares them in pairs.

<!-- bench:their-benchmark-js-levenshtein -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein-match is than the package of that row.

| Package | Written in | 50 paragraphs | 100 sentences | 2,000 words |
| --- | --- | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **3,712** | **266** | **36.4** |
| RapidFuzz (many at once) | C++, Python | 4,285 · 1.1× faster | 268 · about the same | 74.1 · 2.0× faster |
| RapidFuzz (one at a time) | C++, Python | 4,326 · 1.1× faster | 293 · 1.1× faster | 98.2 · 2.6× faster |
| distance-wasm | Rust, WebAssembly | could not | could not | 64.3 · 1.7× faster |
| rapidfuzz-js | TypeScript | 8,976 · 2.4× faster | 456 · 1.7× faster | 76.9 · 2.1× faster |
| fastest-levenshtein | TypeScript | 18,708 · 5.0× faster | 485 · 1.8× faster | 36.7 · about the same |
| rapid-fuzzy | Rust, native | 5,603 · 1.5× faster | 414 · 1.5× faster | 158 · 4.3× faster |
| fast-levenshtein | JavaScript | 18,567 · 5.0× faster | 491 · 1.8× faster | 42.1 · 1.1× faster |
| string-metrics-wasm | Rust, WebAssembly | 6,419 · 1.7× faster | 496 · 1.8× faster | 137 · 3.7× faster |
| levenjs | JavaScript | 20,064 · 5.4× faster | 496 · 1.8× faster | 44.3 · 1.2× faster |
| js-levenshtein | JavaScript | 141,520 · 38× faster | 1,968 · 7.3× faster | 90.1 · 2.4× faster |
| talisman | JavaScript | 237,380 · 63× faster | 4,026 · 15× faster | 130 · 3.5× faster |
| levenshtein-edit-distance | JavaScript | 259,690 · 69× faster | 3,943 · 14× faster | 128 · 3.5× faster |
| leven | JavaScript | 280,750 · 75× faster | 3,904 · 14× faster | 165 · 4.5× faster |
| ukkonen | JavaScript | 267,000 · 71× faster | 5,562 · 20× faster | 283 · 7.7× faster |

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

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein-match is than the package of that row.

| Package | Written in | 15 pairs, from one letter to a paragraph |
| --- | --- | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **33.8** |
| RapidFuzz (many at once) | C++, Python | 45.0 · 1.3× faster |
| RapidFuzz (one at a time) | C++, Python | 70.4 · 2.0× faster |
| levenjs | JavaScript | 91.0 · 2.6× faster |
| js-levenshtein | JavaScript | 111 · 3.2× faster |
| rapidfuzz-js | TypeScript | 113 · 3.3× faster |
| talisman | JavaScript | 128 · 3.7× faster |
| rapid-fuzzy | Rust, native | 144 · 4.2× faster |
| leven | JavaScript | 152 · 4.4× faster |
| ukkonen | JavaScript | 172 · 5.0× faster |
| string-metrics-wasm | Rust, WebAssembly | 195 · 5.7× faster |
| fastest-levenshtein | TypeScript | 2,007 · 59× faster |
| fast-levenshtein | JavaScript | 2,017 · 59× faster |
| levenshtein-edit-distance | JavaScript | 19,905 · 589× faster |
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

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein-match is than the package of that row.

| Package | Written in | One word | A short sentence | A short sentence, same start and end | A long text, few differences |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **25.2** | **80.5** | **76.5** | **1,051** |
| levenjs | JavaScript | 33.6 · 1.3× faster | 103 · 1.2× faster | 87.2 · 1.1× faster | 53,868 · 51× faster |
| RapidFuzz (one at a time) | C++, Python | 80.7 · 3.1× faster | 159 · 1.9× faster | 140 · 1.8× faster | 15,360 · 14× faster |
| rapidfuzz-js | TypeScript | 56.8 · 2.2× faster | 147 · 1.8× faster | 126 · 1.6× faster | 28,461 · 27× faster |
| ukkonen | JavaScript | 118 · 4.6× faster | 253 · 3.1× faster | 307 · 4.0× faster | 4,112 · 3.9× faster |
| fastest-levenshtein | TypeScript | 29.4 · 1.1× faster | 95.5 · 1.1× faster | 222 · 2.9× faster | 67,642 · 64× faster |
| rapid-fuzzy | Rust, native | 121 · 4.8× faster | 193 · 2.3× faster | 193 · 2.5× faster | 19,583 · 18× faster |
| string-metrics-wasm | Rust, WebAssembly | 104 · 4.1× faster | 193 · 2.4× faster | 204 · 2.6× faster | 21,947 · 20× faster |
| distance-wasm | Rust, WebAssembly | could not | 125 · 1.5× faster | 182 · 2.3× faster | 73,189 · 69× faster |
| js-levenshtein | JavaScript | 56.6 · 2.2× faster | 429 · 5.3× faster | 206 · 2.6× faster | 304,560 · 289× faster |
| talisman | JavaScript | 80.2 · 3.1× faster | 661 · 8.2× faster | 284 · 3.7× faster | 562,040 · 534× faster |
| leven | JavaScript | 104 · 4.1× faster | 653 · 8.1× faster | 293 · 3.8× faster | 577,690 · 549× faster |

| Package | Written in | A long text, few differences, limit 3 | A long text, few differences, limit 20 | A long text, many differences | A long text, many differences, limit 40 |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **523** | **1,102** | **13,101** | **358** |
| RapidFuzz (one at a time) | C++, Python | 425 · 1.3× slower | 1,624 · 1.4× faster | 16,957 · 1.2× faster | 881 · 2.4× faster |
| rapidfuzz-js | TypeScript | 1,638 · 3.1× faster | 9,731 · 8.8× faster | 32,094 · 2.4× faster | 617 · 1.7× faster |
| levenjs | JavaScript | 1,276 · 2.4× faster | 26,121 · 23× faster | 57,190 · 4.3× faster | 3,326 · 9.3× faster |
| ukkonen | JavaScript | 2,588 · 4.9× faster | 2,980 · 2.7× faster | 1,122,700 · 85× faster | 5,020 · 14× faster |
| rapid-fuzzy | Rust, native | 20,974 · 40× faster | 19,580 · 17× faster | 21,916 · 1.6× faster | 20,610 · 57× faster |
| string-metrics-wasm | Rust, WebAssembly | 23,458 · 44× faster | 21,983 · 19× faster | 24,128 · 1.8× faster | 22,745 · 63× faster |
| fastest-levenshtein | TypeScript | 66,836 · 127× faster | 67,317 · 61× faster | 55,752 · 4.2× faster | 54,319 · 151× faster |
| distance-wasm | Rust, WebAssembly | 73,253 · 140× faster | 73,078 · 66× faster | 58,171 · 4.4× faster | 57,638 · 161× faster |
| leven | JavaScript | 640,030 · 1,223× faster | 570,510 · 517× faster | 1,163,900 · 88× faster | 51,157 · 143× faster |
| js-levenshtein | JavaScript | 325,000 · 621× faster | 285,380 · 259× faster | 517,260 · 39× faster | 512,800 · 1,434× faster |
| talisman | JavaScript | 626,200 · 1,197× faster | 558,750 · 507× faster | 1,069,100 · 81× faster | 1,095,800 · 3,064× faster |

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

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein-match is than the package of that row.

| Package | Written in | One word | A sentence, few differences | Paragraphs, few differences | Longer texts, few differences |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **25.3** | **242** | **638** | **1,083** |
| ukkonen | JavaScript | 127 · 5.0× faster | 513 · 2.1× faster | 1,887 · 2.9× faster | 4,191 · 3.8× faster |
| RapidFuzz (one at a time) | C++, Python | 81.3 · 3.2× faster | 239 · about the same | 4,783 · 7.4× faster | 15,181 · 14× faster |
| rapidfuzz-js | TypeScript | 57.3 · 2.2× faster | 268 · 1.1× faster | 8,395 · 13× faster | 29,062 · 26× faster |
| rapid-fuzzy | Rust, native | 121 · 4.7× faster | 344 · 1.4× faster | 6,355 · 9.9× faster | 19,553 · 18× faster |
| string-metrics-wasm | Rust, WebAssembly | 106 · 4.1× faster | 456 · 1.8× faster | 7,371 · 11× faster | 21,411 · 19× faster |
| levenjs | JavaScript | 33.9 · 1.3× faster | 421 · 1.7× faster | 14,944 · 23× faster | 54,648 · 50× faster |
| fastest-levenshtein | TypeScript | 30.5 · 1.2× faster | 736 · 3.0× faster | 28,397 · 44× faster | 68,793 · 63× faster |
| distance-wasm | Rust, WebAssembly | could not | 848 · 3.5× faster | 29,994 · 47× faster | 72,025 · 66× faster |
| js-levenshtein | JavaScript | 58.4 · 2.3× faster | 1,682 · 6.9× faster | 73,981 · 115× faster | 292,310 · 269× faster |
| talisman | JavaScript | 79.1 · 3.1× faster | 2,752 · 11× faster | 142,960 · 224× faster | 572,620 · 528× faster |
| leven | JavaScript | 106 · 4.1× faster | 2,650 · 10× faster | 148,380 · 232× faster | 584,100 · 539× faster |

| Package | Written in | Longer texts, many differences | Longer texts, few differences, limit 20 | Longer texts, many differences, limit 40 |
| --- | --- | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **13,058** | **1,053** | **361** |
| RapidFuzz (one at a time) | C++, Python | 17,098 · 1.3× faster | 1,607 · 1.5× faster | 899 · 2.4× faster |
| rapidfuzz-js | TypeScript | 31,957 · 2.4× faster | 9,937 · 9.4× faster | 611 · 1.6× faster |
| levenjs | JavaScript | 58,157 · 4.4× faster | 25,895 · 24× faster | 3,285 · 9.0× faster |
| rapid-fuzzy | Rust, native | 21,760 · 1.6× faster | 19,437 · 18× faster | 20,402 · 56× faster |
| string-metrics-wasm | Rust, WebAssembly | 24,031 · 1.8× faster | 21,576 · 20× faster | 22,625 · 62× faster |
| ukkonen | JavaScript | 1,167,900 · 89× faster | 3,124 · 2.9× faster | 5,151 · 14× faster |
| distance-wasm | Rust, WebAssembly | 58,874 · 4.5× faster | 72,172 · 68× faster | 57,441 · 159× faster |
| fastest-levenshtein | TypeScript | 57,039 · 4.3× faster | 82,305 · 78× faster | 66,367 · 183× faster |
| leven | JavaScript | 1,094,400 · 83× faster | 564,070 · 535× faster | 52,291 · 144× faster |
| js-levenshtein | JavaScript | 516,040 · 39× faster | 295,170 · 280× faster | 499,120 · 1,382× faster |
| talisman | JavaScript | 1,082,600 · 82× faster | 570,940 · 542× faster | 1,110,600 · 3,075× faster |

Could not do some of it: distance-wasm: "unreachable".

The benchmark published by [ukkonen](https://github.com/sunesimonsen/ukkonen). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 1 to 14 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

leven, levenjs, ukkonen return the limit itself when the distance is over it, so the result does not say which of the two it is.

<!-- /bench:their-benchmark-ukkonen -->

![Graph: the time for each of its texts, one row for each and one mark for each package.](../images/their-benchmark-ukkonen.svg)

## rapidfuzz-js

[Its benchmarks](https://github.com/sarunast/rapidfuzz-js/blob/main/BENCHMARKS.md) use pairs that are a few letters apart, from 8 letters to 1,024. That is closer to real use than random strings.

<!-- bench:their-benchmark-rapidfuzz-js -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein-match is than the package of that row.

| Package | Written in | 8 characters | 32 characters | 128 characters | 1,024 characters |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **14.9** | **67.6** | **459** | **8,021** |
| RapidFuzz (many at once) | C++, Python | 48.9 · 3.2× faster | 76.6 · 1.1× faster | 645 · 1.4× faster | 23,890 · 2.9× faster |
| ukkonen | JavaScript | 56.7 · 3.7× faster | 138 · 2.0× faster | 671 · 1.4× faster | 14,597 · 1.8× faster |
| RapidFuzz (one at a time) | C++, Python | 72.6 · 4.8× faster | 105 · 1.5× faster | 670 · 1.4× faster | 24,047 · 2.9× faster |
| rapidfuzz-js | TypeScript | 40.0 · 2.6× faster | 103 · 1.5× faster | 1,008 · 2.1× faster | 48,851 · 6.0× faster |
| levenjs | JavaScript | 21.5 · 1.4× faster | 81.9 · 1.2× faster | 1,365 · 2.9× faster | 95,781 · 11× faster |
| rapid-fuzzy | Rust, native | 88.6 · 5.9× faster | 173 · 2.5× faster | 883 · 1.9× faster | 30,102 · 3.7× faster |
| string-metrics-wasm | Rust, WebAssembly | 65.4 · 4.3× faster | 198 · 2.9× faster | 1,132 · 2.4× faster | 33,048 · 4.1× faster |
| fastest-levenshtein | TypeScript | 33.0 · 2.2× faster | 132 · 1.9× faster | 1,739 · 3.7× faster | 96,927 · 12× faster |
| distance-wasm | Rust, WebAssembly | 51.3 · 3.4× faster | 157 · 2.3× faster | 1,880 · 4.0× faster | 100,450 · 12× faster |
| js-levenshtein | JavaScript | 15.0 · about the same | 190 · 2.8× faster | 6,125 · 13× faster | 527,240 · 65× faster |
| talisman | JavaScript | 21.8 · 1.4× faster | 266 · 3.9× faster | 13,621 · 29× faster | 1,143,200 · 142× faster |
| leven | JavaScript | 50.9 · 3.4× faster | 294 · 4.3× faster | 11,396 · 24× faster | 959,990 · 119× faster |

The benchmark published by [rapidfuzz-js](https://github.com/sarunast/rapidfuzz-js/blob/main/BENCHMARKS.md). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 25 to 200 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

<!-- /bench:their-benchmark-rapidfuzz-js -->

![Graph: the time for pairs a few letters apart, by length, one line for each package.](../images/their-benchmark-rapidfuzz-js.svg)

**What it leaves out.** Searching a list.

## rapid-fuzzy

[Its benchmark](https://github.com/derodero24/rapid-fuzzy#benchmarks) compares a few pairs of strings by six measures, one of them Levenshtein. rapid-fuzzy is written in Rust. It is not RapidFuzz: the [FAQ](questions.md#is-this-rapidfuzz-rapidfuzz-js-or-rapid-fuzzy) explains the difference.

<!-- bench:their-benchmark-rapid-fuzzy -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein-match is than the package of that row.

| Package | Written in | Levenshtein | Levenshtein similarity | Damerau-Levenshtein | Jaro-Winkler | Dice, pairs of characters | Hamming |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **58.9** | **63.2** | **101** | **80.0** | **88.5** | **21.3** |
| levenjs | JavaScript | 81.6 · 1.3× faster | – | – | – | – | – |
| fastest-levenshtein | TypeScript | 105 · 1.7× faster | – | – | – | – | – |
| RapidFuzz (one at a time) | C++, Python | 117 · 1.9× faster | 205 · 3.2× faster | 759 · 7.5× faster | 191 · 2.3× faster | – | 35.4 · 1.6× faster |
| distance-wasm | Rust, WebAssembly | 138 · 2.3× faster | 142 · 2.2× faster | 1,064 · 10× faster | 212\* · 2.6× faster | – | 43.3 · 2.0× faster |
| rapidfuzz-js | TypeScript | 99.0 · 1.6× faster | 114 · 1.8× faster | 866 · 8.6× faster | 282 · 3.5× faster | 765 · 8.6× faster | 37.2 · 1.7× faster |
| string-metrics-wasm | Rust, WebAssembly | 158 · 2.6× faster | 163 · 2.5× faster | 817 · 8.1× faster | 184 · 2.3× faster | – | – |
| talisman | JavaScript | 363 · 6.1× faster | – | – | 406 · 5.0× faster | – | 27.3 · 1.2× faster |
| rapid-fuzzy | Rust, native | 163 · 2.7× faster | 169 · 2.6× faster | 873 · 8.6× faster | 192 · 2.3× faster | 316\* · 3.5× faster | 77.7 · 3.6× faster |
| js-levenshtein | JavaScript | 240 · 4.0× faster | – | – | – | – | – |
| fastest-damerau-levenshtein | TypeScript | – | – | 431 · 4.2× faster | – | – | – |
| leven | JavaScript | 433 · 7.3× faster | – | – | – | – | – |
| ukkonen | JavaScript | 532 · 9.0× faster | – | – | – | – | – |

\* Some results were different, so it is not counted as the fastest: distance-wasm in 1 of 6, rapid-fuzzy in 1 of 6.

The benchmark published by [rapid-fuzzy](https://github.com/derodero24/rapid-fuzzy). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 6 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

<!-- /bench:their-benchmark-rapid-fuzzy -->

![Graph: the time of each of the six measures, one row for each and one mark for each package.](../images/their-benchmark-rapid-fuzzy.svg)

**What is left out here.** Its searches. rapid-fuzzy also times searches like the ones in `fzf`, and this package has no function for that.

## RapidFuzz

[Its README](https://github.com/rapidfuzz/RapidFuzz#benchmark) compares 1,000 words with 100,000 others and computes every distance: a hundred million of them. This is what RapidFuzz is built for. Its C++ code compares many strings in one step, and can use every core.

<!-- bench:their-benchmark-rapidfuzz -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein-match is than the package of that row.

| Package | Written in | 1,000 words against 100,000 |
| --- | --- | ---: |
| RapidFuzz (all cores) | C++, Python | 0.371 · 119× slower |
| RapidFuzz (many at once) | C++, Python | 4.78 · 9.3× slower |
| **ludishtein-match** | TypeScript, WebAssembly | **44.0** |
| fastest-levenshtein | TypeScript | 64.7 · 1.4× faster |
| distance-wasm | Rust, WebAssembly | 71.5 · 1.6× faster |
| rapid-fuzzy | Rust, native | 79.7 · 1.8× faster |
| levenjs | JavaScript | 81.3 · 1.8× faster |
| RapidFuzz (one at a time) | C++, Python | 103 · 2.3× faster |
| rapidfuzz-js | TypeScript | 125 · 2.8× faster |
| string-metrics-wasm | Rust, WebAssembly | 134 · 3.0× faster |
| js-levenshtein | JavaScript | 167 · 3.7× faster |
| talisman | JavaScript | 220 · 5.0× faster |
| leven | JavaScript | 284 · 6.4× faster |
| ukkonen | JavaScript | 463 · 10× faster |

The benchmark published by [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz#benchmark). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package. Changed: Those that take one pair at a time do 10 of the 1,000 words, and the time is for each distance.

<!-- /bench:their-benchmark-rapidfuzz -->

The index of this package does not help here, because no word may be skipped. Finding only the closest word is a [different benchmark](comparison.md#the-closest-word-in-a-list).

[Another of its benchmarks](https://github.com/rapidfuzz/RapidFuzz/blob/main/bench/benchmark_fuzz.py) times each ratio on random strings of increasing length:

<!-- bench:their-benchmark-rapidfuzz-ratios -->

Nanoseconds for each pair. Lower is better.

| Task | ludishtein-match | The others, and how ludishtein-match compares |
| --- | ---: | --- |
| Ratio, 1 character | **10.1** | RapidFuzz (many at once) 15.0 (1.4× faster), rapidfuzz-js 27.9 (2.7× faster), string-metrics-wasm 45.6 (4.4× faster), rapid-fuzzy 61.9 (6.1× faster), RapidFuzz (one at a time) 117 (11× faster) |
| Ratio, 3 characters | **20.5** | rapidfuzz-js 46.8 (2.2× faster), RapidFuzz (many at once) 50.9 (2.4× faster), string-metrics-wasm 77.1 (3.7× faster), rapid-fuzzy 86.1 (4.1× faster), RapidFuzz (one at a time) 155 (7.5× faster) |
| Ratio, 7 characters | **34.4** | RapidFuzz (many at once) 54.9 (1.5× faster), rapidfuzz-js 61.1 (1.7× faster), string-metrics-wasm 94.9 (2.7× faster), rapid-fuzzy 108 (3.1× faster), RapidFuzz (one at a time) 159 (4.6× faster) |
| Ratio, 15 characters | **46.9** | RapidFuzz (many at once) 65.9 (1.4× faster), rapidfuzz-js 96.9 (2.0× faster), string-metrics-wasm 116 (2.4× faster), rapid-fuzzy 143 (3.0× faster), RapidFuzz (one at a time) 167 (3.5× faster) |
| Ratio, 31 characters | **75.7** | RapidFuzz (many at once) 78.6 (about the same), rapidfuzz-js 163 (2.1× faster), string-metrics-wasm 165 (2.1× faster), RapidFuzz (one at a time) 179 (2.3× faster), rapid-fuzzy 206 (2.7× faster) |
| Ratio, 63 characters | **174** | RapidFuzz (many at once) 108 (1.7× slower), RapidFuzz (one at a time) 208 (1.1× faster), rapidfuzz-js 244 (1.4× faster), string-metrics-wasm 291 (1.6× faster), rapid-fuzzy 339 (1.9× faster) |
| Ratio, 95 characters | **338** | RapidFuzz (many at once) 162 (2.1× slower), RapidFuzz (one at a time) 270 (1.3× slower), rapidfuzz-js 484 (1.4× faster), string-metrics-wasm 496 (1.4× faster), rapid-fuzzy 509 (1.5× faster) |
| Ratio, 127 characters | **406** | RapidFuzz (many at once) 203 (2.0× slower), RapidFuzz (one at a time) 315 (1.3× slower), string-metrics-wasm 618 (1.5× faster), rapid-fuzzy 623 (1.5× faster), rapidfuzz-js 688 (1.6× faster) |
| Ratio, 191 characters | **765** | RapidFuzz (many at once) 324 (2.4× slower), RapidFuzz (one at a time) 435 (1.8× slower), rapid-fuzzy 907 (1.1× faster), string-metrics-wasm 1,049 (1.3× faster), rapidfuzz-js 1,359 (1.7× faster) |
| Ratio, 255 characters | **1,041** | RapidFuzz (many at once) 457 (2.3× slower), RapidFuzz (one at a time) 561 (1.9× slower), rapid-fuzzy 1,239 (1.1× faster), string-metrics-wasm 1,516 (1.4× faster), rapidfuzz-js 1,991 (1.9× faster) |
| Ratio, 383 characters | **1,950** | RapidFuzz (many at once) 756 (2.6× slower), RapidFuzz (one at a time) 862 (2.3× slower), rapid-fuzzy 1,979 (about the same), string-metrics-wasm 2,566 (1.3× faster), rapidfuzz-js 4,164 (2.1× faster) |
| Ratio, 511 characters | **3,030** | RapidFuzz (many at once) 1,161 (2.7× slower), RapidFuzz (one at a time) 1,276 (2.4× slower), rapid-fuzzy 3,478 (1.1× faster), string-metrics-wasm 4,012 (1.3× faster), rapidfuzz-js 6,908 (2.2× faster) |
| Partial ratio, 1 character | **20.3** | string-metrics-wasm 52.7 (2.5× faster), rapid-fuzzy 94.8 (4.6× faster), RapidFuzz (many at once) 101 (4.9× faster), RapidFuzz (one at a time) 207 (10× faster), rapidfuzz-js 531 (26× faster) |
| Partial ratio, 3 characters | **34.3** | string-metrics-wasm 82.1\* (2.3× faster), RapidFuzz (many at once) 114 (3.3× faster), rapid-fuzzy 141\* (4.1× faster), RapidFuzz (one at a time) 217 (6.3× faster), rapidfuzz-js 566 (16× faster) |
| Partial ratio, 7 characters | **76.6** | string-metrics-wasm 102\* (1.3× faster), RapidFuzz (many at once) 150 (1.9× faster), rapid-fuzzy 219\* (2.8× faster), RapidFuzz (one at a time) 257 (3.3× faster), rapidfuzz-js 640 (8.3× faster) |
| Partial ratio, 15 characters | **192** | string-metrics-wasm 129\* (1.5× slower), RapidFuzz (many at once) 245 (1.2× faster), rapid-fuzzy 284\* (1.4× faster), RapidFuzz (one at a time) 349 (1.8× faster), rapidfuzz-js 879 (4.5× faster) |
| Partial ratio, 31 characters | **279** | string-metrics-wasm 178\* (1.6× slower), rapid-fuzzy 409\* (1.4× faster), RapidFuzz (many at once) 629 (2.2× faster), RapidFuzz (one at a time) 737 (2.6× faster), rapidfuzz-js 1,967 (7.0× faster) |
| Partial ratio, 63 characters | **1,220** | string-metrics-wasm 294\* (4.2× slower), rapid-fuzzy 761\* (1.7× slower), RapidFuzz (many at once) 1,806 (1.4× faster), RapidFuzz (one at a time) 1,922 (1.5× faster), rapidfuzz-js 10,357 (8.4× faster) |
| Partial ratio, 95 characters | **1,852** | string-metrics-wasm 507\* (3.7× slower), rapid-fuzzy 1,713\* (about the same), RapidFuzz (many at once) 2,961 (1.5× faster), RapidFuzz (one at a time) 3,075 (1.6× faster), rapidfuzz-js 29,159 (15× faster) |
| Partial ratio, 127 characters | **2,608** | string-metrics-wasm 636\* (4.1× slower), rapid-fuzzy 2,715\* (about the same), RapidFuzz (many at once) 4,336 (1.6× faster), RapidFuzz (one at a time) 4,477 (1.7× faster), rapidfuzz-js 64,350 (24× faster) |
| Partial ratio, 191 characters | **3,967** | string-metrics-wasm 1,057\* (3.8× slower), rapid-fuzzy 3,866\* (about the same), RapidFuzz (many at once) 7,475 (1.8× faster), RapidFuzz (one at a time) 7,648 (1.9× faster), rapidfuzz-js 332,280 (83× faster) |
| Partial ratio, 255 characters | **6,020** | string-metrics-wasm 1,548\* (3.9× slower), RapidFuzz (many at once) 11,790 (1.9× faster), RapidFuzz (one at a time) 11,890 (1.9× faster), rapid-fuzzy 11,930\* (1.9× faster), rapidfuzz-js 838,440 (139× faster) |
| Partial ratio, 383 characters | **10,549** | string-metrics-wasm 2,637\* (4.1× slower), rapid-fuzzy 12,883\* (1.2× faster), RapidFuzz (many at once) 23,293 (2.2× faster), RapidFuzz (one at a time) 23,536 (2.2× faster), rapidfuzz-js 2,866,400 (271× faster) |
| Partial ratio, 511 characters | **16,229** | string-metrics-wasm 4,085\* (4.0× slower), rapid-fuzzy 20,103\* (1.2× faster), RapidFuzz (many at once) 39,355 (2.4× faster), RapidFuzz (one at a time) 39,485 (2.4× faster), rapidfuzz-js 6,663,300 (410× faster) |
| Token sort ratio, 1 character | **37.9** | RapidFuzz (many at once) 56.9 (1.5× faster), rapidfuzz-js 99.0 (2.6× faster), rapid-fuzzy 117 (3.0× faster), string-metrics-wasm 136 (3.5× faster), RapidFuzz (one at a time) 160 (4.2× faster) |
| Token sort ratio, 3 characters | **57.4** | RapidFuzz (many at once) 98.9 (1.7× faster), rapidfuzz-js 142 (2.4× faster), rapid-fuzzy 142\* (2.4× faster), string-metrics-wasm 180 (3.1× faster), RapidFuzz (one at a time) 203 (3.5× faster) |
| Token sort ratio, 7 characters | **88.6** | RapidFuzz (many at once) 113 (1.2× faster), rapidfuzz-js 187 (2.1× faster), string-metrics-wasm 215 (2.4× faster), RapidFuzz (one at a time) 217 (2.4× faster), rapid-fuzzy 218\* (2.4× faster) |
| Token sort ratio, 15 characters | **153** | RapidFuzz (many at once) 173 (1.1× faster), RapidFuzz (one at a time) 277 (1.8× faster), rapid-fuzzy 287\* (1.8× faster), rapidfuzz-js 346 (2.2× faster), string-metrics-wasm 373 (2.4× faster) |
| Token sort ratio, 31 characters | **234** | RapidFuzz (many at once) 210 (1.2× slower), RapidFuzz (one at a time) 314 (1.3× faster), rapid-fuzzy 405\* (1.7× faster), string-metrics-wasm 483 (2.0× faster), rapidfuzz-js 539 (2.2× faster) |
| Token sort ratio, 63 characters | **505** | RapidFuzz (many at once) 320 (1.6× slower), RapidFuzz (one at a time) 428 (1.2× slower), rapid-fuzzy 691\* (1.3× faster), string-metrics-wasm 786 (1.5× faster), rapidfuzz-js 1,361 (2.6× faster) |
| Token sort ratio, 95 characters | **682** | RapidFuzz (many at once) 408 (1.7× slower), RapidFuzz (one at a time) 527 (1.3× slower), string-metrics-wasm 996 (1.4× faster), rapid-fuzzy 1,241\* (1.8× faster), rapidfuzz-js 1,863 (2.7× faster) |
| Token sort ratio, 127 characters | **1,145** | RapidFuzz (many at once) 689 (1.7× slower), RapidFuzz (one at a time) 818 (1.4× slower), string-metrics-wasm 1,775 (1.5× faster), rapid-fuzzy 1,875\* (1.6× faster), rapidfuzz-js 2,605 (2.2× faster) |
| Token sort ratio, 191 characters | **1,461** | RapidFuzz (many at once) 945 (1.6× slower), RapidFuzz (one at a time) 1,083 (1.4× slower), string-metrics-wasm 2,494 (1.7× faster), rapid-fuzzy 2,923\* (2.0× faster), rapidfuzz-js 4,325 (2.9× faster) |
| Token sort ratio, 255 characters | **2,071** | RapidFuzz (many at once) 1,363 (1.6× slower), RapidFuzz (one at a time) 1,494 (1.4× slower), string-metrics-wasm 3,602 (1.7× faster), rapid-fuzzy 4,517\* (2.1× faster), rapidfuzz-js 5,875 (2.8× faster) |
| Token sort ratio, 383 characters | **3,647** | RapidFuzz (many at once) 2,262 (1.7× slower), RapidFuzz (one at a time) 2,507 (1.5× slower), string-metrics-wasm 6,523 (1.7× faster), rapid-fuzzy 7,991\* (2.1× faster), rapidfuzz-js 10,522 (2.8× faster) |
| Token sort ratio, 511 characters | **5,268** | RapidFuzz (many at once) 3,250 (1.7× slower), RapidFuzz (one at a time) 3,545 (1.5× slower), string-metrics-wasm 9,521 (1.8× faster), rapid-fuzzy 12,288\* (2.3× faster), rapidfuzz-js 15,139 (2.8× faster) |
| Token set ratio, 1 character | **32.1** | RapidFuzz (many at once) 21.4 (1.5× slower), string-metrics-wasm 41.3\* (1.2× faster), rapid-fuzzy 80.6\* (2.5× faster), RapidFuzz (one at a time) 125 (3.8× faster), rapidfuzz-js 138 (4.2× faster) |
| Token set ratio, 3 characters | **71.3** | RapidFuzz (many at once) 153 (2.1× faster), RapidFuzz (one at a time) 257 (3.6× faster), rapid-fuzzy 275\* (3.8× faster), string-metrics-wasm 285\* (3.9× faster), rapidfuzz-js 286 (4.0× faster) |
| Token set ratio, 7 characters | **131** | RapidFuzz (many at once) 204 (1.5× faster), RapidFuzz (one at a time) 308 (2.3× faster), rapid-fuzzy 413\* (3.1× faster), rapidfuzz-js 440 (3.3× faster), string-metrics-wasm 440\* (3.3× faster) |
| Token set ratio, 15 characters | **180** | RapidFuzz (many at once) 234 (1.2× faster), RapidFuzz (one at a time) 337 (1.8× faster), rapid-fuzzy 473\* (2.6× faster), rapidfuzz-js 588 (3.2× faster), string-metrics-wasm 602\* (3.3× faster) |
| Token set ratio, 31 characters | **369** | RapidFuzz (many at once) 358 (about the same), RapidFuzz (one at a time) 470 (1.2× faster), rapid-fuzzy 862\* (2.3× faster), string-metrics-wasm 1,003\* (2.7× faster), rapidfuzz-js 1,102 (2.9× faster) |
| Token set ratio, 63 characters | **617** | RapidFuzz (many at once) 400 (1.6× slower), RapidFuzz (one at a time) 506 (1.3× slower), string-metrics-wasm 1,118\* (1.8× faster), rapid-fuzzy 1,211\* (1.9× faster), rapidfuzz-js 1,941 (3.1× faster) |
| Token set ratio, 95 characters | **1,015** | RapidFuzz (many at once) 647 (1.6× slower), RapidFuzz (one at a time) 755 (1.4× slower), string-metrics-wasm 1,855\* (1.8× faster), rapid-fuzzy 2,274\* (2.2× faster), rapidfuzz-js 3,094 (3.0× faster) |
| Token set ratio, 127 characters | **1,178** | RapidFuzz (many at once) 745 (1.6× slower), RapidFuzz (one at a time) 848 (1.4× slower), string-metrics-wasm 2,054\* (1.7× faster), rapid-fuzzy 2,732\* (2.3× faster), rapidfuzz-js 3,810 (3.2× faster) |
| Token set ratio, 191 characters | **1,826** | RapidFuzz (many at once) 1,097 (1.7× slower), RapidFuzz (one at a time) 1,240 (1.5× slower), string-metrics-wasm 3,311\* (1.8× faster), rapid-fuzzy 4,616\* (2.5× faster), rapidfuzz-js 6,673 (3.6× faster) |
| Token set ratio, 255 characters | **2,637** | RapidFuzz (many at once) 1,727 (1.6× slower), RapidFuzz (one at a time) 1,901 (1.4× slower), string-metrics-wasm 5,473\* (2.0× faster), rapid-fuzzy 6,939\* (2.6× faster), rapidfuzz-js 9,471 (3.5× faster) |
| Token set ratio, 383 characters | **4,450** | RapidFuzz (many at once) 2,551 (1.8× slower), RapidFuzz (one at a time) 2,830 (1.6× slower), string-metrics-wasm 7,577\* (1.7× faster), rapid-fuzzy 11,266\* (2.5× faster), rapidfuzz-js 15,025 (3.3× faster) |
| Token set ratio, 511 characters | **6,399** | RapidFuzz (many at once) 3,680 (1.8× slower), RapidFuzz (one at a time) 4,024 (1.6× slower), string-metrics-wasm 10,889\* (1.7× faster), rapid-fuzzy 16,609\* (2.5× faster), rapidfuzz-js 21,270 (3.3× faster) |
| Partial token sort ratio, 1 character | **43.1** | RapidFuzz (many at once) 142 (3.2× faster), RapidFuzz (one at a time) 244 (5.6× faster), rapidfuzz-js 561 (13× faster) |
| Partial token sort ratio, 3 characters | **66.7** | RapidFuzz (many at once) 163 (2.4× faster), RapidFuzz (one at a time) 270 (4.0× faster), rapidfuzz-js 620 (9.2× faster) |
| Partial token sort ratio, 7 characters | **124** | RapidFuzz (many at once) 226 (1.8× faster), RapidFuzz (one at a time) 334 (2.6× faster), rapidfuzz-js 792 (6.3× faster) |
| Partial token sort ratio, 15 characters | **188** | RapidFuzz (many at once) 257 (1.3× faster), RapidFuzz (one at a time) 363 (1.9× faster), rapidfuzz-js 768 (4.0× faster) |
| Partial token sort ratio, 31 characters | **392** | RapidFuzz (many at once) 759 (1.9× faster), RapidFuzz (one at a time) 839 (2.1× faster), rapidfuzz-js 2,356 (6.0× faster) |
| Partial token sort ratio, 63 characters | **1,350** | RapidFuzz (many at once) 1,740 (1.2× faster), RapidFuzz (one at a time) 1,878 (1.3× faster), rapidfuzz-js 10,279 (7.6× faster) |
| Partial token sort ratio, 95 characters | **2,077** | RapidFuzz (many at once) 2,762 (1.3× faster), RapidFuzz (one at a time) 2,921 (1.4× faster), rapidfuzz-js 29,749 (14× faster) |
| Partial token sort ratio, 127 characters | **2,845** | RapidFuzz (many at once) 3,290 (1.1× faster), RapidFuzz (one at a time) 3,416 (1.2× faster), rapidfuzz-js 53,055 (18× faster) |
| Partial token sort ratio, 191 characters | **4,099** | RapidFuzz (many at once) 5,762 (1.4× faster), RapidFuzz (one at a time) 5,913 (1.4× faster), rapidfuzz-js 235,580 (57× faster) |
| Partial token sort ratio, 255 characters | **6,339** | RapidFuzz (many at once) 8,818 (1.3× faster), RapidFuzz (one at a time) 8,996 (1.4× faster), rapidfuzz-js 583,900 (92× faster) |
| Partial token sort ratio, 383 characters | **11,095** | RapidFuzz (many at once) 17,203 (1.5× faster), RapidFuzz (one at a time) 17,385 (1.5× faster), rapidfuzz-js 1,924,900 (173× faster) |
| Partial token sort ratio, 511 characters | **16,950** | RapidFuzz (many at once) 28,359 (1.6× faster), RapidFuzz (one at a time) 28,742 (1.6× faster), rapidfuzz-js 4,484,100 (264× faster) |
| Partial token set ratio, 1 character | **61.3** | RapidFuzz (many at once) 180 (2.9× faster), RapidFuzz (one at a time) 283 (4.6× faster), rapidfuzz-js 759 (12× faster) |
| Partial token set ratio, 3 characters | **90.5** | RapidFuzz (many at once) 208 (2.3× faster), RapidFuzz (one at a time) 309 (3.4× faster), rapidfuzz-js 837 (9.2× faster) |
| Partial token set ratio, 7 characters | **136** | RapidFuzz (many at once) 248 (1.8× faster), RapidFuzz (one at a time) 355 (2.6× faster), rapidfuzz-js 988 (7.2× faster) |
| Partial token set ratio, 15 characters | **268** | RapidFuzz (many at once) 404 (1.5× faster), RapidFuzz (one at a time) 511 (1.9× faster), rapidfuzz-js 1,472 (5.5× faster) |
| Partial token set ratio, 31 characters | **491** | RapidFuzz (many at once) 840 (1.7× faster), RapidFuzz (one at a time) 937 (1.9× faster), rapidfuzz-js 2,918 (5.9× faster) |
| Partial token set ratio, 63 characters | **1,431** | RapidFuzz (many at once) 1,470 (about the same), RapidFuzz (one at a time) 1,585 (1.1× faster), rapidfuzz-js 8,399 (5.8× faster) |
| Partial token set ratio, 95 characters | **2,196** | RapidFuzz (many at once) 2,422 (1.1× faster), RapidFuzz (one at a time) 2,550 (1.1× faster), rapidfuzz-js 25,600 (11× faster) |
| Partial token set ratio, 127 characters | **3,116** | RapidFuzz (many at once) 3,420 (about the same), RapidFuzz (one at a time) 3,534 (1.1× faster), rapidfuzz-js 55,868 (17× faster) |
| Partial token set ratio, 191 characters | **4,849** | RapidFuzz (many at once) 5,735 (1.1× faster), RapidFuzz (one at a time) 5,857 (1.2× faster), rapidfuzz-js 242,530 (50× faster) |
| Partial token set ratio, 255 characters | **7,741** | RapidFuzz (many at once) 9,556 (1.2× faster), RapidFuzz (one at a time) 9,754 (1.2× faster), rapidfuzz-js 618,570 (79× faster) |
| Partial token set ratio, 383 characters | **11,773** | RapidFuzz (one at a time) 16,359 (1.3× faster), RapidFuzz (many at once) 16,376 (1.3× faster), rapidfuzz-js 1,782,700 (151× faster) |
| Partial token set ratio, 511 characters | **17,882** | RapidFuzz (many at once) 28,022 (1.5× faster), RapidFuzz (one at a time) 28,181 (1.5× faster), rapidfuzz-js 4,327,300 (241× faster) |
| Weighted ratio, 1 character | **19.5** | rapidfuzz-js 46.5 (2.3× faster), RapidFuzz (many at once) 140 (7.1× faster), RapidFuzz (one at a time) 248 (12× faster), rapid-fuzzy 312\* (16× faster) |
| Weighted ratio, 3 characters | **42.8** | rapidfuzz-js 123 (2.8× faster), RapidFuzz (many at once) 251 (5.8× faster), RapidFuzz (one at a time) 359 (8.3× faster), rapid-fuzzy 438\* (10× faster) |
| Weighted ratio, 7 characters | **135** | RapidFuzz (many at once) 301 (2.2× faster), RapidFuzz (one at a time) 406 (3.0× faster), rapidfuzz-js 528 (3.9× faster), rapid-fuzzy 799\* (5.9× faster) |
| Weighted ratio, 15 characters | **209** | RapidFuzz (many at once) 369 (1.7× faster), RapidFuzz (one at a time) 476 (2.2× faster), rapidfuzz-js 895 (4.2× faster), rapid-fuzzy 931\* (4.4× faster) |
| Weighted ratio, 31 characters | **345** | RapidFuzz (many at once) 471 (1.3× faster), RapidFuzz (one at a time) 583 (1.6× faster), rapidfuzz-js 1,422 (4.1× faster), rapid-fuzzy 1,498\* (4.3× faster) |
| Weighted ratio, 63 characters | **778** | RapidFuzz (many at once) 698 (1.2× slower), RapidFuzz (one at a time) 812 (about the same), rapid-fuzzy 2,754\* (3.5× faster), rapidfuzz-js 3,381 (4.3× faster) |
| Weighted ratio, 95 characters | **1,155** | RapidFuzz (many at once) 1,085 (about the same), RapidFuzz (one at a time) 1,200 (about the same), rapidfuzz-js 5,484 (4.7× faster), rapid-fuzzy 6,317\* (5.4× faster) |
| Weighted ratio, 127 characters | **1,438** | RapidFuzz (many at once) 1,321 (about the same), RapidFuzz (one at a time) 1,440 (about the same), rapidfuzz-js 6,911 (4.8× faster), rapid-fuzzy 8,444\* (5.8× faster) |
| Weighted ratio, 191 characters | **2,568** | RapidFuzz (many at once) 1,995 (1.3× slower), RapidFuzz (one at a time) 2,160 (1.2× slower), rapidfuzz-js 12,389 (4.8× faster), rapid-fuzzy 14,707\* (5.7× faster) |
| Weighted ratio, 255 characters | **3,428** | RapidFuzz (many at once) 2,530 (1.4× slower), RapidFuzz (one at a time) 2,651 (1.3× slower), rapidfuzz-js 15,914 (4.6× faster), rapid-fuzzy 21,787\* (6.3× faster) |
| Weighted ratio, 383 characters | **6,032** | RapidFuzz (many at once) 4,312 (1.4× slower), RapidFuzz (one at a time) 4,537 (1.4× slower), rapidfuzz-js 27,875 (4.6× faster), rapid-fuzzy 40,040\* (6.6× faster) |
| Weighted ratio, 511 characters | **9,279** | RapidFuzz (many at once) 6,400 (1.5× slower), RapidFuzz (one at a time) 6,788 (1.4× slower), rapidfuzz-js 41,232 (4.4× faster), rapid-fuzzy 68,952\* (7.4× faster) |

\* Some results were different, so it is not counted as the fastest: rapid-fuzzy in 46 of 84, string-metrics-wasm in 23 of 84.

The benchmark published by [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz/blob/main/bench/benchmark_fuzz.py). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package. Changed: 12 of its 256 lengths, against 200 others and not 1,000.

Its tests have only 81 to 200 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

<!-- /bench:their-benchmark-rapidfuzz-ratios -->

![Graph: the time of each ratio at three lengths of string, one mark for each package.](../images/their-benchmark-rapidfuzz-ratios.svg)

## string-metrics-wasm

[Its benchmark](https://github.com/3leaps/string-metrics-wasm) uses one well-known pair for each measure, such as `kitten` and `sitting`.

<!-- bench:their-benchmark-string-metrics-wasm -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein-match is than the package of that row.

| Package | Written in | Ratio | Indel | LCSseq | Partial ratio |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **22.2** | **19.3** | **19.5** | **8.74** |
| distance-wasm | Rust, WebAssembly | – | – | 67.3 · 3.4× faster | – |
| RapidFuzz (many at once) | C++, Python | 61.8 · 2.7× faster | 54.6 · 2.8× faster | 54.1 · 2.7× faster | 92.2 · 10× faster |
| string-metrics-wasm | Rust, WebAssembly | 80.2 · 3.6× faster | 73.7 · 3.8× faster | 73.2 · 3.7× faster | 49.4 · 5.6× faster |
| rapidfuzz-js | TypeScript | 54.3 · 2.4× faster | 50.6 · 2.6× faster | 52.0 · 2.6× faster | 284 · 32× faster |
| RapidFuzz (one at a time) | C++, Python | 162 · 7.2× faster | 76.5 · 3.9× faster | 75.6 · 3.8× faster | 202 · 23× faster |
| rapid-fuzzy | Rust, native | 106 · 4.7× faster | 101 · 5.2× faster | – | 268 · 30× faster |

| Package | Written in | Token sort ratio | Token set ratio | Levenshtein | Jaro-Winkler |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **123** | **153** | **16.7** | **25.8** |
| fastest-levenshtein | TypeScript | – | – | 16.8 · about the same | – |
| levenjs | JavaScript | – | – | 19.3 · 1.1× faster | – |
| RapidFuzz (many at once) | C++, Python | 137 · 1.1× faster | 184 · 1.2× faster | 52.8 · 3.1× faster | 57.4 · 2.2× faster |
| talisman | JavaScript | – | – | 34.6 · 2.0× faster | 46.6 · 1.8× faster |
| js-levenshtein | JavaScript | – | – | 32.7 · 1.9× faster | – |
| distance-wasm | Rust, WebAssembly | – | – | 34.0 · 2.0× faster | 55.6 · 2.1× faster |
| rapid-fuzzy | Rust, native | 182 · 1.4× faster | 277 · 1.8× faster | 104 · 6.2× faster | 102 · 3.9× faster |
| RapidFuzz (one at a time) | C++, Python | 236 · 1.9× faster | 281 · 1.8× faster | 77.2 · 4.6× faster | 157 · 6.1× faster |
| rapidfuzz-js | TypeScript | 300 · 2.4× faster | 459 · 3.0× faster | 42.8 · 2.5× faster | 179 · 6.9× faster |
| string-metrics-wasm | Rust, WebAssembly | 367 · 2.9× faster | 832 · 5.4× faster | 78.0 · 4.6× faster | 83.0 · 3.2× faster |
| leven | JavaScript | – | – | 67.4 · 4.0× faster | – |
| ukkonen | JavaScript | – | – | 106 · 6.3× faster | – |

The benchmark published by [string-metrics-wasm](https://github.com/3leaps/string-metrics-wasm). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 1 different pair of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

<!-- /bench:their-benchmark-string-metrics-wasm -->

![Graph: the time of each measure on one pair, one row for each measure and one mark for each package.](../images/their-benchmark-string-metrics-wasm.svg)

**What it leaves out.** All but very short strings. For those, a WebAssembly package spends most of its time copying the strings into WebAssembly memory.

## distance-wasm

[Its benchmark](https://github.com/DemoMacro/nlptools) has short, medium and long texts and eleven measures. In this package, several of them are in the [`/extra` import](extra-measures.md).

<!-- bench:their-benchmark-distance-wasm -->

Nanoseconds for each pair. Lower is better.

| Task | ludishtein-match | The others, and how ludishtein-match compares |
| --- | ---: | --- |
| Levenshtein, short strings | **13.4** | levenjs 14.5 (about the same), fastest-levenshtein 17.2 (1.2× faster), js-levenshtein 18.4 (1.3× faster), talisman 21.0 (1.5× faster), rapidfuzz-js 33.5 (2.5× faster), distance-wasm 39.2 (2.9× faster), leven 45.0 (3.3× faster), string-metrics-wasm 62.7 (4.6× faster), RapidFuzz (one at a time) 62.8 (4.6× faster), ukkonen 73.5 (5.4× faster), rapid-fuzzy 83.7 (6.2× faster) |
| Levenshtein, medium strings | **66.1** | RapidFuzz (one at a time) 87.1 (1.3× faster), rapidfuzz-js 95.0 (1.4× faster), levenjs 107 (1.6× faster), rapid-fuzzy 151 (2.2× faster), string-metrics-wasm 157 (2.3× faster), distance-wasm 189 (2.8× faster), js-levenshtein 238 (3.6× faster), fastest-levenshtein 239 (3.6× faster), talisman 343 (5.1× faster), leven 418 (6.3× faster), ukkonen 576 (8.7× faster) |
| Levenshtein, long strings | **1,163** | RapidFuzz (one at a time) 1,271 (about the same), rapid-fuzzy 1,772 (1.5× faster), rapidfuzz-js 2,129 (1.8× faster), string-metrics-wasm 2,212 (1.9× faster), levenjs 2,970 (2.5× faster), distance-wasm 5,232 (4.4× faster), fastest-levenshtein 5,331 (4.5× faster), js-levenshtein 17,138 (14× faster), talisman 29,122 (25× faster), leven 30,693 (26× faster), ukkonen 34,729 (29× faster) |
| LCSseq, short strings | **15.4** | rapidfuzz-js 38.3 (2.4× faster), distance-wasm 55.5 (3.6× faster), RapidFuzz (one at a time) 62.2 (4.0× faster), string-metrics-wasm 64.1 (4.1× faster) |
| LCSseq, medium strings | **52.4** | RapidFuzz (one at a time) 59.4 (1.1× faster), rapidfuzz-js 88.4 (1.6× faster), string-metrics-wasm 139 (2.6× faster), distance-wasm 1,115 (21× faster) |
| LCSseq, long strings | **773** | RapidFuzz (one at a time) 324 (2.4× slower), string-metrics-wasm 1,120 (1.4× faster), rapidfuzz-js 1,572 (2.0× faster), distance-wasm 42,868 (55× faster) |
| Jaccard, single characters, short strings | **22.5** | distance-wasm 105 (4.6× faster) |
| Jaccard, single characters, medium strings | **107** | distance-wasm 182 (1.7× faster) |
| Jaccard, single characters, long strings | **276** | distance-wasm 640 (2.3× faster) |
| Cosine, single characters, short strings | **31.2** | distance-wasm 112 (3.5× faster), rapidfuzz-js 263 (8.4× faster) |
| Cosine, single characters, medium strings | **127** | distance-wasm 190\* (1.4× faster), rapidfuzz-js 1,425 (11× faster) |
| Cosine, single characters, long strings | **398** | distance-wasm 629\* (1.5× faster), rapidfuzz-js 6,393 (16× faster) |
| Dice, single characters, short strings | **21.4** | distance-wasm 75.0 (3.5× faster), rapidfuzz-js 265 (12× faster) |
| Dice, single characters, medium strings | **106** | distance-wasm 154 (1.4× faster), rapidfuzz-js 1,438 (13× faster) |
| Dice, single characters, long strings | **279** | distance-wasm 600 (2.1× faster), rapidfuzz-js 6,441 (23× faster) |
| Jaccard, pairs of characters, short strings | **28.7** | distance-wasm 238 (8.2× faster) |
| Jaccard, pairs of characters, medium strings | **129** | distance-wasm 2,447 (18× faster) |
| Jaccard, pairs of characters, long strings | **559** | distance-wasm 13,204 (23× faster) |
| Cosine, pairs of characters, short strings | **33.1** | rapidfuzz-js 199 (6.0× faster), distance-wasm 238 (7.2× faster) |
| Cosine, pairs of characters, medium strings | **168** | rapidfuzz-js 1,347 (7.9× faster), distance-wasm 2,446\* (14× faster) |
| Cosine, pairs of characters, long strings | **809** | rapidfuzz-js 6,762 (8.3× faster), distance-wasm 13,331\* (16× faster) |
| Damerau-Levenshtein, short strings | **20.8** | RapidFuzz (one at a time) 63.3 (3.0× faster), rapidfuzz-js 67.4 (3.2× faster), distance-wasm 80.8 (3.8× faster), string-metrics-wasm 98.7 (4.7× faster), rapid-fuzzy 124 (5.9× faster), fastest-damerau-levenshtein 247 (11× faster) |
| Damerau-Levenshtein, medium strings | **124** | fastest-damerau-levenshtein 383 (3.0× faster), RapidFuzz (one at a time) 687 (5.5× faster), string-metrics-wasm 812 (6.5× faster), rapidfuzz-js 841 (6.7× faster), rapid-fuzzy 874 (7.0× faster), distance-wasm 2,326 (18× faster) |
| Damerau-Levenshtein, long strings | **3,686** | fastest-damerau-levenshtein 7,796 (2.1× faster), RapidFuzz (one at a time) 64,261 (17× faster), string-metrics-wasm 65,134 (17× faster), rapid-fuzzy 65,450 (17× faster), rapidfuzz-js 75,986 (20× faster), distance-wasm 90,315 (24× faster) |
| Sift4, short strings | **20.0** | talisman 25.3 (1.2× faster), distance-wasm 33.5 (1.6× faster) |
| Sift4, medium strings | **107** | distance-wasm 109 (about the same), talisman 124 (1.1× faster) |
| Sift4, long strings | **299** | distance-wasm 636 (2.1× faster), talisman 1,934 (6.4× faster) |
| Smith-Waterman, short strings | **22.0** | distance-wasm 63.6 (2.8× faster), talisman 102 (4.6× faster), RapidFuzz (one at a time) 164 (7.4× faster) |
| Smith-Waterman, medium strings | **163** | RapidFuzz (one at a time) 1,239 (7.6× faster), distance-wasm 2,544 (15× faster), talisman 7,324 (45× faster) |
| Smith-Waterman, long strings | **5,819** | RapidFuzz (one at a time) 54,451 (9.3× faster), distance-wasm 68,797 (11× faster), talisman 288,410 (49× faster) |
| Ratcliff-Obershelp, short strings | **33.4** | distance-wasm 71.5 (2.1× faster), talisman 1,457 (43× faster) |
| Ratcliff-Obershelp, medium strings | **205** | distance-wasm 1,439 (7.0× faster), talisman 12,378\* (60× faster) |
| Ratcliff-Obershelp, long strings | **5,258** | distance-wasm 64,875 (12× faster), talisman 145,090\* (27× faster) |

\* Some results were different, so it is not counted as the fastest: distance-wasm in 4 of 33, talisman in 2 of 33.

The benchmark published by [distance-wasm](https://github.com/DemoMacro/nlptools). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package.

Its tests have only 2 to 5 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

<!-- /bench:their-benchmark-distance-wasm -->

![Graph: the time of each measure on short, medium and long texts, one mark for each package.](../images/their-benchmark-distance-wasm.svg)

## fastest-damerau-levenshtein

[Its benchmark](https://github.com/nadalaba/fastest-damerau-levenshtein) compares random strings made of nine letters from three scripts: Latin, Arabic and Tibetan. A swap is one edit, as in `damerauDistance`.

<!-- bench:their-benchmark-fastest-damerau-levenshtein -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein-match is than the package of that row.

| Package | Written in | 4 characters | 16 characters | 64 characters | 256 characters | 1,024 characters | 4,096 characters |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **26.9** | **88.9** | **666** | **7,596** | **112,780** | **1,771,000** |
| fastest-damerau-levenshtein | TypeScript | 288 · 10× faster | 423 · 4.7× faster | 3,857 · 5.7× faster | 28,045 · 3.6× faster | 346,410 · 3.0× faster | 5,013,700 · 2.8× faster |
| RapidFuzz (many at once) | C++, Python | 81.6 · 3.0× faster | 1,245 · 13× faster | 13,645 · 20× faster | 170,560 · 22× faster | 2,485,000 · 22× faster | 40,091,000 · 22× faster |
| RapidFuzz (one at a time) | C++, Python | 112 · 4.1× faster | 1,258 · 14× faster | 13,622 · 20× faster | 164,060 · 21× faster | 2,481,500 · 22× faster | 39,127,000 · 22× faster |
| rapidfuzz-js | TypeScript | 94.8 · 3.5× faster | 1,186 · 13× faster | 16,424 · 24× faster | 217,990 · 28× faster | 3,324,600 · 29× faster | 55,622,000 · 31× faster |
| rapid-fuzzy | Rust, native | 219 · 8.1× faster | 2,331 · 26× faster | 20,332 · 30× faster | 220,080 · 28× faster | 3,148,400 · 27× faster | 52,459,250 · 29× faster |
| string-metrics-wasm | Rust, WebAssembly | 282 · 10× faster | 2,753 · 30× faster | 27,794 · 41× faster | 309,420 · 40× faster | 4,593,700 · 40× faster | 99,976,000 · 56× faster |
| distance-wasm | Rust, WebAssembly | 275\* · 10× faster | 2,169\* · 24× faster | 33,178\* · 49× faster | 534,260\* · 70× faster | 8,597,300\* · 76× faster | 139,440,000\* · 78× faster |

\* Some results were different, so it is not counted as the fastest: distance-wasm in 6 of 6.

The benchmark published by [fastest-damerau-levenshtein](https://github.com/nadalaba/fastest-damerau-levenshtein). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package. Changed: No emoji, which some packages count as one character and others as two, and fewer pairs of the long strings.

Its tests have only 4 to 256 different pairs of strings. A processor learns pairs that repeat, so every package can look faster here than on new ones.

<!-- /bench:their-benchmark-fastest-damerau-levenshtein -->

![Graph: the time for random strings in three scripts, by length, one line for each package.](../images/their-benchmark-fastest-damerau-levenshtein.svg)

**What it leaves out.** Ordinary words. With only nine letters, two strings share many by chance.

## SymSpell

[Its benchmark](https://github.com/wolfgarbe/SymSpell/tree/master/SymSpell.Benchmark) looks up 1,000 misspelled words in two English dictionaries, one of 82,834 words and one of 500,000. Like this package, SymSpell skips most of the list, but in another way: it stores every word with letters taken out.

<!-- bench:their-benchmark-symspell -->

Microseconds for each word. Lower is better. After the dot: how much faster or slower ludishtein-match is than the package of that row.

| Package | Written in | 82,834 words, within 1 edit, a swap as one edit | 82,834 words, within 2 edits, a swap as one edit | 82,834 words, within 3 edits, a swap as one edit | 500,000 words, within 1 edit, a swap as one edit | 500,000 words, within 2 edits, a swap as one edit | 500,000 words, within 3 edits, a swap as one edit |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **0.302** | **1.14** | **2.76** | **0.569** | **2.27** | **6.18** |
| node-symspell | JavaScript | 1.29 · 4.2× faster | 5.67 · 4.9× faster | 12.7 · 4.5× faster | 1.91 · 3.3× faster | 10.2 · 4.5× faster | 27.6 · 4.4× faster |
| symspell-ts | TypeScript | 1.28 · 4.2× faster | 7.27 · 6.3× faster | 11.5 · 4.1× faster | 2.00 · 3.5× faster | 10.7 · 4.7× faster | 26.5 · 4.2× faster |
| mnemonist (SymSpell) | JavaScript | 1.68 · 5.5× faster | 7.53\* · 6.5× faster | 11.2\* · 4.0× faster | 2.65 · 4.6× faster | could not | could not |
| spellchecker-wasm | Rust, WebAssembly | 3.55 · 11× faster | 18.4 · 16× faster | 44.0\* · 15× faster | 4.86 · 8.5× faster | 32.7 · 14× faster | 108\* · 17× faster |
| RapidFuzz (many at once) | C++, Python | 171 · 564× faster | 187 · 163× faster | 197 · 71× faster | 1,022 · 1,796× faster | 1,071 · 472× faster | 1,097 · 177× faster |
| liblevenshtein | CoffeeScript | 54.0 · 178× faster | 580 · 508× faster | 2,817 · 1,019× faster | 204 · 359× faster | 2,670 · 1,178× faster | 14,242 · 2,304× faster |
| RapidFuzz (one at a time) | C++, Python | 1,106 · 3,659× faster | 1,119 · 980× faster | 1,109 · 401× faster | 3,404 · 5,985× faster | 3,386 · 1,494× faster | 3,422 · 553× faster |

\* Some results were different, so it is not counted as the fastest: mnemonist (SymSpell) in 2 of 6, spellchecker-wasm in 2 of 6.

Could not do some of it: mnemonist (SymSpell): "Too many properties to enumerate".

The benchmark published by [SymSpell](https://github.com/wolfgarbe/SymSpell). The strings, or the way they are generated, and the work are its author's; the timing and the checks are the same for every package. Changed: The original is in C# and is not included: these are its JavaScript ports.

<!-- /bench:their-benchmark-symspell -->

![Graph: the time of one lookup in each dictionary, by limit, one mark for each package.](../images/their-benchmark-symspell.svg)

**What it leaves out.** The cost of the index. SymSpell stores many copies of each word with letters removed, and that takes time and memory. [Benchmarks](comparison.md#build-time-and-memory) measures both. SymSpell also uses word frequency to choose between words, and this package does not. For a spelling checker, its result can be the better one.

## mnemonist

[Its benchmark](https://github.com/Yomguithereal/mnemonist) finds every word within a limit, and not only the closest.

<!-- bench:their-benchmark-mnemonist -->

Microseconds for each word. Lower is better. After the dot: how much faster or slower ludishtein-match is than the package of that row.

| Package | Written in | 102,305 words, every one within 1 edit | 102,305 words, every one within 2 edits | 102,305 words, every one within 3 edits |
| --- | --- | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **0.780** | **16.6** | **115** |
| symspell-ts | TypeScript | 3.83 · 4.9× faster | 22.4 · 1.3× faster | 196 · 1.6× faster |
| node-symspell | JavaScript | 3.86 · 4.9× faster | 22.3 · 1.3× faster | 203 · 1.7× faster |
| mnemonist (SymSpell) | JavaScript | 1.85 · 2.3× faster | 40.8 · 2.4× faster | could not |
| mnemonist (Pass-Join) | JavaScript | 5.92 · 7.5× faster | 101 · 6.0× faster | 528 · 4.5× faster |
| spellchecker-wasm | Rust, WebAssembly | 6.02 · 7.7× faster | 80.3 · 4.8× faster | 1,177\* · 10× faster |
| RapidFuzz (many at once) | C++, Python | 175 · 224× faster | 220 · 13× faster | 255 · 2.2× faster |
| liblevenshtein | CoffeeScript | 76.9 · 98× faster | 714 · 43× faster | 3,345 · 28× faster |
| mnemonist (BK-tree) | JavaScript | 229 · 293× faster | 2,087 · 126× faster | 5,034 · 43× faster |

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

The data is downloaded from the authors' repositories at a fixed version, and is not copied into this one. If your benchmark is not run the way you meant it, or is missing, please [open an issue](https://github.com/johnmorrisdotca/ludishtein-match/issues).
