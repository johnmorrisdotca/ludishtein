---
title: "Performance"
section: explanation
order: 22
description: "How to use the package well: when to create a matcher, how time grows with the list, the word and the limit, and what an index costs in memory."
---

This page is about using the package well. [Benchmarks](comparison.md) compares it with other packages, and [Complexity and memory use](time-and-memory.md) covers each function. The numbers come from this computer:

<!-- bench:machine -->

Apple M5 Max with 18 cores, macOS 27.0.1, Node 26.15.1, 25 December 2026. ludishtein 1.1.0, RapidFuzz 4.0.1 on Python 3.15.3, fastest-levenshtein 1.0.16, js-levenshtein 1.1.6, leven 4.1.0, levenjs 0.2.0, ukkonen 2.2.0, talisman 1.1.6, rapidfuzz-js 0.13.0, rapid-fuzzy 2.3.2, @3leaps/string-metrics-wasm 0.3.11, @nlptools/distance-wasm 0.0.8, didyoumean2 7.0.4, symspell-ts 0.0.2, node-symspell 0.1.0, mnemonist 0.40.8, spellchecker-wasm 0.4.0, liblevenshtein 2.0.4, fastest-damerau-levenshtein 2.0.3, damerau-levenshtein 1.0.8, fast-levenshtein 3.0.0, levenshtein-edit-distance 3.0.1.

<!-- /bench:machine -->

## `matcher` or `closest`

`closest` scans the list for each lookup. `matcher` indexes the list first, and each lookup after that is much faster. For up to about 10 lookups in a list of 10,000 words, `closest` takes less time in total. For more than that, `matcher` does. In the table, every other package is compared with the faster of the two.

<!-- bench:break-even -->

A number of lookups in 10,000 made-up words, within 2 edits.

Milliseconds for all the lookups, building the index included. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | 1 lookup | 3 lookups | 10 lookups | 100 lookups | 1,000 lookups | 10,000 lookups |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| RapidFuzz (all cores) | C++, Python | 0.120 · 3.0× faster | 0.144 · about the same | 0.211 · 3.2× slower | 0.382 · 2.1× slower | 2.04 · 1.7× faster | 18.0 · 3.1× faster |
| **ludishtein matcher** | TypeScript, WebAssembly | **0.763** | **0.758** | **0.770** | **0.798** | **1.15** | **5.80** |
| RapidFuzz (many at once) | C++, Python | 0.140 · 3.5× faster | 0.267 · 1.8× faster | 0.526 · 1.3× slower | 3.07 · 3.8× faster | 25.9 · 22× faster | 245 · 42× faster |
| **ludishtein closest** | TypeScript, WebAssembly | **0.039** | **0.141** | **0.668** | **8.76** | **86.4** | **854** |
| mnemonist (Pass-Join) | JavaScript | 2.20 · 56× faster | 2.14 · 15× faster | 2.20 · 3.2× faster | 3.19 · 3.9× faster | 13.2 · 11× faster | 111 · 19× faster |
| RapidFuzz (one at a time) | C++, Python | 0.136 · 3.4× faster | 0.325 · 2.3× faster | 1.20 · 1.7× faster | 13.0 · 16× faster | 129 · 111× faster | 1,309 · 225× faster |
| rapidfuzz-js | TypeScript | 0.419 · 10× faster | 0.993 · 7.0× faster | 3.34 · 4.9× faster | 33.4 · 41× faster | 346 · 300× faster | 3,487 · 601× faster |
| fastest-levenshtein | TypeScript | 0.325 · 8.3× faster | 1.39 · 9.8× faster | 4.98 · 7.4× faster | 48.8 · 61× faster | 492 · 426× faster | 4,866 · 839× faster |
| mnemonist (BK-tree) | JavaScript | 3.67 · 93× faster | 3.82 · 27× faster | 5.04 · 7.5× faster | 22.9 · 28× faster | 208 · 180× faster | 2,096 · 361× faster |
| liblevenshtein | CoffeeScript | 9.40 · 240× faster | 9.72 · 69× faster | 11.0 · 16× faster | 26.5 · 33× faster | 173 · 149× faster | 1,632 · 281× faster |
| node-symspell | JavaScript | 51.1 · 1,310× faster | 44.5 · 316× faster | 44.7 · 66× faster | 45.8 · 57× faster | 53.3 · 46× faster | 133 · 22× faster |
| symspell-ts | TypeScript | 51.7 · 1,324× faster | 47.1 · 334× faster | 45.6 · 68× faster | 46.3 · 58× faster | 56.4 · 48× faster | 130 · 22× faster |
| spellchecker-wasm | Rust, WebAssembly | 44.2 · 1,132× faster | 43.8 · 311× faster | 43.9 · 65× faster | 46.7 · 58× faster | 73.9 · 64× faster | 323 · 55× faster |
| mnemonist (SymSpell) | JavaScript | 81.3 · 2,082× faster | 75.9 · 539× faster | 75.5 · 113× faster | 77.3 · 96× faster | 95.7 · 83× faster | 274 · 47× faster |

