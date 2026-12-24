---
title: "How the packages compare"
section: tutorial
order: 2
description: "Every package against every other, for JavaScript/TypeScript, C++, Rust and Python: which is faster, in how many tests, and one overall ranking."
---

This page compares every package with every other, not only with ludishtein-match. Each language has its own tables, so that only packages for the same language are compared. [Benchmarks](comparison.md) has the time of every test and explains how it was measured.

## Every test

Every timed test, against the fastest of all the other packages, whatever they are written in.

![Graph: every test as a dot, by how many times faster or slower ludishtein-match was than the fastest of the other packages.](../images/every-test.svg)

## JavaScript/TypeScript

<!-- bench:overall-javascript -->

| Rank | Package | Version | Written in | Score | Tasks covered | Fastest in | Index, MB | Size, kB |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | **ludishtein-match** | 1.0.0 | TypeScript, WebAssembly | **1.02** | 100% | 193 of 203 | 7.78 | 22.5 |
| 2 | levenjs | 0.2.0 | JavaScript | 26.8 | 70% | 0 of 118 | – | 1.19 |
| 3 | rapidfuzz-js | 0.13.0 | TypeScript | 26.8 | 100% | 0 of 202 | 1.61 | 19.6 |
| 4 | fastest-levenshtein | 1.0.16 | TypeScript | 49.2 | 70% | 0 of 124 | – | 1 |
| 5 | ukkonen | 2.2.0 | JavaScript | 54.5 | 70% | 0 of 118 | – | 0.845 |
| 6 | distance-wasm | 0.0.8 | Rust, WebAssembly | 59.2 | 70% | 0 of 124 | – | 47.8 |
| 7 | rapid-fuzzy | 2.3.2 | Rust, native | 66.1 | 90% | 0 of 153 | – | 1,137 |
| 8 | string-metrics-wasm | 0.3.11 | Rust, WebAssembly | 69.8 | 90% | 0 of 160 | – | 135 |
| 9 | leven | 4.1.0 | JavaScript | 85.8 | 70% | 0 of 118 | – | 0.603 |
| 10 | js-levenshtein | 1.1.6 | JavaScript | 97.4 | 70% | 8 of 118 | – | 0.757 |
| 11 | talisman | 1.1.6 | JavaScript | 136 | 70% | 1 of 136 | – | 1.07 |

Where two scores differ by less than 10%, the two are about the same: levenjs and rapidfuzz-js; ukkonen and distance-wasm; rapid-fuzzy and string-metrics-wasm.

Every package against every other. Each number is a percentage: the share of the tests that both packages can do in which the package of that row was faster than the package of the column. Every test counts the same, and every difference counts, however small. Two packages share between 1 and 202 tests, and a percentage of only a few tests says little: a number in brackets is from fewer than 10 tests. Packages 12 to 19 mostly search lists, so their numbers are about that task. A dash means that they have no test in common. The demo also shows, for each pair, the number of tests and how much faster one was on average.

![Graph: every JavaScript/TypeScript package against every other, with the percentage of shared tests in which it was faster.](../images/head-to-head-javascript.svg)

