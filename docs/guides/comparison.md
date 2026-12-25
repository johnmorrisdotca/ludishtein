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
| Closest word in a list | 73 of 73 | 71 of 73 | 58 of 73 |
| Comparing two strings | 10 of 14 | 7 of 14 | 7 of 14 |
| Comparing two strings with a limit | 29 of 32 | 15 of 32 | 15 of 32 |
| Similarity scores | 75 of 76 | 42 of 76 | 37 of 76 |
| Near-duplicates and batch distances | 5 of 5 | 4 of 5 | 3 of 5 |
| Edit operations | 6 of 6 | 4 of 6 | 4 of 6 |
| The benchmarks that other packages publish | 177 of 179 | 141 of 179 | 141 of 179 |
| **All tests**, with the extra measures and preparing the list | 418 of 429 | 321 of 429 | 302 of 429 |

<!-- /bench:summary -->

![Graph: every test as a dot, by how many times faster or slower ludishtein was than the fastest of the other packages.](../images/every-test.svg)

"Fastest" means the fastest of the packages measured, on this computer:

<!-- bench:machine -->

Apple M5 Max with 18 cores, macOS 27.0.1, Node 26.15.1, 25 December 2026. ludishtein 1.2.0, RapidFuzz 4.0.1 on Python 3.15.3, fastest-levenshtein 1.0.16, js-levenshtein 1.1.6, leven 4.1.0, levenjs 0.2.0, ukkonen 2.2.0, talisman 1.1.6, rapidfuzz-js 0.13.0, rapid-fuzzy 2.3.2, @3leaps/string-metrics-wasm 0.3.11, @nlptools/distance-wasm 0.0.8, didyoumean2 7.0.4, symspell-ts 0.0.2, node-symspell 0.1.0, mnemonist 0.40.8, spellchecker-wasm 0.4.0, liblevenshtein 2.0.4, fastest-damerau-levenshtein 2.0.3, damerau-levenshtein 1.0.8, fast-levenshtein 3.0.0, levenshtein-edit-distance 3.0.1.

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

No time here is exact. Between the fastest and the slowest round of a test, the difference is typically 4% of the median, and in one test of ten it is more than 16%. Each test measured ludishtein twice, at the start and at the end. The two times typically differ by 2%, but in one test of six by more than 5%, and in one of 19 by more than 10%. So a difference of less than 10% is called "about the same": it does not show which package is faster. The result files have the median, the fastest and the slowest round of every time.

<!-- /bench:exact -->

## Where other packages are faster

This table is generated from the results of every benchmark.

<!-- bench:slower -->

The number of timed tests in which ludishtein was fastest. The first column compares like with like: JavaScript packages, each on 1 core, as ludishtein is. The other two compare the JavaScript version of ludishtein with C++. Its C++ and Rust versions are compared with C++ and Rust packages: see [Languages](languages.md).

| Where | The other npm packages | And RapidFuzz on 1 core | And RapidFuzz on all cores |
| --- | ---: | ---: | ---: |
| Apple M5 Max (macOS 27.0) | 418 of 429 | 321 of 429 | 302 of 429 |
| Apple M5 Max (Ubuntu 24.04, virtual machine) | 420 of 429 | 314 of 429 | 300 of 429 |
| Apple M2 (macOS 27.2) | 411 of 429 | 297 of 429 | 284 of 429 |
| the runtimes and browsers | 14 of 14 | 14 of 14 | 14 of 14 |

In 4 of the 429 tests on the Apple M5 Max (macOS 27.0), no other npm package returns only correct results, and ludishtein counts as the fastest.