<!-- /bench:break-even -->

![Graph: the total time against the number of lookups, one line for closest each time and one for matcher, which starts higher and rises less.](../images/break-even.svg)

- A program that does one lookup and ends: `closest`.
- A search box, a server or a loop: `matcher`, created once and kept.

## How the time grows with the list

The index cuts every word into pieces. A lookup that finds a word within two edits reads only the words that share a piece with the query. A longer list has more of those, but most of the list is skipped.

<!-- bench:growth -->

Within 2 edits. Microseconds for each lookup. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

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

<!-- /bench:growth -->

![Graph: the time to find the closest word as the list grows, one line for each package.](../images/growth.svg)

## How it grows with the word

Long words are cut into long pieces, and few other words share a long piece. So the time of a lookup grows far less than the length of the word.

<!-- bench:word-length -->

Microseconds for each lookup. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | 3 characters | 4 characters | 6 characters | 8 characters | 12 characters | 16 characters |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.218** | **0.325** | **0.370** | **0.349** | **0.355** | **0.391** |
| RapidFuzz (all cores) | C++, Python | 1.09 · 4.9× faster | 1.03 · 3.1× faster | 1.04 · 2.8× faster | 1.05 · 3.0× faster | 1.19 · 3.3× faster | 1.35 · 3.4× faster |
| mnemonist (Pass-Join) | JavaScript | 3.29 · 15× faster | 3.77 · 11× faster | 2.89 · 7.8× faster | 2.08 · 5.9× faster | 1.61 · 4.5× faster | 1.59 · 4.0× faster |
| node-symspell | JavaScript | 6.45 · 29× faster | 4.12 · 12× faster | 4.06 · 10× faster | 5.51 · 15× faster | 5.55 · 15× faster | 5.23 · 13× faster |
| symspell-ts | TypeScript | 5.67 · 25× faster | 3.91 · 12× faster | 4.43 · 11× faster | 5.68 · 16× faster | 6.26 · 17× faster | 5.56 · 14× faster |
| spellchecker-wasm | Rust, WebAssembly | 38.8 · 177× faster | 20.3 · 62× faster | 6.28 · 16× faster | 7.74 · 22× faster | 8.10 · 22× faster | 8.97 · 22× faster |
| RapidFuzz (many at once) | C++, Python | 14.3 · 65× faster | 14.3 · 44× faster | 14.5 · 39× faster | 14.8 · 42× faster | 16.8 · 47× faster | 17.9 · 45× faster |
| mnemonist (SymSpell) | JavaScript | 17.6 · 80× faster | 9.54 · 29× faster | 6.90 · 18× faster | 11.5 · 33× faster | 28.2 · 79× faster | 50.7 · 129× faster |
| fastest-levenshtein | TypeScript | 14.4 · 65× faster | 17.8 · 54× faster | 31.9 · 86× faster | 36.0 · 103× faster | 52.8 · 148× faster | 67.9 · 173× faster |
| levenjs | JavaScript | 17.9 · 81× faster | 21.9 · 67× faster | 30.9 · 83× faster | 37.6 · 107× faster | 49.1 · 138× faster | 57.0 · 145× faster |
| rapidfuzz-js | TypeScript | 23.1 · 106× faster | 28.4 · 87× faster | 40.5 · 109× faster | 41.7 · 119× faster | 44.0 · 123× faster | 45.1 · 115× faster |
| mnemonist (BK-tree) | JavaScript | 21.9 · 100× faster | 26.5 · 81× faster | 33.9 · 91× faster | 40.8 · 116× faster | 51.9 · 146× faster | 55.5 · 141× faster |
| distance-wasm | Rust, WebAssembly | 23.2 · 106× faster | 30.2 · 93× faster | 38.7 · 104× faster | 43.8 · 125× faster | 57.0 · 160× faster | 67.3 · 171× faster |
| ukkonen | JavaScript | 24.8 · 113× faster | 32.4 · 99× faster | 49.8 · 134× faster | 53.8 · 154× faster | 64.6 · 181× faster | 68.4 · 174× faster |
| RapidFuzz (one at a time) | C++, Python | 46.2 · 211× faster | 47.3 · 145× faster | 47.8 · 129× faster | 50.4 · 144× faster | 48.5 · 136× faster | 47.9 · 122× faster |
| leven | JavaScript | 21.3 · 97× faster | 28.2 · 86× faster | 45.8 · 123× faster | 58.6 · 168× faster | 84.5 · 237× faster | 110 · 280× faster |
| js-levenshtein | JavaScript | 18.6 · 85× faster | 24.4 · 75× faster | 41.9 · 113× faster | 57.2 · 164× faster | 124 · 347× faster | 200 · 509× faster |
| string-metrics-wasm | Rust, WebAssembly | 29.4 · 134× faster | 42.3 · 130× faster | 70.8 · 191× faster | 97.6 · 279× faster | 83.4 · 234× faster | 99.3 · 253× faster |
| talisman | JavaScript | 14.6 · 66× faster | 22.4 · 68× faster | 53.0 · 143× faster | 74.7 · 214× faster | 176 · 495× faster | 324 · 826× faster |
| rapid-fuzzy | Rust, native | 30.5 · 139× faster | 45.8 · 140× faster | 84.9 · 229× faster | 113 · 323× faster | 87.7 · 246× faster | 96.6 · 246× faster |
| liblevenshtein | CoffeeScript | 104 · 478× faster | 135 · 415× faster | 165 · 445× faster | 185 · 530× faster | 190 · 534× faster | 188 · 479× faster |
| didyoumean2 | TypeScript | 839 · 3,842× faster | 1,158 · 3,564× faster | 1,269 · 3,433× faster | 1,449 · 4,154× faster | 1,757 · 4,946× faster | 2,073 · 5,294× faster |