|  | Package | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | ludishtein-match |  | 97 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 93 | 97 | 100 | 100 | 100 | 100 | 100 | 100 | 98 | 100 | (100) | (100) |
| 2 | levenjs | 3 |  | 68 | 60 | 92 | 94 | 86 | 90 | 99 | 90 | 95 | 4 | 6 | 7 | 17 | 16 | 50 | 56 | 95 | – | – |
| 3 | rapidfuzz-js | 0 | 32 |  | 48 | 84 | 73 | 76 | 81 | 87 | 73 | 78 | 5 | 11 | 13 | 22 | 22 | 33 | 46 | 80 | (50) | (100) |
| 4 | fastest-levenshtein | 0 | 40 | 52 |  | 67 | 86 | 70 | 70 | 81 | 89 | 89 | 7 | 10 | 12 | 21 | 22 | 38 | 52 | 100 | – | – |
| 5 | ukkonen | 0 | 8 | 16 | 33 |  | 38 | 75 | 84 | 61 | 50 | 62 | 2 | 6 | 6 | 15 | 16 | 15 | 44 | 63 | – | – |
| 6 | distance-wasm | 0 | 6 | 27 | 14 | 62 |  | 64 | 63 | 73 | 82 | 81 | 3 | 7 | 7 | 21 | 19 | 13 | 39 | 80 | (33) | (100) |
| 7 | rapid-fuzzy | 0 | 14 | 24 | 30 | 25 | 36 |  | 57 | 41 | 45 | 51 | 0 | 4 | 4 | 12 | 14 | 0 | 42 | 41 | (50) | (100) |
| 8 | string-metrics-wasm | 0 | 10 | 19 | 30 | 16 | 38 | 43 |  | 36 | 41 | 56 | 0 | 4 | 4 | 12 | 11 | 0 | 35 | 47 | (50) | (100) |
| 9 | leven | 0 | 1 | 13 | 19 | 39 | 27 | 59 | 64 |  | 38 | 70 | 0 | 4 | 4 | 12 | 12 | 7 | 43 | 67 | – | – |
| 10 | js-levenshtein | 7 | 10 | 27 | 11 | 50 | 18 | 55 | 59 | 62 |  | 98 | 2 | 4 | 6 | 4 | 12 | 13 | 35 | 77 | – | – |
| 11 | talisman | 3 | 5 | 22 | 11 | 38 | 19 | 49 | 44 | 30 | 2 |  | 0 | 2 | 2 | 6 | 11 | 7 | 33 | 50 | (100) | (100) |
| 12 | mnemonist (Pass-Join) | 0 | 94 | 95 | 93 | 98 | 97 | 100 | 100 | 100 | 98 | 100 |  | 60 | 60 | 78 | 94 | 93 | 93 | 98 | – | – |
| 13 | symspell-ts | 0 | 94 | 89 | 90 | 94 | 93 | 96 | 96 | 96 | 96 | 98 | 40 |  | 52 | 91 | 92 | 85 | 87 | 96 | (100) | (100) |
| 14 | node-symspell | 0 | 93 | 87 | 88 | 94 | 93 | 96 | 96 | 96 | 94 | 98 | 40 | 48 |  | 90 | 94 | 83 | 87 | 96 | (100) | (100) |
| 15 | mnemonist (SymSpell) | 0 | 83 | 78 | 79 | 85 | 79 | 88 | 88 | 88 | 96 | 94 | 22 | 9 | 10 |  | 64 | 72 | 79 | 96 | – | – |
| 16 | spellchecker-wasm | 0 | 84 | 78 | 78 | 84 | 81 | 86 | 89 | 88 | 88 | 89 | 6 | 8 | 6 | 36 |  | 73 | 82 | 88 | (100) | (100) |
| 17 | mnemonist (BK-tree) | 0 | 50 | 67 | 62 | 85 | 88 | 100 | 100 | 93 | 87 | 93 | 7 | 15 | 17 | 28 | 27 |  | 63 | 94 | – | – |
| 18 | liblevenshtein | 2 | 44 | 54 | 48 | 56 | 61 | 58 | 65 | 57 | 65 | 67 | 7 | 13 | 13 | 21 | 18 | 37 |  | 81 | (100) | (100) |
| 19 | didyoumean2 | 0 | 5 | 20 | 0 | 38 | 20 | 59 | 53 | 33 | 23 | 50 | 2 | 4 | 4 | 4 | 12 | 6 | 19 |  | – | – |
| 20 | fastest-damerau-levenshtein | (0) | – | (50) | – | – | (67) | (50) | (50) | – | – | (0) | – | (0) | (0) | – | (0) | – | (0) | – |  | (100) |
| 21 | damerau-levenshtein | (0) | – | (0) | – | – | (0) | (0) | (0) | – | – | (0) | – | (0) | (0) | – | (0) | – | (0) | – | (0) |  |

![Graph: the overall score of each JavaScript/TypeScript package, one row for each.](../images/overall-javascript.svg)

The score for each kind of task, and the place there. A dash means that the package cannot do that kind of task, or can do less than half of its tests.

| Package | Closest word | Two strings | With a limit | Scores (not counted) | Batches | Edits (not counted) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | **1.01 · 1st** | **1.02 · 1st** | **1.03 · 1st** | **1.01 · 1st** | **1.00 · 1st** | **1.00 · 1st** |
| levenjs | 271 · 10th | 2.19 · 2nd | 5.12 · 3rd | – | 13.4 · 2nd | – |
| rapidfuzz-js | 273 · 11th | 2.38 · 3rd | 3.93 · 2nd | 4.06 · 4th | 17.1 · 5th | 2.50 · 2nd |
| fastest-levenshtein | 249 · 9th | 2.65 · 4th | 81.3 · 8th | – | 14.3 · 4th | – |
| ukkonen | 496 · 13th | 6.93 · 9th | 6.68 · 4th | – | 37.1 · 13th | – |
| distance-wasm | 306 · 12th | 3.42 · 7th | 86.2 · 9th | – | 17.4 · 6th | – |
| rapid-fuzzy | 695 · 16th | 2.82 · 6th | 23.0 · 5th | 3.83 · 3rd | 31.2 · 8th | – |
| string-metrics-wasm | 735 · 17th | 2.74 · 5th | 28.3 · 6th | 3.78 · 2nd | 29.7 · 7th | – |
| leven | 511 · 14th | 10.6 · 11th | 34.6 · 7th | – | 36.2 · 12th | – |
| js-levenshtein | 586 · 15th | 5.26 · 8th | 101 · 10th | – | 33.4 · 10th | – |
| talisman | 756 · 18th | 8.33 · 10th | 160 · 11th | – | 42.9 · 14th | – |
| mnemonist (Pass-Join) | 15.2 · 2nd | – | – | – | 14.1 · 3rd | – |
| symspell-ts | 19.2 · 3rd | – | – | – | 33.7 · 11th | – |
| node-symspell | 19.8 · 4th | – | – | – | 31.6 · 9th | – |
| mnemonist (SymSpell) | 50.5 · 5th | – | – | – | – | – |
| spellchecker-wasm | 50.8 · 6th | – | – | – | – | – |
| mnemonist (BK-tree) | 152 · 7th | – | – | – | – | – |
| liblevenshtein | 234 · 8th | – | – | – | – | – |
| didyoumean2 | 1,004 · 19th | – | – | – | – | – |

A package has an overall rank if it can search a list, compare two strings and compare them with a limit. The others are at the end of this table, with no overall score: an average over other kinds of task could not be compared with the scores of the ranked ones.

If every kind of task that counts has the same weight, the order is different: ludishtein-match, levenjs, rapidfuzz-js, fastest-levenshtein, ukkonen, rapid-fuzzy, distance-wasm, string-metrics-wasm, leven, js-levenshtein, talisman. The benchmarks that the other packages publish give no ranking of all of them: only ludishtein-match and rapidfuzz-js can do at least half of those tests, and ludishtein-match is the faster of the two.