Counted separately, each against packages of its own language on the same number of cores: the C++ version was fastest in 45 of 45 tests, and the Rust version was fastest in 19 of 19 tests. The C++ version is called from Python, as RapidFuzz is. [The Python README](https://github.com/johnmorrisdotca/ludishtein/blob/main/native/python/README.md#benchmarks--ベンチマーク) covers many more tests, and lists every one in which another package is faster.

One row for each benchmark with a test in which another package was faster, showing the widest gap. "Slower in" counts all such tests, on every computer.

| Benchmark | Slower in | Widest gap | Fastest | Written in | Computer | Cores | How much faster |
| --- | --- | --- | --- | --- | --- | ---: | ---: |
| Batch distances | 4 of 6 | One word against 20,377 | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **174×** |
| RapidFuzz's own benchmark, every distance | 3 of 3 | 1,000 words against 100,000 | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **121×** |
| Preparing the list | 12 of 12 | 1,000 words, within 2 edits | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **58×** |
| The best names by a score | 27 of 36 | The best of 10,000, Ratio | RapidFuzz (all cores) | C++, Python | Apple M5 Max (Ubuntu 24.04, virtual machine) | 16 | **30×** |
| The closest word, harder cases | 13 of 42 | 10,000 order numbers, no close match, no limit | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **23×** |
| The best record by two fields | 6 of 6 | The best of 10,000 names in two fields | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **12×** |
| Are two strings within a limit? | 52 of 96 | 1,000 characters, a few typos, limit 1 | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **6.1×** |
| More kinds of lookup | 7 of 15 | The 5 closest words, no limit | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **4.6×** |
| A few lookups in a new list | 7 of 18 | 10 lookups in 10,000 words | RapidFuzz (all cores) | C++, Python | Apple M2 (macOS 27.2) | 8 | **3.7×** |
| The closest word, by the size of the list | 15 of 36 | 100 words, within 2 edits | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **3.6×** |
| Every measure, on two strings | 38 of 96 | Hamming, sentences | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **3.1×** |
| RapidFuzz's own benchmark of its ratios | 97 of 252 | Ratio, 511 characters | RapidFuzz (many at once) | C++, Python | Apple M5 Max (macOS 27.0) | 1 | **2.7×** |
| distance-wasm's own benchmark | 7 of 99 | LCSseq, long strings | RapidFuzz (one at a time) | C++, Python | Apple M2 (macOS 27.2) | 1 | **2.6×** |
| Every ratio, on two strings | 54 of 90 | Ratio, paragraphs | RapidFuzz (many at once) | C++, Python | Apple M5 Max (macOS 27.0) | 1 | **2.0×** |
| levenjs's own benchmark | 3 of 24 | A long text, few differences, limit 3 | RapidFuzz (one at a time) | C++, Python | Apple M5 Max (Ubuntu 24.04, virtual machine) | 1 | **2.0×** |
| Two short strings | 12 of 24 | 31 characters, a few typos | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **1.8×** |
| The edits that turn one string into another | 6 of 18 | One by one, sentences | RapidFuzz (one at a time) | C++, Python | Apple M5 Max (Ubuntu 24.04, virtual machine) | 1 | **1.6×** |
| Two long strings | 11 of 18 | 64 characters, a few typos | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **1.6×** |
| fastest-levenshtein's own benchmark | 10 of 27 | 64 characters | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **1.4×** |
| Every near-duplicate in a list | 3 of 9 | 1,000 Japanese names, every pair within 2 edits | RapidFuzz (all cores) | C++, Python | Apple M5 Max (macOS 27.0) | 18 | **1.3×** |
| The extra measures, on two strings | 7 of 120 | Length, sentences | talisman | JavaScript | Apple M2 (macOS 27.2) | 1 | **1.3×** |
| ukkonen's own benchmark | 2 of 21 | A sentence, few differences | RapidFuzz (one at a time) | C++, Python | Apple M5 Max (Ubuntu 24.04, virtual machine) | 1 | **1.2×** |
| js-levenshtein's own benchmark | 2 of 9 | 100 sentences | RapidFuzz (many at once) | C++, Python | Apple M2 (macOS 27.2) | 1 | **1.1×** |
| rapidfuzz-js's own benchmark | 3 of 12 | 8 characters | js-levenshtein | JavaScript | Apple M5 Max (Ubuntu 24.04, virtual machine) | 1 | **tied** |

Each test counts once for each of the 4 set-ups, so these are 401 results. In 82 of them, the fastest was RapidFuzz on all cores. It takes many lookups at once and shares them among the cores; ludishtein does them one after another, on one core.

In 35 of the 401, the difference was under 5%. They are still counted as slower.

Faster, but with some different results, and so not counted: string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 15 characters, 1.7×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 31 characters, 2.1×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 95 characters, 3.9×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 191 characters, 4.3×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 255 characters, 4.4×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 127 characters, 4.2×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 383 characters, 4.3×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 511 characters, 4.2×); string-metrics-wasm (RapidFuzz's own benchmark of its ratios, Partial ratio, 63 characters, 4.3×).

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
| **ludishtein** | TypeScript, WebAssembly | 0.523 µs |  |
| RapidFuzz (all cores) | C++, Python | 3.40 µs | **6.5× faster** |
| symspell-ts | TypeScript | 20.1 µs | **38× faster** |
| node-symspell | JavaScript | 23.1 µs | **44× faster** |
| RapidFuzz (many at once) | C++, Python | 46.5 µs | **88× faster** |
| mnemonist (Pass-Join) | JavaScript | 48.9 µs | **93× faster** |
| mnemonist (SymSpell) | JavaScript | 65.9 µs | **125× faster** |
| spellchecker-wasm | Rust, WebAssembly | 110 µs | **209× faster** |
| RapidFuzz (one at a time) | C++, Python | 186 µs | **355× faster** |
| fastest-levenshtein | TypeScript | 358 µs | **683× faster** |
| levenjs | JavaScript | 363 µs | **694× faster** |
| liblevenshtein | CoffeeScript | 395 µs | **755× faster** |
| rapidfuzz-js | TypeScript | 470 µs | **899× faster** |
| mnemonist (BK-tree) | JavaScript | 487 µs | **932× faster** |
| distance-wasm | Rust, WebAssembly | 520 µs | **995× faster** |
| js-levenshtein | JavaScript | 587 µs | **1,123× faster** |
| leven | JavaScript | 605 µs | **1,156× faster** |
| didyoumean2 | TypeScript | 678 µs | **1,296× faster** |
| ukkonen | JavaScript | 709 µs | **1,356× faster** |
| talisman | JavaScript | 790 µs | **1,510× faster** |
| string-metrics-wasm | Rust, WebAssembly | 1,105 µs | **2,114× faster** |
| rapid-fuzzy | Rust, native | 1,395 µs | **2,668× faster** |

On 23,101 Japanese words in kana, ludishtein is again the fastest, 5.0× faster than RapidFuzz (all cores).

Words: English words: SCOWL (its own licence), from `@johnmorrisdotca/kotoba` 1.15.1; Japanese words in kana: JMdict (CC BY-SA 4.0), from `@johnmorrisdotca/jisho` 2.13.0.

<!-- /bench:headline -->

## The closest word in a list

Real words and names. Each query has one or two typos.

<!-- bench:real-lists -->

Microseconds for each lookup. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Task | ludishtein | Fastest of the others | RapidFuzz at its best | ludishtein is |
| --- | ---: | ---: | ---: | ---: |
| English words (20,377), within 2 edits | **0.523** | RapidFuzz (all cores) 3.40 | RapidFuzz (all cores) 3.40 · 6.5× faster | **6.5× faster** |
| French words (14,993), within 2 edits | **0.782** | RapidFuzz (all cores) 2.57 | RapidFuzz (all cores) 2.57 · 3.2× faster | **3.2× faster** |
| German words (17,616), within 2 edits | **0.471** | RapidFuzz (all cores) 3.01 | RapidFuzz (all cores) 3.01 · 6.3× faster | **6.3× faster** |
| Japanese names in Latin letters (10,000), within 2 edits | **0.588** | RapidFuzz (all cores) 2.94 | RapidFuzz (all cores) 2.94 · 5.0× faster | **5.0× faster** |
| Cities of the world (4,788), within 2 edits | **0.498** | RapidFuzz (all cores) 0.839 | RapidFuzz (all cores) 0.839 · 1.6× faster | **1.6× faster** |
| A large English dictionary (527,291), within 2 edits | **4.59** | symspell-ts 48.5 | RapidFuzz (all cores) 99.6 · 21× faster | **10× faster** |
| Japanese words in kana (23,101), within 2 edits | **0.777** | RapidFuzz (all cores) 3.89 | RapidFuzz (all cores) 3.89 · 5.0× faster | **5.0× faster** |
| Japanese words as written (29,518), within 2 edits | **0.537** | RapidFuzz (all cores) 4.77 | RapidFuzz (all cores) 4.77 · 8.8× faster | **8.8× faster** |
| Japanese names in kanji (10,000), within 2 edits | **0.485** | RapidFuzz (all cores) 2.01 | RapidFuzz (all cores) 2.01 · 4.1× faster | **4.1× faster** |
| Cities of the world in Japanese (4,341), within 2 edits | **0.445** | RapidFuzz (all cores) 0.745 | RapidFuzz (all cores) 0.745 · 1.6× faster | **1.6× faster** |

**Other lists, within 2 edits**

| Package | Written in | English words (20,377) | French words (14,993) | German words (17,616) | Japanese names in Latin letters (10,000) | Cities of the world (4,788) | A large English dictionary (527,291) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.523** | **0.782** | **0.471** | **0.588** | **0.498** | **4.59** |
| RapidFuzz (all cores) | C++, Python | 3.40 · 6.5× faster | 2.57 · 3.2× faster | 3.01 · 6.3× faster | 2.94 · 5.0× faster | 0.839 · 1.6× faster | 99.6 · 21× faster |
| symspell-ts | TypeScript | 20.1 · 38× faster | 20.2 · 25× faster | 19.1 · 40× faster | 11.1 · 18× faster | 6.34 · 12× faster | 48.5 · 10× faster |
| node-symspell | JavaScript | 23.1 · 44× faster | 23.6 · 30× faster | 21.2 · 45× faster | 11.6 · 19× faster | 6.37 · 12× faster | 50.5 · 10× faster |
| mnemonist (Pass-Join) | JavaScript | 48.9 · 93× faster | 40.2 · 51× faster | 44.0 · 93× faster | 7.83 · 13× faster | 4.60 · 9.2× faster | 231 · 50× faster |
| RapidFuzz (many at once) | C++, Python | 46.5 · 88× faster | 33.6 · 43× faster | 39.7 · 84× faster | 40.6 · 69× faster | 11.1 · 22× faster | 1,350 · 293× faster |
| mnemonist (SymSpell) | JavaScript | 65.9 · 125× faster | 66.8 · 85× faster | 59.2 · 125× faster | 30.1 · 51× faster | 15.2 · 30× faster | could not |
| spellchecker-wasm | Rust, WebAssembly | 110 · 209× faster | 110 · 140× faster | 108 · 229× faster | could not | could not | 176 · 38× faster |
| RapidFuzz (one at a time) | C++, Python | 186 · 355× faster | 147 · 188× faster | 170 · 361× faster | 146 · 247× faster | 60.3 · 121× faster | 5,824 · 1,268× faster |
| liblevenshtein | CoffeeScript | 395 · 755× faster | 300 · 383× faster | 307 · 651× faster | 107 · 182× faster | 260 · 521× faster | 2,392 · 520× faster |
| levenjs | JavaScript | 363 · 694× faster | 290 · 370× faster | 327 · 695× faster | 296 · 502× faster | 94.9 · 190× faster | 10,183 · 2,217× faster |
| fastest-levenshtein | TypeScript | 358 · 683× faster | 279 · 356× faster | 297 · 630× faster | 354 · 601× faster | 94.9 · 190× faster | 10,630 · 2,314× faster |
| rapidfuzz-js | TypeScript | 470 · 899× faster | 362 · 463× faster | 430 · 913× faster | 263 · 447× faster | 99.5 · 199× faster | 9,734 · 2,119× faster |
| distance-wasm | Rust, WebAssembly | 520 · 995× faster | 387 · 495× faster | could not | 347 · 590× faster | could not | could not |
| mnemonist (BK-tree) | JavaScript | 487 · 932× faster | 380 · 486× faster | 388 · 823× faster | 202 · 344× faster | 127 · 255× faster | 16,895 · 3,678× faster |
| ukkonen | JavaScript | 709 · 1,356× faster | 509 · 651× faster | 571 · 1,212× faster | 390 · 664× faster | 137 · 274× faster | 13,719 · 2,987× faster |
| leven | JavaScript | 605 · 1,156× faster | 482 · 616× faster | 544 · 1,156× faster | 565 · 960× faster | 143 · 286× faster | 16,678 · 3,631× faster |
| js-levenshtein | JavaScript | 587 · 1,123× faster | 455 · 581× faster | 534 · 1,135× faster | 911 · 1,549× faster | 161 · 323× faster | 22,361 · 4,869× faster |
| didyoumean2 | TypeScript | 678 · 1,296× faster | 516 · 660× faster | 622 · 1,321× faster | 906 · 1,541× faster | 310 · 622× faster | 35,580 · 7,747× faster |
| string-metrics-wasm | Rust, WebAssembly | 1,105 · 2,114× faster | 837 · 1,070× faster | 1,148 · 2,439× faster | 521 · 886× faster | 229 · 459× faster | 24,899 · 5,421× faster |
| talisman | JavaScript | 790 · 1,510× faster | 594 · 759× faster | 693 · 1,472× faster | 1,518 · 2,582× faster | 215 · 432× faster | 31,497 · 6,858× faster |
| rapid-fuzzy | Rust, native | 1,395 · 2,668× faster | 909 · 1,163× faster | 1,117 · 2,372× faster | 573 · 974× faster | 254 · 509× faster | 36,302 · 7,904× faster |

**Japanese lists, within 2 edits**

| Package | Written in | Japanese words in kana (23,101) | Japanese words as written (29,518) | Japanese names in kanji (10,000) | Cities of the world in Japanese (4,341) |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.777** | **0.537** | **0.485** | **0.445** |
| RapidFuzz (all cores) | C++, Python | 3.89 · 5.0× faster | 4.77 · 8.8× faster | 2.01 · 4.1× faster | 0.745 · 1.6× faster |
| symspell-ts | TypeScript | 28.0 · 36× faster | 209 · 389× faster | 7.58 · 15× faster | 7.76 · 17× faster |
| node-symspell | JavaScript | 33.8 · 43× faster | 182 · 339× faster | 8.50 · 17× faster | 9.75 · 21× faster |
| RapidFuzz (many at once) | C++, Python | 52.2 · 67× faster | 63.4 · 118× faster | 27.0 · 55× faster | 9.68 · 21× faster |
| mnemonist (Pass-Join) | JavaScript | 53.8 · 69× faster | 399 · 742× faster | 15.3 · 31× faster | 6.74 · 15× faster |
| mnemonist (SymSpell) | JavaScript | 164 · 211× faster | 111 · 206× faster | 31.2 · 64× faster | 30.6 · 68× faster |
| spellchecker-wasm | Rust, WebAssembly | 134\* · 172× faster | 883\* · 1,644× faster | 28.2 · 58× faster | could not |
| fastest-levenshtein | TypeScript | 304 · 391× faster | 273 · 509× faster | 143 · 295× faster | 56.7 · 127× faster |
| RapidFuzz (one at a time) | C++, Python | 327 · 420× faster | 346 · 645× faster | 135 · 277× faster | 61.4 · 137× faster |
| levenjs | JavaScript | 351 · 451× faster | 374 · 697× faster | 178 · 366× faster | 63.9 · 143× faster |
| js-levenshtein | JavaScript | 463 · 595× faster | 436 · 812× faster | 236 · 486× faster | 87.0 · 195× faster |
| talisman | JavaScript | 561 · 721× faster | 471 · 876× faster | 295 · 609× faster | 106 · 239× faster |
| leven | JavaScript | 544 · 700× faster | 577 · 1,075× faster | 295 · 609× faster | 94.8 · 213× faster |
| mnemonist (BK-tree) | JavaScript | 425 · 546× faster | 832 · 1,549× faster | 275 · 566× faster | 96.9 · 217× faster |
| rapidfuzz-js | TypeScript | 588 · 756× faster | 754 · 1,405× faster | 364 · 751× faster | 98.5 · 221× faster |
| didyoumean2 | TypeScript | 716 · 921× faster | 649 · 1,209× faster | 241 · 498× faster | 175 · 392× faster |
| ukkonen | JavaScript | 680 · 874× faster | 816 · 1,519× faster | 418 · 863× faster | 119 · 268× faster |
| rapid-fuzzy | Rust, native | 1,420 · 1,827× faster | 1,531 · 2,852× faster | 846 · 1,746× faster | 241 · 541× faster |
| string-metrics-wasm | Rust, WebAssembly | 1,997 · 2,570× faster | 2,269 · 4,226× faster | 1,228 · 2,533× faster | 324 · 727× faster |
| liblevenshtein | CoffeeScript | 1,532 · 1,970× faster | 4,482 · 8,349× faster | 1,239 · 2,556× faster | 625 · 1,404× faster |
| distance-wasm | Rust, WebAssembly | could not | could not | could not | could not |

**Other lists, within 1 edit**

| Package | Written in | English words (20,377) | French words (14,993) | German words (17,616) | Japanese names in Latin letters (10,000) | Cities of the world (4,788) | A large English dictionary (527,291) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.332** | **0.249** | **0.218** | **0.318** | **0.203** | **0.853** |
| node-symspell | JavaScript | 1.63 · 4.8× faster | 1.66 · 6.6× faster | 1.66 · 7.6× faster | 2.08 · 6.5× faster | 1.58 · 7.7× faster | 4.35 · 5.0× faster |
| symspell-ts | TypeScript | 1.64 · 4.9× faster | 1.83 · 7.3× faster | 1.75 · 8.0× faster | 1.99 · 6.2× faster | 1.60 · 7.8× faster | 4.58 · 5.3× faster |
| mnemonist (Pass-Join) | JavaScript | 2.53 · 7.6× faster | 2.52 · 10× faster | 2.58 · 11× faster | 1.29 · 4.0× faster | 0.886 · 4.3× faster | 8.59 · 10× faster |
| mnemonist (SymSpell) | JavaScript | 2.17 · 6.5× faster | 2.32 · 9.3× faster | 2.36 · 10× faster | 2.59 · 8.1× faster | 2.88 · 14× faster | 4.79 · 5.6× faster |
| RapidFuzz (all cores) | C++, Python | 2.88 · 8.6× faster | 2.28 · 9.1× faster | 2.66 · 12× faster | 2.08 · 6.5× faster | 0.678 · 3.3× faster | 79.1 · 92× faster |
| spellchecker-wasm | Rust, WebAssembly | 4.09 · 12× faster | 3.64 · 14× faster | 3.44 · 15× faster | could not | could not | 7.77 · 9.1× faster |
| liblevenshtein | CoffeeScript | 39.2 · 117× faster | 34.2 · 137× faster | 34.9 · 160× faster | 17.2 · 54× faster | 37.2 · 182× faster | 203 · 237× faster |
| RapidFuzz (many at once) | C++, Python | 36.8 · 110× faster | 30.7 · 123× faster | 35.9 · 164× faster | 30.3 · 95× faster | 9.54 · 46× faster | 1,001 · 1,172× faster |
| mnemonist (BK-tree) | JavaScript | 74.1 · 223× faster | 77.5 · 311× faster | 70.9 · 325× faster | 28.2 · 88× faster | 27.9 · 137× faster | 1,387 · 1,625× faster |
| RapidFuzz (one at a time) | C++, Python | 138 · 415× faster | 108 · 433× faster | 126 · 577× faster | 84.4 · 265× faster | 37.9 · 186× faster | 4,183 · 4,901× faster |
| levenjs | JavaScript | 294 · 884× faster | 262 · 1,050× faster | 275 · 1,259× faster | 192 · 604× faster | 64.2 · 315× faster | 6,537 · 7,660× faster |
| distance-wasm | Rust, WebAssembly | 425 · 1,278× faster | 340 · 1,367× faster | could not | 252 · 791× faster | could not | could not |
| rapidfuzz-js | TypeScript | 416 · 1,251× faster | 315 · 1,264× faster | 357 · 1,637× faster | 153 · 481× faster | 61.4 · 301× faster | 5,723 · 6,706× faster |
| fastest-levenshtein | TypeScript | 272 · 818× faster | 263 · 1,056× faster | 291 · 1,336× faster | 258 · 810× faster | 68.0 · 334× faster | 7,407 · 8,679× faster |
| ukkonen | JavaScript | 547 · 1,647× faster | 433 · 1,740× faster | 480 · 2,199× faster | 247 · 777× faster | 89.2 · 438× faster | 8,345 · 9,778× faster |
| leven | JavaScript | 513 · 1,544× faster | 434 · 1,744× faster | 456 · 2,093× faster | 332 · 1,043× faster | 95.9 · 471× faster | 10,099 · 11,834× faster |
| js-levenshtein | JavaScript | 495 · 1,490× faster | 422 · 1,696× faster | 473 · 2,168× faster | 661 · 2,077× faster | 119 · 583× faster | 16,494 · 19,327× faster |
| rapid-fuzzy | Rust, native | 901 · 2,712× faster | 700 · 2,813× faster | 826 · 3,786× faster | 414 · 1,301× faster | 193 · 948× faster | 17,963 · 21,049× faster |
| string-metrics-wasm | Rust, WebAssembly | 929 · 2,796× faster | 776 · 3,118× faster | 1,002 · 4,596× faster | 394 · 1,239× faster | 179 · 879× faster | 16,090 · 18,854× faster |
| talisman | JavaScript | 647 · 1,946× faster | 557 · 2,239× faster | 616 · 2,825× faster | 1,069 · 3,360× faster | 160 · 784× faster | 23,602 · 27,657× faster |
| didyoumean2 | TypeScript | 618 · 1,860× faster | 526 · 2,112× faster | 591 · 2,709× faster | 883 · 2,774× faster | 293 · 1,439× faster | 35,448 · 41,538× faster |

**Japanese lists, within 1 edit**

| Package | Written in | Japanese words in kana (23,101) | Japanese words as written (29,518) | Japanese names in kanji (10,000) | Cities of the world in Japanese (4,341) |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.285** | **0.273** | **0.197** | **0.193** |
| symspell-ts | TypeScript | 2.13 · 7.4× faster | 2.64 · 9.6× faster | 1.49 · 7.5× faster | 1.38 · 7.1× faster |
| RapidFuzz (all cores) | C++, Python | 3.18 · 11× faster | 3.94 · 14× faster | 1.78 · 9.0× faster | 0.612 · 3.1× faster |
| node-symspell | JavaScript | 2.34 · 8.2× faster | 2.80 · 10× faster | 1.58 · 8.0× faster | 1.74 · 9.0× faster |
| mnemonist (Pass-Join) | JavaScript | 2.84 · 9.9× faster | 7.12 · 26× faster | 1.30 · 6.5× faster | 1.09 · 5.6× faster |
| mnemonist (SymSpell) | JavaScript | 4.48 · 15× faster | 6.28 · 23× faster | 1.56 · 7.8× faster | 1.96 · 10× faster |
| spellchecker-wasm | Rust, WebAssembly | 4.41 · 15× faster | 7.55\* · 27× faster | 1.71 · 8.7× faster | could not |
| RapidFuzz (many at once) | C++, Python | 40.6 · 142× faster | 56.8 · 208× faster | 23.7 · 120× faster | 6.93 · 35× faster |
| mnemonist (BK-tree) | JavaScript | 77.1 · 270× faster | 214 · 786× faster | 67.0 · 339× faster | 29.0 · 150× faster |
| RapidFuzz (one at a time) | C++, Python | 227 · 797× faster | 252 · 924× faster | 93.9 · 476× faster | 39.8 · 206× faster |
| fastest-levenshtein | TypeScript | 244 · 856× faster | 235 · 862× faster | 123 · 626× faster | 43.0 · 223× faster |
| levenjs | JavaScript | 282 · 987× faster | 334 · 1,227× faster | 152 · 769× faster | 50.3 · 261× faster |
| js-levenshtein | JavaScript | 374 · 1,311× faster | 378 · 1,385× faster | 204 · 1,034× faster | 68.4 · 355× faster |
| leven | JavaScript | 412 · 1,446× faster | 470 · 1,723× faster | 241 · 1,221× faster | 73.2 · 379× faster |
| talisman | JavaScript | 450 · 1,579× faster | 398 · 1,459× faster | 257 · 1,302× faster | 83.5 · 433× faster |
| rapidfuzz-js | TypeScript | 457 · 1,602× faster | 630 · 2,311× faster | 296 · 1,502× faster | 73.1 · 379× faster |
| ukkonen | JavaScript | 525 · 1,842× faster | 687 · 2,522× faster | 338 · 1,714× faster | 85.2 · 442× faster |
| liblevenshtein | CoffeeScript | 243 · 852× faster | 1,419 · 5,205× faster | 261 · 1,326× faster | 165 · 856× faster |
| didyoumean2 | TypeScript | 675 · 2,367× faster | 641 · 2,350× faster | 232 · 1,177× faster | 161 · 834× faster |
| rapid-fuzzy | Rust, native | 1,183 · 4,150× faster | 1,273 · 4,672× faster | 569 · 2,889× faster | 189 · 983× faster |
| string-metrics-wasm | Rust, WebAssembly | 1,801 · 6,316× faster | 2,033 · 7,459× faster | 1,048 · 5,322× faster | 265 · 1,378× faster |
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
| **ludishtein** | TypeScript, WebAssembly | **0.142** | **0.259** | **0.223** | **0.361** |
| RapidFuzz (all cores) | C++, Python | 0.062 · 2.4× slower | 0.186 · 1.4× slower | 1.36 · 6.0× faster | 14.4 · 39× faster |
| mnemonist (Pass-Join) | JavaScript | 0.578 · 4.0× faster | 0.758 · 2.9× faster | 1.12 · 5.0× faster | 3.57 · 9.8× faster |
| node-symspell | JavaScript | 0.896 · 6.3× faster | 1.03 · 3.9× faster | 1.50 · 6.6× faster | 2.65 · 7.3× faster |
| symspell-ts | TypeScript | 0.951 · 6.7× faster | 1.16 · 4.4× faster | 1.51 · 6.7× faster | 2.90 · 8.0× faster |
| mnemonist (SymSpell) | JavaScript | 1.12 · 7.9× faster | 1.59 · 6.1× faster | 2.29 · 10× faster | 3.42 · 9.4× faster |
| spellchecker-wasm | Rust, WebAssembly | 1.60 · 11× faster | 1.91 · 7.3× faster | 2.42 · 10× faster | 4.98 · 13× faster |
| RapidFuzz (many at once) | C++, Python | 0.218 · 1.5× faster | 2.03 · 7.8× faster | 21.3 · 95× faster | 209 · 577× faster |
| liblevenshtein | CoffeeScript | 4.24 · 29× faster | 8.43 · 32× faster | 16.4 · 73× faster | 23.4 · 64× faster |
| mnemonist (BK-tree) | JavaScript | 1.06 · 7.4× faster | 6.68 · 25× faster | 35.4 · 158× faster | 204 · 564× faster |
| RapidFuzz (one at a time) | C++, Python | 1.76 · 12× faster | 8.10 · 31× faster | 83.1 · 372× faster | 899 · 2,487× faster |
| rapidfuzz-js | TypeScript | 1.13 · 7.9× faster | 12.0 · 46× faster | 126 · 565× faster | 1,331 · 3,683× faster |
| levenjs | JavaScript | 1.04 · 7.3× faster | 13.5 · 52× faster | 147 · 656× faster | 1,531 · 4,237× faster |
| fastest-levenshtein | TypeScript | 1.01 · 7.1× faster | 13.5 · 52× faster | 149 · 668× faster | 1,640 · 4,540× faster |
| distance-wasm | Rust, WebAssembly | 1.36 · 9.6× faster | 15.6 · 60× faster | 172 · 770× faster | 1,944 · 5,381× faster |
| ukkonen | JavaScript | 1.57 · 11× faster | 18.3 · 70× faster | 197 · 880× faster | 2,138 · 5,917× faster |
| leven | JavaScript | 1.80 · 12× faster | 20.3 · 78× faster | 207 · 926× faster | 2,430 · 6,728× faster |
| js-levenshtein | JavaScript | 2.04 · 14× faster | 26.3 · 101× faster | 283 · 1,268× faster | 3,300 · 9,134× faster |
| string-metrics-wasm | Rust, WebAssembly | 2.68 · 18× faster | 29.5 · 114× faster | 326 · 1,459× faster | 3,632 · 10,055× faster |
| talisman | JavaScript | 2.57 · 18× faster | 33.4 · 128× faster | 356 · 1,594× faster | 4,139 · 11,458× faster |
| rapid-fuzzy | Rust, native | 3.24 · 22× faster | 35.1 · 135× faster | 377 · 1,686× faster | 4,223 · 11,689× faster |
| didyoumean2 | TypeScript | 5.10 · 35× faster | 55.4 · 214× faster | 531 · 2,376× faster | 5,999 · 16,608× faster |

**Within 2 edits**

| Package | Written in | 100 words | 1,000 words | 10,000 words | 100,000 words |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.246** | **0.414** | **0.548** | **1.24** |
| RapidFuzz (all cores) | C++, Python | 0.070 · 3.6× slower | 0.232 · 1.8× slower | 1.77 · 3.2× faster | 18.4 · 14× faster |
| mnemonist (Pass-Join) | JavaScript | 1.51 · 6.1× faster | 2.63 · 6.3× faster | 10.8 · 19× faster | 69.7 · 56× faster |
| node-symspell | JavaScript | 3.30 · 13× faster | 4.63 · 11× faster | 9.27 · 16× faster | 28.8 · 23× faster |
| RapidFuzz (many at once) | C++, Python | 0.283 · 1.1× faster | 2.41 · 5.8× faster | 24.4 · 44× faster | 257 · 206× faster |
| symspell-ts | TypeScript | 3.48 · 14× faster | 5.12 · 12× faster | 9.32 · 16× faster | 27.8 · 22× faster |
| mnemonist (SymSpell) | JavaScript | 6.83 · 27× faster | 10.3 · 24× faster | 20.7 · 37× faster | 55.0 · 44× faster |
| spellchecker-wasm | Rust, WebAssembly | 5.67 · 23× faster | 9.89 · 23× faster | 28.0 · 51× faster | 111 · 89× faster |
| RapidFuzz (one at a time) | C++, Python | 2.02 · 8.2× faster | 12.4 · 30× faster | 133 · 242× faster | 1,308 · 1,051× faster |
| fastest-levenshtein | TypeScript | 1.54 · 6.2× faster | 18.1 · 43× faster | 191 · 347× faster | 2,126 · 1,709× faster |
| levenjs | JavaScript | 1.60 · 6.5× faster | 19.2 · 46× faster | 194 · 354× faster | 2,072 · 1,665× faster |
| rapidfuzz-js | TypeScript | 2.01 · 8.1× faster | 19.6 · 47× faster | 194 · 354× faster | 2,107 · 1,694× faster |
| distance-wasm | Rust, WebAssembly | 1.80 · 7.3× faster | 20.4 · 49× faster | 212 · 386× faster | 2,500 · 2,009× faster |
| mnemonist (BK-tree) | JavaScript | 3.19 · 12× faster | 28.0 · 67× faster | 218 · 397× faster | 1,893 · 1,521× faster |
| liblevenshtein | CoffeeScript | 15.9 · 64× faster | 52.9 · 127× faster | 161 · 294× faster | 319 · 256× faster |
| ukkonen | JavaScript | 2.65 · 10× faster | 28.0 · 67× faster | 277 · 505× faster | 3,222 · 2,590× faster |
| leven | JavaScript | 2.76 · 11× faster | 31.3 · 75× faster | 325 · 592× faster | 3,690 · 2,966× faster |
| js-levenshtein | JavaScript | 2.98 · 12× faster | 36.4 · 87× faster | 355 · 646× faster | 4,379 · 3,520× faster |
| string-metrics-wasm | Rust, WebAssembly | 3.73 · 15× faster | 40.0 · 96× faster | 418 · 762× faster | 5,006 · 4,024× faster |
| talisman | JavaScript | 3.68 · 14× faster | 45.6 · 110× faster | 446 · 813× faster | 5,500 · 4,421× faster |
| rapid-fuzzy | Rust, native | 4.41 · 17× faster | 46.7 · 112× faster | 473 · 862× faster | 5,487 · 4,411× faster |
| didyoumean2 | TypeScript | 5.46 · 22× faster | 58.8 · 142× faster | 562 · 1,024× faster | 6,269 · 5,039× faster |

**No limit**

| Package | Written in | 100 words | 1,000 words | 10,000 words | 100,000 words |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.186** | **0.408** | **0.555** | **1.26** |
| RapidFuzz (all cores) | C++, Python | 0.116 · 1.6× slower | 0.308 · 1.4× slower | 2.16 · 3.8× faster | 22.6 · 17× faster |
| RapidFuzz (many at once) | C++, Python | 0.480 · 2.5× faster | 3.32 · 8.1× faster | 29.7 · 53× faster | 309 · 245× faster |
| RapidFuzz (one at a time) | C++, Python | 2.46 · 13× faster | 15.0 · 36× faster | 153 · 275× faster | 1,617 · 1,287× faster |
| fastest-levenshtein | TypeScript | 2.34 · 12× faster | 23.6 · 57× faster | 223 · 402× faster | 2,426 · 1,930× faster |
| distance-wasm | Rust, WebAssembly | 2.80 · 15× faster | 26.2 · 64× faster | 249 · 447× faster | 2,785 · 2,216× faster |
| levenjs | JavaScript | 3.00 · 16× faster | 28.0 · 68× faster | 245 · 441× faster | 2,503 · 1,991× faster |
| rapidfuzz-js | TypeScript | 4.47 · 24× faster | 38.7 · 94× faster | 327 · 589× faster | 3,147 · 2,504× faster |
| js-levenshtein | JavaScript | 4.64 · 24× faster | 49.4 · 120× faster | 437 · 787× faster | 5,182 · 4,124× faster |
| ukkonen | JavaScript | 6.67 · 35× faster | 56.5 · 138× faster | 426 · 767× faster | 4,167 · 3,316× faster |
| string-metrics-wasm | Rust, WebAssembly | 5.78 · 31× faster | 53.5 · 131× faster | 484 · 872× faster | 5,515 · 4,389× faster |
| leven | JavaScript | 6.81 · 36× faster | 61.9 · 151× faster | 473 · 851× faster | 5,019 · 3,994× faster |
| didyoumean2 | TypeScript | 5.41 · 29× faster | 58.9 · 144× faster | 573 · 1,032× faster | 6,189 · 4,925× faster |
| talisman | JavaScript | 5.91 · 31× faster | 61.5 · 150× faster | 515 · 927× faster | 6,311 · 5,022× faster |
| rapid-fuzzy | Rust, native | 6.99 · 37× faster | 62.5 · 152× faster | 548 · 987× faster | 6,430 · 5,117× faster |

<!-- /bench:list -->

Each query has one or two typos and is within 2 edits of a word in the list, with a swap counted as two edits. So every lookup, with a higher limit or none, finds its word in the index for 2 edits.

## Harder cases

An index saves less when many words share their pieces. So here is a list of order numbers, all of one length and with the same start. The second table has queries with no close match: random strings of the letters q, x, z, j, v, k, w and y. They share few pieces with the English words and none with the order numbers, so a search within 2 edits ends almost at once. That is why the factors in those columns are so large. The columns without a limit show the slow case: far more words are compared, and with the order numbers nearly all of them.

<!-- bench:unlucky -->

Microseconds for each lookup. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

**With a close match**

| Package | Written in | 10,000 English words, Within 2 edits | 10,000 English words, No limit | 10,000 order numbers, Within 2 edits | 10,000 order numbers, No limit |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.648** | **0.412** | **3.05** | **3.20** |
| RapidFuzz (all cores) | C++, Python | 1.87 · 2.8× faster | 2.00 · 4.8× faster | 6.79 · 2.2× faster | 7.18 · 2.2× faster |
| RapidFuzz (many at once) | C++, Python | 22.8 · 35× faster | 25.2 · 61× faster | 92.3 · 30× faster | 96.8 · 30× faster |
| mnemonist (SymSpell) | JavaScript | 32.9 · 50× faster | – | 126 · 41× faster | – |
| mnemonist (Pass-Join) | JavaScript | 22.8 · 35× faster | – | 852 · 278× faster | – |
| RapidFuzz (one at a time) | C++, Python | 95.5 · 147× faster | 110 · 266× faster | 138 · 45× faster | 212 · 66× faster |
| symspell-ts | TypeScript | 11.8 · 18× faster | – | 2,558 · 837× faster | – |
| liblevenshtein | CoffeeScript | 298 · 459× faster | – | 123 · 40× faster | – |
| node-symspell | JavaScript | 13.2 · 20× faster | – | 3,450 · 1,129× faster | – |
| mnemonist (BK-tree) | JavaScript | 246 · 379× faster | – | 209 · 68× faster | – |
| levenjs | JavaScript | 170 · 261× faster | 184 · 447× faster | 377 · 123× faster | 444 · 138× faster |
| fastest-levenshtein | TypeScript | 175 · 269× faster | 185 · 448× faster | 484 · 158× faster | 510 · 159× faster |
| rapidfuzz-js | TypeScript | 258 · 398× faster | 280 · 679× faster | 486 · 159× faster | 643 · 201× faster |
| distance-wasm | Rust, WebAssembly | 253 · 390× faster | 275 · 666× faster | 591 · 193× faster | 636 · 198× faster |
| didyoumean2 | TypeScript | 296 · 457× faster | 302 · 732× faster | 700 · 229× faster | 762 · 238× faster |
| ukkonen | JavaScript | 368 · 567× faster | 415 · 1,005× faster | 613 · 200× faster | 713 · 222× faster |
| js-levenshtein | JavaScript | 305 · 471× faster | 321 · 778× faster | 882 · 288× faster | 991 · 309× faster |
| rapid-fuzzy | Rust, native | 592 · 913× faster | 485 · 1,176× faster | 858 · 280× faster | 787 · 245× faster |
| leven | JavaScript | 313 · 482× faster | 331 · 803× faster | 1,321 · 432× faster | 1,457 · 455× faster |
| talisman | JavaScript | 390 · 601× faster | 406 · 984× faster | 1,411 · 461× faster | 1,390 · 434× faster |
| string-metrics-wasm | Rust, WebAssembly | 560 · 864× faster | 579 · 1,403× faster | 964 · 315× faster | 1,001 · 313× faster |
| spellchecker-wasm | Rust, WebAssembly | 59.4 · 91× faster | – | 16,780 · 5,493× faster | – |

**No close match**

| Package | Written in | 10,000 English words, Within 2 edits | 10,000 English words, No limit | 10,000 order numbers, Within 2 edits | 10,000 order numbers, No limit |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.507** | **5.22** | **0.045** | **167** |
| RapidFuzz (all cores) | C++, Python | 1.74 · 3.4× faster | 2.04 · 2.6× slower | 5.33 · 118× faster | 7.56 · 23× slower |
| mnemonist (Pass-Join) | JavaScript | 2.40 · 4.7× faster | – | 0.526 · 11× faster | – |
| node-symspell | JavaScript | 2.44 · 4.8× faster | – | 3.25 · 72× faster | – |
| symspell-ts | TypeScript | 2.56 · 5.0× faster | – | 3.65 · 81× faster | – |
| RapidFuzz (many at once) | C++, Python | 21.9 · 43× faster | 25.7 · 4.9× faster | 72.2 · 1,607× faster | 95.3 · 1.8× slower |
| spellchecker-wasm | Rust, WebAssembly | 3.05 · 6.0× faster | – | 3.66 · 81× faster | – |
| mnemonist (BK-tree) | JavaScript | 131 · 258× faster | – | 0.092 · 2.0× faster | – |
| liblevenshtein | CoffeeScript | 162 · 320× faster | – | 0.293 · 6.5× faster | – |
| mnemonist (SymSpell) | JavaScript | 2.61 · 5.1× faster | – | 32.2 · 716× faster | – |
| RapidFuzz (one at a time) | C++, Python | 111 · 219× faster | 132 · 25× faster | 126 · 2,795× faster | 380 · 2.2× faster |
| fastest-levenshtein | TypeScript | 184 · 363× faster | 186 · 35× faster | 530 · 11,789× faster | 520 · 3.1× faster |
| levenjs | JavaScript | 239 · 470× faster | 259 · 49× faster | 437 · 9,736× faster | 654 · 3.9× faster |
| didyoumean2 | TypeScript | 232 · 458× faster | 232 · 44× faster | 588 · 13,090× faster | 591 · 3.5× faster |
| rapidfuzz-js | TypeScript | 475 · 937× faster | 338 · 64× faster | 573 · 12,753× faster | 547 · 3.2× faster |
| distance-wasm | Rust, WebAssembly | 406 · 801× faster | 412 · 78× faster | 845 · 18,811× faster | 896 · 5.3× faster |
| rapid-fuzzy | Rust, native | 608 · 1,199× faster | 487 · 93× faster | 841 · 18,721× faster | 781 · 4.6× faster |
| js-levenshtein | JavaScript | 429 · 845× faster | 431 · 82× faster | 1,957 · 43,552× faster | 1,917 · 11× faster |
| leven | JavaScript | 538 · 1,061× faster | 662 · 126× faster | 1,243 · 27,654× faster | 3,362 · 20× faster |
| string-metrics-wasm | Rust, WebAssembly | 905 · 1,785× faster | 909 · 174× faster | 1,421 · 31,633× faster | 1,412 · 8.4× faster |
| ukkonen | JavaScript | 680 · 1,341× faster | 938 · 179× faster | 918 · 20,433× faster | 5,529 · 33× faster |
| talisman | JavaScript | 566 · 1,115× faster | 568 · 108× faster | 3,424 · 76,207× faster | 3,406 · 20× faster |

**Three edits from the nearest word**

| Package | Written in | 10,000 English words, Within 2 edits | 10,000 English words, Within 3 edits | 10,000 English words, No limit | 10,000 order numbers, Within 2 edits | 10,000 order numbers, Within 3 edits | 10,000 order numbers, No limit |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.801** | **2.82** | **2.93** | **0.222** | **3.20** | **3.29** |
| RapidFuzz (all cores) | C++, Python | 1.62 · 2.0× faster | 1.89 · 1.5× slower | 2.19 · 1.4× slower | 5.34 · 24× faster | 5.39 · 1.6× faster | 5.57 · 1.6× faster |
| mnemonist (BK-tree) | JavaScript | 103 · 128× faster | 265 · 94× faster | – | 0.227 · about the same | 16.0 · 5.0× faster | – |
| RapidFuzz (many at once) | C++, Python | 17.7 · 22× faster | 20.7 · 7.3× faster | 26.3 · 8.9× faster | 71.6 · 322× faster | 71.8 · 22× faster | 73.8 · 22× faster |
| liblevenshtein | CoffeeScript | 275 · 343× faster | 1,200 · 425× faster | – | 0.808 · 3.6× faster | 3.24 · about the same | – |
| mnemonist (SymSpell) | JavaScript | 6.08 · 7.5× faster | 72.1 · 25× faster | – | 33.8 · 152× faster | 257 · 80× faster | – |
| mnemonist (Pass-Join) | JavaScript | 7.06 · 8.8× faster | 83.6 · 29× faster | – | 114 · 515× faster | 239 · 74× faster | – |
| symspell-ts | TypeScript | 3.29 · 4.1× faster | 20.3 · 7.2× faster | – | 193 · 871× faster | 1,785 · 557× faster | – |
| node-symspell | JavaScript | 3.37 · 4.2× faster | 22.4 · 7.9× faster | – | 306 · 1,379× faster | 2,685 · 837× faster | – |
| RapidFuzz (one at a time) | C++, Python | 87.5 · 109× faster | 163 · 57× faster | 170 · 57× faster | 157 · 706× faster | 357 · 111× faster | 370 · 112× faster |
| fastest-levenshtein | TypeScript | 209 · 261× faster | 256 · 90× faster | 271 · 92× faster | 630 · 2,838× faster | 635 · 198× faster | 637 · 193× faster |
| levenjs | JavaScript | 246 · 306× faster | 297 · 105× faster | 326 · 111× faster | 620 · 2,792× faster | 604 · 188× faster | 649 · 197× faster |
| spellchecker-wasm | Rust, WebAssembly | 6.30 · 7.8× faster | 110 · 39× faster | – | 986 · 4,443× faster | 16,346 · 5,100× faster | – |
| didyoumean2 | TypeScript | 336 · 418× faster | 338 · 119× faster | 358 · 122× faster | 680 · 3,064× faster | 686 · 214× faster | 685 · 208× faster |
| distance-wasm | Rust, WebAssembly | 316 · 394× faster | 384 · 136× faster | 416 · 141× faster | 894 · 4,030× faster | 889 · 277× faster | 895 · 272× faster |
| rapidfuzz-js | TypeScript | 371 · 462× faster | 481 · 170× faster | 538 · 183× faster | 757 · 3,411× faster | 1,099 · 343× faster | 1,073 · 326× faster |
| rapid-fuzzy | Rust, native | 542 · 676× faster | 735 · 260× faster | 494 · 168× faster | 934 · 4,207× faster | 1,450 · 452× faster | 792 · 241× faster |
| ukkonen | JavaScript | 539 · 672× faster | 732 · 259× faster | 819 · 279× faster | 964 · 4,343× faster | 1,103 · 344× faster | 1,171 · 356× faster |
| js-levenshtein | JavaScript | 396 · 493× faster | 483 · 171× faster | 508 · 173× faster | 1,831 · 8,251× faster | 1,847 · 576× faster | 1,817 · 553× faster |
| string-metrics-wasm | Rust, WebAssembly | 763 · 952× faster | 904 · 320× faster | 980 · 334× faster | 1,408 · 6,346× faster | 1,390 · 433× faster | 1,392 · 423× faster |
| leven | JavaScript | 495 · 618× faster | 620 · 220× faster | 664 · 226× faster | 2,927 · 13,192× faster | 3,072 · 958× faster | 3,126 · 951× faster |
| talisman | JavaScript | 555 · 692× faster | 668 · 236× faster | 719 · 245× faster | 3,443 · 15,517× faster | 3,343 · 1,043× faster | 3,345 · 1,018× faster |

The English words are taken at even steps from the list named above. The order numbers are made up: they have a common prefix and the same length.

<!-- /bench:unlucky -->

![Graph: the time of a lookup in a list of words and in a list of order numbers, for a query with a close match and for one without, one mark for each package.](../images/unlucky.svg)

## Japanese lists

<!-- bench:japanese -->

Microseconds for each lookup. Lower is better.

| Task | ludishtein | Fastest of the others | RapidFuzz at its best | ludishtein is |
| --- | ---: | ---: | ---: | ---: |
| Japanese words in kana (23,101), within 1 edit | **0.285** | symspell-ts 2.13 | RapidFuzz (all cores) 3.18 · 11× faster | **7.4× faster** |
| Japanese words in kana (23,101), within 2 edits | **0.777** | RapidFuzz (all cores) 3.89 | RapidFuzz (all cores) 3.89 · 5.0× faster | **5.0× faster** |
| Japanese words as written (29,518), within 1 edit | **0.273** | symspell-ts 2.64 | RapidFuzz (all cores) 3.94 · 14× faster | **9.6× faster** |
| Japanese words as written (29,518), within 2 edits | **0.537** | RapidFuzz (all cores) 4.77 | RapidFuzz (all cores) 4.77 · 8.8× faster | **8.8× faster** |
| Japanese names in kanji (10,000), within 1 edit | **0.197** | mnemonist (Pass-Join) 1.30 | RapidFuzz (all cores) 1.78 · 9.0× faster | **6.5× faster** |
| Japanese names in kanji (10,000), within 2 edits | **0.485** | RapidFuzz (all cores) 2.01 | RapidFuzz (all cores) 2.01 · 4.1× faster | **4.1× faster** |
| Cities of the world in Japanese (4,341), within 1 edit | **0.193** | RapidFuzz (all cores) 0.612 | RapidFuzz (all cores) 0.612 · 3.1× faster | **3.1× faster** |
| Cities of the world in Japanese (4,341), within 2 edits | **0.445** | RapidFuzz (all cores) 0.745 | RapidFuzz (all cores) 0.745 · 1.6× faster | **1.6× faster** |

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
| **ludishtein** | TypeScript, WebAssembly | **0.299** | **7.49** | **73.7** |
| RapidFuzz (all cores) | C++, Python | 0.233 · 1.3× slower | 11.7 · 1.5× faster | 1,080 · 14× faster |
| mnemonist (Pass-Join) | JavaScript | 2.71 · 9.0× faster | 111 · 14× faster | 1,474 · 19× faster |
| RapidFuzz (many at once) | C++, Python | 1.63 · 5.4× faster | 146 · 19× faster | 13,865 · 188× faster |
| node-symspell | JavaScript | 9.44 · 31× faster | 167 · 22× faster | 3,028 · 41× faster |
| symspell-ts | TypeScript | 10.3 · 34× faster | 178 · 23× faster | 3,369 · 45× faster |
| mnemonist (SymSpell) | JavaScript | 39.8 · 133× faster | 591 · 78× faster | could not |
| rapidfuzz-js | TypeScript | 19.4 · 65× faster | 1,958 · 261× faster | – |
| levenjs | JavaScript | 20.9 · 70× faster | 2,060 · 275× faster | – |
| distance-wasm | Rust, WebAssembly | 22.8 · 76× faster | 2,233 · 298× faster | – |
| mnemonist (BK-tree) | JavaScript | 28.0 · 93× faster | 1,930 · 257× faster | – |
| fastest-levenshtein | TypeScript | 24.5 · 82× faster | 2,375 · 317× faster | – |
| liblevenshtein | CoffeeScript | 52.8 · 176× faster | 1,592 · 212× faster | – |
| ukkonen | JavaScript | 29.5 · 98× faster | 2,860 · 382× faster | – |
| string-metrics-wasm | Rust, WebAssembly | 35.6 · 119× faster | 3,582 · 478× faster | – |
| rapid-fuzzy | Rust, native | 40.6 · 135× faster | 4,025 · 537× faster | – |
| leven | JavaScript | 45.0 · 150× faster | 4,289 · 572× faster | – |
| js-levenshtein | JavaScript | 69.2 · 231× faster | 6,590 · 880× faster | – |
| talisman | JavaScript | 92.9 · 311× faster | 9,035 · 1,206× faster | – |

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
| **ludishtein** | TypeScript, WebAssembly | **15.6** | **29.8** | **50.7** | **99.5** |
| fastest-levenshtein | TypeScript | 16.2 · about the same | 38.3 · 1.2× faster | 74.4 · 1.4× faster | 140 · 1.4× faster |
| levenjs | JavaScript | 20.7 · 1.3× faster | 42.5 · 1.4× faster | 90.9 · 1.7× faster | 174 · 1.7× faster |
| distance-wasm | Rust, WebAssembly | 37.4 · 2.3× faster | 57.3 · 1.9× faster | 92.0 · 1.8× faster | 161 · 1.6× faster |
| RapidFuzz (many at once) | C++, Python | 53.6 · 3.4× faster | 68.2 · 2.2× faster | 94.5 · 1.8× faster | 141 · 1.4× faster |
| rapidfuzz-js | TypeScript | 43.9 · 2.8× faster | 65.8 · 2.2× faster | 113 · 2.2× faster | 217 · 2.1× faster |
| RapidFuzz (one at a time) | C++, Python | 77.3 · 4.9× faster | 89.5 · 2.9× faster | 116 · 2.2× faster | 162 · 1.6× faster |
| js-levenshtein | JavaScript | 27.5 · 1.7× faster | 64.2 · 2.1× faster | 203 · 3.9× faster | 934 · 9.3× faster |
| string-metrics-wasm | Rust, WebAssembly | 72.5 · 4.6× faster | 153 · 5.1× faster | 140 · 2.7× faster | 229 · 2.3× faster |
| rapid-fuzzy | Rust, native | 93.8 · 6.0× faster | 172 · 5.7× faster | 152 · 2.9× faster | 238 · 2.3× faster |
| talisman | JavaScript | 29.3 · 1.8× faster | 91.8 · 3.0× faster | 350 · 6.9× faster | 1,589 · 15× faster |
| leven | JavaScript | 63.1 · 4.0× faster | 133 · 4.4× faster | 411 · 8.1× faster | 2,052 · 20× faster |
| ukkonen | JavaScript | 100 · 6.4× faster | 215 · 7.2× faster | 627 · 12× faster | 1,968 · 19× faster |

**A few typos**

| Package | Written in | 4 characters | 8 characters | 16 characters | 31 characters |
| --- | --- | ---: | ---: | ---: | ---: |
| js-levenshtein | JavaScript | 10.8 · about the same | 15.7 · about the same | 28.7 · 1.2× slower | 51.6 · about the same |
| **ludishtein** | TypeScript, WebAssembly | **11.5** | **16.4** | **32.1** | **56.1** |
| talisman | JavaScript | 12.1 · about the same | 19.3 · 1.1× faster | 34.9 · about the same | 57.4 · about the same |
| levenjs | JavaScript | 13.3 · 1.1× faster | 18.1 · 1.1× faster | 33.7 · about the same | 63.1 · 1.1× faster |
| RapidFuzz (many at once) | C++, Python | 28.6 · 2.4× faster | 31.0 · 1.8× faster | 33.5 · about the same | 34.1 · 1.7× slower |
| leven | JavaScript | 25.9 · 2.2× faster | 35.0 · 2.1× faster | 46.9 · 1.4× faster | 68.7 · 1.2× faster |
| rapidfuzz-js | TypeScript | 34.3 · 2.9× faster | 41.7 · 2.5× faster | 52.7 · 1.6× faster | 72.1 · 1.2× faster |
| fastest-levenshtein | TypeScript | 21.3 · 1.8× faster | 35.3 · 2.1× faster | 62.4 · 1.9× faster | 123 · 2.1× faster |
| RapidFuzz (one at a time) | C++, Python | 57.1 · 4.9× faster | 61.1 · 3.7× faster | 63.9 · 1.9× faster | 66.9 · 1.1× faster |
| ukkonen | JavaScript | 52.1 · 4.5× faster | 59.9 · 3.6× faster | 72.6 · 2.2× faster | 95.3 · 1.6× faster |
| distance-wasm | Rust, WebAssembly | 46.3 · 4.0× faster | 59.3 · 3.6× faster | 91.8 · 2.8× faster | 157 · 2.7× faster |
| string-metrics-wasm | Rust, WebAssembly | 57.1 · 4.9× faster | 67.2 · 4.1× faster | 97.5 · 3.0× faster | 143 · 2.5× faster |
| rapid-fuzzy | Rust, native | 86.1 · 7.4× faster | 94.4 · 5.7× faster | 103 · 3.2× faster | 135 · 2.4× faster |

<!-- /bench:short -->

![Graph: the time for the distance between two short strings, by length, one line for each package.](../images/short.svg)

## Two long strings

<!-- bench:long -->

Microseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

**Unrelated strings**

| Package | Written in | 64 characters | 256 characters | 1,024 characters |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.270** | **2.22** | **19.8** |
| RapidFuzz (many at once) | C++, Python | 0.239 · 1.2× slower | 2.16 · about the same | 26.2 · 1.3× faster |
| RapidFuzz (one at a time) | C++, Python | 0.262 · about the same | 2.26 · about the same | 26.2 · 1.3× faster |
| rapid-fuzzy | Rust, native | 0.348 · 1.2× faster | 2.92 · 1.3× faster | 32.2 · 1.6× faster |
| string-metrics-wasm | Rust, WebAssembly | 0.420 · 1.5× faster | 3.58 · 1.6× faster | 35.0 · 1.7× faster |
| rapidfuzz-js | TypeScript | 0.719 · 2.6× faster | 5.08 · 2.2× faster | 54.5 · 2.7× faster |
| fastest-levenshtein | TypeScript | 0.689 · 2.5× faster | 11.8 · 5.2× faster | 185 · 9.3× faster |
| distance-wasm | Rust, WebAssembly | 0.727 · 2.6× faster | 12.2 · 5.5× faster | 184 · 9.2× faster |
| levenjs | JavaScript | 0.786 · 2.9× faster | 12.8 · 5.7× faster | 188 · 9.4× faster |
| js-levenshtein | JavaScript | 3.90 · 14× faster | 60.6 · 27× faster | 943 · 47× faster |
| talisman | JavaScript | 6.97 · 25× faster | 105 · 47× faster | 1,679 · 84× faster |
| ukkonen | JavaScript | 7.95 · 29× faster | 115 · 52× faster | 1,812 · 91× faster |
| leven | JavaScript | 8.44 · 31× faster | 131 · 59× faster | 2,033 · 102× faster |

**A few typos**

| Package | Written in | 64 characters | 256 characters | 1,024 characters |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.223** | **1.69** | **9.75** |
| RapidFuzz (many at once) | C++, Python | 0.172 · 1.3× slower | 1.92 · 1.1× faster | 25.1 · 2.5× faster |
| RapidFuzz (one at a time) | C++, Python | 0.200 · 1.2× slower | 1.96 · 1.1× faster | 25.1 · 2.5× faster |
| ukkonen | JavaScript | 0.315 · 1.4× faster | 2.45 · 1.4× faster | 24.4 · 2.4× faster |
| rapid-fuzzy | Rust, native | 0.297 · 1.3× faster | 2.63 · 1.5× faster | 30.8 · 3.1× faster |
| string-metrics-wasm | Rust, WebAssembly | 0.382 · 1.7× faster | 3.27 · 1.9× faster | 33.0 · 3.3× faster |
| rapidfuzz-js | TypeScript | 0.414 · 1.8× faster | 3.82 · 2.2× faster | 49.2 · 5.0× faster |
| levenjs | JavaScript | 0.360 · 1.6× faster | 6.12 · 3.6× faster | 99.6 · 10× faster |
| fastest-levenshtein | TypeScript | 0.601 · 2.6× faster | 6.99 · 4.1× faster | 103 · 10× faster |
| distance-wasm | Rust, WebAssembly | 0.687 · 3.0× faster | 7.67 · 4.5× faster | 109 · 11× faster |
| js-levenshtein | JavaScript | 1.25 · 5.6× faster | 30.0 · 17× faster | 552 · 56× faster |
| leven | JavaScript | 2.40 · 10× faster | 55.7 · 33× faster | 1,002 · 102× faster |
| talisman | JavaScript | 2.87 · 12× faster | 71.0 · 42× faster | 1,262 · 129× faster |

<!-- /bench:long -->

![Graph: the time for the distance between two long strings, by length, one line for each package.](../images/long.svg)

At 64 characters, RapidFuzz is faster. At 256 the two are close, and at 1,024 this package is as fast or faster. If you mostly compare strings of up to a few hundred characters, try RapidFuzz too.

## Two strings with a limit

Often it only matters whether the distance is small enough. A package that accepts a limit can stop early.

<!-- bench:limit -->

Nanoseconds for each pair. Lower is better.

| Task | ludishtein | Fastest of the others | RapidFuzz at its best | ludishtein is |
| --- | ---: | ---: | ---: | ---: |
| 8 characters, a few typos, limit 1 | **17.0** | js-levenshtein 14.1 | RapidFuzz (many at once) 17.4 · about the same | **1.3× slower** |
| 8 characters, a different string, limit 1 | **10.7** | RapidFuzz (many at once) 16.3 | RapidFuzz (many at once) 16.3 · 1.5× faster | **1.5× faster** |
| 8 characters, a few typos, limit 3 | **17.1** | js-levenshtein 15.6 | RapidFuzz (many at once) 19.0 · 1.1× faster | **about the same** |
| 8 characters, a different string, limit 3 | **30.3** | RapidFuzz (many at once) 33.4 | RapidFuzz (many at once) 33.4 · 1.1× faster | **1.1× faster** |
| 32 characters, a few typos, limit 1 | **53.9** | RapidFuzz (many at once) 18.3 | RapidFuzz (many at once) 18.3 · 3.0× slower | **3.0× slower** |
| 32 characters, a different string, limit 1 | **10.4** | RapidFuzz (many at once) 16.3 | RapidFuzz (many at once) 16.3 · 1.5× faster | **1.5× faster** |
| 32 characters, a few typos, limit 3 | **56.2** | RapidFuzz (many at once) 20.9 | RapidFuzz (many at once) 20.9 · 2.7× slower | **2.7× slower** |
| 32 characters, a different string, limit 3 | **31.2** | RapidFuzz (many at once) 32.4 | RapidFuzz (many at once) 32.4 · about the same | **about the same** |
| 32 characters, a few typos, limit 10 | **102** | RapidFuzz (many at once) 118 | RapidFuzz (many at once) 118 · 1.1× faster | **1.1× faster** |
| 32 characters, a different string, limit 10 | **69.5** | levenjs 116 | RapidFuzz (many at once) 144 · 2.0× faster | **1.6× faster** |
| 128 characters, a few typos, limit 1 | **104** | RapidFuzz (many at once) 20.8 | RapidFuzz (many at once) 20.8 · 5.0× slower | **5.0× slower** |
| 128 characters, a different string, limit 1 | **17.6** | RapidFuzz (many at once) 16.1 | RapidFuzz (many at once) 16.1 · about the same | **about the same** |
| 128 characters, a few typos, limit 3 | **102** | RapidFuzz (many at once) 23.6 | RapidFuzz (many at once) 23.6 · 4.4× slower | **4.4× slower** |
| 128 characters, a different string, limit 3 | **45.1** | RapidFuzz (many at once) 33.0 | RapidFuzz (many at once) 33.0 · 1.4× slower | **1.4× slower** |
| 128 characters, a few typos, limit 10 | **383** | RapidFuzz (many at once) 249 | RapidFuzz (many at once) 249 · 1.6× slower | **1.6× slower** |
| 128 characters, a different string, limit 10 | **77.1** | RapidFuzz (many at once) 94.8 | RapidFuzz (many at once) 94.8 · 1.2× faster | **1.2× faster** |
| 128 characters, a few typos, limit 40 | **483** | RapidFuzz (many at once) 766 | RapidFuzz (many at once) 766 · 1.5× faster | **1.5× faster** |
| 128 characters, a different string, limit 40 | **312** | RapidFuzz (many at once) 407 | RapidFuzz (many at once) 407 · 1.3× faster | **1.3× faster** |
| 1,000 characters, a few typos, limit 1 | **202** | RapidFuzz (many at once) 55.9 | RapidFuzz (many at once) 55.9 · 3.7× slower | **3.7× slower** |
| 1,000 characters, a different string, limit 1 | **20.0** | RapidFuzz (many at once) 26.6 | RapidFuzz (many at once) 26.6 · 1.3× faster | **1.3× faster** |
| 1,000 characters, a few typos, limit 3 | **277** | RapidFuzz (many at once) 56.0 | RapidFuzz (many at once) 56.0 · 5.0× slower | **5.0× slower** |
| 1,000 characters, a different string, limit 3 | **84.6** | RapidFuzz (many at once) 54.0 | RapidFuzz (many at once) 54.0 · 1.6× slower | **1.6× slower** |
| 1,000 characters, a few typos, limit 10 | **1,161** | RapidFuzz (many at once) 1,434 | RapidFuzz (many at once) 1,434 · 1.2× faster | **1.2× faster** |
| 1,000 characters, a different string, limit 10 | **146** | RapidFuzz (many at once) 111 | RapidFuzz (many at once) 111 · 1.4× slower | **1.4× slower** |
| 1,000 characters, a few typos, limit 100 | **8,296** | RapidFuzz (many at once) 7,463 | RapidFuzz (many at once) 7,463 · 1.2× slower | **1.2× slower** |
| 1,000 characters, a different string, limit 100 | **1,887** | RapidFuzz (many at once) 1,445 | RapidFuzz (many at once) 1,445 · 1.4× slower | **1.4× slower** |
| 10,000 characters, a few typos, limit 1 | **690** | RapidFuzz (many at once) 285 | RapidFuzz (many at once) 285 · 2.5× slower | **2.5× slower** |
| 10,000 characters, a different string, limit 1 | **22.4** | RapidFuzz (many at once) 28.8 | RapidFuzz (many at once) 28.8 · 1.2× faster | **1.2× faster** |
| 10,000 characters, a few typos, limit 10 | **2,638** | RapidFuzz (one at a time) 14,082 | RapidFuzz (one at a time) 14,082 · 5.3× faster | **5.3× faster** |
| 10,000 characters, a different string, limit 10 | **206** | RapidFuzz (many at once) 116 | RapidFuzz (many at once) 116 · 1.8× slower | **1.8× slower** |
| 10,000 characters, a few typos, limit 100 | **18,003** | ukkonen 42,160 | RapidFuzz (many at once) 73,420 · 4.0× faster | **2.3× faster** |
| 10,000 characters, a different string, limit 100 | **1,336** | RapidFuzz (many at once) 6,553 | RapidFuzz (many at once) 6,553 · 4.9× faster | **4.9× faster** |

<!-- /bench:limit -->

![Graph: the time to say whether two strings are within a limit, by their length and the limit, one mark for each package.](../images/limit.svg)

## Batch distances

RapidFuzz and rapid-fuzzy can compare a whole list in one call. This benchmark calls this package's `distance` in a loop. A table can also be computed in one call, with [`/parallel`](#many-at-once-on-every-core). The [C++ and Python versions](languages.md) have one, `score_table`.

<!-- bench:batches -->

Nanoseconds for each distance. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | A batch of 1,000 pairs of names | One word against 20,377 |
| --- | --- | ---: | ---: |
| RapidFuzz (all cores) | C++, Python | 70.8 · 1.6× faster | 0.123 · 174× slower |
| RapidFuzz (many at once) | C++, Python | 63.5 · 1.4× faster | 1.36 · 16× slower |
| **ludishtein** | TypeScript, WebAssembly | **42.8** | **21.3** |
| levenjs | JavaScript | 46.1 · about the same | 31.9 · 1.4× faster |
| fastest-levenshtein | TypeScript | 58.2 · 1.3× faster | 27.5 · 1.2× faster |
| distance-wasm | Rust, WebAssembly | 92.5 · 2.1× faster | 40.8 · 1.9× faster |
| rapidfuzz-js | TypeScript | 69.4 · 1.6× faster | 59.4 · 2.7× faster |
| js-levenshtein | JavaScript | 115 · 2.6× faster | 49.1 · 2.3× faster |
| talisman | JavaScript | 176 · 4.1× faster | 54.5 · 2.5× faster |
| rapid-fuzzy | Rust, native | 226 · 5.2× faster | 49.2 · 2.3× faster |
| string-metrics-wasm | Rust, WebAssembly | 121 · 2.8× faster | 96.1 · 4.5× faster |
| RapidFuzz (one at a time) | C++, Python | – | 97.6 · 4.5× faster |
| leven | JavaScript | 240 · 5.5× faster | 89.4 · 4.1× faster |
| ukkonen | JavaScript | 254 · 5.9× faster | 154 · 7.2× faster |

<!-- /bench:batches -->

![Graph: the time for each distance when many are computed in one call, one mark for each package.](../images/batches.svg)

## Many at once, on every core

A batch can be shared over cores: [`/parallel`](api.md#many-at-once-on-every-core) in TypeScript, `score_table` and `closest_many` in Python, C++ and [Rust](https://docs.rs/ludishtein/latest/ludishtein/). Here it is beside RapidFuzz's `cdist`, `cpdist` and `Matcher.topk` in Python and its crate in Rust, all on the same number of threads.

<!-- bench:many -->

Time for the whole batch, in ms. Lower is better. The columns are the most threads that may be used: in TypeScript, workers. Compare within one language. Closest words are within 2 edits.

| Language | Batch | Package | 1 thread | 4 threads | 18 threads |
| --- | ---: | ---: | ---: | ---: | ---: |
| TypeScript | 1 × 20,377 | **ludishtein** | 1.04 | 0.593 | 0.574 |
| TypeScript | 100 × 20,377 | **ludishtein** | 5.31 | 4.70 | 4.50 |
| TypeScript | 1,000 × 20,377 | **ludishtein** | 32.3 | 18.9 | 32.3 |
| TypeScript | 200,000 pairs | **ludishtein** | 7.93 | 8.37 | 8.21 |
| TypeScript | closest of 20,377 for each of 1,000 | **ludishtein** | 2.03 | 1.80 | 1.81 |
| TypeScript | closest of 20,377 for each of 100,000 | **ludishtein** | 30.8 | 29.3 | 28.5 |
| Python | 1 × 20,377 | **ludishtein** | 0.179 | 0.058 | 0.088 |
| Python | 1 × 20,377 | RapidFuzz | 0.297 | 0.149 | 0.191 |
| Python | 100 × 20,377 | **ludishtein** | 1.88 | 0.699 | 0.335 |
| Python | 100 × 20,377 | RapidFuzz | 3.13 | 1.10 | 0.475 |
| Python | 1,000 × 20,377 | **ludishtein** | 17.5 | 4.73 | 1.82 |
| Python | 1,000 × 20,377 | RapidFuzz | 27.9 | 7.42 | 2.48 |
| Python | 200,000 pairs | **ludishtein** | 5.08 | 2.09 | 1.25 |
| Python | 200,000 pairs | RapidFuzz | 12.3 | 4.79 | 2.50 |
| Python | closest of 20,377 for each of 1,000 | **ludishtein** | 0.138 | 0.102 | 0.095 |
| Python | closest of 20,377 for each of 1,000 | RapidFuzz | 45.8 | 11.9 | 3.53 |
| Python | closest of 20,377 for each of 100,000 | **ludishtein** | 18.1 | 8.10 | 5.10 |
| Python | closest of 20,377 for each of 100,000 | RapidFuzz | 4,592 | 1,249 | 344 |
| Rust | 1 × 20,377 | **ludishtein** | 0.190 | 0.190 | 0.200 |
| Rust | 1 × 20,377 | rapidfuzz | 0.209 | 0.107 | 0.228 |
| Rust | 100 × 20,377 | **ludishtein** | 2.21 | 1.50 | 2.27 |
| Rust | 100 × 20,377 | rapidfuzz | 20.7 | 5.48 | 2.08 |
| Rust | 1,000 × 20,377 | **ludishtein** | 16.8 | 8.09 | 5.50 |
| Rust | 1,000 × 20,377 | rapidfuzz | 218 | 58.2 | 20.0 |
| Rust | closest of 20,377 for each of 1,000 | **ludishtein** | 0.071 | 0.066 | 0.074 |
| Rust | closest of 20,377 for each of 100,000 | **ludishtein** | 11.4 | 3.38 | 1.25 |

The first call in TypeScript, which has its workers to start:

| Batch | 1 thread | First call, workers as needed |
| --- | ---: | ---: |
| 1 × 20,377 | 1.04 | 2.34 |
| 100 × 20,377 | 5.31 | 18.4 |
| 1,000 × 20,377 | 32.3 | 87.2 |

Provisional: the computer was busy with other work.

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
| Levenshtein, words | **17.3** | levenjs 19.9 | RapidFuzz (many at once) 39.5 · 2.2× faster | **1.1× faster** |
| Levenshtein, names | **37.4** | levenjs 42.9 | RapidFuzz (many at once) 62.3 · 1.6× faster | **1.1× faster** |
| Levenshtein, sentences | **326** | RapidFuzz (many at once) 326 | RapidFuzz (many at once) 326 · about the same | **about the same** |
| Levenshtein, paragraphs | **2,821** | RapidFuzz (many at once) 3,775 | RapidFuzz (many at once) 3,775 · 1.3× faster | **1.3× faster** |
| OSA (a swap as one edit), words | **17.4** | RapidFuzz (many at once) 37.1 | RapidFuzz (many at once) 37.1 · 2.1× faster | **2.1× faster** |
| OSA (a swap as one edit), names | **42.0** | RapidFuzz (many at once) 62.5 | RapidFuzz (many at once) 62.5 · 1.4× faster | **1.4× faster** |
| OSA (a swap as one edit), sentences | **411** | RapidFuzz (many at once) 349 | RapidFuzz (many at once) 349 · 1.2× slower | **1.2× slower** |
| OSA (a swap as one edit), paragraphs | **3,444** | RapidFuzz (many at once) 4,070 | RapidFuzz (many at once) 4,070 · 1.1× faster | **1.1× faster** |
| Damerau-Levenshtein, words | **28.8** | RapidFuzz (many at once) 45.5 | RapidFuzz (many at once) 45.5 · 1.5× faster | **1.5× faster** |
| Damerau-Levenshtein, names | **68.5** | RapidFuzz (many at once) 218 | RapidFuzz (many at once) 218 · 3.1× faster | **3.1× faster** |
| Damerau-Levenshtein, sentences | **706** | fastest-damerau-levenshtein 2,129 | RapidFuzz (one at a time) 9,743 · 13× faster | **3.0× faster** |
| Damerau-Levenshtein, paragraphs | **13,547** | fastest-damerau-levenshtein 34,008 | RapidFuzz (one at a time) 287,080 · 21× faster | **2.5× faster** |
| Indel, words | **17.9** | RapidFuzz (many at once) 37.7 | RapidFuzz (many at once) 37.7 · 2.1× faster | **2.1× faster** |
| Indel, names | **36.4** | RapidFuzz (many at once) 50.6 | RapidFuzz (many at once) 50.6 · 1.3× faster | **1.3× faster** |
| Indel, sentences | **230** | RapidFuzz (many at once) 132 | RapidFuzz (many at once) 132 · 1.8× slower | **1.8× slower** |
| Indel, paragraphs | **1,428** | RapidFuzz (many at once) 713 | RapidFuzz (many at once) 713 · 2.1× slower | **2.1× slower** |
| LCSseq, words | **17.6** | RapidFuzz (many at once) 35.7 | RapidFuzz (many at once) 35.7 · 2.0× faster | **2.0× faster** |
| LCSseq, names | **36.5** | RapidFuzz (many at once) 50.3 | RapidFuzz (many at once) 50.3 · 1.3× faster | **1.3× faster** |
| LCSseq, sentences | **230** | RapidFuzz (many at once) 134 | RapidFuzz (many at once) 134 · 1.8× slower | **1.8× slower** |
| LCSseq, paragraphs | **1,421** | RapidFuzz (many at once) 718 | RapidFuzz (many at once) 718 · 2.0× slower | **2.0× slower** |
| Hamming, words | **14.2** | RapidFuzz (many at once) 11.9 | RapidFuzz (many at once) 11.9 · 1.2× slower | **1.2× slower** |
| Hamming, names | **24.1** | RapidFuzz (many at once) 12.6 | RapidFuzz (many at once) 12.6 · 2.0× slower | **2.0× slower** |
| Hamming, sentences | **60.2** | RapidFuzz (many at once) 20.9 | RapidFuzz (many at once) 20.9 · 2.9× slower | **2.9× slower** |
| Hamming, paragraphs | **102** | RapidFuzz (many at once) 68.5 | RapidFuzz (many at once) 68.5 · 1.5× slower | **1.5× slower** |
| Jaro, words | **30.8** | RapidFuzz (many at once) 56.6 | RapidFuzz (many at once) 56.6 · 1.8× faster | **1.8× faster** |
| Jaro, names | **67.0** | RapidFuzz (many at once) 73.7 | RapidFuzz (many at once) 73.7 · 1.1× faster | **1.1× faster** |
| Jaro, sentences | **333** | RapidFuzz (many at once) 260 | RapidFuzz (many at once) 260 · 1.3× slower | **1.3× slower** |
| Jaro, paragraphs | **1,762** | RapidFuzz (many at once) 2,107 | RapidFuzz (many at once) 2,107 · 1.1× faster | **1.1× faster** |
| Jaro-Winkler, words | **39.5** | RapidFuzz (many at once) 57.3 | RapidFuzz (many at once) 57.3 · 1.4× faster | **1.4× faster** |
| Jaro-Winkler, names | **65.2** | RapidFuzz (many at once) 75.2 | RapidFuzz (many at once) 75.2 · 1.1× faster | **1.1× faster** |
| Jaro-Winkler, sentences | **348** | RapidFuzz (many at once) 262 | RapidFuzz (many at once) 262 · 1.4× slower | **1.4× slower** |
| Jaro-Winkler, paragraphs | **1,735** | RapidFuzz (many at once) 2,122 | RapidFuzz (many at once) 2,122 · 1.2× faster | **1.2× faster** |

**Pairs of names, all packages**

| Package | Written in | Levenshtein | OSA (a swap as one edit) | Damerau-Levenshtein | Indel |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **37.4** | **42.0** | **68.5** | **36.4** |
| levenjs | JavaScript | 42.9 · 1.1× faster | – | – | – |
| fastest-levenshtein | TypeScript | 58.5 · 1.5× faster | – | – | – |
| RapidFuzz (many at once) | C++, Python | 62.3 · 1.6× faster | 62.5 · 1.4× faster | 218 · 3.1× faster | 50.6 · 1.3× faster |
| RapidFuzz (one at a time) | C++, Python | 91.7 · 2.4× faster | 87.3 · 2.0× faster | 236 · 3.4× faster | 74.6 · 2.0× faster |
| rapidfuzz-js | TypeScript | 76.1 · 2.0× faster | 74.8 · 1.7× faster | 432 · 6.3× faster | 78.7 · 2.1× faster |
| js-levenshtein | JavaScript | 108 · 2.8× faster | – | – | – |
| string-metrics-wasm | Rust, WebAssembly | 125 · 3.3× faster | 130 · 3.0× faster | 382 · 5.5× faster | 104 · 2.8× faster |
| distance-wasm | Rust, WebAssembly | 89.0 · 2.3× faster | – | 424 · 6.1× faster | – |
| rapid-fuzzy | Rust, native | 140 · 3.7× faster | – | 375 · 5.4× faster | 130 · 3.5× faster |
| fastest-damerau-levenshtein | TypeScript | – | – | 359 · 5.2× faster | – |
| leven | JavaScript | 200 · 5.3× faster | – | – | – |
| talisman | JavaScript | 174 · 4.6× faster | 354 · 8.4× faster | – | – |
| ukkonen | JavaScript | 256 · 6.8× faster | – | – | – |
| damerau-levenshtein | JavaScript | – | 1,835 · 43× faster | – | – |

| Package | Written in | LCSseq | Hamming | Jaro | Jaro-Winkler |
| --- | --- | ---: | ---: | ---: | ---: |
| RapidFuzz (many at once) | C++, Python | 50.3 · 1.3× faster | 12.6 · 2.0× slower | 73.7 · 1.1× faster | 75.2 · 1.1× faster |
| **ludishtein** | TypeScript, WebAssembly | **36.5** | **24.1** | **67.0** | **65.2** |
| RapidFuzz (one at a time) | C++, Python | 73.9 · 2.0× faster | 39.6 · 1.6× faster | 173 · 2.5× faster | 180 · 2.7× faster |
| talisman | JavaScript | – | 24.1 · about the same | 218 · 3.2× faster | 241 · 3.7× faster |
| rapidfuzz-js | TypeScript | 75.2 · 2.0× faster | 39.3 · 1.6× faster | 239 · 3.5× faster | 246 · 3.7× faster |
| string-metrics-wasm | Rust, WebAssembly | 104 · 2.8× faster | – | 169 · 2.5× faster | 164 · 2.5× faster |
| rapid-fuzzy | Rust, native | – | 88.6 · 3.6× faster | 174 · 2.5× faster | 183 · 2.8× faster |
| distance-wasm | Rust, WebAssembly | 254 · 6.9× faster | 52.4 · 2.1× faster | 158\* · 2.3× faster | 154\* · 2.3× faster |

\* Some results were different, so it is not counted as the fastest: distance-wasm in 8 of 32.

<!-- /bench:measures -->

![Graph: the time of each measure, one row for each measure and one mark for each package that has it.](../images/measures.svg)

## Scores for phrases

The [ratios](scores-and-ranking.md), on pairs of phrases:

<!-- bench:ratios -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Task | ludishtein | Fastest of the others | RapidFuzz at its best | ludishtein is |
| --- | ---: | ---: | ---: | ---: |
| Ratio, names | **35.3** | RapidFuzz (many at once) 53.9 | RapidFuzz (many at once) 53.9 · 1.5× faster | **1.5× faster** |
| Ratio, sentences | **231** | RapidFuzz (many at once) 140 | RapidFuzz (many at once) 140 · 1.7× slower | **1.7× slower** |
| Ratio, paragraphs | **1,425** | RapidFuzz (many at once) 714 | RapidFuzz (many at once) 714 · 2.0× slower | **2.0× slower** |
| Partial ratio, names | **138** | RapidFuzz (many at once) 270 | RapidFuzz (many at once) 270 · 1.9× faster | **1.9× faster** |
| Partial ratio, sentences | **1,200** | RapidFuzz (many at once) 1,324 | RapidFuzz (many at once) 1,324 · 1.1× faster | **1.1× faster** |
| Partial ratio, paragraphs | **17,327** | RapidFuzz (one at a time) 11,699 | RapidFuzz (one at a time) 11,699 · 1.5× slower | **1.5× slower** |
| Token sort ratio, names | **131** | RapidFuzz (many at once) 155 | RapidFuzz (many at once) 155 · 1.1× faster | **1.1× faster** |
| Token sort ratio, sentences | **890** | RapidFuzz (many at once) 849 | RapidFuzz (many at once) 849 · about the same | **about the same** |
| Token sort ratio, paragraphs | **7,285** | RapidFuzz (many at once) 6,366 | RapidFuzz (many at once) 6,366 · 1.2× slower | **1.2× slower** |
| Token set ratio, names | **172** | RapidFuzz (many at once) 261 | RapidFuzz (many at once) 261 · 1.5× faster | **1.5× faster** |
| Token set ratio, sentences | **1,220** | RapidFuzz (many at once) 1,147 | RapidFuzz (many at once) 1,147 · about the same | **about the same** |
| Token set ratio, paragraphs | **8,350** | RapidFuzz (many at once) 8,014 | RapidFuzz (many at once) 8,014 · about the same | **about the same** |
| Token ratio, names | **185** | RapidFuzz (many at once) 333 | RapidFuzz (many at once) 333 · 1.7× faster | **1.7× faster** |
| Token ratio, sentences | **1,338** | RapidFuzz (many at once) 1,375 | RapidFuzz (many at once) 1,375 · about the same | **about the same** |
| Token ratio, paragraphs | **9,705** | RapidFuzz (many at once) 9,276 | RapidFuzz (many at once) 9,276 · about the same | **about the same** |
| Partial token sort ratio, names | **222** | RapidFuzz (many at once) 350 | RapidFuzz (many at once) 350 · 1.5× faster | **1.5× faster** |
| Partial token sort ratio, sentences | **1,819** | RapidFuzz (many at once) 2,126 | RapidFuzz (many at once) 2,126 · 1.1× faster | **1.1× faster** |
| Partial token sort ratio, paragraphs | **21,719** | RapidFuzz (many at once) 17,443 | RapidFuzz (many at once) 17,443 · 1.3× slower | **1.3× slower** |
| Partial token set ratio, names | **178** | RapidFuzz (many at once) 259 | RapidFuzz (many at once) 259 · 1.4× faster | **1.4× faster** |
| Partial token set ratio, sentences | **1,462** | RapidFuzz (many at once) 1,275 | RapidFuzz (many at once) 1,275 · 1.2× slower | **1.2× slower** |
| Partial token set ratio, paragraphs | **9,121** | RapidFuzz (many at once) 8,469 | RapidFuzz (many at once) 8,469 · about the same | **about the same** |
| Partial token ratio, names | **192** | RapidFuzz (many at once) 266 | RapidFuzz (many at once) 266 · 1.3× faster | **1.3× faster** |
| Partial token ratio, sentences | **1,457** | RapidFuzz (many at once) 1,303 | RapidFuzz (many at once) 1,303 · 1.2× slower | **1.2× slower** |
| Partial token ratio, paragraphs | **9,910** | RapidFuzz (many at once) 9,215 | RapidFuzz (many at once) 9,215 · about the same | **about the same** |
| Weighted ratio, names | **168** | RapidFuzz (many at once) 300 | RapidFuzz (many at once) 300 · 1.7× faster | **1.7× faster** |
| Weighted ratio, sentences | **1,661** | RapidFuzz (many at once) 1,632 | RapidFuzz (many at once) 1,632 · about the same | **about the same** |
| Weighted ratio, paragraphs | **9,037** | RapidFuzz (many at once) 8,505 | RapidFuzz (many at once) 8,505 · about the same | **about the same** |
| Quick ratio, names | **40.0** | RapidFuzz (many at once) 54.7 | RapidFuzz (many at once) 54.7 · 1.3× faster | **1.3× faster** |
| Quick ratio, sentences | **237** | RapidFuzz (many at once) 132 | RapidFuzz (many at once) 132 · 1.8× slower | **1.8× slower** |
| Quick ratio, paragraphs | **1,423** | RapidFuzz (many at once) 721 | RapidFuzz (many at once) 721 · 2.0× slower | **2.0× slower** |

**Pairs of names, all packages**

| Package | Written in | Ratio | Partial ratio | Token sort ratio | Token set ratio | Token ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **35.3** | **138** | **131** | **172** | **185** |
| RapidFuzz (many at once) | C++, Python | 53.9 · 1.5× faster | 270 · 1.9× faster | 155 · 1.1× faster | 261 · 1.5× faster | 333 · 1.7× faster |
| RapidFuzz (one at a time) | C++, Python | 165 · 4.6× faster | 371 · 2.6× faster | 263 · 2.0× faster | 362 · 2.0× faster | 437 · 2.3× faster |
| rapid-fuzzy | Rust, native | 139 · 3.9× faster | 370\* · 2.6× faster | 242\* · 1.8× faster | 560\* · 3.2× faster | – |
| string-metrics-wasm | Rust, WebAssembly | 111 · 3.1× faster | 299\* · 2.1× faster | 359 · 2.7× faster | 796\* · 4.6× faster | – |
| rapidfuzz-js | TypeScript | 75.1 · 2.1× faster | 707 · 5.1× faster | 336 · 2.5× faster | 574 · 3.3× faster | 790 · 4.2× faster |

| Package | Written in | Partial token sort ratio | Partial token set ratio | Partial token ratio | Weighted ratio | Quick ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **222** | **178** | **192** | **168** | **40.0** |
| RapidFuzz (many at once) | C++, Python | 350 · 1.5× faster | 259 · 1.4× faster | 266 · 1.3× faster | 300 · 1.7× faster | 54.7 · 1.3× faster |
| RapidFuzz (one at a time) | C++, Python | 458 · 2.0× faster | 357 · 2.0× faster | 366 · 1.9× faster | 413 · 2.4× faster | 166 · 4.1× faster |
| rapidfuzz-js | TypeScript | 915 · 4.1× faster | 798 · 4.4× faster | 829 · 4.3× faster | 776 · 4.6× faster | – |
| rapid-fuzzy | Rust, native | – | – | – | 1,011\* · 6.0× faster | – |

\* Some results were different, so it is not counted as the fastest: rapid-fuzzy in 12 of 30, string-metrics-wasm in 6 of 30.

<!-- /bench:ratios -->

![Graph: the time of each ratio, one row for each ratio and one mark for each package that has it.](../images/ratios.svg)

## The extra measures

The functions of the [`/extra` import](extra-measures.md):

<!-- bench:extra -->

Nanoseconds for each pair. Lower is better.

| Task | ludishtein | The others, and how ludishtein compares |
| --- | ---: | --- |
| Longest common substring, names | **67.3** | distance-wasm 258 (3.8× faster), talisman 4,275 (63× faster) |
| Longest common substring, sentences | **382** | distance-wasm 5,133 (13× faster), talisman 20,544 (53× faster) |
| Ratcliff-Obershelp, names | **105** | distance-wasm 322 (3.0× faster), talisman 6,668\* (63× faster) |
| Ratcliff-Obershelp, sentences | **1,037** | distance-wasm 9,073 (8.7× faster), talisman 49,477\* (47× faster) |
| Smith-Waterman, names | **74.9** | RapidFuzz (many at once) 206 (2.7× faster), RapidFuzz (one at a time) 329 (4.3× faster), distance-wasm 393 (5.2× faster), talisman 1,302 (17× faster) |
| Smith-Waterman, sentences | **843** | RapidFuzz (many at once) 5,282 (6.2× faster), RapidFuzz (one at a time) 5,303 (6.2× faster), distance-wasm 9,853 (11× faster), talisman 29,517 (35× faster) |
| Needleman-Wunsch, names | **50.8** | distance-wasm 315 (6.2× faster) |
| Needleman-Wunsch, sentences | **715** | distance-wasm 7,988 (11× faster) |
| Gotoh, names | **212** | distance-wasm 735 (3.4× faster) |
| Gotoh, sentences | **4,454** | distance-wasm 20,851 (4.6× faster) |
| Dice, single characters, names | **52.3** | distance-wasm 98.7 (1.8× faster), rapidfuzz-js 843 (16× faster) |
| Dice, single characters, sentences | **139** | distance-wasm 233 (1.6× faster), rapidfuzz-js 4,000 (28× faster) |
| Dice, pairs of characters, names | **69.2** | rapid-fuzzy 338\* (4.8× faster), rapidfuzz-js 722 (10× faster) |
| Dice, pairs of characters, sentences | **233** | rapid-fuzzy 1,125\* (4.8× faster), rapidfuzz-js 3,953 (16× faster) |
| Jaccard, single characters, names | **56.9** | distance-wasm 135 (2.3× faster) |
| Jaccard, single characters, sentences | **141** | distance-wasm 273 (1.9× faster) |
| Jaccard, pairs of characters, names | **75.7** | distance-wasm 937 (12× faster) |
| Jaccard, pairs of characters, sentences | **231** | distance-wasm 4,638 (20× faster) |
| Cosine, single characters, names | **70.6** | distance-wasm 143\* (2.0× faster), rapidfuzz-js 847 (12× faster) |
| Cosine, single characters, sentences | **182** | distance-wasm 282\* (1.5× faster), rapidfuzz-js 4,000 (22× faster) |
| Cosine, pairs of characters, names | **78.4** | rapidfuzz-js 733 (9.3× faster), distance-wasm 938\* (11× faster) |
| Cosine, pairs of characters, sentences | **318** | rapidfuzz-js 3,966 (12× faster), distance-wasm 4,626\* (14× faster) |
| Overlap, names | **51.3** | distance-wasm 141 (2.7× faster) |
| Overlap, sentences | **137** | distance-wasm 289 (2.1× faster) |
| Tversky, names | **59.9** | distance-wasm 143 (2.3× faster), rapidfuzz-js 863 (14× faster) |
| Tversky, sentences | **144** | distance-wasm 292 (2.0× faster), rapidfuzz-js 4,046 (28× faster) |
| Bag distance, names | **50.8** | distance-wasm 104 (2.0× faster), talisman 1,375 (27× faster) |
| Bag distance, sentences | **136** | distance-wasm 248 (1.8× faster), talisman 3,519 (25× faster) |
| Monge-Elkan, names | **140** | distance-wasm 208 (1.4× faster) |
| Monge-Elkan, sentences | **2,173** | distance-wasm 2,882 (1.3× faster) |
| Match Rating Approach, names | **105** | distance-wasm 173\* (1.6× faster), talisman 737\* (7.0× faster) |
| Match Rating Approach, sentences | **397** | distance-wasm 684\* (1.7× faster), talisman 2,457 (6.1× faster) |
| Common prefix, names | **8.06** | talisman 10.1 (1.2× faster), RapidFuzz (many at once) 10.3 (1.2× faster), rapidfuzz-js 21.0 (2.6× faster), RapidFuzz (one at a time) 31.9 (3.9× faster), distance-wasm 57.2 (7.0× faster) |
| Common prefix, sentences | **11.8** | RapidFuzz (many at once) 11.5 (about the same), talisman 16.9 (1.4× faster), rapidfuzz-js 24.1 (2.0× faster), RapidFuzz (one at a time) 31.1 (2.6× faster), distance-wasm 147 (12× faster) |
| Common suffix, names | **7.34** | talisman 10.0 (1.3× faster), RapidFuzz (many at once) 10.3 (1.4× faster), rapidfuzz-js 20.3 (2.7× faster), RapidFuzz (one at a time) 31.9 (4.3× faster), distance-wasm 56.3 (7.6× faster) |
| Common suffix, sentences | **11.8** | RapidFuzz (many at once) 11.7 (about the same), talisman 15.8 (1.3× faster), rapidfuzz-js 25.4 (2.1× faster), RapidFuzz (one at a time) 31.0 (2.6× faster), distance-wasm 144 (12× faster) |
| Length, names | **4.87** | talisman 4.85 (about the same), distance-wasm 48.3 (9.9× faster) |
| Length, sentences | **5.67** | talisman 6.41 (1.1× faster), distance-wasm 144 (25× faster) |
| Sift4, names | **39.4** | distance-wasm 66.7 (1.6× faster), talisman 103 (2.6× faster) |
| Sift4, sentences | **163** | distance-wasm 225 (1.3× faster), talisman 587 (3.6× faster) |

\* Some results were different, so it is not counted as the fastest: talisman in 3 of 40, rapid-fuzzy in 2 of 40, distance-wasm in 6 of 40.

<!-- /bench:extra -->

![Graph: the time of each extra measure on the same pairs of strings, one row for each and one mark for each package that has it.](../images/extra.svg)

## Ranking a list by score

<!-- bench:ranking -->

Microseconds for each name looked up. Lower is better.

| Task | ludishtein | The others, and how ludishtein compares |
| --- | ---: | --- |
| The best of 1,000, Weighted ratio | **6.15** | RapidFuzz (all cores) 21.8 (3.5× faster), rapidfuzz-js 174 (28× faster), RapidFuzz (many at once) 265 (43× faster), RapidFuzz (one at a time) 270 (43× faster), rapid-fuzzy 717\* (116× faster) |
| The 5 best of 1,000, Weighted ratio | **62.0** | RapidFuzz (all cores) 26.5 (2.4× slower), rapidfuzz-js 264 (4.2× faster), RapidFuzz (one at a time) 325 (5.2× faster), RapidFuzz (many at once) 326 (5.2× faster), rapid-fuzzy 721\* (11× faster) |
| The best of 1,000, Ratio | **6.39** | RapidFuzz (all cores) 0.338 (19× slower), RapidFuzz (many at once) 4.51 (1.5× slower), RapidFuzz (one at a time) 19.0 (2.9× faster), rapidfuzz-js 24.4 (3.8× faster), rapid-fuzzy 62.3 (9.7× faster), string-metrics-wasm 113 (17× faster) |
| The 5 best of 1,000, Ratio | **7.07** | RapidFuzz (all cores) 0.456 (16× slower), RapidFuzz (many at once) 6.05 (1.2× slower), RapidFuzz (one at a time) 18.7 (2.6× faster), rapidfuzz-js 33.0 (4.6× faster), rapid-fuzzy 65.4 (9.2× faster), string-metrics-wasm 122 (17× faster) |
| The best of 1,000, Levenshtein similarity | **8.13** | RapidFuzz (all cores) 0.656 (13× slower), RapidFuzz (many at once) 8.53 (about the same), RapidFuzz (one at a time) 30.3 (3.7× faster), distance-wasm 60.2 (7.3× faster), rapidfuzz-js 77.6 (9.5× faster), rapid-fuzzy 78.6 (9.6× faster), string-metrics-wasm 133 (16× faster) |
| The 5 best of 1,000, Levenshtein similarity | **9.34** | RapidFuzz (all cores) 0.759 (13× slower), RapidFuzz (many at once) 10.2 (about the same), RapidFuzz (one at a time) 35.5 (3.7× faster), distance-wasm 60.9 (6.5× faster), rapid-fuzzy 83.6 (8.9× faster), rapidfuzz-js 104 (11× faster), string-metrics-wasm 145 (15× faster) |
| The best of 10,000, Weighted ratio | **39.7** | RapidFuzz (all cores) 210 (5.2× faster), rapidfuzz-js 1,738 (43× faster), RapidFuzz (many at once) 2,525 (63× faster), RapidFuzz (one at a time) 2,545 (64× faster), rapid-fuzzy 7,411\* (186× faster) |
| The 5 best of 10,000, Weighted ratio | **205** | RapidFuzz (all cores) 271 (1.3× faster), rapidfuzz-js 2,419 (11× faster), RapidFuzz (many at once) 3,140 (15× faster), RapidFuzz (one at a time) 3,152 (15× faster), rapid-fuzzy 7,230\* (35× faster) |
| The best of 10,000, Ratio | **66.5** | RapidFuzz (all cores) 2.90 (23× slower), RapidFuzz (many at once) 41.0 (1.7× slower), RapidFuzz (one at a time) 224 (3.3× faster), rapidfuzz-js 247 (3.7× faster), rapid-fuzzy 703 (10× faster), string-metrics-wasm 1,148 (17× faster) |
| The 5 best of 10,000, Ratio | **61.3** | RapidFuzz (all cores) 3.07 (20× slower), RapidFuzz (many at once) 44.3 (1.4× slower), RapidFuzz (one at a time) 201 (3.2× faster), rapidfuzz-js 320 (5.2× faster), rapid-fuzzy 666 (10× faster), string-metrics-wasm 1,206 (19× faster) |
| The best of 10,000, Levenshtein similarity | **80.0** | RapidFuzz (all cores) 5.92 (14× slower), RapidFuzz (many at once) 80.7 (about the same), RapidFuzz (one at a time) 295 (3.6× faster), distance-wasm 583 (7.2× faster), rapidfuzz-js 663 (8.2× faster), rapid-fuzzy 860 (10× faster), string-metrics-wasm 1,359 (16× faster) |
| The 5 best of 10,000, Levenshtein similarity | **78.9** | RapidFuzz (all cores) 6.02 (14× slower), RapidFuzz (many at once) 84.2 (about the same), RapidFuzz (one at a time) 331 (4.1× faster), distance-wasm 582 (7.3× faster), rapid-fuzzy 851 (10× faster), rapidfuzz-js 856 (10× faster), string-metrics-wasm 1,392 (17× faster) |

\* Some results were different, so it is not counted as the fastest: rapid-fuzzy in 4 of 12.

**Records of two fields**

Microseconds for each name looked up. Lower is better.

| Task | ludishtein | The others, and how ludishtein compares |
| --- | ---: | --- |
| The best of 1,000 names in two fields | **17.4** | RapidFuzz (all cores) 1.78 (9.8× slower), RapidFuzz (many at once) 6.48 (2.7× slower), RapidFuzz (one at a time) 46.4 (2.6× faster), distance-wasm 93.6 (5.3× faster), rapidfuzz-js 168 (9.6× faster), string-metrics-wasm 221 (12× faster), rapid-fuzzy 289 (16× faster) |
| The best of 10,000 names in two fields | **192** | RapidFuzz (all cores) 17.0 (12× slower), RapidFuzz (many at once) 66.4 (3.0× slower), RapidFuzz (one at a time) 452 (2.3× faster), distance-wasm 929 (4.8× faster), rapidfuzz-js 1,710 (8.8× faster), string-metrics-wasm 2,412 (12× faster), rapid-fuzzy 3,003 (15× faster) |

<!-- /bench:ranking -->

![Graph: the time to find the best score in a list of names, one mark for each package.](../images/ranking.svg)

The records are names in two fields, a family name and a given name. [`recordRanker`](extra-measures.md#records) searches them:

![Graph: the time to find the best record by two fields, one mark for each package that can.](../images/records.svg)

## The edits between two strings

<!-- bench:edit-operations -->

Nanoseconds for each pair. Lower is better.

| Task | ludishtein | The others, and how ludishtein compares |
| --- | ---: | --- |
| One by one, words | **73.8** | RapidFuzz (one at a time) 126 (1.7× faster), rapidfuzz-js 165 (2.2× faster) |
| One by one, names | **146** | RapidFuzz (one at a time) 178 (1.2× faster), rapidfuzz-js 287 (1.9× faster) |
| One by one, sentences | **818** | RapidFuzz (one at a time) 616 (1.4× slower), rapidfuzz-js 2,484 (3.0× faster) |
| Joined into blocks, words | **96.5** | RapidFuzz (one at a time) 183 (1.8× faster), rapidfuzz-js 236 (2.4× faster) |
| Joined into blocks, names | **171** | RapidFuzz (one at a time) 245 (1.4× faster), rapidfuzz-js 397 (2.3× faster) |
| Joined into blocks, sentences | **955** | RapidFuzz (one at a time) 787 (1.3× slower), rapidfuzz-js 2,833 (2.9× faster) |

<!-- /bench:edit-operations -->

![Graph: the time to list the edits between two strings, one mark for each package that can.](../images/edit-operations.svg)

## Build time and memory

An index takes time and memory before the first lookup. For a single lookup, use `closest`, which builds nothing.

<!-- bench:prepare -->

Milliseconds to prepare the list for lookups within 2 edits. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row. RapidFuzz prepares the words, and each lookup still compares all of them. The other packages build an index. Packages that prepare nothing are not shown.

| Package | Written in | 100 words | 1,000 words | 10,000 words | 100,000 words |
| --- | --- | ---: | ---: | ---: | ---: |
| RapidFuzz (many at once) | C++, Python | 0.00064 · 12× slower | 0.0039 · 55× slower | 0.047 · 40× slower | 0.527 · 19× slower |
| RapidFuzz (all cores) | C++, Python | 0.00063 · 12× slower | 0.0040 · 54× slower | 0.047 · 40× slower | 0.566 · 18× slower |
| RapidFuzz (one at a time) | C++, Python | 0.00066 · 11× slower | 0.0041 · 53× slower | 0.048 · 39× slower | 0.542 · 19× slower |
| **ludishtein** | TypeScript, WebAssembly | **0.0070** | **0.213** | **1.85** | **9.98** |
| mnemonist (Pass-Join) | JavaScript | 0.048 · 6.8× faster | 0.251 · 1.1× faster | 2.15 · 1.1× faster | 25.5 · 2.5× faster |
| mnemonist (BK-tree) | JavaScript | 0.016 · 2.2× faster | 0.282 · 1.3× faster | 4.05 · 2.1× faster | 63.2 · 6.3× faster |
| liblevenshtein | CoffeeScript | 0.140 · 19× faster | 1.01 · 4.7× faster | 10.6 · 5.7× faster | 101 · 10× faster |
| node-symspell | JavaScript | 0.241 · 34× faster | 3.66 · 17× faster | 51.1 · 27× faster | 837 · 83× faster |
| symspell-ts | TypeScript | 0.290 · 41× faster | 3.30 · 15× faster | 62.6 · 33× faster | 1,072 · 107× faster |
| spellchecker-wasm | Rust, WebAssembly | 0.988 · 140× faster | 4.44 · 20× faster | 43.8 · 23× faster | 519 · 51× faster |
| mnemonist (SymSpell) | JavaScript | 0.461 · 65× faster | 7.06 · 33× faster | 83.5 · 45× faster | 1,576 · 157× faster |

<!-- /bench:prepare -->

The memory that an index holds:

<!-- bench:memory -->

Megabytes that an index takes, for lookups within 2 edits, not counting the words themselves. Lower is better. "×" is compared with ludishtein.

| Package | 1,000 words | 10,000 words | 100,000 words |
| --- | ---: | ---: | ---: |
| rapidfuzz-js | 0.019 · 0.23× | 0.161 · 0.21× | 1.61 · 0.21× |
| RapidFuzz (many at once) | 0.058 · 0.73× | 0.574 · 0.74× | 5.60 · 0.72× |
| **ludishtein** | **0.079** | **0.774** | **7.84** |
| mnemonist (Pass-Join) | 0.276 · 3.5× | 1.82 · 2.3× | 10.3 · 1.3× |
| mnemonist (BK-tree) | 0.198 · 2.5× | 1.97 · 2.5× | 19.9 · 2.5× |
| liblevenshtein | 0.395 · 5.0× | 2.49 · 3.2× | 12.5 · 1.6× |
| symspell-ts | 2.07 · 26× | 17.0 · 22× | 92.6 · 12× |
| spellchecker-wasm | 3.03 · 38× | 17.6 · 23× | 127 · 16× |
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
| ukkonen | 2.2.0 | JavaScript | 0.845 | 0.07× | 0 | MIT |
| mnemonist (BK-tree) | 0.40.8 | JavaScript | 0.987 | 0.09× | 1 | MIT |
| fastest-levenshtein | 1.0.16 | TypeScript | 1.00 | 0.09× | 0 | MIT |
| **ludishtein**, `/small`, `distance` only | 1.2.0 | TypeScript | 1.01 | 0.09× | 0 | MIT |
| talisman | 1.1.6 | JavaScript | 1.07 | 0.09× | 6 | MIT |
| levenjs | 0.2.0 | JavaScript | 1.19 | 0.10× | 0 | MIT |
| **ludishtein**, `/small` | 1.2.0 | TypeScript | 1.75 | 0.15× | 0 | MIT |
| mnemonist (Pass-Join) | 0.40.8 | JavaScript | 1.98 | 0.17× | 1 | MIT |
| mnemonist (SymSpell) | 0.40.8 | JavaScript | 2.11 | 0.19× | 1 | MIT |
| didyoumean2 | 7.0.4 | TypeScript | 2.88 | 0.25× | 3 | MIT |
| fastest-damerau-levenshtein | 2.0.3 | TypeScript | 2.96 | 0.26× | 0 | MIT |
| symspell-ts | 0.0.2 | TypeScript | 5.22 | 0.46× | 0 | MIT |
| liblevenshtein | 2.0.4 | CoffeeScript | 5.43 | 0.48× | 0 | MIT |
| **ludishtein**, `distance` only | 1.2.0 | TypeScript, WebAssembly | 7.00 | 0.62× | 0 | MIT |
| **ludishtein**, `closest` only | 1.2.0 | TypeScript, WebAssembly | 8.26 | 0.73× | 0 | MIT |
| **ludishtein**, `matcher` only | 1.2.0 | TypeScript, WebAssembly | 11.3 | 1.0× | 0 | MIT |
| **ludishtein**, `splitter` only | 1.2.0 | TypeScript, WebAssembly | 12.0 | 1.1× | 0 | MIT |
| rapidfuzz-js | 0.13.0 | TypeScript | 19.6 | 1.7× | 0 | MIT |
| **ludishtein**, everything | 1.2.0 | TypeScript, WebAssembly | 26.0 | 2.3× | 0 | MIT |
| spellchecker-wasm | 0.4.0 | Rust, WebAssembly | 40.9 | 3.6× | 0 | MIT |
| distance-wasm | 0.0.8 | Rust, WebAssembly | 47.8 | 4.2× | 0 | MIT |
| node-symspell | 0.1.0 | JavaScript | 55.3 | 4.9× | 13 | MIT |
| string-metrics-wasm | 0.3.11 | Rust, WebAssembly | 135 | 12× | 0 | MIT |
| rapid-fuzzy | 2.3.2 | Rust, native | 1,137 | 100× | 0 | MIT |
| RapidFuzz | 4.0.1 | C++, Python | 1,291 | 114× | 0 | MIT |

RapidFuzz is the whole package for one system. Counted on 25 December 2026.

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
| **ludishtein** | 1.2.0 | TypeScript, WebAssembly | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |  | ● | ● | ● | ● |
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

Counted on 25 December 2026 in the source of each package, in the same way for all: every `test(…)` and `it(…)`, and `def test_…` in Python. One of them can check a single pair or thousands. mnemonist and RapidFuzz have more in them than what is benchmarked here.

Not counted, because their tests are written in a form of their own: liblevenshtein, fastest-damerau-levenshtein, fast-levenshtein.

<!-- /bench:tests -->

More tests do not make a package better by themselves. The [FAQ](questions.md#how-do-you-know-the-results-are-right) says what the tests of this one check.

## On other computers

The graphs on this page are from one computer. Here are some of the same benchmarks on others. Ubuntu runs in a virtual machine.

<!-- bench:machines -->

The same tests on each of them. In a cell: ludishtein, the fastest of the others there, and how ludishtein compares.

| Task | Apple M5 Max, macOS 27.0.1 | Apple M5 Max, Ubuntu 24.04.5 LTS in a virtual machine | Apple M2, macOS 27.2 |
| --- | ---: | ---: | ---: |
| English words (20,377), within 2 edits | **0.523 µs** · RapidFuzz (all cores) 3.40 µs · **6.5× faster** | **0.576 µs** · RapidFuzz (all cores) 3.66 µs · **6.3× faster** | **0.736 µs** · RapidFuzz (all cores) 13.7 µs · **18× faster** |
| Japanese words in kana (23,101), within 2 edits | **0.777 µs** · RapidFuzz (all cores) 3.89 µs · **5.0× faster** | **0.954 µs** · RapidFuzz (all cores) 4.11 µs · **4.3× faster** | **1.05 µs** · RapidFuzz (all cores) 14.8 µs · **14× faster** |
| A large English dictionary (527,291), within 2 edits | **4.59 µs** · symspell-ts 48.5 µs · **10× faster** | **5.24 µs** · symspell-ts 60.5 µs · **11× faster** | **6.83 µs** · symspell-ts 65.4 µs · **9.5× faster** |
| 10,000 order numbers with a common prefix, within 2 edits | **3.05 µs** · RapidFuzz (all cores) 6.79 µs · **2.2× faster** | **3.26 µs** · RapidFuzz (all cores) 7.50 µs · **2.2× faster** | **7.68 µs** · RapidFuzz (all cores) 25.2 µs · **3.2× faster** |
| 10,000 Japanese names, every pair within 2 edits | **7.49 ms** · RapidFuzz (all cores) 11.7 ms · **1.5× faster** | **7.63 ms** · RapidFuzz (all cores) 13.2 ms · **1.7× faster** | **10.9 ms** · RapidFuzz (all cores) 48.1 ms · **4.4× faster** |
| The best of 10,000, Weighted ratio | **39.7 µs** · RapidFuzz (all cores) 210 µs · **5.2× faster** | **41.2 µs** · RapidFuzz (all cores) 195 µs · **4.7× faster** | **58.1 µs** · RapidFuzz (all cores) 703 µs · **12× faster** |
| 8 characters, a few typos | **16.4 ns** · js-levenshtein 15.7 ns · **about the same** | **20.7 ns** · js-levenshtein 17.1 ns · **1.3× slower** | **34.3 ns** · js-levenshtein 33.2 ns · **about the same** |
| 256 characters, a few typos | **1.69 µs** · RapidFuzz (many at once) 1.92 µs · **1.1× faster** | **1.75 µs** · RapidFuzz (many at once) 1.66 µs · **about the same** | **2.73 µs** · RapidFuzz (many at once) 2.81 µs · **about the same** |

Apple M5 Max, macOS 27.0.1, Node 26.15.1, 25 December 2026, 18 cores; Apple M5 Max, Ubuntu 24.04.5 LTS in a virtual machine, Node 26.15.1, 25 December 2026, 16 cores; Apple M2, macOS 27.2, Node 26.13.0, 24 December 2026, 8 cores (provisional: it was busy with other work).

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
| Unrelated, 4 letters (ns) | **20.4** | 15.2 | 16.6 | 30.7 | 66.4 | 22.7 | 102 |
| Unrelated, 8 letters (ns) | **33.9** | 29.7 | 40.0 | 65.6 | 136 | 44.0 | 219 |
| Unrelated, 16 letters (ns) | **60.2** | 51.1 | 82.2 | 208 | 427 | 88.2 | 618 |
| Unrelated, 32 letters (ns) | **118** | 101 | 150 | 974 | 2,143 | 165 | 2,167 |
| Unrelated, 64 letters (ns) | **454** | 270 | 706 | 4,146 | 8,389 | 817 | 7,945 |
| Unrelated, 256 letters (ns) | **5,710** | 2,190 | 11,890 | 61,450 | 129,000 | 12,300 | 113,700 |
| Unrelated, 1024 letters (ns) | **84,050** | 20,340 | 184,800 | 954,300 | 2,017,000 | 187,100 | 1,776,000 |
| Typing mistakes, 16 letters (ns) | **33.0** | 40.2 | 63.5 | 31.4 | 48.4 | 31.0 | 73.4 |
| Typing mistakes, 64 letters (ns) | **304** | 230 | 588 | 1,292 | 2,369 | 364 | 324 |
| Typing mistakes, 1024 letters (ns) | **55,640** | 10,090 | 106,400 | 560,400 | 1,001,000 | 100,500 | 26,190 |
| Closest of 10,000 words, within 2 (µs) | **86.2** | 77.0 | 176 | 342 | 304 | 174 | 255 |

Provisional: the computer was busy with other work.

Apple M5 Max with 18 cores, macOS 27.0.1, Node 26.15.1, 25 December 2026. ludishtein/small 1.2.0, ludishtein 1.2.0, fastest-levenshtein 1.0.16, js-levenshtein 1.1.6, leven 4.1.0, levenjs 0.2.0, ukkonen 2.2.0. Each uses one core.

<!-- /bench:small -->

## Splitting words and common words

`splitter` splits words written without spaces, with typing mistakes allowed, and the `counts` option chooses between words equally close by how common they are.

SymSpell does both. Here are its two JavaScript ports beside this package, all with the same words and counts. SymSpell is shown with 0, 1 and 2 edits, because it splits best with a different number for typed text with and without mistakes.

With edits its counts are multiplied by 300, the factor that was right most often on other sentences: its method depends on how large the counts are, and with the counts as they come it got under half of the sentences with no mistakes right.

<!-- bench:split -->

1,000 sentences from the documents of this repository, typed without spaces, with a dictionary of 82,834 words and their counts. "Edits" is the most in one word. Mistakes are one in that many letters.

| Package and edits | Sentences right, mistakes none | Sentences right, mistakes 1 in 20 | Sentences right, mistakes 1 in 8 | Words right, mistakes none | Words right, mistakes 1 in 20 | Words right, mistakes 1 in 8 | ms a sentence, mistakes none | ms a sentence, mistakes 1 in 20 | ms to get ready |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein**, 1 edit | 95.5% | 51.0% | 14.3% | 98.9% | 89.8% | 72.8% | 0.086 | 0.093 | 71.4 |
| **ludishtein**, 2 edits | 95.5% | 53.0% | 20.5% | 98.9% | 90.4% | 76.4% | 0.225 | 0.284 | 76.2 |
| symspell-ts, 0 edits | 95.5% | 2.0% | 0.8% | 98.9% | 68.8% | 46.2% | 0.074 | 0.082 | 307 |
| symspell-ts, 1 edit, counts × 300 | 76.4% | 33.4% | 7.5% | 93.5% | 80.9% | 63.0% | 0.481 | 0.489 | 296 |
| symspell-ts, 2 edits, counts × 300 | 76.3% | 33.1% | 10.4% | 93.5% | 80.9% | 65.0% | 2.44 | 2.48 | 926 |
| node-symspell, 0 edits | 95.5% | 2.0% | 0.8% | 98.9% | 67.9% | 44.8% | 0.083 | 0.089 | 251 |
| node-symspell, 1 edit, counts × 300 | 76.4% | 33.4% | 7.5% | 93.5% | 80.9% | 63.0% | 0.460 | 0.485 | 315 |
| node-symspell, 2 edits, counts × 300 | 76.3% | 33.1% | 10.4% | 93.5% | 80.9% | 65.0% | 2.42 | 2.39 | 757 |

Apple M5 Max with 18 cores, macOS 27.0.1, Node 26.15.1, 25 December 2026. ludishtein 1.2.0, symspell-ts 0.0.2, node-symspell 0.1.0. Each uses one core.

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
| **ludishtein**, without counts | 66.1% | 43.0% | 0.543 | 2.02 | 33.2 |
| **ludishtein**, with counts | 84.8% | 64.1% | 0.428 | 1.55 | 43.2 |
| symspell-ts | 84.8% | 64.1% | 4.19 | 10.3 | 842 |
| node-symspell | 84.8% | 64.1% | 3.83 | 9.52 | 729 |

Apple M5 Max with 18 cores, macOS 27.0.1, Node 26.15.1, 25 December 2026. ludishtein 1.2.0, symspell-ts 0.0.2, node-symspell 0.1.0. Each uses one core.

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
