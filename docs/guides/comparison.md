---
title: "Benchmarks"
section: explanation
order: 23
description: "Every benchmark against other packages: where this package is fastest, where it is not, how it was measured, and when to use another package."
---

[How the packages compare](how-the-packages-compare.md) has every package against every other, and an overall ranking for each language. This page has the time of every test.

## Summary

In how many timed tests this package was the fastest: first against the other npm packages, then with RapidFuzz, which is written in C++, included.

<!-- bench:summary -->

| Task | The other npm packages | And RapidFuzz on 1 core | And RapidFuzz on all cores |
| --- | ---: | ---: | ---: |
| Closest word in a list | 72 of 73 | 70 of 73 | 57 of 73 |
| Comparing two strings | 10 of 14 | 7 of 14 | 7 of 14 |
| Comparing two strings with a limit | 28 of 32 | 14 of 32 | 14 of 32 |
| Similarity scores | 75 of 76 | 37 of 76 | 36 of 76 |
| Near-duplicates and batch distances | 5 of 5 | 4 of 5 | 3 of 5 |
| Edit operations | 6 of 6 | 4 of 6 | 4 of 6 |
| The benchmarks that other packages publish | 178 of 179 | 141 of 179 | 141 of 179 |
| **All tests**, with the extra measures and preparing the list | 417 of 429 | 314 of 429 | 299 of 429 |

<!-- /bench:summary -->

![Graph: every test as a dot, by how many times faster or slower ludishtein was than the fastest of the other packages.](../images/every-test.svg)

"Fastest" means the fastest of the packages measured, on this computer:

<!-- bench:machine -->

Apple M5 Max with 18 cores, macOS 27.0.1, Node 26.15.1, 24 December 2026. ludishtein 1.0.0, RapidFuzz 4.0.1 on Python 3.15.3, fastest-levenshtein 1.0.16, js-levenshtein 1.1.6, leven 4.1.0, levenjs 0.2.0, ukkonen 2.2.0, talisman 1.1.6, rapidfuzz-js 0.13.0, rapid-fuzzy 2.3.2, @3leaps/string-metrics-wasm 0.3.11, @nlptools/distance-wasm 0.0.8, didyoumean2 7.0.4, symspell-ts 0.0.2, node-symspell 0.1.0, mnemonist 0.40.8, spellchecker-wasm 0.4.0, liblevenshtein 2.0.4, fastest-damerau-levenshtein 2.0.3, damerau-levenshtein 1.0.8, fast-levenshtein 3.0.0, levenshtein-edit-distance 3.0.1.

<!-- /bench:machine -->