The weights are our choice, so we also tried 10,000 random sets of them. With every one, ludishtein-match was first. The other places are less certain: levenjs was 2nd to 3rd; rapidfuzz-js was 2nd to 4th; fastest-levenshtein was 2nd to 8th; ukkonen, rapid-fuzzy and string-metrics-wasm were 4th to 10th; distance-wasm was 5th to 9th; leven was 6th to 11th; js-levenshtein was 7th to 10th; talisman was 10th to 11th.

Without ludishtein-match, each package is compared with the fastest of the others. Only the tests that at least two of them can do are counted, so edit operations are not in this table. The packages with a dash have no overall score: to have one, a package must be able to search a list, compare two strings and compare them with a limit. At searching a list, mnemonist and symspell-ts are the fastest of the others.

| Rank | Package | Score | Fastest in |
| --- | --- | ---: | ---: |
| 1 | levenjs | 5.67 | 17 of 118 |
| 2 | rapidfuzz-js | 5.72 | 23 of 171 |
| 3 | fastest-levenshtein | 10.6 | 15 of 124 |
| 4 | ukkonen | 11.5 | 7 of 118 |
| 5 | distance-wasm | 12.7 | 6 of 124 |
| 6 | rapid-fuzzy | 14.2 | 20 of 153 |
| 7 | string-metrics-wasm | 15.0 | 8 of 160 |
| 8 | leven | 18.1 | 0 of 118 |
| 9 | js-levenshtein | 20.5 | 10 of 118 |
| 10 | talisman | 29.4 | 4 of 136 |
| – | mnemonist (Pass-Join) | – | 29 of 60 |
| – | symspell-ts | – | 18 of 62 |
| – | node-symspell | – | 8 of 62 |
| – | mnemonist (SymSpell) | – | 1 of 58 |
| – | spellchecker-wasm | – | 0 of 50 |
| – | mnemonist (BK-tree) | – | 2 of 60 |
| – | liblevenshtein | – | 2 of 61 |
| – | didyoumean2 | – | 0 of 65 |

Not in the tables, because they can run fewer than half of the tests of every kind: fastest-damerau-levenshtein, damerau-levenshtein.

"Index" is the memory for an index of 100,000 words, and "Size" is what the package adds to a web page, minified and gzipped. Neither is part of the score.

Apple M5 Max, macOS 27.0.1, Node 26.15.1, 24 December 2026.

<!-- /bench:overall-javascript -->

## C++

<!-- bench:overall-cpp -->

| Rank | Package | Version | Written in | Score | Tasks covered | Fastest in |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 1 | **ludishtein-match** | 1.0.0 | C++ | **1.00** | 100% | 109 of 109 |
| 2 | rapidfuzz-cpp | 4.1.0 | C++ | 13.8 | 100% | 0 of 109 |
| 3 | WFA2-lib | 2.3.6 | C | 82.6 | 80% | 0 of 31 |
| 4 | seqan3 | 3.4.2 | C++ | 135 | 80% | 0 of 32 |
| 5 | levenshtein.c | 2.0.2 | C | 148 | 70% | 0 of 24 |
| 6 | edlib | 1.2.7 | C++ | 370 | 80% | 0 of 31 |

Where two scores differ by less than 10%, the two are about the same: seqan3 and levenshtein.c.

Every package against every other. Each number is a percentage: the share of the tests that both packages can do in which the package of that row was faster than the package of the column. Every test counts the same, and every difference counts, however small. Two packages share between 1 and 109 tests, and a percentage of only a few tests says little: a number in brackets is from fewer than 10 tests. Packages 7 to 8 mostly search lists, so their numbers are about that task. A dash means that they have no test in common. The demo also shows, for each pair, the number of tests and how much faster one was on average.

![Graph: every C++ package against every other, with the percentage of shared tests in which it was faster.](../images/head-to-head-cpp.svg)

|  | Package | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | ludishtein-match |  | 100 | 100 | 100 | 100 | 100 | 100 | (100) | (100) |
| 2 | rapidfuzz-cpp | 0 |  | 87 | 100 | 100 | 100 | 92 | (100) | (0) |
| 3 | WFA2-lib | 0 | 13 |  | 65 | 50 | 87 | 18 | (29) | – |
| 4 | seqan3 | 0 | 0 | 35 |  | 50 | 97 | 0 | (29) | – |
| 5 | levenshtein.c | 0 | 0 | 50 | 50 |  | 63 | 18 | (29) | – |
| 6 | edlib | 0 | 0 | 13 | 3 | 38 |  | 0 | (0) | – |
| 7 | StringZilla | 0 | 8 | 82 | 100 | 82 | 100 |  | (43) | – |
| 8 | liblevenshtein-cpp | (0) | (0) | (71) | (71) | (71) | (100) | (57) |  | (0) |
| 9 | symspell-c99 | (0) | (100) | – | – | – | – | – | (100) |  |

![Graph: the overall score of each C++ package, one row for each.](../images/overall-cpp.svg)

The score for each kind of task, and the place there. A dash means that the package cannot do that kind of task, or can do less than half of its tests.