| Package | Written in | 24 characters | 32 characters | 33 characters | 48 characters | 64 characters |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.439** | **0.459** | **0.479** | **0.523** | **0.456** |
| mnemonist (Pass-Join) | JavaScript | 1.77 · 4.0× faster | 1.95 · 4.2× faster | 2.13 · 4.4× faster | 2.60 · 4.9× faster | 2.19 · 4.8× faster |
| RapidFuzz (all cores) | C++, Python | 2.09 · 4.7× faster | 2.54 · 5.5× faster | 4.08 · 8.4× faster | 5.78 · 11× faster | 5.03 · 11× faster |
| node-symspell | JavaScript | 5.22 · 11× faster | 5.52 · 12× faster | 5.72 · 11× faster | 5.61 · 10× faster | 5.50 · 12× faster |
| symspell-ts | TypeScript | 5.51 · 12× faster | 6.04 · 13× faster | 5.93 · 12× faster | 6.23 · 11× faster | 5.68 · 12× faster |
| spellchecker-wasm | Rust, WebAssembly | 10.0 · 22× faster | 11.1 · 24× faster | 11.6 · 24× faster | 13.3 · 25× faster | 15.5 · 33× faster |
| rapidfuzz-js | TypeScript | 45.8 · 104× faster | 45.6 · 99× faster | 45.5 · 94× faster | 44.7 · 85× faster | 42.1 · 92× faster |
| RapidFuzz (one at a time) | C++, Python | 48.1 · 109× faster | 49.6 · 107× faster | 49.3 · 102× faster | 50.5 · 96× faster | 47.9 · 105× faster |
| RapidFuzz (many at once) | C++, Python | 29.1 · 66× faster | 36.7 · 79× faster | 60.9 · 127× faster | 89.1 · 170× faster | 75.7 · 165× faster |
| levenjs | JavaScript | 68.5 · 156× faster | 75.8 · 165× faster | 52.7 · 109× faster | 50.4 · 96× faster | 45.8 · 100× faster |
| ukkonen | JavaScript | 77.0 · 175× faster | 89.3 · 194× faster | 90.8 · 189× faster | 112 · 214× faster | 115 · 252× faster |
| mnemonist (BK-tree) | JavaScript | 60.4 · 137× faster | 91.7 · 199× faster | 138 · 287× faster | 172 · 328× faster | 123 · 268× faster |
| rapid-fuzzy | Rust, native | 122 · 276× faster | 144 · 314× faster | 151 · 314× faster | 196 · 375× faster | 195 · 428× faster |
| string-metrics-wasm | Rust, WebAssembly | 124 · 283× faster | 149 · 324× faster | 160 · 333× faster | 217 · 415× faster | 240 · 526× faster |
| liblevenshtein | CoffeeScript | 197 · 448× faster | 197 · 429× faster | 199 · 414× faster | 204 · 390× faster | 201 · 441× faster |
| distance-wasm | Rust, WebAssembly | 88.2 · 200× faster | 108 · 236× faster | 186 · 388× faster | 430 · 823× faster | 497 · 1,090× faster |
| leven | JavaScript | 154 · 350× faster | 200 · 434× faster | 199 · 415× faster | 268 · 513× faster | 306 · 669× faster |
| fastest-levenshtein | TypeScript | 101 · 229× faster | 144 · 312× faster | 253 · 528× faster | 405 · 774× faster | 456 · 999× faster |
| mnemonist (SymSpell) | JavaScript | 121 · 274× faster | 221 · 480× faster | 242 · 503× faster | 462 · 885× faster | 868 · 1,901× faster |
| js-levenshtein | JavaScript | 421 · 957× faster | 705 · 1,534× faster | 762 · 1,588× faster | 1,536 · 2,938× faster | 2,288 · 5,014× faster |
| talisman | JavaScript | 726 · 1,653× faster | 1,303 · 2,836× faster | 1,367 · 2,851× faster | 2,907 · 5,563× faster | 4,457 · 9,770× faster |
| didyoumean2 | TypeScript | 2,700 · 6,147× faster | 3,258 · 7,094× faster | 3,839 · 8,005× faster | 4,988 · 9,546× faster | 5,490 · 12,034× faster |