Each table says what a package is written in. RapidFuzz is called from Python and is written in C++. Packages with names that end in "wasm" are written in Rust and compiled to WebAssembly. This package also has [C++, Python and Rust versions](#c-python-and-rust-versions), which are compared with packages in their own language.

## How it was measured

- **One at a time.** Each package runs in a process of its own, one after another, and each benchmark starts with a different one. For each kind of score it gets a new process, so that a package with many functions is not slowed by the tests before. ludishtein runs first and again at the end, and the slower of the two counts.
- **The fastest way to use it.** Each package is used as its documentation says. Where there are several ways, all are tried and the fastest counts. A package that has no function for lists gets a carefully written loop, which skips words of the wrong length and lowers the limit after every match.
- **Rounds.** After a warm-up of about 0.04 seconds, there are five rounds of at least 0.025 seconds each, and the median counts. Tests in which one run is long get three rounds, or only one.
- **Queries and pairs.** Tests of two strings use 1,000 different pairs. In a list, the fast packages are timed on 20,000 different queries. A slower package gets as many as it can do in the time, sometimes only a few hundred, always from the start of the same series. Each query is used once, because a processor quickly learns a few that repeat.
- **Typos.** A word is picked from the list at random and gets one or two typos, in turn. A typo is a missing letter (30%), an extra letter (30%), a wrong letter (25%) or two adjacent letters swapped (15%), at a random position. New letters are taken from the letters of the list. In Japanese kana, half of the typos are of another kind, such as a missing voicing mark or a small character written large. A query is never itself a word of the list, and is always within 2 edits of the word it was made from, with a swap counted as two edits.
- **The same strings every time.** They are generated from a fixed seed, so every run compares the same words.
- **RapidFuzz** is called from Python in three ways: one query at a time, all in one call on one core, and all in one call on every core. The time of the call from Python is included.
- **Results are checked** against a simple reference implementation that shares no code with any package. In the tests of two strings, all pairs are checked, or the first 100 where they are paragraphs. In the tests of lists, the first 100 queries are checked, and fewer (20 to 30) where the reference is slow. A star marks a package with different results, and it does not count as the fastest there.
- **Rounding** is against ludishtein: how much faster is rounded down, how much slower is rounded up. "4.4× faster" means that the other package takes 4.4 times as long.

Different does not always mean wrong. Some packages define a measure in another way, for example Jaro-Winkler with a bonus for every pair, or count bytes instead of characters. Their times are then for other work, and are not compared.

[What the benchmarks do not show](#what-the-benchmarks-do-not-show) lists their limits.

### How exact the times are

<!-- bench:exact -->

No time here is exact. Between the fastest and the slowest round of a test, the difference is typically 4% of the median, and in one test of ten it is more than 16%. Each test measured ludishtein twice, at the start and at the end. The two times typically differ by 1%, but in one test of eight by more than 5%, and in one of 29 by more than 10%. So a difference of less than 10% is called "about the same": it does not show which package is faster. The result files have the median, the fastest and the slowest round of every time.

<!-- /bench:exact -->

## Where other packages are faster

This table is generated from the results of every benchmark.

<!-- bench:slower -->

The number of timed tests in which ludishtein was fastest. The first column compares like with like: JavaScript packages, each on 1 core, as ludishtein is. The other two compare the JavaScript version of ludishtein with C++. Its C++ and Rust versions are compared with C++ and Rust packages: see [Languages](languages.md).

| Where | The other npm packages | And RapidFuzz on 1 core | And RapidFuzz on all cores |
| --- | ---: | ---: | ---: |
| Apple M5 Max (macOS 27.0) | 417 of 429 | 314 of 429 | 299 of 429 |
| Apple M5 Max (Ubuntu 24.04, virtual machine) | 418 of 429 | 306 of 429 | 294 of 429 |
| Apple M2 (macOS 27.2) | 411 of 429 | 297 of 429 | 284 of 429 |
| the runtimes and browsers | 16 of 16 | 16 of 16 | 16 of 16 |

In 4 of the 429 tests on the Apple M5 Max (macOS 27.0), no other npm package returns only correct results, and ludishtein counts as the fastest.

Counted separately, each against packages of its own language on the same number of cores: the C++ version was fastest in 45 of 45 tests, and the Rust version was fastest in 19 of 19 tests. The C++ version is called from Python, as RapidFuzz is. [The Python README](https://github.com/johnmorrisdotca/ludishtein/blob/main/native/python/README.md#benchmarks--ベンチマーク) covers many more tests, and lists every one in which another package is faster.

One row for each benchmark with a test in which another package was faster, showing the widest gap. "Slower in" counts all such tests, on every computer.

| Benchmark | Slower in | Widest gap | Fastest | Written in | Computer | Cores | How much faster |
| --- | --- | --- | --- | --- | --- | ---: | ---: |
| Batch distances | 4 of 6 | One word against 20,377 | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **193×** |
| RapidFuzz's own benchmark, every distance | 3 of 3 | 1,000 words against 100,000 | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **119×** |
| Preparing the list | 12 of 12 | 1,000 words, within 2 edits | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **58×** |
| The best names by a score | 27 of 36 | The 5 best of 10,000, Ratio | RapidFuzz (all cores) | C++, Python | Apple M5 Max (Ubuntu 24.04, virtual machine) | 16 | **54×** |
| The closest word, harder cases | 14 of 42 | 10,000 order numbers, no close match, no limit | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **46×** |
| The best record by two fields | 6 of 6 | The best of 10,000 names in two fields | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **12×** |
| Are two strings within a limit? | 53 of 96 | 1,000 characters, a few typos, limit 1 | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **6.1×** |
| More kinds of lookup | 7 of 15 | The 5 closest words, no limit | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **4.8×** |
| A few lookups in a new list | 7 of 18 | 10 lookups in 10,000 words | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **3.8×** |
| Every measure, on two strings | 38 of 96 | Hamming, sentences | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **3.1×** |
| The closest word, by the size of the list | 15 of 36 | 100 words, within 2 edits | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **3.0×** |
| RapidFuzz's own benchmark of its ratios | 97 of 252 | Ratio, 511 characters | RapidFuzz (many at once) | C++, Python | Apple M5 Max (macOS 27.0) | 1 | **2.7×** |
| distance-wasm's own benchmark | 7 of 99 | LCSseq, long strings | RapidFuzz (one at a time) | C++, Python | Apple M2 (macOS 27.2) | 1 | **2.6×** |
| Every ratio, on two strings | 55 of 90 | Quick ratio, sentences | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **2.0×** |
| levenjs's own benchmark | 3 of 24 | A long text, few differences, limit 3 | RapidFuzz (one at a time) | C++, Python | Apple M5 Max (Ubuntu 24.04, virtual machine) | 1 | **1.9×** |
| Two short strings | 11 of 24 | 31 characters, a few typos | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **1.8×** |
| The edits that turn one string into another | 7 of 18 | One by one, sentences | RapidFuzz (one at a time) | C++, Python | Apple M5 Max (Ubuntu 24.04, virtual machine) | 1 | **1.7×** |
| Two long strings | 11 of 18 | 64 characters, a few typos | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **1.6×** |
| The extra measures, on two strings | 9 of 120 | Length, sentences | talisman | JavaScript | Apple M5 Max (macOS 27.0) | 1 | **1.5×** |
| fastest-levenshtein's own benchmark | 12 of 27 | 64 characters | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **1.4×** |
| ukkonen's own benchmark | 3 of 21 | A sentence, few differences | RapidFuzz (one at a time) | C++, Python | Apple M5 Max (Ubuntu 24.04, virtual machine) | 1 | **1.2×** |
| The closest word, by the limit | 1 of 15 | English words (20,377), within 0 edits | symspell-ts | TypeScript | Apple M5 Max (Ubuntu 24.04, virtual machine) | 1 | **1.2×** |
| Every near-duplicate in a list | 2 of 9 | 1,000 Japanese names, every pair within 2 edits | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **1.2×** |
| js-levenshtein's own benchmark | 3 of 9 | 100 sentences | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **1.1×** |
| rapidfuzz-js's own benchmark | 3 of 12 | 8 characters | js-levenshtein | JavaScript | Apple M2 (macOS 27.2) | 1 | **tied** |

Each test counts once for each of the 4 set-ups, so these are 410 results. In 81 of them, the fastest was RapidFuzz on all cores. It takes many lookups at once and shares them among the cores; ludishtein does them one after another, on one core.

In 41 of the 410, the difference was under 5%. They are still counted as slower.

Faster, but with some different results, and so not counted: string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 15 characters, 1.7×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 31 characters, 2.1×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 95 characters, 3.9×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 191 characters, 4.3×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 127 characters, 4.2×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 255 characters, 4.4×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 63 characters, 4.3×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 511 characters, 4.2×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 383 characters, 4.3×).

Memory is not in these counts. An index takes the least memory with rapidfuzz-js at every size.

Every one of them, test by test: [slower.json](https://github.com/johnmorrisdotca/ludishtein/blob/main/compare/results/slower.json).

Provisional: the Apple M2 was busy with other work during the tests.

<!-- /bench:slower -->

RapidFuzz is written in C++ and [can use SIMD](https://github.com/rapidfuzz/RapidFuzz#benchmark), where one instruction works on many numbers at once. It can also [use every core](https://rapidfuzz.github.io/RapidFuzz/guides/matcher.html). On [its own page](https://github.com/sunesimonsen/ukkonen), ukkonen is at its best with longer strings that have small differences.

## How many times faster

The closest word in a list of about 20,000 English words, within 2 edits:

<!-- bench:headline -->

The closest of 20,377 English words to a misspelled one, within 2 edits. The time is for one lookup.

| Package | Written in | Time | ludishtein is |
| --- | --- | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | 0.514 µs |  |
| RapidFuzz (all cores) | C++, Python | 3.24 µs | **6.3× faster** |
| symspell-ts | TypeScript | 20.0 µs | **39× faster** |
| node-symspell | JavaScript | 22.6 µs | **43× faster** |
| RapidFuzz (many at once) | C++, Python | 42.7 µs | **83× faster** |
| mnemonist (Pass-Join) | JavaScript | 48.5 µs | **94× faster** |
| mnemonist (SymSpell) | JavaScript | 68.5 µs | **133× faster** |
| spellchecker-wasm | Rust, WebAssembly | 108 µs | **210× faster** |
| RapidFuzz (one at a time) | C++, Python | 178 µs | **347× faster** |
| fastest-levenshtein | TypeScript | 310 µs | **603× faster** |
| levenjs | JavaScript | 357 µs | **695× faster** |
| liblevenshtein | CoffeeScript | 380 µs | **739× faster** |
| mnemonist (BK-tree) | JavaScript | 459 µs | **893× faster** |
| rapidfuzz-js | TypeScript | 473 µs | **920× faster** |
| distance-wasm | Rust, WebAssembly | 533 µs | **1,038× faster** |
| js-levenshtein | JavaScript | 564 µs | **1,097× faster** |
| leven | JavaScript | 567 µs | **1,104× faster** |
| didyoumean2 | TypeScript | 632 µs | **1,231× faster** |
| ukkonen | JavaScript | 683 µs | **1,328× faster** |
| talisman | JavaScript | 765 µs | **1,488× faster** |
| string-metrics-wasm | Rust, WebAssembly | 1,139 µs | **2,217× faster** |
| rapid-fuzzy | Rust, native | 1,359 µs | **2,644× faster** |

On 23,101 Japanese words in kana, ludishtein is again the fastest, 4.8× faster than RapidFuzz (all cores).

Words: English words: SCOWL (its own licence), from `@johnmorrisdotca/kotoba` 1.15.1; Japanese words in kana: JMdict (CC BY-SA 4.0), from `@johnmorrisdotca/jisho` 2.13.0.

<!-- /bench:headline -->

## The closest word in a list

Real words and names. Each query has one or two typos.

<!-- bench:real-lists -->

Microseconds for each lookup. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Task | ludishtein | Fastest of the others | RapidFuzz at its best | ludishtein is |
| --- | ---: | ---: | ---: | ---: |
| English words (20,377), within 2 edits | **0.514** | RapidFuzz (all cores) 3.24 | RapidFuzz (all cores) 3.24 · 6.3× faster | **6.3× faster** |
| French words (14,993), within 2 edits | **0.454** | RapidFuzz (all cores) 2.44 | RapidFuzz (all cores) 2.44 · 5.3× faster | **5.3× faster** |
| German words (17,616), within 2 edits | **0.461** | RapidFuzz (all cores) 2.80 | RapidFuzz (all cores) 2.80 · 6.0× faster | **6.0× faster** |
| Japanese names in Latin letters (10,000), within 2 edits | **0.576** | RapidFuzz (all cores) 2.71 | RapidFuzz (all cores) 2.71 · 4.6× faster | **4.6× faster** |
| Cities of the world (4,788), within 2 edits | **0.478** | RapidFuzz (all cores) 0.787 | RapidFuzz (all cores) 0.787 · 1.6× faster | **1.6× faster** |
| A large English dictionary (527,291), within 2 edits | **5.29** | symspell-ts 50.3 | RapidFuzz (all cores) 93.0 · 17× faster | **9.5× faster** |
| Japanese words in kana (23,101), within 2 edits | **0.744** | RapidFuzz (all cores) 3.60 | RapidFuzz (all cores) 3.60 · 4.8× faster | **4.8× faster** |
| Japanese words as written (29,518), within 2 edits | **0.510** | RapidFuzz (all cores) 4.44 | RapidFuzz (all cores) 4.44 · 8.7× faster | **8.7× faster** |
| Japanese names in kanji (10,000), within 2 edits | **0.492** | RapidFuzz (all cores) 1.90 | RapidFuzz (all cores) 1.90 · 3.8× faster | **3.8× faster** |
| Cities of the world in Japanese (4,341), within 2 edits | **0.440** | RapidFuzz (all cores) 0.692 | RapidFuzz (all cores) 0.692 · 1.5× faster | **1.5× faster** |

**Other lists, within 2 edits**

| Package | Written in | English words (20,377) | French words (14,993) | German words (17,616) | Japanese names in Latin letters (10,000) | Cities of the world (4,788) | A large English dictionary (527,291) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.514** | **0.454** | **0.461** | **0.576** | **0.478** | **5.29** |
| RapidFuzz (all cores) | C++, Python | 3.24 · 6.3× faster | 2.44 · 5.3× faster | 2.80 · 6.0× faster | 2.71 · 4.6× faster | 0.787 · 1.6× faster | 93.0 · 17× faster |
| symspell-ts | TypeScript | 20.0 · 39× faster | 19.2 · 42× faster | 17.8 · 38× faster | 10.6 · 18× faster | 6.33 · 13× faster | 50.3 · 9.5× faster |
| node-symspell | JavaScript | 22.6 · 43× faster | 22.3 · 49× faster | 19.8 · 42× faster | 10.9 · 18× faster | 6.54 · 13× faster | 50.7 · 9.5× faster |
| mnemonist (Pass-Join) | JavaScript | 48.5 · 94× faster | 41.2 · 90× faster | 43.0 · 93× faster | 7.74 · 13× faster | 4.40 · 9.2× faster | 204 · 38× faster |
| RapidFuzz (many at once) | C++, Python | 42.7 · 83× faster | 31.9 · 70× faster | 37.6 · 81× faster | 38.4 · 66× faster | 10.1 · 21× faster | 1,271 · 240× faster |
| mnemonist (SymSpell) | JavaScript | 68.5 · 133× faster | 66.7 · 146× faster | 58.9 · 127× faster | 28.5 · 49× faster | 16.1 · 33× faster | could not |
| spellchecker-wasm | Rust, WebAssembly | 108 · 210× faster | 107 · 235× faster | 99.7 · 216× faster | could not | could not | 186 · 35× faster |
| RapidFuzz (one at a time) | C++, Python | 178 · 347× faster | 138 · 303× faster | 160 · 346× faster | 139 · 241× faster | 58.7 · 122× faster | 5,686 · 1,074× faster |
| liblevenshtein | CoffeeScript | 380 · 739× faster | 293 · 645× faster | 302 · 655× faster | 108 · 187× faster | 253 · 529× faster | 2,314 · 437× faster |
| fastest-levenshtein | TypeScript | 310 · 603× faster | 245 · 539× faster | 295 · 638× faster | 332 · 576× faster | 88.3 · 184× faster | 10,218 · 1,930× faster |
| levenjs | JavaScript | 357 · 695× faster | 270 · 595× faster | 314 · 681× faster | 281 · 487× faster | 89.3 · 186× faster | 9,230 · 1,743× faster |
| rapidfuzz-js | TypeScript | 473 · 920× faster | 358 · 789× faster | 430 · 931× faster | 252 · 436× faster | 98.3 · 205× faster | 9,440 · 1,783× faster |
| mnemonist (BK-tree) | JavaScript | 459 · 893× faster | 370 · 814× faster | 377 · 816× faster | 196 · 340× faster | 118 · 246× faster | 15,250 · 2,881× faster |
| distance-wasm | Rust, WebAssembly | 533 · 1,038× faster | 394 · 869× faster | could not | 334 · 579× faster | could not | could not |
| ukkonen | JavaScript | 683 · 1,328× faster | 514 · 1,133× faster | 584 · 1,265× faster | 386 · 669× faster | 136 · 283× faster | 13,402 · 2,532× faster |
| leven | JavaScript | 567 · 1,104× faster | 439 · 968× faster | 504 · 1,092× faster | 531 · 921× faster | 143 · 299× faster | 16,020 · 3,026× faster |
| js-levenshtein | JavaScript | 564 · 1,097× faster | 434 · 955× faster | 511 · 1,108× faster | 858 · 1,488× faster | 156 · 327× faster | 21,076 · 3,982× faster |
| didyoumean2 | TypeScript | 632 · 1,231× faster | 484 · 1,067× faster | 560 · 1,212× faster | 861 · 1,494× faster | 291 · 608× faster | 33,144 · 6,262× faster |
| talisman | JavaScript | 765 · 1,488× faster | 590 · 1,300× faster | 679 · 1,470× faster | 1,405 · 2,437× faster | 211 · 442× faster | 30,547 · 5,771× faster |
| string-metrics-wasm | Rust, WebAssembly | 1,139 · 2,217× faster | 820 · 1,807× faster | 1,131 · 2,449× faster | 519 · 900× faster | 219 · 459× faster | 24,379 · 4,606× faster |
| rapid-fuzzy | Rust, native | 1,359 · 2,644× faster | 887 · 1,953× faster | 1,279 · 2,771× faster | 546 · 947× faster | 247 · 517× faster | 37,146 · 7,018× faster |

**Japanese lists, within 2 edits**

| Package | Written in | Japanese words in kana (23,101) | Japanese words as written (29,518) | Japanese names in kanji (10,000) | Cities of the world in Japanese (4,341) |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.744** | **0.510** | **0.492** | **0.440** |
| RapidFuzz (all cores) | C++, Python | 3.60 · 4.8× faster | 4.44 · 8.7× faster | 1.90 · 3.8× faster | 0.692 · 1.5× faster |
| symspell-ts | TypeScript | 28.9 · 38× faster | 195 · 382× faster | 6.83 · 13× faster | 7.52 · 17× faster |
| node-symspell | JavaScript | 35.0 · 47× faster | 190 · 371× faster | 8.92 · 18× faster | 9.94 · 22× faster |
| RapidFuzz (many at once) | C++, Python | 50.4 · 67× faster | 61.5 · 120× faster | 25.8 · 52× faster | 9.30 · 21× faster |
| mnemonist (Pass-Join) | JavaScript | 54.3 · 72× faster | 385 · 754× faster | 15.2 · 30× faster | 6.75 · 15× faster |
| mnemonist (SymSpell) | JavaScript | 158 · 212× faster | 107 · 209× faster | 29.2 · 59× faster | 27.5 · 62× faster |
| spellchecker-wasm | Rust, WebAssembly | 144\* · 193× faster | 774\* · 1,517× faster | 26.9 · 54× faster | could not |
| fastest-levenshtein | TypeScript | 278 · 374× faster | 283 · 554× faster | 145 · 294× faster | 55.4 · 126× faster |
| RapidFuzz (one at a time) | C++, Python | 313 · 420× faster | 335 · 657× faster | 132 · 268× faster | 57.9 · 131× faster |
| levenjs | JavaScript | 351 · 471× faster | 376 · 736× faster | 178 · 361× faster | 62.0 · 141× faster |
| js-levenshtein | JavaScript | 452 · 607× faster | 426 · 834× faster | 230 · 468× faster | 83.9 · 190× faster |
| leven | JavaScript | 529 · 711× faster | 524 · 1,026× faster | 288 · 585× faster | 92.0 · 209× faster |
| talisman | JavaScript | 564 · 757× faster | 473 · 928× faster | 295 · 599× faster | 109 · 247× faster |
| mnemonist (BK-tree) | JavaScript | 427 · 573× faster | 806 · 1,581× faster | 271 · 550× faster | 94.0 · 213× faster |
| rapidfuzz-js | TypeScript | 577 · 775× faster | 735 · 1,440× faster | 350 · 712× faster | 96.6 · 219× faster |
| didyoumean2 | TypeScript | 711 · 955× faster | 665 · 1,302× faster | 238 · 484× faster | 161 · 366× faster |
| ukkonen | JavaScript | 686 · 921× faster | 800 · 1,568× faster | 405 · 824× faster | 113 · 257× faster |
| rapid-fuzzy | Rust, native | 1,366 · 1,836× faster | 1,526 · 2,992× faster | 734 · 1,492× faster | 241 · 547× faster |
| string-metrics-wasm | Rust, WebAssembly | 2,015 · 2,707× faster | 2,267 · 4,445× faster | 1,179 · 2,396× faster | 312 · 710× faster |
| liblevenshtein | CoffeeScript | 1,495 · 2,009× faster | 4,153 · 8,141× faster | 1,197 · 2,433× faster | 615 · 1,398× faster |
| distance-wasm | Rust, WebAssembly | could not | could not | could not | could not |

**Other lists, within 1 edit**

| Package | Written in | English words (20,377) | French words (14,993) | German words (17,616) | Japanese names in Latin letters (10,000) | Cities of the world (4,788) | A large English dictionary (527,291) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.326** | **0.233** | **0.212** | **0.318** | **0.198** | **0.800** |
| symspell-ts | TypeScript | 1.63 · 5.0× faster | 1.50 · 6.4× faster | 1.67 · 7.8× faster | 1.90 · 5.9× faster | 1.28 · 6.5× faster | 4.47 · 5.5× faster |
| node-symspell | JavaScript | 1.54 · 4.7× faster | 1.53 · 6.5× faster | 1.56 · 7.3× faster | 1.96 · 6.1× faster | 1.44 · 7.2× faster | 4.46 · 5.5× faster |
| mnemonist (Pass-Join) | JavaScript | 2.52 · 7.7× faster | 2.42 · 10× faster | 2.41 · 11× faster | 1.23 · 3.8× faster | 0.971 · 4.9× faster | 7.83 · 9.7× faster |
| mnemonist (SymSpell) | JavaScript | 2.27 · 6.9× faster | 2.25 · 9.6× faster | 2.73 · 12× faster | 2.36 · 7.4× faster | 2.10 · 10× faster | 4.52 · 5.6× faster |
| RapidFuzz (all cores) | C++, Python | 2.76 · 8.4× faster | 2.11 · 9.0× faster | 2.43 · 11× faster | 2.01 · 6.3× faster | 0.632 · 3.2× faster | 71.9 · 89× faster |
| spellchecker-wasm | Rust, WebAssembly | 4.26 · 13× faster | 3.62 · 15× faster | 3.38 · 15× faster | could not | could not | 7.50 · 9.3× faster |
| liblevenshtein | CoffeeScript | 37.8 · 115× faster | 33.1 · 141× faster | 33.7 · 158× faster | 16.8 · 52× faster | 36.2 · 183× faster | 200 · 249× faster |
| RapidFuzz (many at once) | C++, Python | 35.2 · 108× faster | 28.7 · 123× faster | 33.3 · 157× faster | 29.2 · 91× faster | 8.68 · 43× faster | 947 · 1,184× faster |
| mnemonist (BK-tree) | JavaScript | 71.6 · 219× faster | 70.6 · 303× faster | 69.0 · 325× faster | 27.5 · 86× faster | 26.3 · 133× faster | 1,346 · 1,683× faster |
| RapidFuzz (one at a time) | C++, Python | 130 · 398× faster | 102 · 438× faster | 119 · 559× faster | 84.8 · 266× faster | 37.3 · 188× faster | 4,104 · 5,132× faster |
| levenjs | JavaScript | 297 · 910× faster | 245 · 1,053× faster | 276 · 1,298× faster | 184 · 578× faster | 60.9 · 308× faster | 6,243 · 7,807× faster |
| fastest-levenshtein | TypeScript | 262 · 803× faster | 223 · 955× faster | 253 · 1,191× faster | 248 · 779× faster | 63.1 · 319× faster | 7,090 · 8,866× faster |
| rapidfuzz-js | TypeScript | 395 · 1,211× faster | 306 · 1,315× faster | 345 · 1,627× faster | 145 · 456× faster | 59.4 · 300× faster | 5,564 · 6,957× faster |
| distance-wasm | Rust, WebAssembly | 439 · 1,347× faster | 365 · 1,568× faster | could not | 254 · 799× faster | could not | could not |
| ukkonen | JavaScript | 532 · 1,631× faster | 440 · 1,890× faster | 481 · 2,265× faster | 240 · 754× faster | 87.7 · 444× faster | 8,234 · 10,296× faster |
| leven | JavaScript | 452 · 1,386× faster | 391 · 1,678× faster | 437 · 2,060× faster | 322 · 1,012× faster | 93.1 · 471× faster | 9,659 · 12,079× faster |
| js-levenshtein | JavaScript | 476 · 1,459× faster | 400 · 1,715× faster | 453 · 2,136× faster | 620 · 1,948× faster | 113 · 573× faster | 15,442 · 19,310× faster |
| rapid-fuzzy | Rust, native | 880 · 2,699× faster | 682 · 2,929× faster | 805 · 3,793× faster | 415 · 1,305× faster | 189 · 956× faster | 17,627 · 22,043× faster |
| string-metrics-wasm | Rust, WebAssembly | 914 · 2,803× faster | 769 · 3,299× faster | 954 · 4,495× faster | 381 · 1,199× faster | 177 · 896× faster | 15,780 · 19,733× faster |
| talisman | JavaScript | 654 · 2,007× faster | 529 · 2,269× faster | 586 · 2,760× faster | 1,020 · 3,208× faster | 157 · 795× faster | 22,666 · 28,344× faster |
| didyoumean2 | TypeScript | 593 · 1,820× faster | 494 · 2,119× faster | 560 · 2,637× faster | 813 · 2,557× faster | 264 · 1,338× faster | 31,490 · 39,379× faster |

**Japanese lists, within 1 edit**

| Package | Written in | Japanese words in kana (23,101) | Japanese words as written (29,518) | Japanese names in kanji (10,000) | Cities of the world in Japanese (4,341) |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.279** | **0.264** | **0.194** | **0.191** |
| symspell-ts | TypeScript | 2.16 · 7.7× faster | 2.45 · 9.2× faster | 1.23 · 6.3× faster | 1.41 · 7.3× faster |
| RapidFuzz (all cores) | C++, Python | 2.98 · 10× faster | 3.70 · 14× faster | 1.62 · 8.3× faster | 0.581 · 3.0× faster |
| node-symspell | JavaScript | 2.17 · 7.7× faster | 2.80 · 10× faster | 1.48 · 7.6× faster | 1.60 · 8.3× faster |
| mnemonist (Pass-Join) | JavaScript | 2.67 · 9.5× faster | 7.10 · 26× faster | 1.30 · 6.6× faster | 1.04 · 5.4× faster |
| mnemonist (SymSpell) | JavaScript | 3.63 · 13× faster | 6.02 · 22× faster | 1.29 · 6.6× faster | 1.82 · 9.5× faster |
| spellchecker-wasm | Rust, WebAssembly | 4.31 · 15× faster | 8.00\* · 30× faster | 1.65 · 8.5× faster | could not |
| RapidFuzz (many at once) | C++, Python | 39.1 · 140× faster | 53.9 · 204× faster | 22.7 · 117× faster | 8.10 · 42× faster |
| mnemonist (BK-tree) | JavaScript | 73.9 · 264× faster | 191 · 722× faster | 60.9 · 313× faster | 27.7 · 144× faster |
| RapidFuzz (one at a time) | C++, Python | 225 · 806× faster | 247 · 935× faster | 89.5 · 460× faster | 38.7 · 202× faster |
| fastest-levenshtein | TypeScript | 234 · 838× faster | 239 · 903× faster | 122 · 630× faster | 43.1 · 225× faster |
| levenjs | JavaScript | 279 · 997× faster | 323 · 1,224× faster | 147 · 756× faster | 48.4 · 253× faster |
| js-levenshtein | JavaScript | 364 · 1,305× faster | 373 · 1,412× faster | 195 · 1,002× faster | 66.3 · 346× faster |
| leven | JavaScript | 412 · 1,474× faster | 455 · 1,723× faster | 241 · 1,242× faster | 70.8 · 370× faster |
| talisman | JavaScript | 436 · 1,561× faster | 405 · 1,533× faster | 250 · 1,287× faster | 83.2 · 435× faster |
| rapidfuzz-js | TypeScript | 444 · 1,591× faster | 625 · 2,367× faster | 288 · 1,480× faster | 70.5 · 369× faster |
| ukkonen | JavaScript | 518 · 1,856× faster | 664 · 2,515× faster | 330 · 1,698× faster | 84.4 · 441× faster |
| liblevenshtein | CoffeeScript | 230 · 823× faster | 1,340 · 5,072× faster | 256 · 1,319× faster | 159 · 830× faster |
| didyoumean2 | TypeScript | 669 · 2,395× faster | 642 · 2,429× faster | 219 · 1,126× faster | 153 · 800× faster |
| rapid-fuzzy | Rust, native | 1,138 · 4,075× faster | 1,229 · 4,654× faster | 547 · 2,814× faster | 193 · 1,008× faster |
| string-metrics-wasm | Rust, WebAssembly | 1,717 · 6,151× faster | 2,000 · 7,574× faster | 1,053 · 5,419× faster | 258 · 1,348× faster |
| distance-wasm | Rust, WebAssembly | could not | could not | could not | could not |

\* Some results were different, so it is not counted as the fastest: spellchecker-wasm in 3 of 20.

Could not do some of it: distance-wasm: "unreachable"; spellchecker-wasm: "its list is split at spaces, so it cannot hold these names"; mnemonist (SymSpell): "Too many properties to enumerate".

Words: English words: SCOWL (its own licence), from `@johnmorrisdotca/kotoba` 1.15.1; French words: Lexique 3.83 (CC BY-SA 4.0), from `@johnmorrisdotca/kotoba` 1.15.1; German words: german-pos-dict (CC BY-SA 4.0), from `@johnmorrisdotca/kotoba` 1.15.1; Japanese names in Latin letters: Wikidata (CC0 1.0), from `@johnmorrisdotca/nanori` 0.4.0; Cities of the world: Wikidata (CC0 1.0), from `@johnmorrisdotca/kuni` 1.23.0; A large English dictionary: SCOWL 2020.12.07 (its own licence); Japanese words in kana: JMdict (CC BY-SA 4.0), from `@johnmorrisdotca/jisho` 2.13.0; Japanese words as written: JMdict (CC BY-SA 4.0), from `@johnmorrisdotca/jisho` 2.13.0; Japanese names in kanji: Wikidata (CC0 1.0), from `@johnmorrisdotca/nanori` 0.4.0; Cities of the world in Japanese: Wikidata (CC0 1.0), from `@johnmorrisdotca/kuni` 1.23.0.

<!-- /bench:real-lists -->

![Graph: the time to find the closest word in ten lists of real words and names, one row for each list and one mark for each package.](../images/real-lists.svg)

The other packages compare every word, or use an index that needs more steps for each lookup. [How it works](how-it-works.md) explains which words this package skips.

### Where the words come from

| List | From | Its source and licence |
|---|---|---|
| English words | [Kotoba](https://github.com/johnmorrisdotca/kotoba) | SCOWL, under its own licence |
| French words | Kotoba | Lexique 3.83, CC BY-SA 4.0 |
| German words | Kotoba | german-pos-dict, CC BY-SA 4.0 |
| Japanese names, in Latin letters and in kanji | [Nanori](https://github.com/johnmorrisdotca/nanori) | Wikidata, CC0 1.0 |
| Cities of the world, in English and Japanese | [Kuni](https://github.com/johnmorrisdotca/kuni) | Wikidata, CC0 1.0 |
| Japanese words, in kana and as written | [Jisho](https://github.com/johnmorrisdotca/jisho) | JMdict, CC BY-SA 4.0 |
| A large English dictionary | [this repository](https://github.com/johnmorrisdotca/ludishtein/tree/main/compare/scowl) | SCOWL, under its own licence, in the same folder |

Kotoba, Nanori, Kuni and Jisho are sister packages of this one, and the benchmarks read them from npm. The large dictionary is in this repository, so that it is the same on every computer. None of the lists are in the package you install.

## By the size of the list

This benchmark needs lists of exactly 100, 1,000, 10,000 and 100,000 words, so the words are made up. They are built from syllables, so that they share beginnings and endings as real words do.

![Graph: the time to find the closest word, for lists from a short menu to a large dictionary, one line for each package.](../images/growth.svg)

<!-- bench:list -->

Microseconds for each lookup. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

**Within 1 edit**

| Package | Written in | 100 words | 1,000 words | 10,000 words | 100,000 words |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.137** | **0.241** | **0.212** | **0.341** |
| RapidFuzz (all cores) | C++, Python | 0.058 · 2.4× slower | 0.161 · 1.5× slower | 1.31 · 6.1× faster | 13.4 · 39× faster |
| mnemonist (Pass-Join) | JavaScript | 0.574 · 4.1× faster | 0.680 · 2.8× faster | 1.07 · 5.0× faster | 3.42 · 10× faster |
| symspell-ts | TypeScript | 0.908 · 6.6× faster | 0.938 · 3.8× faster | 1.51 · 7.1× faster | 2.63 · 7.6× faster |
| node-symspell | JavaScript | 1.12 · 8.2× faster | 0.908 · 3.7× faster | 1.36 · 6.4× faster | 2.53 · 7.4× faster |
| mnemonist (SymSpell) | JavaScript | 1.03 · 7.5× faster | 1.39 · 5.7× faster | 2.11 · 9.9× faster | 3.18 · 9.3× faster |
| spellchecker-wasm | Rust, WebAssembly | 1.59 · 11× faster | 1.84 · 7.6× faster | 2.35 · 11× faster | 4.56 · 13× faster |
| RapidFuzz (many at once) | C++, Python | 0.197 · 1.4× faster | 1.91 · 7.9× faster | 18.2 · 85× faster | 200 · 584× faster |
| liblevenshtein | CoffeeScript | 4.18 · 30× faster | 8.22 · 34× faster | 15.9 · 75× faster | 22.9 · 67× faster |
| mnemonist (BK-tree) | JavaScript | 1.03 · 7.5× faster | 6.60 · 27× faster | 35.0 · 165× faster | 187 · 546× faster |
| RapidFuzz (one at a time) | C++, Python | 1.74 · 12× faster | 7.97 · 33× faster | 84.4 · 397× faster | 850 · 2,491× faster |
| rapidfuzz-js | TypeScript | 1.12 · 8.2× faster | 11.7 · 48× faster | 123 · 580× faster | 1,250 · 3,662× faster |
| levenjs | JavaScript | 0.989 · 7.2× faster | 12.7 · 52× faster | 137 · 647× faster | 1,524 · 4,466× faster |
| fastest-levenshtein | TypeScript | 1.06 · 7.7× faster | 13.0 · 54× faster | 141 · 662× faster | 1,581 · 4,632× faster |
| distance-wasm | Rust, WebAssembly | 1.32 · 9.6× faster | 14.7 · 61× faster | 160 · 754× faster | 1,807 · 5,295× faster |
| ukkonen | JavaScript | 1.52 · 11× faster | 17.7 · 73× faster | 187 · 879× faster | 2,031 · 5,951× faster |
| leven | JavaScript | 1.65 · 12× faster | 19.4 · 80× faster | 203 · 955× faster | 2,347 · 6,878× faster |
| js-levenshtein | JavaScript | 2.00 · 14× faster | 24.8 · 102× faster | 266 · 1,255× faster | 3,165 · 9,275× faster |
| string-metrics-wasm | Rust, WebAssembly | 2.60 · 18× faster | 28.8 · 119× faster | 318 · 1,498× faster | 3,560 · 10,433× faster |
| talisman | JavaScript | 2.51 · 18× faster | 32.2 · 133× faster | 327 · 1,541× faster | 3,887 · 11,391× faster |
| rapid-fuzzy | Rust, native | 3.11 · 22× faster | 33.4 · 138× faster | 357 · 1,683× faster | 3,985 · 11,678× faster |
| didyoumean2 | TypeScript | 4.72 · 34× faster | 50.2 · 208× faster | 531 · 2,500× faster | 5,784 · 16,949× faster |

**Within 2 edits**

| Package | Written in | 100 words | 1,000 words | 10,000 words | 100,000 words |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.199** | **0.401** | **0.520** | **1.14** |
| RapidFuzz (all cores) | C++, Python | 0.068 · 3.0× slower | 0.205 · 2.0× slower | 1.65 · 3.1× faster | 17.3 · 15× faster |
| mnemonist (Pass-Join) | JavaScript | 1.49 · 7.5× faster | 2.57 · 6.4× faster | 10.3 · 19× faster | 67.6 · 59× faster |
| symspell-ts | TypeScript | 3.28 · 16× faster | 4.38 · 10× faster | 8.00 · 15× faster | 26.5 · 23× faster |
| node-symspell | JavaScript | 3.23 · 16× faster | 4.36 · 10× faster | 8.43 · 16× faster | 26.5 · 23× faster |
| RapidFuzz (many at once) | C++, Python | 0.276 · 1.3× faster | 2.25 · 5.6× faster | 22.6 · 43× faster | 241 · 212× faster |
| mnemonist (SymSpell) | JavaScript | 6.82 · 34× faster | 9.53 · 23× faster | 19.5 · 37× faster | 52.4 · 46× faster |
| spellchecker-wasm | Rust, WebAssembly | 5.54 · 27× faster | 9.78 · 24× faster | 26.9 · 51× faster | 108 · 95× faster |
| RapidFuzz (one at a time) | C++, Python | 2.02 · 10× faster | 12.1 · 30× faster | 128 · 246× faster | 1,302 · 1,146× faster |
| fastest-levenshtein | TypeScript | 1.54 · 7.7× faster | 17.5 · 43× faster | 177 · 340× faster | 2,068 · 1,820× faster |
| levenjs | JavaScript | 1.49 · 7.5× faster | 18.4 · 45× faster | 187 · 360× faster | 2,084 · 1,834× faster |
| rapidfuzz-js | TypeScript | 1.85 · 9.3× faster | 18.9 · 47× faster | 187 · 359× faster | 2,006 · 1,765× faster |
| distance-wasm | Rust, WebAssembly | 1.77 · 8.9× faster | 20.0 · 49× faster | 204 · 392× faster | 2,381 · 2,095× faster |
| mnemonist (BK-tree) | JavaScript | 3.19 · 16× faster | 26.3 · 65× faster | 212 · 408× faster | 1,833 · 1,613× faster |
| liblevenshtein | CoffeeScript | 15.4 · 77× faster | 51.5 · 128× faster | 157 · 301× faster | 305 · 268× faster |
| ukkonen | JavaScript | 2.40 · 12× faster | 26.9 · 67× faster | 262 · 504× faster | 3,107 · 2,735× faster |
| leven | JavaScript | 2.64 · 13× faster | 30.7 · 76× faster | 304 · 584× faster | 3,623 · 3,189× faster |
| js-levenshtein | JavaScript | 2.80 · 14× faster | 34.4 · 85× faster | 345 · 663× faster | 4,123 · 3,629× faster |
| string-metrics-wasm | Rust, WebAssembly | 3.63 · 18× faster | 38.6 · 96× faster | 404 · 777× faster | 4,841 · 4,261× faster |
| talisman | JavaScript | 3.51 · 17× faster | 44.2 · 110× faster | 416 · 799× faster | 4,995 · 4,396× faster |
| rapid-fuzzy | Rust, native | 4.24 · 21× faster | 44.1 · 110× faster | 450 · 865× faster | 5,404 · 4,756× faster |
| didyoumean2 | TypeScript | 5.00 · 25× faster | 56.6 · 141× faster | 561 · 1,079× faster | 6,070 · 5,343× faster |

**No limit**

| Package | Written in | 100 words | 1,000 words | 10,000 words | 100,000 words |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.171** | **0.395** | **0.506** | **1.16** |
| RapidFuzz (all cores) | C++, Python | 0.092 · 1.9× slower | 0.299 · 1.4× slower | 2.03 · 4.0× faster | 20.8 · 17× faster |
| RapidFuzz (many at once) | C++, Python | 0.446 · 2.6× faster | 3.09 · 7.8× faster | 27.9 · 55× faster | 287 · 247× faster |
| RapidFuzz (one at a time) | C++, Python | 2.38 · 13× faster | 14.4 · 36× faster | 146 · 287× faster | 1,572 · 1,356× faster |
| fastest-levenshtein | TypeScript | 2.27 · 13× faster | 22.6 · 57× faster | 217 · 428× faster | 2,390 · 2,062× faster |
| distance-wasm | Rust, WebAssembly | 2.70 · 15× faster | 25.2 · 63× faster | 239 · 472× faster | 2,631 · 2,269× faster |
| levenjs | JavaScript | 2.70 · 15× faster | 26.5 · 67× faster | 238 · 469× faster | 2,534 · 2,185× faster |
| rapidfuzz-js | TypeScript | 4.22 · 24× faster | 36.7 · 92× faster | 317 · 625× faster | 2,990 · 2,579× faster |
| js-levenshtein | JavaScript | 4.36 · 25× faster | 46.3 · 117× faster | 426 · 840× faster | 4,907 · 4,233× faster |
| ukkonen | JavaScript | 6.40 · 37× faster | 51.8 · 131× faster | 411 · 812× faster | 3,884 · 3,351× faster |
| string-metrics-wasm | Rust, WebAssembly | 5.56 · 32× faster | 52.1 · 132× faster | 472 · 932× faster | 5,307 · 4,579× faster |
| leven | JavaScript | 6.61 · 38× faster | 60.0 · 151× faster | 462 · 911× faster | 4,683 · 4,040× faster |
| didyoumean2 | TypeScript | 5.07 · 29× faster | 57.0 · 144× faster | 553 · 1,091× faster | 6,042 · 5,213× faster |
| talisman | JavaScript | 5.69 · 33× faster | 59.6 · 150× faster | 485 · 956× faster | 6,094 · 5,257× faster |
| rapid-fuzzy | Rust, native | 6.75 · 39× faster | 59.6 · 151× faster | 532 · 1,050× faster | 6,007 · 5,182× faster |

<!-- /bench:list -->

Each query has one or two typos and is within 2 edits of a word in the list, with a swap counted as two edits. So every lookup, with a higher limit or none, finds its word in the index for 2 edits.

## Harder cases

An index saves less when many words share their pieces. So here is a list of order numbers, all of one length and with the same start. The second table has queries with no close match: random strings of the letters q, x, z, j, v, k, w and y. They share few pieces with the English words and none with the order numbers, so a search within 2 edits ends almost at once. That is why the factors in those columns are so large. The columns without a limit show the slow case: far more words are compared, and with the order numbers nearly all of them.

<!-- bench:unlucky -->

Microseconds for each lookup. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

**With a close match**

| Package | Written in | 10,000 English words, Within 2 edits | 10,000 English words, No limit | 10,000 order numbers, Within 2 edits | 10,000 order numbers, No limit |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.608** | **0.395** | **5.21** | **5.61** |
| RapidFuzz (all cores) | C++, Python | 1.74 · 2.8× faster | 1.87 · 4.7× faster | 6.28 · 1.2× faster | 6.57 · 1.1× faster |
| RapidFuzz (many at once) | C++, Python | 21.2 · 34× faster | 23.5 · 59× faster | 86.7 · 16× faster | 90.9 · 16× faster |
| mnemonist (SymSpell) | JavaScript | 30.4 · 50× faster | – | 124 · 23× faster | – |
| mnemonist (Pass-Join) | JavaScript | 22.4 · 36× faster | – | 846 · 162× faster | – |
| RapidFuzz (one at a time) | C++, Python | 91.3 · 150× faster | 107 · 271× faster | 133 · 25× faster | 204 · 36× faster |
| symspell-ts | TypeScript | 11.1 · 18× faster | – | 2,516 · 483× faster | – |
| node-symspell | JavaScript | 11.0 · 18× faster | – | 2,736 · 525× faster | – |
| liblevenshtein | CoffeeScript | 294 · 483× faster | – | 121 · 23× faster | – |
| mnemonist (BK-tree) | JavaScript | 236 · 387× faster | – | 200 · 38× faster | – |
| levenjs | JavaScript | 165 · 272× faster | 182 · 461× faster | 363 · 69× faster | 437 · 77× faster |
| fastest-levenshtein | TypeScript | 163 · 268× faster | 160 · 406× faster | 459 · 88× faster | 507 · 90× faster |
| rapidfuzz-js | TypeScript | 250 · 411× faster | 287 · 726× faster | 462 · 88× faster | 609 · 108× faster |
| distance-wasm | Rust, WebAssembly | 243 · 399× faster | 270 · 683× faster | 593 · 113× faster | 648 · 115× faster |
| didyoumean2 | TypeScript | 294 · 483× faster | 283 · 715× faster | 655 · 125× faster | 726 · 129× faster |
| ukkonen | JavaScript | 361 · 593× faster | 397 · 1,005× faster | 584 · 112× faster | 692 · 123× faster |
| js-levenshtein | JavaScript | 283 · 464× faster | 297 · 752× faster | 842 · 161× faster | 975 · 173× faster |
| leven | JavaScript | 296 · 486× faster | 324 · 821× faster | 1,362 · 261× faster | 1,319 · 235× faster |
| rapid-fuzzy | Rust, native | 569 · 935× faster | 475 · 1,203× faster | 854 · 164× faster | 755 · 134× faster |
| talisman | JavaScript | 366 · 601× faster | 391 · 990× faster | 1,358 · 260× faster | 1,363 · 242× faster |
| string-metrics-wasm | Rust, WebAssembly | 542 · 890× faster | 575 · 1,456× faster | 913 · 175× faster | 949 · 169× faster |
| spellchecker-wasm | Rust, WebAssembly | 55.0 · 90× faster | – | 16,630 · 3,195× faster | – |

**No close match**

| Package | Written in | 10,000 English words, Within 2 edits | 10,000 English words, No limit | 10,000 order numbers, Within 2 edits | 10,000 order numbers, No limit |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.404** | **4.94** | **0.054** | **324** |
| RapidFuzz (all cores) | C++, Python | 1.64 · 4.0× faster | 1.88 · 2.7× slower | 4.89 · 90× faster | 7.11 · 46× slower |
| mnemonist (Pass-Join) | JavaScript | 2.43 · 6.0× faster | – | 0.502 · 9.3× faster | – |
| RapidFuzz (many at once) | C++, Python | 20.7 · 51× faster | 24.1 · 4.8× faster | 67.6 · 1,254× faster | 88.2 · 3.7× slower |
| node-symspell | JavaScript | 2.29 · 5.6× faster | – | 2.88 · 53× faster | – |
| symspell-ts | TypeScript | 2.52 · 6.2× faster | – | 3.43 · 63× faster | – |
| spellchecker-wasm | Rust, WebAssembly | 3.00 · 7.4× faster | – | 3.61 · 66× faster | – |
| mnemonist (BK-tree) | JavaScript | 130 · 320× faster | – | 0.105 · 1.9× faster | – |
| liblevenshtein | CoffeeScript | 157 · 387× faster | – | 0.286 · 5.3× faster | – |
| mnemonist (SymSpell) | JavaScript | 2.47 · 6.1× faster | – | 28.2 · 523× faster | – |
| RapidFuzz (one at a time) | C++, Python | 108 · 266× faster | 129 · 26× faster | 115 · 2,138× faster | 356 · about the same |
| fastest-levenshtein | TypeScript | 187 · 463× faster | 187 · 37× faster | 546 · 10,134× faster | 523 · 1.6× faster |
| levenjs | JavaScript | 230 · 567× faster | 253 · 51× faster | 415 · 7,703× faster | 617 · 1.9× faster |
| didyoumean2 | TypeScript | 224 · 553× faster | 228 · 46× faster | 561 · 10,406× faster | 588 · 1.8× faster |
| rapidfuzz-js | TypeScript | 485 · 1,198× faster | 330 · 66× faster | 559 · 10,364× faster | 500 · 1.5× faster |
| distance-wasm | Rust, WebAssembly | 409 · 1,010× faster | 408 · 82× faster | 827 · 15,348× faster | 825 · 2.5× faster |
| rapid-fuzzy | Rust, native | 584 · 1,444× faster | 483 · 97× faster | 825 · 15,317× faster | 753 · 2.3× faster |
| js-levenshtein | JavaScript | 406 · 1,003× faster | 405 · 81× faster | 1,832 · 33,990× faster | 1,829 · 5.6× faster |
| leven | JavaScript | 521 · 1,287× faster | 618 · 124× faster | 1,249 · 23,185× faster | 3,185 · 9.8× faster |
| string-metrics-wasm | Rust, WebAssembly | 884 · 2,186× faster | 878 · 177× faster | 1,367 · 25,369× faster | 1,367 · 4.2× faster |
| ukkonen | JavaScript | 664 · 1,640× faster | 898 · 181× faster | 887 · 16,457× faster | 5,344 · 16× faster |
| talisman | JavaScript | 565 · 1,398× faster | 562 · 113× faster | 3,403 · 63,140× faster | 3,419 · 10× faster |

**Three edits from the nearest word**

| Package | Written in | 10,000 English words, Within 2 edits | 10,000 English words, Within 3 edits | 10,000 English words, No limit | 10,000 order numbers, Within 2 edits | 10,000 order numbers, Within 3 edits | 10,000 order numbers, No limit |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.774** | **2.61** | **2.53** | **0.223** | **5.21** | **5.28** |
| RapidFuzz (all cores) | C++, Python | 1.54 · 1.9× faster | 1.79 · 1.5× slower | 2.96 · 1.1× faster | 4.98 · 22× faster | 5.03 · about the same | 5.23 · about the same |
| mnemonist (BK-tree) | JavaScript | 102 · 132× faster | 260 · 99× faster | – | 0.230 · about the same | 15.3 · 2.9× faster | – |
| RapidFuzz (many at once) | C++, Python | 17.0 · 21× faster | 19.8 · 7.5× faster | 24.6 · 9.7× faster | 67.3 · 301× faster | 67.5 · 12× faster | 69.2 · 13× faster |
| liblevenshtein | CoffeeScript | 265 · 342× faster | 1,172 · 448× faster | – | 0.813 · 3.6× faster | 3.06 · 1.8× slower | – |
| mnemonist (SymSpell) | JavaScript | 5.62 · 7.2× faster | 72.5 · 27× faster | – | 31.7 · 141× faster | 248 · 47× faster | – |
| mnemonist (Pass-Join) | JavaScript | 6.80 · 8.7× faster | 82.0 · 31× faster | – | 103 · 458× faster | 220 · 42× faster | – |
| symspell-ts | TypeScript | 3.22 · 4.1× faster | 19.9 · 7.6× faster | – | 195 · 872× faster | 1,804 · 345× faster | – |
| node-symspell | JavaScript | 3.19 · 4.1× faster | 21.0 · 8.0× faster | – | 217 · 969× faster | 2,045 · 392× faster | – |
| RapidFuzz (one at a time) | C++, Python | 91.7 · 118× faster | 168 · 64× faster | 162 · 63× faster | 150 · 670× faster | 337 · 64× faster | 343 · 64× faster |
| fastest-levenshtein | TypeScript | 204 · 263× faster | 242 · 92× faster | 261 · 103× faster | 602 · 2,694× faster | 614 · 117× faster | 605 · 114× faster |
| levenjs | JavaScript | 235 · 303× faster | 293 · 112× faster | 310 · 122× faster | 563 · 2,520× faster | 594 · 113× faster | 607 · 114× faster |
| spellchecker-wasm | Rust, WebAssembly | 6.03 · 7.7× faster | 110 · 42× faster | – | 982 · 4,393× faster | 16,131 · 3,093× faster | – |
| didyoumean2 | TypeScript | 321 · 414× faster | 337 · 128× faster | 327 · 129× faster | 685 · 3,067× faster | 682 · 130× faster | 680 · 128× faster |
| distance-wasm | Rust, WebAssembly | 317 · 409× faster | 391 · 149× faster | 412 · 162× faster | 885 · 3,960× faster | 874 · 167× faster | 872 · 165× faster |
| rapidfuzz-js | TypeScript | 368 · 475× faster | 474 · 181× faster | 550 · 217× faster | 782 · 3,497× faster | 1,090 · 209× faster | 1,048 · 198× faster |
| rapid-fuzzy | Rust, native | 511 · 660× faster | 706 · 270× faster | 471 · 186× faster | 887 · 3,971× faster | 1,406 · 269× faster | 756 · 143× faster |
| ukkonen | JavaScript | 523 · 676× faster | 725 · 277× faster | 816 · 322× faster | 949 · 4,247× faster | 1,071 · 205× faster | 1,124 · 212× faster |
| js-levenshtein | JavaScript | 406 · 524× faster | 464 · 177× faster | 487 · 192× faster | 1,809 · 8,095× faster | 1,839 · 352× faster | 1,825 · 345× faster |
| string-metrics-wasm | Rust, WebAssembly | 742 · 959× faster | 928 · 355× faster | 935 · 369× faster | 1,343 · 6,011× faster | 1,342 · 257× faster | 1,388 · 262× faster |
| leven | JavaScript | 454 · 586× faster | 590 · 225× faster | 615 · 242× faster | 2,723 · 12,188× faster | 2,859 · 548× faster | 2,966 · 561× faster |
| talisman | JavaScript | 542 · 700× faster | 658 · 251× faster | 675 · 266× faster | 3,301 · 14,772× faster | 3,443 · 660× faster | 3,424 · 648× faster |

The English words are taken at even steps from the list named above. The order numbers are made up: they have a common prefix and the same length.

<!-- /bench:unlucky -->

![Graph: the time of a lookup in a list of words and in a list of order numbers, for a query with a close match and for one without, one mark for each package.](../images/unlucky.svg)

## Japanese lists

<!-- bench:japanese -->

Microseconds for each lookup. Lower is better.

| Task | ludishtein | Fastest of the others | RapidFuzz at its best | ludishtein is |
| --- | ---: | ---: | ---: | ---: |
| Japanese words in kana (23,101), within 1 edit | **0.279** | symspell-ts 2.16 | RapidFuzz (all cores) 2.98 · 10× faster | **7.7× faster** |
| Japanese words in kana (23,101), within 2 edits | **0.744** | RapidFuzz (all cores) 3.60 | RapidFuzz (all cores) 3.60 · 4.8× faster | **4.8× faster** |
| Japanese words as written (29,518), within 1 edit | **0.264** | symspell-ts 2.45 | RapidFuzz (all cores) 3.70 · 14× faster | **9.2× faster** |
| Japanese words as written (29,518), within 2 edits | **0.510** | RapidFuzz (all cores) 4.44 | RapidFuzz (all cores) 4.44 · 8.7× faster | **8.7× faster** |
| Japanese names in kanji (10,000), within 1 edit | **0.194** | symspell-ts 1.23 | RapidFuzz (all cores) 1.62 · 8.3× faster | **6.3× faster** |
| Japanese names in kanji (10,000), within 2 edits | **0.492** | RapidFuzz (all cores) 1.90 | RapidFuzz (all cores) 1.90 · 3.8× faster | **3.8× faster** |
| Cities of the world in Japanese (4,341), within 1 edit | **0.191** | RapidFuzz (all cores) 0.581 | RapidFuzz (all cores) 0.581 · 3.0× faster | **3.0× faster** |
| Cities of the world in Japanese (4,341), within 2 edits | **0.440** | RapidFuzz (all cores) 0.692 | RapidFuzz (all cores) 0.692 · 1.5× faster | **1.5× faster** |

\* Some results were different, so it is not counted as the fastest: spellchecker-wasm in 3 of 8.

Could not do some of it: distance-wasm: "unreachable"; spellchecker-wasm: "its list is split at spaces, so it cannot hold these names".

Words: Japanese words in kana: JMdict (CC BY-SA 4.0), from `@johnmorrisdotca/jisho` 2.13.0; Japanese words as written: JMdict (CC BY-SA 4.0), from `@johnmorrisdotca/jisho` 2.13.0; Japanese names in kanji: Wikidata (CC0 1.0), from `@johnmorrisdotca/nanori` 0.4.0; Cities of the world in Japanese: Wikidata (CC0 1.0), from `@johnmorrisdotca/kuni` 1.23.0.

<!-- /bench:japanese -->

![Graph: the time to find the closest word in lists of Japanese words, names and cities, one mark for each package.](../images/japanese.svg)

[Japanese words](japanese-words.md) recommends limits for them.

## Near-duplicates

Every pair of names within two edits of each other, in one list.

<!-- bench:duplicates -->

Milliseconds for the whole list. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | 1,000 Japanese names, every pair within 2 edits | 10,000 Japanese names, every pair within 2 edits | 100,000 made-up names, every pair within 2 edits |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.259** | **7.15** | **70.2** |
| RapidFuzz (all cores) | C++, Python | 0.230 · 1.2× slower | 10.8 · 1.5× faster | 1,001 · 14× faster |
| mnemonist (Pass-Join) | JavaScript | 2.68 · 10× faster | 103 · 14× faster | 1,342 · 19× faster |
| RapidFuzz (many at once) | C++, Python | 1.53 · 5.9× faster | 138 · 19× faster | 12,986 · 184× faster |
| node-symspell | JavaScript | 8.79 · 33× faster | 155 · 21× faster | 3,016 · 42× faster |
| symspell-ts | TypeScript | 9.90 · 38× faster | 161 · 22× faster | 3,140 · 44× faster |
| mnemonist (SymSpell) | JavaScript | 37.4 · 144× faster | 565 · 79× faster | could not |
| rapidfuzz-js | TypeScript | 18.9 · 73× faster | 1,915 · 267× faster | – |
| levenjs | JavaScript | 19.2 · 74× faster | 1,957 · 273× faster | – |
| distance-wasm | Rust, WebAssembly | 21.2 · 81× faster | 2,146 · 300× faster | – |
| mnemonist (BK-tree) | JavaScript | 26.2 · 101× faster | 1,813 · 253× faster | – |
| fastest-levenshtein | TypeScript | 23.5 · 90× faster | 2,312 · 323× faster | – |
| ukkonen | JavaScript | 28.5 · 109× faster | 2,807 · 392× faster | – |
| liblevenshtein | CoffeeScript | 52.2 · 201× faster | 1,560 · 218× faster | – |
| string-metrics-wasm | Rust, WebAssembly | 34.4 · 132× faster | 3,436 · 480× faster | – |
| rapid-fuzzy | Rust, native | 38.8 · 149× faster | 3,904 · 546× faster | – |
| leven | JavaScript | 42.6 · 164× faster | 4,032 · 564× faster | – |
| js-levenshtein | JavaScript | 64.6 · 249× faster | 6,206 · 868× faster | – |
| talisman | JavaScript | 88.3 · 341× faster | 8,340 · 1,167× faster | – |

Could not do some of it: mnemonist (SymSpell): "Too many properties to enumerate".

Left out of the longer lists, because each would take more than half a minute, by its time for shorter ones: fastest-levenshtein, js-levenshtein, leven, levenjs, ukkonen, talisman, rapidfuzz-js, rapid-fuzzy, string-metrics-wasm, distance-wasm, mnemonist (BK-tree), liblevenshtein.

<!-- /bench:duplicates -->

![Graph: the time to find every near-duplicate in lists of names, one row for each list and one mark for each package.](../images/duplicates.svg)

RapidFuzz can use every core for this. This package does this job on one core in JavaScript.

## Two short strings

One call, two words. Up to 32 characters, this package uses the method of [Myers](references.md#making-it-fast), which computes 32 cells at once. [fastest-levenshtein](https://github.com/ka-weihe/fastest-levenshtein) is [known for the same method](https://github.com/DemoMacro/nlptools). A difference here matters only if you compare millions of pairs.

<!-- bench:short -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

**Unrelated strings**

| Package | Written in | 4 characters | 8 characters | 16 characters | 31 characters |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **15.2** | **28.8** | **50.3** | **101** |
| fastest-levenshtein | TypeScript | 16.0 · about the same | 37.6 · 1.3× faster | 76.8 · 1.5× faster | 135 · 1.3× faster |
| levenjs | JavaScript | 21.0 · 1.3× faster | 41.5 · 1.4× faster | 83.9 · 1.6× faster | 166 · 1.6× faster |
| distance-wasm | Rust, WebAssembly | 36.7 · 2.4× faster | 53.1 · 1.8× faster | 87.8 · 1.7× faster | 147 · 1.4× faster |
| RapidFuzz (many at once) | C++, Python | 51.9 · 3.4× faster | 64.2 · 2.2× faster | 89.0 · 1.7× faster | 131 · 1.3× faster |
| rapidfuzz-js | TypeScript | 42.4 · 2.7× faster | 67.3 · 2.3× faster | 110 · 2.1× faster | 218 · 2.1× faster |
| RapidFuzz (one at a time) | C++, Python | 74.9 · 4.9× faster | 86.4 · 3.0× faster | 111 · 2.2× faster | 155 · 1.5× faster |
| js-levenshtein | JavaScript | 27.2 · 1.7× faster | 61.8 · 2.1× faster | 198 · 3.9× faster | 871 · 8.6× faster |
| string-metrics-wasm | Rust, WebAssembly | 68.3 · 4.4× faster | 144 · 5.0× faster | 139 · 2.7× faster | 221 · 2.1× faster |
| rapid-fuzzy | Rust, native | 92.1 · 6.0× faster | 170 · 5.9× faster | 148 · 2.9× faster | 230 · 2.2× faster |
| talisman | JavaScript | 28.3 · 1.8× faster | 100 · 3.4× faster | 328 · 6.5× faster | 1,515 · 15× faster |
| leven | JavaScript | 63.2 · 4.1× faster | 128 · 4.4× faster | 470 · 9.3× faster | 2,001 · 19× faster |
| ukkonen | JavaScript | 97.9 · 6.4× faster | 210 · 7.2× faster | 585 · 11× faster | 1,911 · 18× faster |

**A few typos**

| Package | Written in | 4 characters | 8 characters | 16 characters | 31 characters |
| --- | --- | ---: | ---: | ---: | ---: |
| js-levenshtein | JavaScript | 10.1 · about the same | 16.0 · about the same | 28.5 · about the same | 52.4 · about the same |
| **ludishtein** | TypeScript, WebAssembly | **10.8** | **16.5** | **29.8** | **52.8** |
| levenjs | JavaScript | 11.6 · about the same | 17.0 · about the same | 29.2 · about the same | 55.0 · about the same |
| talisman | JavaScript | 12.5 · 1.1× faster | 18.9 · 1.1× faster | 33.6 · 1.1× faster | 56.3 · about the same |
| RapidFuzz (many at once) | C++, Python | 27.7 · 2.5× faster | 30.1 · 1.8× faster | 32.4 · about the same | 33.1 · 1.6× slower |
| leven | JavaScript | 25.0 · 2.3× faster | 34.3 · 2.0× faster | 47.9 · 1.6× faster | 68.8 · 1.3× faster |
| rapidfuzz-js | TypeScript | 32.3 · 2.9× faster | 39.3 · 2.3× faster | 49.8 · 1.6× faster | 68.4 · 1.2× faster |
| fastest-levenshtein | TypeScript | 21.3 · 1.9× faster | 34.3 · 2.0× faster | 60.3 · 2.0× faster | 120 · 2.2× faster |
| RapidFuzz (one at a time) | C++, Python | 55.5 · 5.1× faster | 59.1 · 3.5× faster | 61.6 · 2.0× faster | 64.5 · 1.2× faster |
| ukkonen | JavaScript | 50.7 · 4.6× faster | 57.9 · 3.5× faster | 70.8 · 2.3× faster | 89.4 · 1.6× faster |
| distance-wasm | Rust, WebAssembly | 42.3 · 3.9× faster | 55.7 · 3.3× faster | 92.3 · 3.0× faster | 154 · 2.9× faster |
| string-metrics-wasm | Rust, WebAssembly | 56.1 · 5.1× faster | 71.8 · 4.3× faster | 90.1 · 3.0× faster | 131 · 2.4× faster |
| rapid-fuzzy | Rust, native | 85.2 · 7.8× faster | 95.0 · 5.7× faster | 103 · 3.4× faster | 137 · 2.6× faster |

<!-- /bench:short -->

![Graph: the time for the distance between two short strings, by length, one line for each package.](../images/short.svg)

## Two long strings

<!-- bench:long -->

Microseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

**Unrelated strings**

| Package | Written in | 64 characters | 256 characters | 1,024 characters |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.262** | **2.14** | **18.9** |
| RapidFuzz (many at once) | C++, Python | 0.225 · 1.2× slower | 2.10 · about the same | 24.6 · 1.3× faster |
| RapidFuzz (one at a time) | C++, Python | 0.245 · about the same | 2.16 · about the same | 24.6 · 1.3× faster |
| rapid-fuzzy | Rust, native | 0.327 · 1.2× faster | 2.90 · 1.3× faster | 30.7 · 1.6× faster |
| string-metrics-wasm | Rust, WebAssembly | 0.410 · 1.5× faster | 3.49 · 1.6× faster | 34.1 · 1.8× faster |
| rapidfuzz-js | TypeScript | 0.651 · 2.4× faster | 4.97 · 2.3× faster | 53.5 · 2.8× faster |
| fastest-levenshtein | TypeScript | 0.644 · 2.4× faster | 11.3 · 5.2× faster | 174 · 9.2× faster |
| distance-wasm | Rust, WebAssembly | 0.706 · 2.6× faster | 11.5 · 5.3× faster | 174 · 9.2× faster |
| levenjs | JavaScript | 0.724 · 2.7× faster | 11.9 · 5.5× faster | 180 · 9.5× faster |
| js-levenshtein | JavaScript | 3.68 · 14× faster | 56.7 · 26× faster | 883 · 46× faster |
| talisman | JavaScript | 6.46 · 24× faster | 99.2 · 46× faster | 1,572 · 83× faster |
| ukkonen | JavaScript | 7.69 · 29× faster | 109 · 50× faster | 1,724 · 91× faster |
| leven | JavaScript | 7.87 · 29× faster | 121 · 56× faster | 1,896 · 100× faster |

**A few typos**

| Package | Written in | 64 characters | 256 characters | 1,024 characters |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.215** | **1.62** | **9.41** |
| RapidFuzz (many at once) | C++, Python | 0.160 · 1.4× slower | 1.85 · 1.1× faster | 23.7 · 2.5× faster |
| RapidFuzz (one at a time) | C++, Python | 0.188 · 1.2× slower | 1.89 · 1.1× faster | 23.7 · 2.5× faster |
| ukkonen | JavaScript | 0.328 · 1.5× faster | 2.38 · 1.4× faster | 23.3 · 2.4× faster |
| rapid-fuzzy | Rust, native | 0.280 · 1.2× faster | 2.55 · 1.5× faster | 29.5 · 3.1× faster |
| string-metrics-wasm | Rust, WebAssembly | 0.359 · 1.6× faster | 3.16 · 1.9× faster | 32.5 · 3.4× faster |
| rapidfuzz-js | TypeScript | 0.395 · 1.8× faster | 3.76 · 2.3× faster | 48.4 · 5.1× faster |
| levenjs | JavaScript | 0.345 · 1.6× faster | 5.76 · 3.5× faster | 95.7 · 10× faster |
| fastest-levenshtein | TypeScript | 0.570 · 2.6× faster | 6.79 · 4.1× faster | 98.5 · 10× faster |
| distance-wasm | Rust, WebAssembly | 0.651 · 3.0× faster | 7.22 · 4.4× faster | 103 · 10× faster |
| js-levenshtein | JavaScript | 1.18 · 5.4× faster | 29.6 · 18× faster | 526 · 55× faster |
| leven | JavaScript | 2.26 · 10× faster | 52.4 · 32× faster | 936 · 99× faster |
| talisman | JavaScript | 2.78 · 12× faster | 67.3 · 41× faster | 1,233 · 131× faster |

<!-- /bench:long -->

![Graph: the time for the distance between two long strings, by length, one line for each package.](../images/long.svg)

At 64 characters, RapidFuzz is faster. At 256 the two are close, and at 1,024 this package is as fast or faster. If you mostly compare strings of up to a few hundred characters, try RapidFuzz too.

## Two strings with a limit

Often it only matters whether the distance is small enough. A package that accepts a limit can stop early.

<!-- bench:limit -->

Nanoseconds for each pair. Lower is better.

| Task | ludishtein | Fastest of the others | RapidFuzz at its best | ludishtein is |
| --- | ---: | ---: | ---: | ---: |
| 8 characters, a few typos, limit 1 | **15.9** | js-levenshtein 13.2 | RapidFuzz (many at once) 16.4 · about the same | **1.3× slower** |
| 8 characters, a different string, limit 1 | **10.5** | RapidFuzz (many at once) 16.1 | RapidFuzz (many at once) 16.1 · 1.5× faster | **1.5× faster** |
| 8 characters, a few typos, limit 3 | **19.6** | js-levenshtein 14.4 | RapidFuzz (many at once) 18.3 · about the same | **1.4× slower** |
| 8 characters, a different string, limit 3 | **30.0** | RapidFuzz (many at once) 31.9 | RapidFuzz (many at once) 31.9 · about the same | **about the same** |
| 32 characters, a few typos, limit 1 | **57.3** | RapidFuzz (many at once) 17.7 | RapidFuzz (many at once) 17.7 · 3.3× slower | **3.3× slower** |
| 32 characters, a different string, limit 1 | **10.2** | RapidFuzz (many at once) 15.6 | RapidFuzz (many at once) 15.6 · 1.5× faster | **1.5× faster** |
| 32 characters, a few typos, limit 3 | **60.4** | RapidFuzz (many at once) 20.3 | RapidFuzz (many at once) 20.3 · 3.0× slower | **3.0× slower** |
| 32 characters, a different string, limit 3 | **31.2** | RapidFuzz (many at once) 31.1 | RapidFuzz (many at once) 31.1 · about the same | **about the same** |
| 32 characters, a few typos, limit 10 | **98.6** | RapidFuzz (many at once) 111 | RapidFuzz (many at once) 111 · 1.1× faster | **1.1× faster** |
| 32 characters, a different string, limit 10 | **65.1** | levenjs 109 | RapidFuzz (many at once) 135 · 2.0× faster | **1.6× faster** |
| 128 characters, a few typos, limit 1 | **103** | RapidFuzz (many at once) 20.1 | RapidFuzz (many at once) 20.1 · 5.2× slower | **5.2× slower** |
| 128 characters, a different string, limit 1 | **17.0** | RapidFuzz (many at once) 15.8 | RapidFuzz (many at once) 15.8 · about the same | **about the same** |
| 128 characters, a few typos, limit 3 | **97.6** | RapidFuzz (many at once) 22.7 | RapidFuzz (many at once) 22.7 · 4.4× slower | **4.4× slower** |
| 128 characters, a different string, limit 3 | **44.7** | RapidFuzz (many at once) 31.8 | RapidFuzz (many at once) 31.8 · 1.5× slower | **1.5× slower** |
| 128 characters, a few typos, limit 10 | **372** | RapidFuzz (many at once) 233 | RapidFuzz (many at once) 233 · 1.6× slower | **1.6× slower** |
| 128 characters, a different string, limit 10 | **76.1** | RapidFuzz (many at once) 89.1 | RapidFuzz (many at once) 89.1 · 1.1× faster | **1.1× faster** |
| 128 characters, a few typos, limit 40 | **475** | RapidFuzz (many at once) 707 | RapidFuzz (many at once) 707 · 1.4× faster | **1.4× faster** |
| 128 characters, a different string, limit 40 | **306** | RapidFuzz (many at once) 373 | RapidFuzz (many at once) 373 · 1.2× faster | **1.2× faster** |
| 1,000 characters, a few typos, limit 1 | **261** | RapidFuzz (many at once) 51.7 | RapidFuzz (many at once) 51.7 · 5.1× slower | **5.1× slower** |
| 1,000 characters, a different string, limit 1 | **19.7** | RapidFuzz (many at once) 25.1 | RapidFuzz (many at once) 25.1 · 1.2× faster | **1.2× faster** |
| 1,000 characters, a few typos, limit 3 | **262** | RapidFuzz (many at once) 53.3 | RapidFuzz (many at once) 53.3 · 5.0× slower | **5.0× slower** |
| 1,000 characters, a different string, limit 3 | **83.3** | RapidFuzz (many at once) 51.0 | RapidFuzz (many at once) 51.0 · 1.7× slower | **1.7× slower** |
| 1,000 characters, a few typos, limit 10 | **1,122** | RapidFuzz (many at once) 1,340 | RapidFuzz (many at once) 1,340 · 1.1× faster | **1.1× faster** |
| 1,000 characters, a different string, limit 10 | **144** | RapidFuzz (many at once) 104 | RapidFuzz (many at once) 104 · 1.4× slower | **1.4× slower** |
| 1,000 characters, a few typos, limit 100 | **7,972** | RapidFuzz (one at a time) 7,186 | RapidFuzz (one at a time) 7,186 · 1.2× slower | **1.2× slower** |
| 1,000 characters, a different string, limit 100 | **1,856** | RapidFuzz (many at once) 1,380 | RapidFuzz (many at once) 1,380 · 1.4× slower | **1.4× slower** |
| 10,000 characters, a few typos, limit 1 | **917** | RapidFuzz (many at once) 269 | RapidFuzz (many at once) 269 · 3.5× slower | **3.5× slower** |
| 10,000 characters, a different string, limit 1 | **21.7** | RapidFuzz (many at once) 26.8 | RapidFuzz (many at once) 26.8 · 1.2× faster | **1.2× faster** |
| 10,000 characters, a few typos, limit 10 | **2,523** | RapidFuzz (one at a time) 13,095 | RapidFuzz (one at a time) 13,095 · 5.1× faster | **5.1× faster** |
| 10,000 characters, a different string, limit 10 | **201** | RapidFuzz (many at once) 107 | RapidFuzz (many at once) 107 · 1.9× slower | **1.9× slower** |
| 10,000 characters, a few typos, limit 100 | **17,490** | ukkonen 39,106 | RapidFuzz (many at once) 69,825 · 3.9× faster | **2.2× faster** |
| 10,000 characters, a different string, limit 100 | **1,258** | RapidFuzz (one at a time) 6,242 | RapidFuzz (one at a time) 6,242 · 4.9× faster | **4.9× faster** |

<!-- /bench:limit -->

![Graph: the time to say whether two strings are within a limit, by their length and the limit, one mark for each package.](../images/limit.svg)

## Batch distances

RapidFuzz and rapid-fuzzy can compare a whole list in one call. This benchmark calls this package's `distance` in a loop. A table can also be computed in one call, with [`/parallel`](#many-at-once-on-every-core). The [C++ and Python versions](languages.md) have one, `score_table`.

<!-- bench:batches -->

Nanoseconds for each distance. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | A batch of 1,000 pairs of names | One word against 20,377 |
| --- | --- | ---: | ---: |
| RapidFuzz (all cores) | C++, Python | 72.3 · 1.7× faster | 0.115 · 193× slower |
| RapidFuzz (many at once) | C++, Python | 64.2 · 1.5× faster | 1.37 · 17× slower |
| **ludishtein** | TypeScript, WebAssembly | **41.2** | **22.2** |
| fastest-levenshtein | TypeScript | 54.1 · 1.3× faster | 24.7 · 1.1× faster |
| levenjs | JavaScript | 47.5 · 1.1× faster | 30.9 · 1.3× faster |
| distance-wasm | Rust, WebAssembly | 88.1 · 2.1× faster | 39.3 · 1.7× faster |
| rapidfuzz-js | TypeScript | 70.2 · 1.7× faster | 57.2 · 2.5× faster |
| js-levenshtein | JavaScript | 111 · 2.6× faster | 47.9 · 2.1× faster |
| talisman | JavaScript | 145 · 3.5× faster | 54.0 · 2.4× faster |
| rapid-fuzzy | Rust, native | 224 · 5.4× faster | 47.6 · 2.1× faster |
| string-metrics-wasm | Rust, WebAssembly | 121 · 2.9× faster | 93.3 · 4.1× faster |
| RapidFuzz (one at a time) | C++, Python | – | 79.9 · 3.5× faster |
| leven | JavaScript | 195 · 4.7× faster | 87.1 · 3.9× faster |
| ukkonen | JavaScript | 265 · 6.4× faster | 153 · 6.8× faster |

<!-- /bench:batches -->

![Graph: the time for each distance when many are computed in one call, one mark for each package.](../images/batches.svg)

## Many at once, on every core

A batch can be shared over cores: [`/parallel`](api.md#many-at-once-on-every-core) in TypeScript, `score_table` and `closest_many` in Python, C++ and [Rust](https://docs.rs/ludishtein/latest/ludishtein/). Here it is beside RapidFuzz's `cdist`, `cpdist` and `Matcher.topk` in Python and its crate in Rust, all on the same number of threads.

<!-- bench:many -->

Time for the whole batch, in ms. Lower is better. The columns are the most threads that may be used: in TypeScript, workers. Compare within one language. Closest words are within 2 edits.

| Language | Batch | Package | 1 thread | 4 threads | 18 threads |
| --- | ---: | ---: | ---: | ---: | ---: |
| TypeScript | 1 × 20,377 | **ludishtein** | 0.886 | 0.549 | 0.806 |
| TypeScript | 100 × 20,377 | **ludishtein** | 4.73 | 4.28 | 4.08 |
| TypeScript | 1,000 × 20,377 | **ludishtein** | 32.2 | 18.4 | 31.9 |
| TypeScript | 200,000 pairs | **ludishtein** | 8.55 | 8.16 | 8.13 |
| TypeScript | closest of 20,377 for each of 1,000 | **ludishtein** | 2.05 | 1.80 | 2.00 |
| TypeScript | closest of 20,377 for each of 100,000 | **ludishtein** | 30.1 | 29.7 | 28.7 |
| Python | 1 × 20,377 | **ludishtein** | 0.176 | 0.059 | 0.080 |
| Python | 1 × 20,377 | RapidFuzz | 0.298 | 0.135 | 0.195 |
| Python | 100 × 20,377 | **ludishtein** | 1.88 | 0.583 | 0.335 |
| Python | 100 × 20,377 | RapidFuzz | 3.02 | 0.876 | 0.480 |
| Python | 1,000 × 20,377 | **ludishtein** | 17.2 | 4.93 | 1.65 |
| Python | 1,000 × 20,377 | RapidFuzz | 27.8 | 7.97 | 2.47 |
| Python | 200,000 pairs | **ludishtein** | 5.26 | 2.13 | 1.24 |
| Python | 200,000 pairs | RapidFuzz | 12.4 | 4.43 | 2.50 |
| Python | closest of 20,377 for each of 1,000 | **ludishtein** | 0.138 | 0.091 | 0.093 |
| Python | closest of 20,377 for each of 1,000 | RapidFuzz | 46.0 | 11.9 | 3.55 |
| Python | closest of 20,377 for each of 100,000 | **ludishtein** | 17.9 | 7.78 | 4.98 |
| Python | closest of 20,377 for each of 100,000 | RapidFuzz | 4,570 | 1,192 | 342 |
| Rust | 1 × 20,377 | **ludishtein** | 0.190 | 0.192 | 0.210 |
| Rust | 1 × 20,377 | rapidfuzz | 0.210 | 0.104 | 0.256 |
| Rust | 100 × 20,377 | **ludishtein** | 2.16 | 1.39 | 1.32 |
| Rust | 100 × 20,377 | rapidfuzz | 20.7 | 5.45 | 2.09 |
| Rust | 1,000 × 20,377 | **ludishtein** | 16.9 | 7.89 | 5.20 |
| Rust | 1,000 × 20,377 | rapidfuzz | 208 | 55.3 | 19.9 |
| Rust | closest of 20,377 for each of 1,000 | **ludishtein** | 0.067 | 0.069 | 0.070 |
| Rust | closest of 20,377 for each of 100,000 | **ludishtein** | 11.5 | 3.39 | 1.18 |

The first call in TypeScript, which has its workers to start:

| Batch | 1 thread | First call, workers as needed |
| --- | ---: | ---: |
| 1 × 20,377 | 0.886 | 4.51 |
| 100 × 20,377 | 4.73 | 26.9 |
| 1,000 × 20,377 | 32.2 | 59.7 |

Apple M5 Max with 18 cores, macOS 27.0.1, Node 26.15.1, 25 December 2026. rapidfuzz 4.0.1, rapidfuzz (Rust) 0.5.0, kotoba 1.15.1. rapidfuzz's Rust crate has no threads of its own, so its rows are shared over the same number of threads by the benchmark.

<!-- /bench:many -->

In this run the answers of every row were the same. In Python this package took less time than RapidFuzz in every row.

In a large table, TypeScript and Rust now compare many words in each step, as the C++ and Python versions do: in TypeScript with the 128-bit vectors of WebAssembly, for words of up to 64 characters. On one core that is several times faster than one word at a time. It needs the longer list to have no more than 256 different characters, as text in a Latin alphabet or in kana does; with more, such as in kanji, words are compared one at a time. For a list of a hundred thousand words that are very long, or have many different characters, the gain is small. In Rust it is also well ahead of RapidFuzz's crate on large tables; for one word against the whole list, which of the two is faster depends on the number of threads.

TypeScript on one core takes about as long for a large table as RapidFuzz's `cdist` does from Python. On all cores `cdist` is many times faster for a large table, because each worker has to be sent its strings and make them ready for itself. For that job on many cores, use RapidFuzz.

In TypeScript, more cores pay only for large batches. The calling thread does the first part and times it, and shares out the rest only when the time saved is likely to be more than twice what sharing costs. Separate runs on the same computer showed where that happens. With workers already running, a table was shared every time from about 2,000 queries against 20,000 words (40 million comparisons, about 60 ms on one thread) and then took about two thirds as long; with 8,000 queries it took under a third as long. With 1,000 queries (about 35 ms) it was shared only now and then, although sharing would already have saved time. When workers had to be started first, sharing began at about 4,000 queries (about 130 ms) and happened every time from 8,000. One word against a list is never shared, and lists of pairs, up to four million, were almost never shared. Closest words were shared every time from 200,000 queries against 20,000 words (about 100 ms) with workers running, and from 400,000 when they had to be started, because each worker has to make its own index. One other program kept one of the 18 cores busy during all these runs.

For batches far above or below the point where sharing starts to pay, this decides well on a computer with nothing else to do. Near that point it can go either way: now and then a batch that takes 10 to 40 ms on one thread was shared and took longer, once several times as long. On a computer busy with other work this happens more. `threads: 1` rules it out.

## C++, Python and Rust versions

Each [version](languages.md) compared with packages in its own language:

<!-- bench:languages -->

**C++, called from Python: The closest word**

Microseconds for each lookup. Lower is better.

| Package | Version | 20,377 English words, within 2 edits, 1 core | 46,059 Japanese words, within 2 edits, 1 core | 527,291 words from SCOWL, within 2 edits, 1 core | 1,000 made-up words, within 2 edits, 1 core | 10,000 made-up words, within 2 edits, 1 core |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **0.249** | **0.427** | **0.491** | **0.260** | **0.320** |
| RapidFuzz (many at once) | 4.0.1 | 44.4 · 177× faster | 100 · 234× faster | 1,425 · 2,902× faster | 2.36 · 9.0× faster | 24.5 · 76× faster |

| Package | Version | 100,000 made-up words, within 2 edits, 1 core | 10,000 order numbers, within 2 edits, 1 core |
| --- | --- | ---: | ---: |
| **ludishtein** | 1.0.0 | **0.479** | **0.628** |
| RapidFuzz (many at once) | 4.0.1 | 263 · 548× faster | 67.2 · 106× faster |

| Package | Version | 20,377 English words, within 2 edits, all cores | 46,059 Japanese words, within 2 edits, all cores | 527,291 words from SCOWL, within 2 edits, all cores | 1,000 made-up words, within 2 edits, all cores | 10,000 made-up words, within 2 edits, all cores |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **0.094** | **0.110** | **0.097** | **0.098** | **0.102** |
| RapidFuzz (all cores) | 4.0.1 | 3.27 · 34× faster | 7.23 · 65× faster | 101 · 1,044× faster | 0.190 · 1.9× faster | 1.71 · 16× faster |

| Package | Version | 100,000 made-up words, within 2 edits, all cores | 10,000 order numbers, within 2 edits, all cores |
| --- | --- | ---: | ---: |
| **ludishtein** | 1.0.0 | **0.087** | **0.120** |
| RapidFuzz (all cores) | 4.0.1 | 18.8 · 215× faster | 4.76 · 39× faster |

**C++, called from Python: Two strings**

Nanoseconds for each pair. Lower is better.

| Package | Version | 5 characters, unrelated strings | 10 characters, unrelated strings | 10 characters, a few typos | 31 characters, unrelated strings | 31 characters, a few typos |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **17.4** | **29.4** | **9.05** | **73.8** | **10.4** |
| RapidFuzz (many at once) | 4.0.1 | 55.5 · 3.1× faster | 71.5 · 2.4× faster | 30.7 · 3.3× faster | 133 · 1.7× faster | 33.9 · 3.2× faster |

| Package | Version | 64 characters, unrelated strings | 64 characters, a few typos | 100 characters, unrelated strings | 100 characters, a few typos | 256 characters, unrelated strings |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **143** | **104** | **394** | **109** | **1,146** |
| RapidFuzz (many at once) | 4.0.1 | 225 · 1.5× faster | 163 · 1.5× faster | 627 · 1.5× faster | 443 · 4.0× faster | 2,194 · 1.9× faster |

| Package | Version | 256 characters, a few typos | 1,000 characters, unrelated strings | 1,000 characters, a few typos | 4,000 characters, unrelated strings | 4,000 characters, a few typos |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **343** | **12,712** | **3,025** | **149,660** | **29,272** |
| RapidFuzz (many at once) | 4.0.1 | 1,475 · 4.3× faster | 24,564 · 1.9× faster | 6,523 · 2.1× faster | 368,620 · 2.4× faster | 37,421 · 1.2× faster |

**C++, called from Python: Batch distances, StringZilla too**

Nanoseconds for each distance. Lower is better.

| Package | Version | 5 characters, 1 core | 10 characters, 1 core | 20 characters, 1 core | 31 characters, 1 core | 64 characters, 1 core |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **1.09** | **2.23** | **6.53** | **9.77** | **34.6** |
| RapidFuzz (many at once) | 4.0.1 | 1.68 · 1.5× faster | 3.54 · 1.5× faster | 14.5 · 2.2× faster | 26.5 · 2.7× faster | 124 · 3.5× faster |
| StringZilla | 5.3.2 | 11.0 · 10× faster | 18.8 · 8.4× faster | 34.3 · 5.2× faster | 49.8 · 5.1× faster | 96.9 · 2.8× faster |

| Package | Version | 100 characters, 1 core | 256 characters, 1 core | 1,000 characters, 1 core |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **135** | **593** | **8,975** |
| StringZilla | 5.3.2 | 352 · 2.6× faster | 1,031 · 1.7× faster | 14,004 · 1.5× faster |
| RapidFuzz (many at once) | 4.0.1 | 393 · 2.9× faster | 1,050 · 1.7× faster | 14,554 · 1.6× faster |

| Package | Version | 5 characters, all cores | 10 characters, all cores | 20 characters, all cores | 31 characters, all cores | 64 characters, all cores |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **1.13** | **1.19** | **1.82** | **2.09** | **4.32** |
| StringZilla | 5.3.2 | 1.50 · 1.3× faster | 2.52 · 2.1× faster | 3.93 · 2.1× faster | 6.68 · 3.2× faster | 9.53 · 2.2× faster |
| RapidFuzz (all cores) | 4.0.1 | 4.12 · 3.6× faster | 4.47 · 3.7× faster | 7.67 · 4.2× faster | 11.4 · 5.4× faster | 27.1 · 6.2× faster |

| Package | Version | 100 characters, all cores | 256 characters, all cores | 1,000 characters, all cores |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **14.1** | **57.1** | **809** |
| StringZilla | 5.3.2 | 25.3 · 1.7× faster | 82.0 · 1.4× faster | 1,067 · 1.3× faster |
| RapidFuzz (all cores) | 4.0.1 | 42.7 · 3.0× faster | 77.8 · 1.3× faster | 1,115 · 1.3× faster |

**Rust: The closest word**

Microseconds for each lookup. Lower is better.

| Package | Version | 1,000 made-up words, within 2 edits | 10,000 made-up words, within 2 edits | 100,000 made-up words, within 2 edits | 20,377 English words, within 2 edits | 46,056 Japanese words, within 2 edits |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **0.215** | **0.287** | **0.531** | **0.187** | **0.348** |
| **ludishtein closest** | 1.0.0 | **2.26** | **26.9** | **320** | **26.8** | **94.1** |
| rapidfuzz | 0.5.0 | 5.64 · 26× faster | 64.3 · 224× faster | 629 · 1,184× faster | 61.2 · 326× faster | 140 · 401× faster |
| distance-wasm | 0.0.8 | 5.01 · 23× faster | 68.7 · 239× faster | 818 · 1,541× faster | 150 · 802× faster | – |
| levenshtein_automata | 0.2.1 | 21.8 · 101× faster | 58.4 · 203× faster | 120 · 225× faster | 92.5 · 493× faster | 1,108 · 3,186× faster |
| editdistancek | 1.0.2 | 11.0 · 51× faster | 113 · 394× faster | 1,270 · 2,392× faster | 284 · 1,516× faster | – |
| levenshtein | 1.0.5 | 16.3 · 75× faster | 180 · 626× faster | 2,019 · 3,804× faster | 378 · 2,016× faster | 517 · 1,487× faster |
| strsim | 0.11.1 | 16.8 · 78× faster | 188 · 655× faster | 2,085 · 3,927× faster | 337 · 1,800× faster | 566 · 1,628× faster |
| edit-distance | 2.2.2 | 18.0 · 83× faster | 207 · 722× faster | 2,169 · 4,087× faster | 373 · 1,990× faster | 560 · 1,610× faster |
| triple_accel | 0.4.0 | 20.9 · 97× faster | 224 · 782× faster | 2,402 · 4,525× faster | 564 · 3,011× faster | – |
| fst | 0.4.7 | 284 · 1,325× faster | 284 · 991× faster | 409 · 770× faster | 155 · 827× faster | 733\* · 2,109× faster |
| bk-tree | 0.5.0 | 32.6 · 151× faster | 274 · 954× faster | 2,898 · 5,459× faster | 577 · 3,081× faster | – |
| distance | 0.4.0 | 46.7 · 217× faster | 518 · 1,806× faster | 6,004 · 11,312× faster | 1,180 · 6,295× faster | 1,485 · 4,271× faster |

\* Some results were different, so it is not counted as the fastest: fst in 1 of 5.

triple_accel: measured with the plain code, because the SIMD code is only for x86.

**Rust: Two strings**

Nanoseconds for each pair. Lower is better.

| Package | Version | 4 characters, unrelated strings | 8 characters, unrelated strings | 16 characters, unrelated strings | 31 characters, unrelated strings | 64 characters, unrelated strings |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **6.10** | **12.1** | **27.1** | **69.5** | **107** |
| verbora-distance | 0.2.0 | 7.70 · 1.2× faster | 35.7 · 2.9× faster | 58.3 · 2.1× faster | 99.5 · 1.4× faster | 188 · 1.7× faster |
| distance-wasm | 0.0.8 | 8.70 · 1.4× faster | 16.7 · 1.3× faster | 37.5 · 1.3× faster | 82.9 · 1.1× faster | 676 · 6.2× faster |
| rust-edlib | 0.13.1 | 28.5 · 4.6× faster | 37.6 · 3.1× faster | 60.5 · 2.2× faster | 87.2 · 1.2× faster | 144 · 1.3× faster |
| ferrisfuzz-core | 0.1.1 | 26.2 · 4.2× faster | 38.4 · 3.1× faster | 61.4 · 2.2× faster | 102 · 1.4× faster | 192 · 1.7× faster |
| rapidfuzz, with a hint | 0.5.0 | 24.8 · 4.0× faster | 64.7 · 5.3× faster | 62.4 · 2.3× faster | 106 · 1.5× faster | 200 · 1.8× faster |
| rapidfuzz | 0.5.0 | 24.8 · 4.0× faster | 65.1 · 5.3× faster | 62.4 · 2.3× faster | 106 · 1.5× faster | 200 · 1.8× faster |
| strsim | 0.11.1 | 17.3 · 2.8× faster | 42.3 · 3.4× faster | 149 · 5.5× faster | 520 · 7.4× faster | 2,408 · 22× faster |
| fuzzt | 0.3.1 | 19.9 · 3.2× faster | 43.9 · 3.6× faster | 157 · 5.8× faster | 548 · 7.8× faster | 2,535 · 23× faster |
| levenshtein | 1.0.5 | 19.4 · 3.1× faster | 46.2 · 3.8× faster | 157 · 5.7× faster | 643 · 9.2× faster | 3,223 · 30× faster |
| edit-distance | 2.2.2 | 21.2 · 3.4× faster | 52.1 · 4.3× faster | 177 · 6.5× faster | 770 · 11× faster | 3,953 · 36× faster |
| stringmetrics | 2.2.2 | 19.6 · 3.2× faster | 51.7 · 4.2× faster | 210 · 7.7× faster | 846 · 12× faster | 4,023 · 37× faster |
| textdistance | 1.1.2 | 23.6 · 3.8× faster | 67.7 · 5.5× faster | 294 · 10× faster | 687 · 9.8× faster | 3,207 · 29× faster |
| fuzzy-score | 0.3.0 | 41.9 · 6.8× faster | 112 · 9.2× faster | 286 · 10× faster | 744 · 10× faster | 3,064 · 28× faster |
| natural | 0.5.0 | 54.0 · 8.8× faster | 143 · 11× faster | 334 · 12× faster | 966 · 13× faster | 4,463 · 41× faster |
| editdistancek | 1.0.2 | 46.6 · 7.6× faster | 118 · 9.7× faster | 381 · 14× faster | 1,238 · 17× faster | 4,813 · 44× faster |
| triple_accel | 0.4.0 | 56.2 · 9.2× faster | 121 · 9.9× faster | 352 · 12× faster | 1,297 · 18× faster | 9,677 · 90× faster |
| distance | 0.4.0 | 69.2 · 11× faster | 142 · 11× faster | 467 · 17× faster | 1,808 · 26× faster | 5,437 · 50× faster |
| nltk-metrics | 0.4.0 | 192 · 31× faster | 544 · 44× faster | 2,178 · 80× faster | 7,311 · 105× faster | 24,383 · 227× faster |

| Package | Version | 256 characters, unrelated strings | 1,024 characters, unrelated strings | 4 characters, a few typos | 8 characters, a few typos | 16 characters, a few typos |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **1,483** | **15,011** | **6.60** | **4.70** | **12.4** |
| rust-edlib | 0.13.1 | 2,902 · 1.9× faster | 16,393 · about the same | 7.60 · 1.1× faster | 9.70 · 2.0× faster | 13.9 · 1.1× faster |
| verbora-distance | 0.2.0 | 1,609 · about the same | 37,179 · 2.4× faster | 10.7 · 1.6× faster | 11.0 · 2.3× faster | 13.9 · 1.1× faster |
| rapidfuzz | 0.5.0 | 2,318 · 1.5× faster | 28,872 · 1.9× faster | 18.2 · 2.7× faster | 19.4 · 4.1× faster | 21.2 · 1.7× faster |
| rapidfuzz, with a hint | 0.5.0 | 4,138 · 2.7× faster | 41,386 · 2.7× faster | 18.6 · 2.8× faster | 19.9 · 4.2× faster | 21.5 · 1.7× faster |
| ferrisfuzz-core | 0.1.1 | 2,557 · 1.7× faster | 24,896 · 1.6× faster | 33.1 · 5.0× faster | 38.8 · 8.2× faster | 61.5 · 4.9× faster |
| distance-wasm | 0.0.8 | 9,980 · 6.7× faster | 154,550 · 10× faster | 12.5 · 1.8× faster | 18.0 · 3.8× faster | 39.1 · 3.1× faster |
| stringmetrics | 2.2.2 | 70,093 · 47× faster | 1,146,631 · 76× faster | 15.2 · 2.3× faster | 17.4 · 3.7× faster | 21.7 · 1.7× faster |
| editdistancek | 1.0.2 | 65,922 · 44× faster | 1,019,400 · 67× faster | 35.4 · 5.3× faster | 38.1 · 8.1× faster | 48.2 · 3.8× faster |
| strsim | 0.11.1 | 41,483 · 27× faster | 684,820 · 45× faster | 24.6 · 3.7× faster | 52.5 · 11× faster | 156 · 12× faster |
| fuzzt | 0.3.1 | 41,390 · 27× faster | 684,430 · 45× faster | 26.4 · 4.0× faster | 55.5 · 11× faster | 165 · 13× faster |
| levenshtein | 1.0.5 | 55,759 · 37× faster | 909,050 · 60× faster | 20.9 · 3.1× faster | 49.2 · 10× faster | 152 · 12× faster |
| edit-distance | 2.2.2 | 69,660 · 46× faster | 1,139,900 · 75× faster | 26.8 · 4.0× faster | 57.7 · 12× faster | 183 · 14× faster |
| textdistance | 1.1.2 | 55,977 · 37× faster | 910,260 · 60× faster | 28.2 · 4.2× faster | 72.0 · 15× faster | 294 · 23× faster |
| fuzzy-score | 0.3.0 | 45,199 · 30× faster | 698,830 · 46× faster | 54.8 · 8.3× faster | 123 · 26× faster | 292 · 23× faster |
| natural | 0.5.0 | 75,579 · 50× faster | 1,231,800 · 82× faster | 67.8 · 10× faster | 155 · 33× faster | 336 · 27× faster |
| distance | 0.4.0 | 81,481 · 54× faster | 1,452,100 · 96× faster | 73.3 · 11× faster | 152 · 32× faster | 476 · 38× faster |
| triple_accel | 0.4.0 | 196,280 · 132× faster | 3,395,400 · 226× faster | 60.2 · 9.1× faster | 124 · 26× faster | 385 · 31× faster |
| nltk-metrics | 0.4.0 | 273,700 · 184× faster | 4,176,100 · 278× faster | 229 · 34× faster | 553 · 117× faster | 1,836 · 148× faster |

| Package | Version | 31 characters, a few typos | 64 characters, a few typos | 256 characters, a few typos | 1,024 characters, a few typos |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **14.4** | **93.2** | **541** | **4,753** |
| rust-edlib | 0.13.1 | 20.0 · 1.3× faster | 97.5 · about the same | 1,432 · 2.6× faster | 8,035 · 1.6× faster |
| editdistancek | 1.0.2 | 59.5 · 4.1× faster | 147 · 1.5× faster | 982 · 1.8× faster | 9,558 · 2.0× faster |
| rapidfuzz, with a hint | 0.5.0 | 28.2 · 1.9× faster | 185 · 1.9× faster | 1,743 · 3.2× faster | 9,654 · 2.0× faster |
| verbora-distance | 0.2.0 | 19.1 · 1.3× faster | 138 · 1.4× faster | 1,473 · 2.7× faster | 35,870 · 7.5× faster |
| rapidfuzz | 0.5.0 | 28.1 · 1.9× faster | 184 · 1.9× faster | 2,266 · 4.1× faster | 28,645 · 6.0× faster |
| ferrisfuzz-core | 0.1.1 | 103 · 7.1× faster | 192 · 2.0× faster | 2,567 · 4.7× faster | 25,208 · 5.3× faster |
| distance-wasm | 0.0.8 | 84.1 · 5.8× faster | 495 · 5.3× faster | 6,484 · 11× faster | 98,954 · 20× faster |
| stringmetrics | 2.2.2 | 29.3 · 2.0× faster | 1,611 · 17× faster | 55,166 · 102× faster | 1,076,600 · 226× faster |
| strsim | 0.11.1 | 539 · 37× faster | 2,421 · 25× faster | 41,610 · 76× faster | 686,420 · 144× faster |
| fuzzt | 0.3.1 | 565 · 39× faster | 2,534 · 27× faster | 41,473 · 76× faster | 685,910 · 144× faster |
| triple_accel | 0.4.0 | 1,254 · 87× faster | 3,717 · 39× faster | 17,705 · 32× faster | 545,602 · 114× faster |
| fuzzy-score | 0.3.0 | 754 · 52× faster | 2,964 · 31× faster | 44,260 · 81× faster | 696,710 · 146× faster |
| levenshtein | 1.0.5 | 627 · 43× faster | 3,231 · 34× faster | 55,759 · 103× faster | 909,650 · 191× faster |
| textdistance | 1.1.2 | 688 · 47× faster | 3,209 · 34× faster | 55,989 · 103× faster | 911,296 · 191× faster |
| edit-distance | 2.2.2 | 775 · 53× faster | 3,955 · 42× faster | 69,658 · 128× faster | 1,140,119 · 239× faster |
| natural | 0.5.0 | 969 · 67× faster | 4,480 · 48× faster | 75,609 · 139× faster | 1,234,100 · 259× faster |
| distance | 0.4.0 | 1,881 · 130× faster | 8,887 · 95× faster | 81,728 · 151× faster | 1,547,100 · 325× faster |
| nltk-metrics | 0.4.0 | 6,180 · 429× faster | 21,968 · 235× faster | 271,950 · 503× faster | 4,229,300 · 889× faster |

triple_accel: measured with the plain code, because the SIMD code is only for x86.

![Graph: two panels, "C++, called from Python" and "Rust", with the time of the same lookup and one mark for each package.](../images/languages.svg)

Apple M5 Max, 24 December 2026.

<!-- /bench:languages -->

## Other packages' benchmarks

Most of the other packages publish a benchmark. [Other packages' benchmarks](their-benchmarks.md) runs each of them with all the packages.

## Other measures

The time of each [measure](choosing-a-measure.md) on the same pairs of strings:

<!-- bench:measures -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Task | ludishtein | Fastest of the others | RapidFuzz at its best | ludishtein is |
| --- | ---: | ---: | ---: | ---: |
| Levenshtein, words | **16.5** | levenjs 18.2 | RapidFuzz (many at once) 38.5 · 2.3× faster | **1.1× faster** |
| Levenshtein, names | **38.0** | levenjs 40.3 | RapidFuzz (many at once) 60.0 · 1.5× faster | **about the same** |
| Levenshtein, sentences | **316** | RapidFuzz (many at once) 308 | RapidFuzz (many at once) 308 · about the same | **about the same** |
| Levenshtein, paragraphs | **2,783** | RapidFuzz (many at once) 3,683 | RapidFuzz (many at once) 3,683 · 1.3× faster | **1.3× faster** |
| OSA (a swap as one edit), words | **17.1** | rapidfuzz-js 36.1 | RapidFuzz (many at once) 36.4 · 2.1× faster | **2.1× faster** |
| OSA (a swap as one edit), names | **43.5** | RapidFuzz (many at once) 60.0 | RapidFuzz (many at once) 60.0 · 1.3× faster | **1.3× faster** |
| OSA (a swap as one edit), sentences | **403** | RapidFuzz (many at once) 338 | RapidFuzz (many at once) 338 · 1.2× slower | **1.2× slower** |
| OSA (a swap as one edit), paragraphs | **3,379** | RapidFuzz (one at a time) 3,979 | RapidFuzz (one at a time) 3,979 · 1.1× faster | **1.1× faster** |
| Damerau-Levenshtein, words | **26.4** | RapidFuzz (many at once) 47.1 | RapidFuzz (many at once) 47.1 · 1.7× faster | **1.7× faster** |
| Damerau-Levenshtein, names | **68.1** | RapidFuzz (many at once) 217 | RapidFuzz (many at once) 217 · 3.1× faster | **3.1× faster** |
| Damerau-Levenshtein, sentences | **701** | fastest-damerau-levenshtein 2,065 | RapidFuzz (one at a time) 9,171 · 13× faster | **2.9× faster** |
| Damerau-Levenshtein, paragraphs | **13,440** | fastest-damerau-levenshtein 33,242 | RapidFuzz (one at a time) 274,080 · 20× faster | **2.4× faster** |
| Indel, words | **17.6** | RapidFuzz (many at once) 35.0 | RapidFuzz (many at once) 35.0 · 1.9× faster | **1.9× faster** |
| Indel, names | **36.7** | RapidFuzz (many at once) 48.1 | RapidFuzz (many at once) 48.1 · 1.3× faster | **1.3× faster** |
| Indel, sentences | **224** | RapidFuzz (many at once) 124 | RapidFuzz (many at once) 124 · 1.9× slower | **1.9× slower** |
| Indel, paragraphs | **1,400** | RapidFuzz (many at once) 701 | RapidFuzz (many at once) 701 · 2.0× slower | **2.0× slower** |
| LCSseq, words | **16.8** | RapidFuzz (many at once) 34.2 | RapidFuzz (many at once) 34.2 · 2.0× faster | **2.0× faster** |
| LCSseq, names | **35.5** | RapidFuzz (many at once) 48.8 | RapidFuzz (many at once) 48.8 · 1.3× faster | **1.3× faster** |
| LCSseq, sentences | **226** | RapidFuzz (many at once) 125 | RapidFuzz (many at once) 125 · 1.9× slower | **1.9× slower** |
| LCSseq, paragraphs | **1,410** | RapidFuzz (many at once) 699 | RapidFuzz (many at once) 699 · 2.1× slower | **2.1× slower** |
| Hamming, words | **12.5** | RapidFuzz (many at once) 12.5 | RapidFuzz (many at once) 12.5 · about the same | **about the same** |
| Hamming, names | **27.3** | RapidFuzz (many at once) 13.0 | RapidFuzz (many at once) 13.0 · 2.1× slower | **2.1× slower** |
| Hamming, sentences | **59.4** | RapidFuzz (many at once) 20.7 | RapidFuzz (many at once) 20.7 · 2.9× slower | **2.9× slower** |
| Hamming, paragraphs | **103** | RapidFuzz (many at once) 67.9 | RapidFuzz (many at once) 67.9 · 1.6× slower | **1.6× slower** |
| Jaro, words | **31.6** | RapidFuzz (many at once) 53.5 | RapidFuzz (many at once) 53.5 · 1.6× faster | **1.6× faster** |
| Jaro, names | **61.9** | RapidFuzz (many at once) 69.6 | RapidFuzz (many at once) 69.6 · 1.1× faster | **1.1× faster** |
| Jaro, sentences | **341** | RapidFuzz (many at once) 254 | RapidFuzz (many at once) 254 · 1.4× slower | **1.4× slower** |
| Jaro, paragraphs | **1,748** | RapidFuzz (many at once) 2,035 | RapidFuzz (many at once) 2,035 · 1.1× faster | **1.1× faster** |
| Jaro-Winkler, words | **39.2** | RapidFuzz (many at once) 54.8 | RapidFuzz (many at once) 54.8 · 1.3× faster | **1.3× faster** |
| Jaro-Winkler, names | **63.7** | RapidFuzz (many at once) 73.1 | RapidFuzz (many at once) 73.1 · 1.1× faster | **1.1× faster** |
| Jaro-Winkler, sentences | **341** | RapidFuzz (many at once) 256 | RapidFuzz (many at once) 256 · 1.4× slower | **1.4× slower** |
| Jaro-Winkler, paragraphs | **1,717** | RapidFuzz (many at once) 2,040 | RapidFuzz (many at once) 2,040 · 1.1× faster | **1.1× faster** |

**Pairs of names, all packages**

| Package | Written in | Levenshtein | OSA (a swap as one edit) | Damerau-Levenshtein | Indel |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **38.0** | **43.5** | **68.1** | **36.7** |
| levenjs | JavaScript | 40.3 · about the same | – | – | – |
| fastest-levenshtein | TypeScript | 58.3 · 1.5× faster | – | – | – |
| RapidFuzz (many at once) | C++, Python | 60.0 · 1.5× faster | 60.0 · 1.3× faster | 217 · 3.1× faster | 48.1 · 1.3× faster |
| RapidFuzz (one at a time) | C++, Python | 86.7 · 2.2× faster | 83.0 · 1.9× faster | 228 · 3.3× faster | 71.2 · 1.9× faster |
| rapidfuzz-js | TypeScript | 69.9 · 1.8× faster | 71.9 · 1.6× faster | 412 · 6.0× faster | 74.3 · 2.0× faster |
| js-levenshtein | JavaScript | 103 · 2.6× faster | – | – | – |
| string-metrics-wasm | Rust, WebAssembly | 118 · 3.1× faster | 126 · 2.9× faster | 364 · 5.3× faster | 110 · 3.0× faster |
| distance-wasm | Rust, WebAssembly | 86.4 · 2.2× faster | – | 410 · 6.0× faster | – |
| rapid-fuzzy | Rust, native | 135 · 3.5× faster | – | 372 · 5.4× faster | 129 · 3.5× faster |
| leven | JavaScript | 183 · 4.7× faster | – | – | – |
| fastest-damerau-levenshtein | TypeScript | – | – | 345 · 5.0× faster | – |
| talisman | JavaScript | 177 · 4.6× faster | 331 · 7.5× faster | – | – |
| ukkonen | JavaScript | 254 · 6.6× faster | – | – | – |
| damerau-levenshtein | JavaScript | – | 1,688 · 38× faster | – | – |

| Package | Written in | LCSseq | Hamming | Jaro | Jaro-Winkler |
| --- | --- | ---: | ---: | ---: | ---: |
| RapidFuzz (many at once) | C++, Python | 48.8 · 1.3× faster | 13.0 · 2.1× slower | 69.6 · 1.1× faster | 73.1 · 1.1× faster |
| **ludishtein** | TypeScript, WebAssembly | **35.5** | **27.3** | **61.9** | **63.7** |
| RapidFuzz (one at a time) | C++, Python | 70.5 · 1.9× faster | 36.7 · 1.3× faster | 171 · 2.7× faster | 175 · 2.7× faster |
| talisman | JavaScript | – | 25.1 · about the same | 228 · 3.6× faster | 229 · 3.5× faster |
| rapidfuzz-js | TypeScript | 73.3 · 2.0× faster | 38.2 · 1.3× faster | 241 · 3.8× faster | 245 · 3.8× faster |
| string-metrics-wasm | Rust, WebAssembly | 108 · 3.0× faster | – | 164 · 2.6× faster | 164 · 2.5× faster |
| distance-wasm | Rust, WebAssembly | 228 · 6.4× faster | 51.4 · 1.8× faster | 145\* · 2.3× faster | 144\* · 2.2× faster |
| rapid-fuzzy | Rust, native | – | 87.8 · 3.2× faster | 166 · 2.6× faster | 173 · 2.7× faster |

\* Some results were different, so it is not counted as the fastest: distance-wasm in 8 of 32.

<!-- /bench:measures -->

![Graph: the time of each measure, one row for each measure and one mark for each package that has it.](../images/measures.svg)

## Scores for phrases

The [ratios](scores-and-ranking.md), on pairs of phrases:

<!-- bench:ratios -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Task | ludishtein | Fastest of the others | RapidFuzz at its best | ludishtein is |
| --- | ---: | ---: | ---: | ---: |
| Ratio, names | **36.8** | RapidFuzz (many at once) 50.3 | RapidFuzz (many at once) 50.3 · 1.3× faster | **1.3× faster** |
| Ratio, sentences | **224** | RapidFuzz (many at once) 125 | RapidFuzz (many at once) 125 · 1.8× slower | **1.8× slower** |
| Ratio, paragraphs | **1,381** | RapidFuzz (many at once) 695 | RapidFuzz (many at once) 695 · 2.0× slower | **2.0× slower** |
| Partial ratio, names | **138** | RapidFuzz (many at once) 259 | RapidFuzz (many at once) 259 · 1.8× faster | **1.8× faster** |
| Partial ratio, sentences | **1,195** | RapidFuzz (many at once) 1,240 | RapidFuzz (many at once) 1,240 · about the same | **about the same** |
| Partial ratio, paragraphs | **17,038** | RapidFuzz (many at once) 11,227 | RapidFuzz (many at once) 11,227 · 1.6× slower | **1.6× slower** |
| Token sort ratio, names | **126** | RapidFuzz (many at once) 148 | RapidFuzz (many at once) 148 · 1.1× faster | **1.1× faster** |
| Token sort ratio, sentences | **862** | RapidFuzz (many at once) 835 | RapidFuzz (many at once) 835 · about the same | **about the same** |
| Token sort ratio, paragraphs | **6,928** | RapidFuzz (many at once) 5,990 | RapidFuzz (many at once) 5,990 · 1.2× slower | **1.2× slower** |
| Token set ratio, names | **164** | RapidFuzz (many at once) 246 | RapidFuzz (many at once) 246 · 1.5× faster | **1.5× faster** |
| Token set ratio, sentences | **1,232** | RapidFuzz (many at once) 1,057 | RapidFuzz (many at once) 1,057 · 1.2× slower | **1.2× slower** |
| Token set ratio, paragraphs | **7,922** | RapidFuzz (many at once) 7,476 | RapidFuzz (many at once) 7,476 · about the same | **about the same** |
| Token ratio, names | **182** | RapidFuzz (many at once) 312 | RapidFuzz (many at once) 312 · 1.7× faster | **1.7× faster** |
| Token ratio, sentences | **1,379** | RapidFuzz (many at once) 1,286 | RapidFuzz (many at once) 1,286 · about the same | **about the same** |
| Token ratio, paragraphs | **9,525** | RapidFuzz (many at once) 8,618 | RapidFuzz (many at once) 8,618 · 1.2× slower | **1.2× slower** |
| Partial token sort ratio, names | **228** | RapidFuzz (many at once) 336 | RapidFuzz (many at once) 336 · 1.4× faster | **1.4× faster** |
| Partial token sort ratio, sentences | **1,855** | RapidFuzz (many at once) 1,994 | RapidFuzz (many at once) 1,994 · about the same | **about the same** |
| Partial token sort ratio, paragraphs | **21,721** | RapidFuzz (many at once) 16,560 | RapidFuzz (many at once) 16,560 · 1.4× slower | **1.4× slower** |
| Partial token set ratio, names | **183** | RapidFuzz (many at once) 246 | RapidFuzz (many at once) 246 · 1.3× faster | **1.3× faster** |
| Partial token set ratio, sentences | **1,442** | RapidFuzz (many at once) 1,221 | RapidFuzz (many at once) 1,221 · 1.2× slower | **1.2× slower** |
| Partial token set ratio, paragraphs | **8,750** | RapidFuzz (many at once) 7,852 | RapidFuzz (many at once) 7,852 · 1.2× slower | **1.2× slower** |
| Partial token ratio, names | **178** | RapidFuzz (many at once) 248 | RapidFuzz (many at once) 248 · 1.3× faster | **1.3× faster** |
| Partial token ratio, sentences | **1,382** | RapidFuzz (many at once) 1,221 | RapidFuzz (many at once) 1,221 · 1.2× slower | **1.2× slower** |
| Partial token ratio, paragraphs | **9,523** | RapidFuzz (many at once) 8,512 | RapidFuzz (many at once) 8,512 · 1.2× slower | **1.2× slower** |
| Weighted ratio, names | **176** | RapidFuzz (many at once) 279 | RapidFuzz (many at once) 279 · 1.5× faster | **1.5× faster** |
| Weighted ratio, sentences | **1,638** | RapidFuzz (many at once) 1,536 | RapidFuzz (many at once) 1,536 · about the same | **about the same** |
| Weighted ratio, paragraphs | **8,663** | RapidFuzz (many at once) 7,975 | RapidFuzz (many at once) 7,975 · about the same | **about the same** |
| Quick ratio, names | **39.8** | RapidFuzz (many at once) 50.8 | RapidFuzz (many at once) 50.8 · 1.2× faster | **1.2× faster** |
| Quick ratio, sentences | **230** | RapidFuzz (many at once) 124 | RapidFuzz (many at once) 124 · 1.9× slower | **1.9× slower** |
| Quick ratio, paragraphs | **1,386** | RapidFuzz (many at once) 699 | RapidFuzz (many at once) 699 · 2.0× slower | **2.0× slower** |

**Pairs of names, all packages**

| Package | Written in | Ratio | Partial ratio | Token sort ratio | Token set ratio | Token ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **36.8** | **138** | **126** | **164** | **182** |
| RapidFuzz (many at once) | C++, Python | 50.3 · 1.3× faster | 259 · 1.8× faster | 148 · 1.1× faster | 246 · 1.5× faster | 312 · 1.7× faster |
| RapidFuzz (one at a time) | C++, Python | 155 · 4.2× faster | 365 · 2.6× faster | 250 · 1.9× faster | 345 · 2.1× faster | 420 · 2.3× faster |
| rapid-fuzzy | Rust, native | 133 · 3.6× faster | 352\* · 2.5× faster | 235\* · 1.8× faster | 534\* · 3.2× faster | – |
| string-metrics-wasm | Rust, WebAssembly | 110 · 2.9× faster | 282\* · 2.0× faster | 351 · 2.7× faster | 767\* · 4.6× faster | – |
| rapidfuzz-js | TypeScript | 71.9 · 1.9× faster | 690 · 4.9× faster | 333 · 2.6× faster | 575 · 3.5× faster | 764 · 4.1× faster |

| Package | Written in | Partial token sort ratio | Partial token set ratio | Partial token ratio | Weighted ratio | Quick ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **228** | **183** | **178** | **176** | **39.8** |
| RapidFuzz (many at once) | C++, Python | 336 · 1.4× faster | 246 · 1.3× faster | 248 · 1.3× faster | 279 · 1.5× faster | 50.8 · 1.2× faster |
| RapidFuzz (one at a time) | C++, Python | 446 · 1.9× faster | 348 · 1.9× faster | 359 · 2.0× faster | 387 · 2.1× faster | 154 · 3.8× faster |
| rapidfuzz-js | TypeScript | 885 · 3.8× faster | 771 · 4.2× faster | 822 · 4.6× faster | 731 · 4.1× faster | – |
| rapid-fuzzy | Rust, native | – | – | – | 1,023\* · 5.7× faster | – |

\* Some results were different, so it is not counted as the fastest: rapid-fuzzy in 12 of 30, string-metrics-wasm in 6 of 30.

<!-- /bench:ratios -->

![Graph: the time of each ratio, one row for each ratio and one mark for each package that has it.](../images/ratios.svg)

## The extra measures

The functions of the [`/extra` import](extra-measures.md):

<!-- bench:extra -->

Nanoseconds for each pair. Lower is better.

| Task | ludishtein | The others, and how ludishtein compares |
| --- | ---: | --- |
| Longest common substring, names | **70.3** | distance-wasm 243 (3.4× faster), talisman 4,169 (59× faster) |
| Longest common substring, sentences | **331** | distance-wasm 4,901 (14× faster), talisman 19,574 (59× faster) |
| Ratcliff-Obershelp, names | **85.7** | distance-wasm 303 (3.5× faster), talisman 6,596\* (76× faster) |
| Ratcliff-Obershelp, sentences | **1,007** | distance-wasm 8,680 (8.6× faster), talisman 46,703\* (46× faster) |
| Smith-Waterman, names | **67.2** | RapidFuzz (many at once) 194 (2.8× faster), RapidFuzz (one at a time) 317 (4.7× faster), distance-wasm 353 (5.2× faster), talisman 1,322 (19× faster) |
| Smith-Waterman, sentences | **794** | RapidFuzz (many at once) 4,836 (6.0× faster), RapidFuzz (one at a time) 4,945 (6.2× faster), distance-wasm 9,228 (11× faster), talisman 28,840 (36× faster) |
| Needleman-Wunsch, names | **48.4** | distance-wasm 304 (6.2× faster) |
| Needleman-Wunsch, sentences | **668** | distance-wasm 7,496 (11× faster) |
| Gotoh, names | **193** | distance-wasm 720 (3.7× faster) |
| Gotoh, sentences | **4,193** | distance-wasm 19,477 (4.6× faster) |
| Dice, single characters, names | **51.2** | distance-wasm 97.3 (1.9× faster), rapidfuzz-js 864 (16× faster) |
| Dice, single characters, sentences | **134** | distance-wasm 234 (1.7× faster), rapidfuzz-js 3,857 (28× faster) |
| Dice, pairs of characters, names | **68.5** | rapid-fuzzy 323\* (4.7× faster), rapidfuzz-js 697 (10× faster) |
| Dice, pairs of characters, sentences | **223** | rapid-fuzzy 1,014\* (4.5× faster), rapidfuzz-js 3,702 (16× faster) |
| Jaccard, single characters, names | **48.8** | distance-wasm 130 (2.6× faster) |
| Jaccard, single characters, sentences | **133** | distance-wasm 265 (1.9× faster) |
| Jaccard, pairs of characters, names | **67.9** | distance-wasm 918 (13× faster) |
| Jaccard, pairs of characters, sentences | **223** | distance-wasm 4,512 (20× faster) |
| Cosine, single characters, names | **67.3** | distance-wasm 139\* (2.0× faster), rapidfuzz-js 810 (12× faster) |
| Cosine, single characters, sentences | **175** | distance-wasm 266\* (1.5× faster), rapidfuzz-js 3,757 (21× faster) |
| Cosine, pairs of characters, names | **74.7** | rapidfuzz-js 706 (9.4× faster), distance-wasm 915\* (12× faster) |
| Cosine, pairs of characters, sentences | **308** | rapidfuzz-js 3,728 (12× faster), distance-wasm 4,500\* (14× faster) |
| Overlap, names | **50.7** | distance-wasm 137 (2.7× faster) |
| Overlap, sentences | **135** | distance-wasm 279 (2.0× faster) |
| Tversky, names | **52.6** | distance-wasm 139 (2.6× faster), rapidfuzz-js 826 (15× faster) |
| Tversky, sentences | **139** | distance-wasm 266 (1.9× faster), rapidfuzz-js 3,950 (28× faster) |
| Bag distance, names | **47.8** | distance-wasm 94.8 (1.9× faster), talisman 1,313 (27× faster) |
| Bag distance, sentences | **134** | distance-wasm 224 (1.6× faster), talisman 3,555 (26× faster) |
| Monge-Elkan, names | **134** | distance-wasm 198 (1.4× faster) |
| Monge-Elkan, sentences | **2,038** | distance-wasm 2,815 (1.3× faster) |
| Match Rating Approach, names | **96.6** | distance-wasm 166\* (1.7× faster), talisman 702\* (7.2× faster) |
| Match Rating Approach, sentences | **397** | distance-wasm 637\* (1.6× faster), talisman 2,294 (5.7× faster) |
| Common prefix, names | **8.25** | RapidFuzz (many at once) 9.83 (1.1× faster), talisman 10.1 (1.2× faster), rapidfuzz-js 20.2 (2.4× faster), RapidFuzz (one at a time) 30.9 (3.7× faster), distance-wasm 52.6 (6.3× faster) |
| Common prefix, sentences | **11.5** | RapidFuzz (many at once) 11.1 (about the same), talisman 15.6 (1.3× faster), rapidfuzz-js 23.4 (2.0× faster), RapidFuzz (one at a time) 30.3 (2.6× faster), distance-wasm 147 (12× faster) |
| Common suffix, names | **7.94** | talisman 9.96 (1.2× faster), RapidFuzz (many at once) 10.1 (1.2× faster), rapidfuzz-js 20.3 (2.5× faster), RapidFuzz (one at a time) 31.2 (3.9× faster), distance-wasm 52.9 (6.6× faster) |
| Common suffix, sentences | **11.9** | RapidFuzz (many at once) 11.3 (about the same), talisman 15.6 (1.3× faster), rapidfuzz-js 24.8 (2.0× faster), RapidFuzz (one at a time) 30.2 (2.5× faster), distance-wasm 152 (12× faster) |
| Length, names | **4.57** | talisman 4.75 (about the same), distance-wasm 50.1 (10× faster) |
| Length, sentences | **9.06** | talisman 6.39 (1.5× slower), distance-wasm 151 (16× faster) |
| Sift4, names | **38.1** | distance-wasm 64.9 (1.7× faster), talisman 103 (2.7× faster) |
| Sift4, sentences | **157** | distance-wasm 217 (1.3× faster), talisman 564 (3.5× faster) |

\* Some results were different, so it is not counted as the fastest: talisman in 3 of 40, rapid-fuzzy in 2 of 40, distance-wasm in 6 of 40.

<!-- /bench:extra -->

![Graph: the time of each extra measure on the same pairs of strings, one row for each and one mark for each package that has it.](../images/extra.svg)

## Ranking a list by score

<!-- bench:ranking -->

Microseconds for each name looked up. Lower is better.

| Task | ludishtein | The others, and how ludishtein compares |
| --- | ---: | --- |
| The best of 1,000, Weighted ratio | **6.05** | RapidFuzz (all cores) 18.1 (2.9× faster), rapidfuzz-js 173 (28× faster), RapidFuzz (many at once) 251 (41× faster), RapidFuzz (one at a time) 257 (42× faster), rapid-fuzzy 675\* (111× faster) |
| The 5 best of 1,000, Weighted ratio | **61.3** | RapidFuzz (all cores) 22.8 (2.7× slower), rapidfuzz-js 253 (4.1× faster), RapidFuzz (many at once) 306 (4.9× faster), RapidFuzz (one at a time) 312 (5.0× faster), rapid-fuzzy 680\* (11× faster) |
| The best of 1,000, Ratio | **14.4** | RapidFuzz (all cores) 0.319 (46× slower), RapidFuzz (many at once) 4.22 (3.5× slower), RapidFuzz (one at a time) 19.1 (1.3× faster), rapidfuzz-js 23.2 (1.6× faster), rapid-fuzzy 61.0 (4.2× faster), string-metrics-wasm 110 (7.6× faster) |
| The 5 best of 1,000, Ratio | **18.9** | RapidFuzz (all cores) 0.422 (45× slower), RapidFuzz (many at once) 5.62 (3.4× slower), RapidFuzz (one at a time) 19.1 (about the same), rapidfuzz-js 32.0 (1.6× faster), rapid-fuzzy 65.5 (3.4× faster), string-metrics-wasm 118 (6.2× faster) |
| The best of 1,000, Levenshtein similarity | **17.5** | RapidFuzz (all cores) 0.592 (30× slower), RapidFuzz (many at once) 7.96 (2.3× slower), RapidFuzz (one at a time) 30.5 (1.7× faster), distance-wasm 57.2 (3.2× faster), rapid-fuzzy 73.7 (4.2× faster), rapidfuzz-js 74.1 (4.2× faster), string-metrics-wasm 127 (7.2× faster) |
| The 5 best of 1,000, Levenshtein similarity | **28.5** | RapidFuzz (all cores) 0.688 (42× slower), RapidFuzz (many at once) 9.47 (3.1× slower), RapidFuzz (one at a time) 34.6 (1.2× faster), distance-wasm 57.8 (2.0× faster), rapid-fuzzy 78.0 (2.7× faster), rapidfuzz-js 99.1 (3.4× faster), string-metrics-wasm 135 (4.7× faster) |
| The best of 10,000, Weighted ratio | **37.9** | RapidFuzz (all cores) 168 (4.4× faster), rapidfuzz-js 1,661 (43× faster), RapidFuzz (many at once) 2,393 (63× faster), RapidFuzz (one at a time) 2,408 (63× faster), rapid-fuzzy 6,902\* (182× faster) |
| The 5 best of 10,000, Weighted ratio | **203** | RapidFuzz (all cores) 224 (1.1× faster), rapidfuzz-js 2,405 (11× faster), RapidFuzz (one at a time) 2,954 (14× faster), RapidFuzz (many at once) 2,999 (14× faster), rapid-fuzzy 6,956\* (34× faster) |
| The best of 10,000, Ratio | **63.4** | RapidFuzz (all cores) 2.71 (24× slower), RapidFuzz (many at once) 38.1 (1.7× slower), RapidFuzz (one at a time) 203 (3.1× faster), rapidfuzz-js 237 (3.7× faster), rapid-fuzzy 648 (10× faster), string-metrics-wasm 1,113 (17× faster) |
| The 5 best of 10,000, Ratio | **121** | RapidFuzz (all cores) 2.97 (41× slower), RapidFuzz (many at once) 41.3 (3.0× slower), RapidFuzz (one at a time) 180 (1.4× faster), rapidfuzz-js 307 (2.5× faster), rapid-fuzzy 660 (5.4× faster), string-metrics-wasm 1,138 (9.3× faster) |
| The best of 10,000, Levenshtein similarity | **76.4** | RapidFuzz (all cores) 5.40 (15× slower), RapidFuzz (many at once) 75.3 (about the same), RapidFuzz (one at a time) 279 (3.6× faster), distance-wasm 556 (7.2× faster), rapidfuzz-js 639 (8.3× faster), rapid-fuzzy 803 (10× faster), string-metrics-wasm 1,294 (16× faster) |
| The 5 best of 10,000, Levenshtein similarity | **155** | RapidFuzz (all cores) 5.62 (28× slower), RapidFuzz (many at once) 78.9 (2.0× slower), RapidFuzz (one at a time) 312 (2.0× faster), distance-wasm 551 (3.5× faster), rapid-fuzzy 780 (5.0× faster), rapidfuzz-js 810 (5.2× faster), string-metrics-wasm 1,364 (8.7× faster) |

\* Some results were different, so it is not counted as the fastest: rapid-fuzzy in 4 of 12.

**Records of two fields**

Microseconds for each name looked up. Lower is better.

| Task | ludishtein | The others, and how ludishtein compares |
| --- | ---: | --- |
| The best of 1,000 names in two fields | **17.0** | RapidFuzz (all cores) 1.67 (11× slower), RapidFuzz (many at once) 6.20 (2.8× slower), RapidFuzz (one at a time) 45.7 (2.6× faster), distance-wasm 91.3 (5.3× faster), rapidfuzz-js 162 (9.5× faster), string-metrics-wasm 218 (12× faster), rapid-fuzzy 277 (16× faster) |
| The best of 10,000 names in two fields | **185** | RapidFuzz (all cores) 16.4 (12× slower), RapidFuzz (many at once) 63.6 (3.0× slower), RapidFuzz (one at a time) 441 (2.3× faster), distance-wasm 924 (4.9× faster), rapidfuzz-js 1,614 (8.7× faster), string-metrics-wasm 2,315 (12× faster), rapid-fuzzy 2,894 (15× faster) |

<!-- /bench:ranking -->

![Graph: the time to find the best score in a list of names, one mark for each package.](../images/ranking.svg)

The records are names in two fields, a family name and a given name. [`recordRanker`](extra-measures.md#records) searches them:

![Graph: the time to find the best record by two fields, one mark for each package that can.](../images/records.svg)

## The edits between two strings

<!-- bench:edit-operations -->

Nanoseconds for each pair. Lower is better.

| Task | ludishtein | The others, and how ludishtein compares |
| --- | ---: | --- |
| One by one, words | **69.2** | RapidFuzz (one at a time) 117 (1.6× faster), rapidfuzz-js 159 (2.3× faster) |
| One by one, names | **134** | RapidFuzz (one at a time) 161 (1.2× faster), rapidfuzz-js 267 (1.9× faster) |
| One by one, sentences | **780** | RapidFuzz (one at a time) 573 (1.4× slower), rapidfuzz-js 2,352 (3.0× faster) |
| Joined into blocks, words | **90.5** | RapidFuzz (one at a time) 170 (1.8× faster), rapidfuzz-js 224 (2.4× faster) |
| Joined into blocks, names | **162** | RapidFuzz (one at a time) 238 (1.4× faster), rapidfuzz-js 386 (2.3× faster) |
| Joined into blocks, sentences | **905** | RapidFuzz (one at a time) 734 (1.3× slower), rapidfuzz-js 2,729 (3.0× faster) |

<!-- /bench:edit-operations -->

![Graph: the time to list the edits between two strings, one mark for each package that can.](../images/edit-operations.svg)

## Build time and memory

An index takes time and memory before the first lookup. For a single lookup, use `closest`, which builds nothing.

<!-- bench:prepare -->

Milliseconds to prepare the list for lookups within 2 edits. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row. RapidFuzz prepares the words, and each lookup still compares all of them. The other packages build an index. Packages that prepare nothing are not shown.

| Package | Written in | 100 words | 1,000 words | 10,000 words | 100,000 words |
| --- | --- | ---: | ---: | ---: | ---: |
| RapidFuzz (many at once) | C++, Python | 0.00064 · 10× slower | 0.0038 · 51× slower | 0.045 · 39× slower | 0.490 · 18× slower |
| RapidFuzz (one at a time) | C++, Python | 0.00062 · 11× slower | 0.0038 · 52× slower | 0.047 · 38× slower | 0.501 · 18× slower |
| RapidFuzz (all cores) | C++, Python | 0.00063 · 11× slower | 0.0039 · 50× slower | 0.046 · 39× slower | 0.518 · 18× slower |
| **ludishtein** | TypeScript, WebAssembly | **0.0063** | **0.195** | **1.76** | **8.82** |
| mnemonist (Pass-Join) | JavaScript | 0.033 · 5.1× faster | 0.287 · 1.4× faster | 1.96 · 1.1× faster | 23.2 · 2.6× faster |
| mnemonist (BK-tree) | JavaScript | 0.016 · 2.5× faster | 0.254 · 1.3× faster | 3.66 · 2.0× faster | 58.9 · 6.6× faster |
| liblevenshtein | CoffeeScript | 0.136 · 21× faster | 0.877 · 4.5× faster | 9.71 · 5.5× faster | 89.0 · 10× faster |
| node-symspell | JavaScript | 0.231 · 36× faster | 3.23 · 16× faster | 46.6 · 26× faster | 760 · 86× faster |
| symspell-ts | TypeScript | 0.268 · 42× faster | 3.12 · 16× faster | 48.7 · 27× faster | 1,002 · 113× faster |
| spellchecker-wasm | Rust, WebAssembly | 0.930 · 146× faster | 4.15 · 21× faster | 39.5 · 22× faster | 492 · 55× faster |
| mnemonist (SymSpell) | JavaScript | 0.443 · 69× faster | 5.67 · 29× faster | 74.8 · 42× faster | 1,540 · 174× faster |

<!-- /bench:prepare -->

The memory that an index holds:

<!-- bench:memory -->

Megabytes that an index takes, for lookups within 2 edits, not counting the words themselves. Lower is better. "×" is compared with ludishtein.

| Package | 1,000 words | 10,000 words | 100,000 words |
| --- | ---: | ---: | ---: |
| rapidfuzz-js | 0.019 · 0.23× | 0.161 · 0.21× | 1.61 · 0.21× |
| RapidFuzz (many at once) | 0.058 · 0.73× | 0.574 · 0.74× | 5.60 · 0.72× |
| **ludishtein** | **0.079** | **0.772** | **7.78** |
| mnemonist (Pass-Join) | 0.276 · 3.5× | 1.82 · 2.4× | 10.3 · 1.3× |
| mnemonist (BK-tree) | 0.198 · 2.5× | 1.97 · 2.5× | 19.9 · 2.6× |
| liblevenshtein | 0.395 · 5.0× | 2.49 · 3.2× | 12.5 · 1.6× |
| symspell-ts | 2.07 · 26× | 17.0 · 22× | 92.6 · 12× |
| spellchecker-wasm | 3.00 · 38× | 17.6 · 23× | 127 · 16× |
| mnemonist (SymSpell) | 1.92 · 24× | 19.1 · 25× | 314 · 40× |
| node-symspell | 4.57 · 58× | 36.5 · 47× | 203 · 26× |

<!-- /bench:memory -->

## Bundle size

What each package adds to a web page, minified and gzipped:

<!-- bench:size -->

Kilobytes, minified and gzipped, of what the benchmarks use of each package, with its WebAssembly or native code. "Compared with" is the size next to the `matcher` of ludishtein.

| Package | Version | Written in | kB | Compared with `matcher` | Dependencies | Licence |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| leven | 4.1.0 | JavaScript | 0.603 | 0.05× | 0 | MIT |
| damerau-levenshtein | 1.0.8 | JavaScript | 0.689 | 0.06× | 0 | BSD-2-Clause |
| js-levenshtein | 1.1.6 | JavaScript | 0.757 | 0.07× | 0 | MIT |
| ukkonen | 2.2.0 | JavaScript | 0.845 | 0.08× | 0 | MIT |
| mnemonist (BK-tree) | 0.40.8 | JavaScript | 0.987 | 0.09× | 1 | MIT |
| fastest-levenshtein | 1.0.16 | TypeScript | 1.00 | 0.09× | 0 | MIT |
| **ludishtein**, `/small`, `distance` only | 1.1.0 | TypeScript | 1.01 | 0.09× | 0 | MIT |
| talisman | 1.1.6 | JavaScript | 1.07 | 0.10× | 6 | MIT |
| levenjs | 0.2.0 | JavaScript | 1.19 | 0.11× | 0 | MIT |
| **ludishtein**, `/small` | 1.1.0 | TypeScript | 1.76 | 0.16× | 0 | MIT |
| mnemonist (Pass-Join) | 0.40.8 | JavaScript | 1.98 | 0.18× | 1 | MIT |
| mnemonist (SymSpell) | 0.40.8 | JavaScript | 2.11 | 0.19× | 1 | MIT |
| didyoumean2 | 7.0.4 | TypeScript | 2.88 | 0.26× | 3 | MIT |
| fastest-damerau-levenshtein | 2.0.3 | TypeScript | 2.96 | 0.27× | 0 | MIT |
| symspell-ts | 0.0.2 | TypeScript | 5.22 | 0.47× | 0 | MIT |
| liblevenshtein | 2.0.4 | CoffeeScript | 5.43 | 0.49× | 0 | MIT |
| **ludishtein**, `distance` only | 1.0.0 | TypeScript, WebAssembly | 7.03 | 0.63× | 0 | MIT |
| **ludishtein**, `closest` only | 1.0.0 | TypeScript, WebAssembly | 8.29 | 0.74× | 0 | MIT |
| **ludishtein**, `matcher` only | 1.0.0 | TypeScript, WebAssembly | 11.2 | 1.0× | 0 | MIT |
| **ludishtein**, `splitter` only | 1.1.0 | TypeScript, WebAssembly | 11.8 | 1.1× | 0 | MIT |
| rapidfuzz-js | 0.13.0 | TypeScript | 19.6 | 1.8× | 0 | MIT |
| **ludishtein**, everything | 1.0.0 | TypeScript, WebAssembly | 23.6 | 2.1× | 0 | MIT |
| spellchecker-wasm | 0.4.0 | Rust, WebAssembly | 40.9 | 3.7× | 0 | MIT |
| distance-wasm | 0.0.8 | Rust, WebAssembly | 47.8 | 4.3× | 0 | MIT |
| node-symspell | 0.1.0 | JavaScript | 55.3 | 5.0× | 13 | MIT |
| string-metrics-wasm | 0.3.11 | Rust, WebAssembly | 135 | 12× | 0 | MIT |
| rapid-fuzzy | 2.3.2 | Rust, native | 1,137 | 102× | 0 | MIT |
| RapidFuzz | 4.0.1 | C++, Python | 1,291 | 116× | 0 | MIT |

RapidFuzz is the whole package for one system. Counted on 24 December 2026.

<!-- /bench:size -->

## Features

<!-- bench:features -->

**Measures of two strings**

| Measure | **ludishtein** | distance-wasm | rapidfuzz-js | RapidFuzz | talisman | rapid-fuzzy | string-metrics-wasm |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Levenshtein | ● | ● | ● | ● | ● | ● | ● |
| OSA (a swap as one edit) | ● |  | ● | ● | ● |  | ● |
| Damerau-Levenshtein | ● | ● | ● | ● |  | ● | ● |
| Indel | ● |  | ● | ● |  | ● | ● |
| LCSseq | ● | ● | ● | ● |  |  | ● |
| Hamming | ● | ● | ● | ● | ● | ● |  |
| Jaro | ● | ○ | ● | ● | ● | ● | ● |
| Jaro-Winkler | ● | ○ | ● | ● | ● | ● | ● |
| Levenshtein similarity | ● | ● | ● | ● |  | ● | ● |
| Ratio | ● |  | ● | ● |  | ● | ● |
| Partial ratio | ● |  | ● | ● |  | ○ | ○ |
| Token sort ratio | ● |  | ● | ● |  | ○ | ● |
| Token set ratio | ● |  | ● | ● |  | ○ | ○ |
| Token ratio | ● |  | ● | ● |  |  |  |
| Partial token sort ratio | ● |  | ● | ● |  |  |  |
| Partial token set ratio | ● |  | ● | ● |  |  |  |
| Partial token ratio | ● |  | ● | ● |  |  |  |
| Weighted ratio | ● |  | ● | ● |  | ○ |  |
| Quick ratio | ● |  |  | ● |  |  |  |
| Longest common substring | ● | ● |  |  | ● |  | ○ |
| Ratcliff-Obershelp | ● | ● |  |  | ● |  |  |
| Smith-Waterman | ● | ● |  | ● | ● |  |  |
| Needleman-Wunsch | ● | ● |  |  |  |  |  |
| Gotoh | ● | ● |  |  |  |  |  |
| Dice, single characters | ● | ● | ● |  |  |  |  |
| Dice, pairs of characters | ● |  | ● |  | ○ | ○ |  |
| Jaccard, single characters | ● | ● |  |  | ○ |  |  |
| Jaccard, pairs of characters | ● | ● |  |  |  |  |  |
| Cosine, single characters | ● | ○ | ● |  |  |  |  |
| Cosine, pairs of characters | ● | ○ | ● |  |  |  |  |
| Overlap | ● | ● |  |  | ○ |  |  |
| Tversky | ● | ● | ● |  | ○ |  |  |
| Bag distance | ● | ● |  |  | ● |  |  |
| Monge-Elkan | ● | ● |  |  | ○ |  |  |
| Match Rating Approach | ● | ○ |  |  | ● |  |  |
| Common prefix | ● | ● | ● | ● | ● |  |  |
| Common suffix | ● | ● | ● | ● | ● |  |  |
| Length | ● | ● |  |  | ● |  |  |
| Sift4 | ● | ● |  |  | ● |  |  |

● has it. ○ has it by a definition of its own, so its results are different.

With one or two measures: fastest-levenshtein (Levenshtein), js-levenshtein (Levenshtein), leven (Levenshtein), levenjs (Levenshtein), ukkonen (Levenshtein), fastest-damerau-levenshtein (Damerau-Levenshtein), damerau-levenshtein (OSA (a swap as one edit)), fast-levenshtein (Levenshtein), levenshtein-edit-distance (Levenshtein).

**What else each one does**

| Package | Version | Written in | Closest word in a list | Builds an index of the list | Several words, closest first | Looks up with a swap as one edit | Ignores case and accents | All near-duplicates in one call | Best of a list by a score | Records of several fields | The edits themselves | Takes a limit | Tells "over the limit" from "at the limit" | Many distances in one call | Uses all cores | Any measure by its name | From 0 to 1 as well | Types for TypeScript | Runs in a web page |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **ludishtein** | 1.0.0 | TypeScript, WebAssembly | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |  | ● | ● | ● | ● |
| fastest-levenshtein | 1.0.16 | TypeScript | ● |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● | ● |
| js-levenshtein | 1.1.6 | JavaScript |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |
| leven | 4.1.0 | JavaScript | ● |  |  |  |  |  |  |  |  | ● |  |  |  |  |  | ● | ● |
| levenjs | 0.2.0 | JavaScript |  |  |  |  |  |  |  |  |  | ● |  |  |  |  |  |  | ● |
| ukkonen | 2.2.0 | JavaScript |  |  |  |  |  |  |  |  |  | ● |  |  |  |  |  | ● | ● |
| talisman | 1.1.6 | JavaScript |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● | ● |
| rapidfuzz-js | 0.13.0 | TypeScript | ● | ● | ● | ● | ● | ● | ● |  | ● | ● | ● | ● |  |  | ● | ● | ● |
| rapid-fuzzy | 2.3.2 | Rust, native | ● |  |  |  |  |  | ● | ● |  | ● |  | ● |  |  | ● | ● |  |
| string-metrics-wasm | 0.3.11 | Rust, WebAssembly | ● |  | ● |  |  |  | ● |  |  |  |  |  |  | ● | ● | ● | ● |
| distance-wasm | 0.0.8 | Rust, WebAssembly |  |  |  |  |  |  | ● | ● |  |  |  |  |  | ● | ● | ● | ● |
| didyoumean2 | 7.0.4 | TypeScript | ● |  | ● |  | ● |  |  |  |  |  |  |  |  |  |  | ● | ● |
| symspell-ts | 0.0.2 | TypeScript | ● | ● | ● | ● |  |  |  |  |  |  |  |  |  |  |  | ● | ● |
| node-symspell | 0.1.0 | JavaScript | ● | ● | ● | ● |  |  |  |  |  |  |  |  |  |  |  |  | ● |
| mnemonist (SymSpell) | 0.40.8 | JavaScript | ● | ● | ● | ● |  |  |  |  |  |  |  |  |  |  |  | ● | ● |
| spellchecker-wasm | 0.4.0 | Rust, WebAssembly | ● | ● | ● | ● |  |  |  |  |  |  |  |  |  |  |  | ● | ● |
| mnemonist (Pass-Join) | 0.40.8 | JavaScript | ● | ● | ● |  |  |  |  |  |  |  |  |  |  |  |  | ● | ● |
| mnemonist (BK-tree) | 0.40.8 | JavaScript | ● | ● | ● |  |  |  |  |  |  |  |  |  |  |  |  | ● | ● |
| liblevenshtein | 2.0.4 | CoffeeScript | ● | ● | ● | ● |  |  |  |  |  |  |  |  |  |  |  |  | ● |
| fastest-damerau-levenshtein | 2.0.3 | TypeScript |  |  |  | ● |  |  |  |  |  |  |  |  |  |  |  | ● | ● |
| damerau-levenshtein | 1.0.8 | JavaScript |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |
| fast-levenshtein | 3.0.0 | JavaScript |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |
| levenshtein-edit-distance | 3.0.1 | JavaScript |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● | ● |
| RapidFuzz | 4.0.1 | C++, Python | ● | ● | ● | ● | ● | ● | ● |  | ● | ● | ● | ● | ● |  | ● |  |  |

A mark means that the package has a function or an option for it at this version. leven, levenjs and ukkonen take a limit and return the limit itself for anything over it.

Not included: StringZilla 5.3.2, no edit distance in the npm package (checked on 23 December 2026).

<!-- /bench:features -->

![Chart: a grid of measures and packages, with a mark where a package has the measure.](../images/features.svg)

## Tests

How many tests each package has:

<!-- bench:tests -->

| Package | Test functions | Version |
| --- | ---: | ---: |
| [rapidfuzz-js](https://github.com/sarunast/rapidfuzz-js) | 1,095 | 0.13.0 |
| [rapid-fuzzy](https://github.com/derodero24/rapid-fuzzy) | 921 | 2.3.2 |
| [mnemonist](https://github.com/yomguithereal/mnemonist) | 467 | 0.40.8 |
| **ludishtein** | 366 | 1.0.0 |
| [rapidfuzz](https://github.com/rapidfuzz/RapidFuzz) | 338 | 4.0.1 |
| [talisman](https://github.com/yomguithereal/talisman) | 237 | the newest source |
| [symspell-ts](https://github.com/pjlsergeant/symspell-ts) | 53 | the newest source |
| [spellchecker-wasm](https://github.com/justinwilaby/spellchecker-wasm) | 31 | 0.4.0 |
| [didyoumean2](https://github.com/foray1010/didyoumean2) | 20 | 7.0.4 |
| [damerau-levenshtein](https://github.com/tad-lispy/node-damerau-levenshtein) | 18 | 1.0.8 |
| [@nlptools/distance-wasm](https://github.com/DemoMacro/nlptools) | 17 | the newest source |
| [@3leaps/string-metrics-wasm](https://github.com/3leaps/string-metrics-wasm) | 13 | 0.3.11 |
| [levenjs](https://github.com/mammothb/levenjs) | 5 | 0.2.0 |
| [ukkonen](https://github.com/sunesimonsen/ukkonen) | 5 | 2.2.0 |
| [levenshtein-edit-distance](https://github.com/words/levenshtein-edit-distance) | 4 | 3.0.1 |
| [leven](https://github.com/sindresorhus/leven) | 3 | 4.1.0 |
| [fastest-levenshtein](https://github.com/ka-weihe/fastest-levenshtein) | 2 | the newest source |
| [js-levenshtein](https://github.com/gustf/js-levenshtein) | 1 | 1.1.6 |

Counted on 24 December 2026 in the source of each package, in the same way for all: every `test(…)` and `it(…)`, and `def test_…` in Python. One of them can check a single pair or thousands. mnemonist and RapidFuzz have more in them than what is benchmarked here.

Not counted, because their tests are written in a form of their own: liblevenshtein, fastest-damerau-levenshtein, fast-levenshtein.

<!-- /bench:tests -->

More tests do not make a package better by themselves. The [FAQ](questions.md#how-do-you-know-the-results-are-right) says what the tests of this one check.

## On other computers

The graphs on this page are from one computer. Here are some of the same benchmarks on others. Ubuntu runs in a virtual machine.

<!-- bench:machines -->

The same tests on each of them. In a cell: ludishtein, the fastest of the others there, and how ludishtein compares.

| Task | Apple M5 Max, macOS 27.0.1 | Apple M5 Max, Ubuntu 24.04.5 LTS in a virtual machine | Apple M2, macOS 27.2 |
| --- | ---: | ---: | ---: |
| English words (20,377), within 2 edits | **0.514 µs** · RapidFuzz (all cores) 3.24 µs · **6.3× faster** | **0.556 µs** · RapidFuzz (all cores) 3.44 µs · **6.1× faster** | **0.736 µs** · RapidFuzz (all cores) 13.7 µs · **18× faster** |
| Japanese words in kana (23,101), within 2 edits | **0.744 µs** · RapidFuzz (all cores) 3.60 µs · **4.8× faster** | **0.898 µs** · RapidFuzz (all cores) 4.02 µs · **4.4× faster** | **1.05 µs** · RapidFuzz (all cores) 14.8 µs · **14× faster** |
| A large English dictionary (527,291), within 2 edits | **5.29 µs** · symspell-ts 50.3 µs · **9.5× faster** | **4.53 µs** · symspell-ts 51.5 µs · **11× faster** | **6.83 µs** · symspell-ts 65.4 µs · **9.5× faster** |
| 10,000 order numbers with a common prefix, within 2 edits | **5.21 µs** · RapidFuzz (all cores) 6.28 µs · **1.2× faster** | **5.36 µs** · RapidFuzz (all cores) 7.22 µs · **1.3× faster** | **7.68 µs** · RapidFuzz (all cores) 25.2 µs · **3.2× faster** |
| 10,000 Japanese names, every pair within 2 edits | **7.15 ms** · RapidFuzz (all cores) 10.8 ms · **1.5× faster** | **7.32 ms** · RapidFuzz (all cores) 13.2 ms · **1.7× faster** | **10.9 ms** · RapidFuzz (all cores) 48.1 ms · **4.4× faster** |
| The best of 10,000, Weighted ratio | **37.9 µs** · RapidFuzz (all cores) 168 µs · **4.4× faster** | **39.7 µs** · RapidFuzz (all cores) 177 µs · **4.4× faster** | **58.1 µs** · RapidFuzz (all cores) 703 µs · **12× faster** |
| 8 characters, a few typos | **16.5 ns** · js-levenshtein 16.0 ns · **about the same** | **18.7 ns** · js-levenshtein 17.2 ns · **about the same** | **34.3 ns** · js-levenshtein 33.2 ns · **about the same** |
| 256 characters, a few typos | **1.62 µs** · RapidFuzz (many at once) 1.85 µs · **1.1× faster** | **1.66 µs** · RapidFuzz (many at once) 1.62 µs · **about the same** | **2.73 µs** · RapidFuzz (many at once) 2.81 µs · **about the same** |

Apple M5 Max, macOS 27.0.1, Node 26.15.1, 24 December 2026, 18 cores; Apple M5 Max, Ubuntu 24.04.5 LTS in a virtual machine, Node 26.15.1, 24 December 2026, 16 cores; Apple M2, macOS 27.2, Node 26.13.0, 24 December 2026, 8 cores (provisional: it was busy with other work).

<!-- /bench:machines -->

![Graph: the same lookups on several computers, with ludishtein and the fastest of the others on each.](../images/machines.svg)

## Run it yourself

To see it on your own computer, this command measures this package beside five others. It takes well under a minute and prints one table, with the rows where another package is ahead:

```sh
npx -p @johnmorrisdotca/ludishtein -p fastest-levenshtein@1.0.16 -p leven@4.1.0 -p js-levenshtein@1.1.6 -p rapidfuzz-js@0.13.0 -p symspell-ts@0.0.2 ludishtein-bench
```

npm fetches the packages; the benchmark itself uses no network, starts no other program and writes no file. A package that you leave out of the command is left out of the table. The words are made up, so the figures differ from those on this page, which come from the full benchmarks below.

```sh
git clone https://github.com/johnmorrisdotca/ludishtein
cd ludishtein
pnpm install
npm ci --prefix compare --ignore-scripts
pnpm bench
```

`pnpm bench list` runs one benchmark. To include RapidFuzz, install it with `pip install RapidFuzz==4.0.1 numpy==2.5.5` and add `--python python3`. These are the versions that were measured. To use your own words instead of the large dictionary, add `--words my-words.txt`, with one word to a line. A benchmark on your own words tells you more than any on this page.

You can also run benchmarks in your browser. The [demo](https://johnmorrisdotca.github.io/ludishtein/) has a tab called Benchmarks, with more than 70 tests against the JavaScript packages.

## What the benchmarks do not show

- **Your computer.** Times differ from one computer to the next. Where two packages are close, the order can change too.
- **Your data.** Entries much longer than a word, or in a script that was not tested, can behave differently.
- **Other processors.** All of these computers have ARM processors made by Apple, and Ubuntu ran on one of them, in a virtual machine. Nothing was measured on an Intel or AMD processor. RapidFuzz can use wider registers there, so it may do better.
- **Real typos.** The typos are generated. People make some mistakes more often than others, and misspell some words more often than others.
- **The choice of tests.** The counts depend on how many rows each benchmark has: about one test in five comes from RapidFuzz's own benchmark of its ratios. And finding a word in a long list with a low limit is what this package was made for, so the largest differences are there.
- **Different languages.** A time includes the language and the way a package is called: JavaScript that is compiled while it runs, WebAssembly, or C++ called from Python. A difference in time is not only a difference in method.
- **Different designs.** RapidFuzz's `Matcher` works with any of its scores and compares every choice, on as many cores as you like. `matcher` in this package is an index for one distance. That is why it can skip most of the list, and why it is faster at that task.
- **Bias.** These benchmarks were written together with this package, by people who know it better than the others, and this package was improved with their help. The others were not. If yours could be used better, please [open an issue](https://github.com/johnmorrisdotca/ludishtein/issues), and it will be measured again.

## The small import

`@johnmorrisdotca/ludishtein/small` has `distance` and `closest` alone, for a web page where every kilobyte counts: its size is in [the table of sizes](#bundle-size). Here is its time beside the main import and the packages that compare two words. A figure in bold is that of the small import. It is not the fastest everywhere: in this table fastest-levenshtein is faster on unrelated words of 4 letters, ukkonen on strings of 1,024 letters with a few typing mistakes, and js-levenshtein, by a little, on strings of 16 letters with a few typing mistakes. On most of the tests the main import is faster than fastest-levenshtein and ukkonen.

<!-- bench:small -->

Time for one call. Lower is better.

| Test | ludishtein/small | ludishtein | fastest-levenshtein | js-levenshtein | leven | levenjs | ukkonen |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Unrelated, 4 letters (ns) | **20.6** | 15.0 | 17.1 | 28.8 | 65.6 | 22.3 | 102 |
| Unrelated, 8 letters (ns) | **34.4** | 28.4 | 38.0 | 64.6 | 134 | 42.5 | 216 |
| Unrelated, 16 letters (ns) | **57.9** | 50.2 | 77.5 | 203 | 485 | 98.1 | 609 |
| Unrelated, 32 letters (ns) | **118** | 104 | 155 | 963 | 2,134 | 228 | 2,181 |
| Unrelated, 64 letters (ns) | **443** | 268 | 711 | 3,898 | 8,361 | 848 | 7,956 |
| Unrelated, 256 letters (ns) | **5,736** | 2,178 | 11,800 | 60,640 | 128,500 | 12,260 | 114,800 |
| Unrelated, 1024 letters (ns) | **84,030** | 19,700 | 181,700 | 950,300 | 2,021,000 | 187,000 | 1,834,000 |
| Typing mistakes, 16 letters (ns) | **33.2** | 39.4 | 62.2 | 31.0 | 52.0 | 37.8 | 72.3 |
| Typing mistakes, 64 letters (ns) | **307** | 229 | 578 | 1,319 | 2,368 | 363 | 322 |
| Typing mistakes, 1024 letters (ns) | **55,740** | 10,200 | 105,100 | 569,700 | 987,800 | 101,000 | 25,520 |
| Closest of 10,000 words, within 2 (µs) | **84.7** | 77.7 | 179 | 334 | 291 | 179 | 257 |

Apple M5 Max with 18 cores, macOS 27.0.1, Node 26.15.1, 25 December 2026. ludishtein/small 1.1.0, ludishtein 1.1.0, fastest-levenshtein 1.0.16, js-levenshtein 1.1.6, leven 4.1.0, levenjs 0.2.0, ukkonen 2.2.0. Each uses one core.

<!-- /bench:small -->

## Splitting words and common words

`splitter` splits words written without spaces, with typing mistakes allowed, and the `counts` option chooses between words equally close by how common they are.

SymSpell does both. Here are its two JavaScript ports beside this package, all with the same words and counts. SymSpell is shown with 0, 1 and 2 edits, because it splits best with a different number for typed text with and without mistakes.

With edits its counts are multiplied by 300, the factor that was right most often on other sentences: its method depends on how large the counts are, and with the counts as they come it got under half of the sentences with no mistakes right.

<!-- bench:split -->

1,000 sentences from the documents of this repository, typed without spaces, with a dictionary of 82,834 words and their counts. "Edits" is the most in one word. Mistakes are one in that many letters.

| Package and edits | Sentences right, mistakes none | Sentences right, mistakes 1 in 20 | Sentences right, mistakes 1 in 8 | Words right, mistakes none | Words right, mistakes 1 in 20 | Words right, mistakes 1 in 8 | ms a sentence, mistakes none | ms a sentence, mistakes 1 in 20 | ms to get ready |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein**, 1 edit | 95.5% | 51.0% | 14.3% | 98.9% | 89.8% | 72.8% | 0.086 | 0.093 | 54.7 |
| **ludishtein**, 2 edits | 95.5% | 53.0% | 20.5% | 98.9% | 90.4% | 76.4% | 0.229 | 0.287 | 51.5 |
| symspell-ts, 0 edits | 95.5% | 2.0% | 0.8% | 98.9% | 68.8% | 46.2% | 0.076 | 0.083 | 286 |
| symspell-ts, 1 edit, counts × 300 | 76.4% | 33.4% | 7.5% | 93.5% | 80.9% | 63.0% | 0.480 | 0.490 | 275 |
| symspell-ts, 2 edits, counts × 300 | 76.3% | 33.1% | 10.4% | 93.5% | 80.9% | 65.0% | 2.41 | 2.43 | 997 |
| node-symspell, 0 edits | 95.5% | 2.0% | 0.8% | 98.9% | 67.9% | 44.8% | 0.082 | 0.088 | 251 |
| node-symspell, 1 edit, counts × 300 | 76.4% | 33.4% | 7.5% | 93.5% | 80.9% | 63.0% | 0.464 | 0.482 | 293 |
| node-symspell, 2 edits, counts × 300 | 76.3% | 33.1% | 10.4% | 93.5% | 80.9% | 65.0% | 2.39 | 2.35 | 751 |

Apple M5 Max with 18 cores, macOS 27.0.1, Node 26.15.1, 25 December 2026. ludishtein 1.1.0, symspell-ts 0.0.2, node-symspell 0.1.0. Each uses one core.

<!-- /bench:split -->

With no mistakes, every package at its best splits the same share of the sentences correctly. There symspell-ts with 0 edits takes a little less time than this package, and it also does with mistakes, but it cannot correct one. The sentences come from technical writing about this package, so other texts will give other figures. All the words in them are in the dictionary.

With edits, SymSpell stays behind this package in these sentences, because it changes words that were typed correctly.

With 1 edit and the counts multiplied by 300, `tryityourselfsection` becomes "try it your self section", and `thereisnofourthcase` becomes "the re is no fourth case". With the counts as they come, it drops short words instead: in `makestwowordsthesamealookupreturnsthefirst` the "a" before "lookup" is lost.

The likely reason is that its method weighs each count against a fixed total: large counts favour more words, and small counts favour fewer.

The second table is for single words.

<!-- bench:common -->

5,000 words of four letters or more, each drawn as often as it is used and typed with one mistake, then 5,000 with two. Each is asked for the closest word of 82,834, within 2 edits, with a swap of two letters as one. A higher share and a lower time are better.

| Package | Right, one mistake | Right, two | µs, one mistake | µs, two | ms to get ready |
| --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein**, without counts | 66.1% | 43.0% | 0.508 | 1.92 | 37.8 |
| **ludishtein**, with counts | 84.8% | 64.1% | 0.423 | 1.51 | 43.3 |
| symspell-ts | 84.8% | 64.1% | 4.21 | 10.5 | 844 |
| node-symspell | 84.8% | 64.1% | 3.88 | 9.85 | 686 |

Apple M5 Max with 18 cores, macOS 27.0.1, Node 26.15.1, 25 December 2026. ludishtein 1.1.0, symspell-ts 0.0.2, node-symspell 0.1.0. Each uses one core.

<!-- /bench:common -->

With the same list and counts, the three are right equally often, as they follow the same rule: the fewest edits, then the commonest word.

Not covered: a space typed in the wrong place inside a word, capital letters and punctuation, and which words are likely to follow each other. SymSpell's `lookupCompound` handles wrong spaces and can use pairs of words; this package has nothing like it.

## When to use another package

| Task | Package |
|---|---|
| "Did you mean?", near-duplicates, or a score for phrases, in JavaScript | This one |
| The same in Python or C++, in a project that needs a package with years of use | [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz) |
| Every score of a large table, on many cores, or arrays that are not text | RapidFuzz |
| Many pairs of strings of about 64 characters | RapidFuzz: see [the benchmark](#two-long-strings) |
| Edits with different weights, in JavaScript | [rapidfuzz-js](https://github.com/sarunast/rapidfuzz-js) |
| Spelling suggestions that use word frequency, or words written without a space | This one: [splitting words and common words](#splitting-words-and-common-words) |
| Correcting a whole line with spaces typed in the wrong places | [SymSpell](https://github.com/wolfgarbe/SymSpell) |
| Search in documents, a word at a time | [MiniSearch](https://github.com/lucaong/minisearch) |
| Search as in `fzf`: a few letters of a name, in order | [rapid-fuzzy](https://github.com/derodero24/rapid-fuzzy) |
| Search in the fields of objects | [Fuse.js](https://github.com/krisk/Fuse), or [quickfuse](https://github.com/rajat12826/quickfuse), a new Rust version with the same interface (published in December 2026, not tested here) |
| Phonetic codes, stemmers and other language tools | [Talisman](https://github.com/Yomguithereal/talisman) |
| Only a distance or a closest word, in a download of under 2 kB | This one: [the small import](#the-small-import) |
| The fewest possible bytes, where size matters more than speed. [The sizes](#bundle-size) show which packages are smaller than the small import | [leven](https://github.com/sindresorhus/leven) or [js-levenshtein](https://github.com/gustf/js-levenshtein) |

## Acknowledgements

Thank you to the authors of every package here. fastest-levenshtein showed how fast plain JavaScript can compare two short words, and this package uses the method that it is known for, by Myers. The scores come from RapidFuzz. [References and credits](references.md#the-packages-in-the-benchmarks) names every package, with its licence.