| Package | Closest word | Two strings | With a limit | Scores (not counted) | Batches | Edits (not counted) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | **1.00 · 1st** | **1.00 · 1st** | **1.00 · 1st** | **1.00 · 1st** | **1.00 · 1st** | **1.00 · 1st** |
| rapidfuzz-cpp | 102 · 2nd | 2.61 · 2nd | 1.70 · 2nd | 3.16 · 2nd | 9.68 · 2nd | 2.07 · 2nd |
| WFA2-lib | 868 · 5th | 6.90 · 4th | 4.17 · 3rd | – | 258 · 6th | 2.86 · 3rd |
| seqan3 | 3,956 · 7th | 4.24 · 3rd | 5.81 · 4th | – | 111 · 4th | 13.6 · 4th |
| levenshtein.c | 489 · 3rd | 30.6 · 6th | 64.5 · 6th | – | 150 · 5th | – |
| edlib | 5,774 · 8th | 15.2 · 5th | 26.2 · 5th | – | 621 · 7th | 22.4 · 5th |
| StringZilla | 743 · 4th | – | – | – | 39.5 · 3rd | – |
| liblevenshtein-cpp | 919 · 6th | – | – | – | – | – |

A package has an overall rank if it can search a list, compare two strings and compare them with a limit. The others are at the end of this table, with no overall score: an average over other kinds of task could not be compared with the scores of the ranked ones.

If every kind of task that counts has the same weight, the order is the same.

The weights are our choice, so we also tried 10,000 random sets of them. With every one, ludishtein-match was first. The other places are less certain: rapidfuzz-cpp was always 2nd; WFA2-lib and seqan3 were 3rd to 5th; levenshtein.c was 3rd to 6th; edlib was 5th to 6th.

Without ludishtein-match, each package is compared with the fastest of the others. Only the tests that at least two of them can do are counted. The packages with a dash have no overall score: to have one, a package must be able to search a list, compare two strings and compare them with a limit.

| Rank | Package | Score | Fastest in |
| --- | --- | ---: | ---: |
| 1 | rapidfuzz-cpp | 1.26 | 27 of 33 |
| 2 | WFA2-lib | 6.53 | 4 of 31 |
| 3 | seqan3 | 7.24 | 0 of 32 |
| 4 | levenshtein.c | 11.4 | 0 of 24 |
| 5 | edlib | 24.0 | 0 of 31 |
| – | StringZilla | – | 1 of 12 |
| – | liblevenshtein-cpp | – | 0 of 8 |

Not in the tables, because they can run fewer than half of the tests of every kind: symspell-c99.

Slow, so measured on only some of the words or pairs: rapidfuzz-cpp (in 2 of 109 tests), WFA2-lib (in 2 of 31 tests), seqan3 (in 6 of 32 tests), levenshtein.c (in 2 of 24 tests), edlib (in 8 of 31 tests), StringZilla (in 3 of 12 tests).

Apple M5 Max, macOS 27.0.1, 24 December 2026.

<!-- /bench:overall-cpp -->

## Rust

<!-- bench:overall-rust -->

| Rank | Package | Version | Written in | Score | Tasks covered | Fastest in |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 1 | **ludishtein-match** | 1.0.0 | Rust | **1.01** | 100% | 151 of 152 |
| 2 | symspell_rs | 7.0.1 | Rust | 2.78 | 70% | 0 of 34 |
| 3 | rapidfuzz | 0.5.0 | Rust | 28.3 | 90% | 0 of 111 |
| 4 | levenshtein | 1.0.5 | Rust | 214 | 70% | 0 of 34 |
| 5 | triple_accel | 0.4.0 | Rust | 219 | 80% | 0 of 86 |
| 6 | strsim | 0.11.1 | Rust | 221 | 70% | 0 of 96 |
| 7 | edit-distance | 2.2.2 | Rust | 242 | 70% | 0 of 34 |
| 8 | distance | 0.4.0 | Rust | 565 | 60% | 0 of 37 |

Where two scores differ by less than 10%, the two are about the same: levenshtein and triple_accel; triple_accel and strsim; strsim and edit-distance.

Every package against every other. Each number is a percentage: the share of the tests that both packages can do in which the package of that row was faster than the package of the column. Every test counts the same, and every difference counts, however small. Two packages share between 1 and 111 tests, and a percentage of only a few tests says little: a number in brackets is from fewer than 10 tests. A dash means that they have no test in common. The demo also shows, for each pair, the number of tests and how much faster one was on average.

![Graph: every Rust package against every other, with the percentage of shared tests in which it was faster.](../images/head-to-head-rust.svg)