<!-- /bench:word-length -->

![Graph: the time of a lookup against the number of characters in the word, one line for each package.](../images/word-length.svg)

## How it grows with the limit

At first, the index covers one edit and two. When 32 lookups have needed more, the matcher extends it to three edits, and later to four and to five. The lookup that extends the index takes longer than the others, and in most lists the lookups after it are fast. With a limit of 1 or 2, the index is never extended.

Beyond five edits, the query is compared with every word whose length is close enough. [How it works](how-it-works.md#the-search) has the details, and what changes with `swaps`.

<!-- bench:edits -->

Microseconds for each lookup. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | Within 0 edits | Within 1 edit | Within 2 edits | Within 3 edits | No limit |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.033** | **0.334** | **0.468** | **0.483** | **0.472** |
| RapidFuzz (all cores) | C++, Python | 2.03 · 60× faster | 2.84 · 8.5× faster | 3.43 · 7.3× faster | 3.63 · 7.5× faster | 3.65 · 7.7× faster |
| symspell-ts | TypeScript | 0.034 · about the same | 1.54 · 4.6× faster | 18.3 · 39× faster | 215 · 444× faster | – |
| node-symspell | JavaScript | 0.036 · about the same | 1.48 · 4.4× faster | 20.4 · 43× faster | 235 · 486× faster | – |
| mnemonist (Pass-Join) | JavaScript | could not | 2.42 · 7.2× faster | 45.4 · 96× faster | 275 · 569× faster | – |
| spellchecker-wasm | Rust, WebAssembly | 0.315 · 9.4× faster | 3.76 · 11× faster | 113 · 241× faster | 1,886 · 3,905× faster | – |
| mnemonist (SymSpell) | JavaScript | could not | 2.07 · 6.2× faster | 65.5 · 140× faster | 906 · 1,877× faster | – |
| RapidFuzz (many at once) | C++, Python | 25.9 · 778× faster | 36.0 · 107× faster | 46.3 · 99× faster | 48.1 · 99× faster | 49.3 · 104× faster |
| mnemonist (BK-tree) | JavaScript | 0.325 · 9.7× faster | 73.4 · 220× faster | 436 · 931× faster | 890 · 1,842× faster | – |
| liblevenshtein | CoffeeScript | 1.84 · 55× faster | 39.3 · 117× faster | 389 · 831× faster | 1,809 · 3,746× faster | – |
| RapidFuzz (one at a time) | C++, Python | 86.3 · 2,590× faster | 138 · 414× faster | 188 · 402× faster | 201 · 415× faster | 202 · 428× faster |
| leven | JavaScript | 7.34 · 220× faster | 467 · 1,399× faster | 549 · 1,175× faster | 549 · 1,136× faster | 604 · 1,279× faster |
| fastest-levenshtein | TypeScript | 140 · 4,198× faster | 251 · 753× faster | 301 · 643× faster | 307 · 635× faster | 342 · 724× faster |
| levenjs | JavaScript | 128 · 3,838× faster | 270 · 809× faster | 321 · 686× faster | 325 · 672× faster | 362 · 767× faster |
| rapidfuzz-js | TypeScript | 232 · 6,969× faster | 395 · 1,183× faster | 470 · 1,004× faster | 492 · 1,019× faster | 529 · 1,120× faster |
| distance-wasm | Rust, WebAssembly | 225 · 6,770× faster | 426 · 1,276× faster | 473 · 1,011× faster | 489 · 1,011× faster | 558 · 1,182× faster |
| js-levenshtein | JavaScript | 253 · 7,607× faster | 488 · 1,461× faster | 551 · 1,177× faster | 577 · 1,194× faster | 653 · 1,382× faster |
| ukkonen | JavaScript | 235 · 7,053× faster | 515 · 1,544× faster | 677 · 1,447× faster | 704 · 1,458× faster | 711 · 1,506× faster |
| didyoumean2 | TypeScript | 564 · 16,923× faster | 591 · 1,771× faster | 595 · 1,271× faster | 601 · 1,245× faster | 574 · 1,217× faster |
| talisman | JavaScript | 343 · 10,298× faster | 646 · 1,934× faster | 750 · 1,604× faster | 775 · 1,605× faster | 792 · 1,678× faster |
| string-metrics-wasm | Rust, WebAssembly | 556 · 16,705× faster | 889 · 2,662× faster | 1,106 · 2,364× faster | 1,139 · 2,358× faster | 1,230 · 2,606× faster |
| rapid-fuzzy | Rust, native | 713 · 21,403× faster | 924 · 2,769× faster | 1,442 · 3,083× faster | 1,395 · 2,888× faster | 984 · 2,085× faster |

Could not do some of it: mnemonist (SymSpell): "mnemonist/SymSpell.constructor: invalid `maxDistance` option. Should be a integer greater than 0."; mnemonist (Pass-Join): "mnemonist/passjoin-index: `k` should be a number > 0".

<!-- /bench:edits -->

![Graph: the time of a lookup against the number of edits allowed, one line for each package.](../images/edits.svg)

The slowest lookup is a query with no close match and no limit. With a limit of 1 or 2, the same query returns `undefined` quickly.

## Harder cases

If all the entries have the same prefix, as order numbers often do, many of them share a piece, and more have to be compared. There is a [benchmark](comparison.md#harder-cases) for that. If the prefix carries no information, remove it with `normalize`.

## Memory

A matcher keeps a copy of the list, the index, and a few numbers for each word. Extending the index to three, four and five edits adds to that. All of it can be garbage-collected when your program no longer uses the matcher.

The package also allocates some lookup tables when it is imported, once for the whole program. [Complexity and memory use](time-and-memory.md#what-it-allocates) has their size, and the size of an index per word.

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

What that memory buys, for a list of 100,000 words:

![Graph: the time of one lookup against the memory of the index, one mark for each package.](../images/cost.svg)

## Long strings

At worst, the time of `distance` grows with the length of one string times the length of the other. Strings with a common prefix or suffix take less, because those are skipped. The times are in [Benchmarks](comparison.md#two-long-strings).

If you only need to know whether two strings are close, pass a limit as the third argument. `distance` stops as soon as the limit is passed, and returns one more than the limit:

```ts
import { distance } from "@johnmorrisdotca/ludishtein";

console.log(distance("kitten", "sitting", 5), distance("kitten", "sitting", 1));
// 3 2
```

## Scores

A `ranker` also skips entries. From the length and the characters of an entry it computes the highest score that entry could get, and skips those that cannot be the best. That works for the ratios, `similarity`, `jaro` and `jaroWinkler`. With a score function of your own, every entry is scored. For single words, `matcher` is faster.

## Tips

- **Create the matcher outside the loop**, or outside the component. Creating one for every lookup is slower than `closest`.
- **Set a limit.** Lookups are fastest with a limit of 1 or 2.
- **Put slow work in `normalize`.** It runs only once for each word of the list.
- **Remove repeated words from the list** with `[...new Set(words)]`, unless you need their indexes.
- **Split the list if you can.** If you know the country, search only its cities.
- **Use a [worker](platforms.md#in-a-worker)** for a very long list in a page.
- **Give a very large batch to every core** with [`/parallel`](api.md#many-at-once-on-every-core).