|  | Package | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | ludishtein-match |  | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 97 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | (100) | (100) | (100) | 100 | (100) |
| 2 | symspell_rs | 0 |  | 100 | – | 100 | 100 | – | – | 100 | – | – | – | 91 | – | 93 | – | 100 | 100 | 100 | – | (100) | – | – | – | (100) | – | – |
| 3 | rapidfuzz | 0 | 0 |  | 91 | 95 | 93 | 91 | 100 | 58 | 8 | 72 | 81 | 75 | 91 | 18 | 68 | 96 | 100 | 98 | 100 | 100 | 100 | – | (78) | (17) | 100 | – |
| 4 | levenshtein | 0 | – | 9 |  | 69 | 41 | 94 | 100 | 33 | 5 | 0 | 25 | 9 | – | 0 | 40 | 36 | 57 | 86 | 100 | 100 | 40 | – | (44) | – | – | – |
| 5 | triple_accel | 0 | 0 | 5 | 31 |  | 39 | 41 | 91 | 10 | 0 | 0 | 3 | 0 | (50) | 10 | 21 | 20 | 25 | 33 | 44 | 100 | 50 | (43) | (44) | (0) | (100) | (100) |
| 6 | strsim | 0 | 0 | 7 | 59 | 61 |  | 97 | 100 | 21 | 4 | 0 | 25 | 4 | 25 | 9 | 54 | 59 | 92 | 100 | 100 | 100 | 40 | – | (44) | (0) | 67 | – |
| 7 | edit-distance | 0 | – | 9 | 6 | 59 | 3 |  | 100 | 33 | 5 | 0 | 19 | 9 | – | 0 | 25 | 0 | 50 | 43 | 100 | 100 | 40 | – | (44) | – | – | – |
| 8 | distance | 0 | – | 0 | 0 | 9 | 0 | 0 |  | 0 | 0 | 0 | 0 | 0 | – | 0 | 4 | 6 | 11 | 11 | 14 | 100 | (0) | – | (33) | – | (25) | – |
| 9 | levenshtein_automata | 0 | 0 | 42 | 67 | 90 | 79 | 67 | 100 |  | – | 70 | 80 | – | – | – | – | – | – | – | – | – | 90 | – | (100) | (0) | – | – |
| 10 | rust-edlib | 3 | – | 92 | 95 | 100 | 96 | 95 | 100 | – |  | 77 | 91 | 92 | (100) | 61 | 88 | 94 | 100 | 94 | 100 | 100 | – | (100) | – | – | – | (100) |
| 11 | distance-wasm | 0 | – | 28 | 100 | 100 | 100 | 100 | 100 | 30 | 23 |  | 69 | 55 | – | 21 | 55 | 100 | 100 | 100 | 100 | 100 | 80 | – | (56) | – | – | – |
| 12 | editdistancek | 0 | – | 19 | 75 | 97 | 75 | 81 | 100 | 20 | 9 | 31 |  | 64 | – | 14 | 25 | 43 | 50 | 43 | 79 | 100 | 70 | – | (44) | – | – | – |
| 13 | ferrisfuzz-core | 0 | 9 | 25 | 91 | 100 | 96 | 91 | 100 | – | 8 | 45 | 36 |  | (63) | 11 | 50 | 95 | 100 | 94 | 100 | 100 | – | – | – | – | – | – |
| 14 | goldenfuzz-core | 0 | – | 9 | – | (50) | 75 | – | – | – | (0) | – | – | (38) |  | (0) | (50) | 63 | 85 | (75) | (50) | (100) | – | – | – | – | (50) | – |
| 15 | verbora-distance | 0 | 7 | 82 | 100 | 90 | 91 | 100 | 100 | – | 22 | 79 | 86 | 89 | (100) |  | 100 | 100 | 100 | 100 | 100 | 100 | – | – | – | – | (100) | – |
| 16 | stringmetrics | 0 | – | 32 | 60 | 79 | 46 | 75 | 96 | – | 13 | 45 | 75 | 50 | (50) | 0 |  | 36 | 59 | 64 | 100 | 100 | – | – | – | – | (100) | – |
| 17 | fuzzt | 0 | 0 | 4 | 64 | 80 | 41 | 100 | 94 | – | 6 | 0 | 57 | 5 | 38 | 0 | 64 |  | 88 | 95 | 100 | 100 | – | – | – | – | 83 | – |
| 18 | fuzzy-score | 0 | 0 | 0 | 43 | 75 | 8 | 50 | 89 | – | 0 | 0 | 50 | 0 | 15 | 0 | 41 | 12 |  | 66 | 100 | 93 | – | – | – | – | (38) | – |
| 19 | textdistance | 0 | 0 | 2 | 14 | 68 | 0 | 57 | 89 | – | 6 | 0 | 57 | 6 | (25) | 0 | 36 | 5 | 32 |  | 100 | 100 | – | – | – | – | (38) | – |
| 20 | natural | 0 | – | 0 | 0 | 56 | 0 | 0 | 86 | – | 0 | 0 | 21 | 0 | (50) | 0 | 0 | 0 | 0 | 0 |  | 100 | – | – | – | – | – | – |
| 21 | nltk-metrics | 0 | (0) | 0 | 0 | 0 | 0 | 0 | 0 | – | 0 | 0 | 0 | 0 | (0) | 0 | 0 | 0 | 7 | 0 | 0 |  | – | – | – | – | – | – |
| 22 | bk-tree | 0 | – | 0 | 60 | 50 | 60 | 60 | (100) | 10 | – | 20 | 30 | – | – | – | – | – | – | – | – | – |  | – | (56) | – | – | – |
| 23 | seqalign | (0) | – | – | – | (57) | – | – | – | – | (0) | – | – | – | – | – | – | – | – | – | – | – | – |  | – | – | – | (100) |
| 24 | fst | (0) | – | (22) | (56) | (56) | (56) | (56) | (67) | (0) | – | (44) | (56) | – | – | – | – | – | – | – | – | – | (44) | – |  | – | – | – |
| 25 | symspell | (0) | (0) | (83) | – | (100) | (100) | – | – | (100) | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – |  | – | – |
| 26 | eddie | 0 | – | 0 | – | (0) | 33 | – | (75) | – | – | – | – | – | (50) | (0) | (0) | 17 | (63) | (63) | – | – | – | – | – | – |  | – |
| 27 | levenshtein-diff | (0) | – | – | – | (0) | – | – | – | – | (0) | – | – | – | – | – | – | – | – | – | – | – | – | (0) | – | – | – |  |

![Graph: the overall score of each Rust package, one row for each.](../images/overall-rust.svg)

The score for each kind of task, and the place there. A dash means that the package cannot do that kind of task, or can do less than half of its tests.

| Package | Closest word | Two strings | With a limit | Scores (not counted) | Batches (not counted) | Edits (not counted) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | **1.00 · 1st** | **1.00 · 1st** | **1.01 · 1st** | **1.00 · 1st** | **1.00 · 1st** | **1.00 · 1st** |
| symspell_rs | 3.27 · 2nd | 1.78 · 3rd | 3.13 · 3rd | – | 8.12 · 2nd | – |
| rapidfuzz | 251 · 4th | 2.45 · 5th | 4.16 · 5th | 3.27 · 2nd | 63.3 · 3rd | – |
| levenshtein | 1,205 · 6th | 18.5 · 10th | 79.3 · 10th | – | 426 · 10th | – |
| triple_accel | 1,198 · 5th | 43.5 · 17th | 37.1 · 8th | – | 312 · 7th | 18.8 · 3rd |
| strsim | 1,297 · 8th | 18.9 · 11th | 74.7 · 9th | – | 375 · 9th | – |
| edit-distance | 1,278 · 7th | 22.3 · 13th | 95.1 · 11th | – | 512 · 11th | – |
| distance | 3,588 · 9th | 45.3 · 18th | 175 · 12th | – | – | – |
| levenshtein_automata | 213 · 3rd | – | – | – | 160 · 6th | – |
| rust-edlib | – | 1.71 · 2nd | 1.69 · 2nd | – | – | 1.57 · 2nd |
| distance-wasm | – | 3.97 · 7th | 13.8 · 7th | – | 109 · 4th | – |
| editdistancek | – | 8.63 · 8th | 3.41 · 4th | – | 139 · 5th | – |
| ferrisfuzz-core | – | 3.17 · 6th | 9.75 · 6th | – | – | – |
| goldenfuzz-core | – | – | – | 16.3 · 3rd | – | – |
| verbora-distance | – | 2.06 · 4th | – | – | – | – |
| stringmetrics | – | 12.4 · 9th | – | – | – | – |
| fuzzt | – | 19.0 · 12th | – | – | – | – |
| fuzzy-score | – | 27.2 · 14th | – | – | – | – |
| textdistance | – | 32.5 · 15th | – | – | – | – |
| natural | – | 34.6 · 16th | – | – | – | – |
| nltk-metrics | – | 147 · 19th | – | – | – | – |
| bk-tree | – | – | – | – | 363 · 8th | – |
| seqalign | – | – | – | – | – | 22.5 · 4th |

A package has an overall rank if it can search a list, compare two strings and compare them with a limit. The others are at the end of this table, with no overall score: an average over other kinds of task could not be compared with the scores of the ranked ones.

If every kind of task that counts has the same weight, the order is different: ludishtein-match, symspell_rs, rapidfuzz, levenshtein, strsim, triple_accel, edit-distance, distance.

The weights are our choice, so we also tried 10,000 random sets of them. With every one, ludishtein-match was first and distance last. The other places are less certain: symspell_rs was always 2nd; rapidfuzz was always 3rd; levenshtein was 4th to 6th; triple_accel and strsim were 4th to 7th; edit-distance was 6th to 7th.

Without ludishtein-match, each package is compared with the fastest of the others. Only the tests that at least two of them can do are counted. The packages with a dash have no overall score: to have one, a package must be able to search a list, compare two strings and compare them with a limit.

| Rank | Package | Score | Fastest in |
| --- | --- | ---: | ---: |
| 1 | symspell_rs | 1.00 | 32 of 34 |
| 2 | rapidfuzz | 4.64 | 29 of 107 |
| 3 | levenshtein | 16.0 | 0 of 34 |
| 4 | edit-distance | 18.0 | 0 of 34 |
| 5 | strsim | 36.2 | 0 of 96 |
| 6 | triple_accel | 41.5 | 4 of 86 |
| 7 | distance | 42.0 | 0 of 37 |
| – | levenshtein_automata | – | 5 of 24 |
| – | rust-edlib | – | 28 of 36 |
| – | distance-wasm | – | 4 of 32 |
| – | editdistancek | – | 1 of 32 |
| – | fuzzt | – | 0 of 56 |
| – | fuzzy-score | – | 0 of 53 |
| – | textdistance | – | 0 of 48 |
| – | ferrisfuzz-core | – | 3 of 56 |
| – | goldenfuzz-core | – | 2 of 24 |
| – | verbora-distance | – | 11 of 44 |
| – | stringmetrics | – | 2 of 28 |
| – | natural | – | 0 of 18 |
| – | nltk-metrics | – | 0 of 27 |
| – | bk-tree | – | 0 of 10 |
| – | seqalign | – | 0 of 7 |

Not in the tables, because they can run fewer than half of the tests of every kind: fst, symspell, eddie, levenshtein-diff.

Measured with the plain code, because the SIMD code is only for x86: triple_accel.

Apple M5 Max, macOS 27.0.1, 24 December 2026.

Provisional: the computer was busy with other work.

<!-- /bench:overall-rust -->

## Python

<!-- bench:overall-python -->

| Rank | Package | Version | Written in | Score | Tasks covered | Fastest in |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 1 | **ludishtein-match** | 1.0.0 | C++ | **1.00** | 100% | 109 of 109 |
| 2 | RapidFuzz | 4.0.1 | C++ | 12.4 | 100% | 0 of 109 |
| 3 | Levenshtein | 0.28.0 | C++ | 78.6 | 80% | 0 of 54 |
| 4 | polyleven | 0.12.0 | C | 87.8 | 70% | 0 of 25 |
| 5 | editdistpy | 0.5.0 | Rust | 95.4 | 70% | 0 of 33 |
| 6 | rustfuzz | 0.1.38 | Rust | 177 | 100% | 0 of 94 |
| 7 | textdistance | 4.6.3 | Python | 375 | 70% | 0 of 57 |
| 8 | edlib | 1.3.9.post1 | C++ | 435 | 80% | 0 of 32 |
| 9 | editdistance | 0.8.1 | C++ | 452 | 70% | 0 of 25 |
| 10 | jellyfish | 1.3.0 | Rust | 948 | 70% | 0 of 41 |
| 11 | nltk | 3.10.4 | Python | 24,195 | 80% | 0 of 41 |

Where two scores differ by less than 10%, the two are about the same: polyleven and editdistpy; edlib and editdistance.

Every package against every other. Each number is a percentage: the share of the tests that both packages can do in which the package of that row was faster than the package of the column. Every test counts the same, and every difference counts, however small. Two packages share between 1 and 109 tests, and a percentage of only a few tests says little: a number in brackets is from fewer than 10 tests. Packages 12 to 13 mostly search lists, so their numbers are about that task. A dash means that they have no test in common. The demo also shows, for each pair, the number of tests and how much faster one was on average.

![Graph: every Python package against every other, with the percentage of shared tests in which it was faster.](../images/head-to-head-python.svg)

|  | Package | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | ludishtein-match |  | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | (100) | (100) | (100) | (100) | 100 |
| 2 | RapidFuzz | 0 |  | 100 | 84 | 97 | 96 | 100 | 100 | 100 | 100 | 100 | 83 | (14) | (100) | (0) | (100) | 100 |
| 3 | Levenshtein | 0 | 0 |  | 36 | 76 | 89 | 100 | 100 | 100 | 100 | 100 | 0 | (0) | (100) | – | – | (43) |
| 4 | polyleven | 0 | 16 | 64 |  | 68 | 68 | 84 | 88 | 100 | 100 | 100 | 8 | (0) | (100) | – | – | – |
| 5 | editdistpy | 0 | 3 | 24 | 32 |  | 76 | 97 | 96 | 100 | 100 | 100 | 0 | (0) | (100) | (0) | (100) | – |
| 6 | rustfuzz | 0 | 4 | 11 | 32 | 24 |  | 84 | 100 | 96 | 90 | 100 | 0 | (0) | (100) | (0) | (100) | 37 |
| 7 | textdistance | 0 | 0 | 0 | 16 | 3 | 16 |  | 64 | 36 | 56 | 100 | 0 | (0) | (50) | (0) | (75) | – |
| 8 | edlib | 0 | 0 | 0 | 12 | 4 | 0 | 36 |  | 36 | 48 | 100 | 0 | (0) | (100) | – | – | – |
| 9 | editdistance | 0 | 0 | 0 | 0 | 0 | 4 | 64 | 64 |  | 96 | 100 | 0 | (0) | (100) | – | – | – |
| 10 | jellyfish | 0 | 0 | 0 | 0 | 0 | 10 | 44 | 52 | 4 |  | 100 | 0 | (0) | (100) | – | – | – |
| 11 | nltk | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |  | 0 | (0) | (0) | – | – | – |
| 12 | stringzillas-cpus | 0 | 17 | 100 | 92 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |  | (0) | (100) | – | – | – |
| 13 | symspellpy | (0) | (86) | (100) | (100) | (100) | (100) | (100) | (100) | (100) | (100) | (100) | (100) |  | (100) | (0) | (100) | – |
| 14 | pyspellchecker | (0) | (0) | (0) | (0) | (0) | (0) | (50) | (0) | (0) | (0) | (100) | (0) | (0) |  | (0) | (0) | – |
| 15 | SymSpellCppPy | (0) | (100) | – | – | (100) | (100) | (100) | – | – | – | – | – | (100) | (100) |  | (100) | – |
| 16 | pyxDamerauLevenshtein | (0) | (0) | – | – | (0) | (0) | (25) | – | – | – | – | – | (0) | (100) | (0) |  | – |
| 17 | thefuzz | 0 | 0 | (57) | – | – | 63 | – | – | – | – | – | – | – | – | – | – |  |

![Graph: the overall score of each Python package, one row for each.](../images/overall-python.svg)

The score for each kind of task, and the place there. A dash means that the package cannot do that kind of task, or can do less than half of its tests.

| Package | Closest word | Two strings | With a limit | Scores (not counted) | Batches | Edits (not counted) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | **1.00 · 1st** | **1.00 · 1st** | **1.00 · 1st** | **1.00 · 1st** | **1.00 · 1st** | **1.00 · 1st** |
| RapidFuzz | 99.5 · 3rd | 2.19 · 2nd | 1.85 · 2nd | 2.80 · 2nd | 5.86 · 2nd | 1.92 · 2nd |
| Levenshtein | 2,097 · 6th | 2.51 · 3rd | 2.24 · 3rd | – | 149 · 5th | 4.30 · 3rd |
| polyleven | 1,329 · 5th | 4.44 · 5th | 6.56 · 6th | – | 108 · 4th | – |
| editdistpy | 2,198 · 7th | 3.87 · 4th | 3.16 · 4th | – | 158 · 6th | – |
| rustfuzz | 5,085 · 9th | 5.78 · 6th | 5.90 · 5th | 10.3 · 3rd | 215 · 7th | 4.75 · 4th |
| textdistance | 13,517 · 12th | 7.91 · 7th | 10.8 · 7th | – | 535 · 8th | – |
| edlib | 11,793 · 11th | 11.8 · 8th | 14.6 · 8th | – | 790 · 10th | 18.4 · 5th |
| editdistance | 4,995 · 8th | 31.6 · 9th | 47.6 · 9th | – | 535 · 8th | – |
| jellyfish | 6,299 · 10th | 105 · 10th | 159 · 10th | – | 1,257 · 11th | – |
| nltk | 107,533 · 13th | 4,047 · 11th | 6,199 · 11th | – | 31,070 · 12th | 1,199 · 6th |
| stringzillas-cpus | 575 · 4th | – | – | – | 37.6 · 3rd | – |
| symspellpy | 52.5 · 2nd | – | – | – | – | – |

A package has an overall rank if it can search a list, compare two strings and compare them with a limit. The others are at the end of this table, with no overall score: an average over other kinds of task could not be compared with the scores of the ranked ones.

If every kind of task that counts has the same weight, the order is the same.

The weights are our choice, so we also tried 10,000 random sets of them. With every one, ludishtein-match was first and nltk last. The other places are less certain: RapidFuzz was always 2nd; Levenshtein was 3rd to 4th; polyleven was 3rd to 6th; editdistpy was 4th to 5th; rustfuzz was 5th to 6th; textdistance was 7th to 10th; edlib and jellyfish were 8th to 10th; editdistance was 7th to 9th.

Without ludishtein-match, each package is compared with the fastest of the others. Only the tests that at least two of them can do are counted. The packages with a dash have no overall score: to have one, a package must be able to search a list, compare two strings and compare them with a limit. At searching a list, symspellpy is the fastest of the others.

| Rank | Package | Score | Fastest in |
| --- | --- | ---: | ---: |
| 1 | RapidFuzz | 1.72 | 91 of 107 |
| 2 | Levenshtein | 9.82 | 0 of 54 |
| 3 | polyleven | 10.9 | 4 of 25 |
| 4 | editdistpy | 13.1 | 0 of 33 |
| 5 | rustfuzz | 24.5 | 4 of 94 |
| 6 | textdistance | 51.7 | 0 of 57 |
| 7 | edlib | 54.3 | 0 of 32 |
| 8 | editdistance | 56.5 | 0 of 25 |
| 9 | jellyfish | 118 | 0 of 41 |
| 10 | nltk | 3,022 | 0 of 41 |
| – | stringzillas-cpus | – | 2 of 12 |
| – | symspellpy | – | 5 of 7 |

Not in the tables, because they can run fewer than half of the tests of every kind: pyspellchecker, SymSpellCppPy, pyxDamerauLevenshtein, thefuzz.

Slow, so measured on only some of the words or pairs: RapidFuzz (in 2 of 109 tests), Levenshtein (in 9 of 54 tests), polyleven (in 3 of 25 tests), editdistpy (in 8 of 33 tests), rustfuzz (in 16 of 94 tests), textdistance (in 15 of 57 tests), edlib (in 9 of 32 tests), editdistance (in 10 of 25 tests), jellyfish (in 12 of 41 tests), nltk (in 21 of 41 tests), stringzillas-cpus (in 3 of 12 tests).

Apple M5 Max, macOS 27.0.1, 24 December 2026.

<!-- /bench:overall-python -->

## How it is scored

<!-- bench:overall -->

In each test, a package's time is divided by the time of the fastest package, so 1.0 is the best possible score and 2.0 means twice as long. The score for a kind of task is the geometric mean of these numbers. That is the usual mean for ratios: twice as long in one test and half as long in another cancel out. It is given if the package can do at least half of the tests of that kind. The overall score is the weighted geometric mean of the kinds of task that every ranked package of a language can do, with weights that we chose. For JavaScript/TypeScript, Python and C++, these are, in parts: closest word in a list 6, comparing two strings 3, comparing two strings with a limit 3, near-duplicates and batch distances 2. For Rust, these are, in parts: closest word in a list 2, comparing two strings 1, comparing two strings with a limit 1. The other kinds are shown as well but do not count, because only some of the packages have them. Only packages that can search a list, compare two strings and compare them with a limit have an overall rank. A test in which a package returned a different result does not count for that package. A test that only one package can do is left out. For ludishtein-match, the faster of `matcher` and `closest` counts in each test.

<!-- /bench:overall -->

Every ranking comes from tests on one processor core, and no test uses a graphics card (GPU). Tests on all cores are shown separately and do not count here. We know of two packages that can use one: StringZilla has an edition for NVIDIA cards, and fuzzgpu, a Python package, runs on most cards. They can be faster for very large batches, and were not measured on a graphics card.

In every language, a package that has a distance but no function for a list gets a carefully written loop: to search the list, to find near-duplicates, and to fill a table of distances. The loop skips words whose length alone rules them out. If the package takes a limit, the best distance so far becomes the limit for the next word. A package with a score gets a similar loop for the best matches. The answers of these loops are checked like all the others. A slow package is timed on fewer words.
