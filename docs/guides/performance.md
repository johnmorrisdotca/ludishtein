---
title: "Performance"
section: explanation
order: 22
description: "How to use the package well: when to create a matcher, how time grows with the list, the word and the limit, and what an index costs in memory."
---

This page is about using the package well. [Benchmarks](comparison.md) compares it with other packages, and [Complexity and memory use](time-and-memory.md) covers each function. The numbers come from this computer:

<!-- bench:machine -->

Apple M5 Max with 18 cores, macOS 27.0.1, Node 26.15.1, 24 December 2026. ludishtein 1.0.0, RapidFuzz 4.0.1 on Python 3.15.3, fastest-levenshtein 1.0.16, js-levenshtein 1.1.6, leven 4.1.0, levenjs 0.2.0, ukkonen 2.2.0, talisman 1.1.6, rapidfuzz-js 0.13.0, rapid-fuzzy 2.3.2, @3leaps/string-metrics-wasm 0.3.11, @nlptools/distance-wasm 0.0.8, didyoumean2 7.0.4, symspell-ts 0.0.2, node-symspell 0.1.0, mnemonist 0.40.8, spellchecker-wasm 0.4.0, liblevenshtein 2.0.4, fastest-damerau-levenshtein 2.0.3, damerau-levenshtein 1.0.8, fast-levenshtein 3.0.0, levenshtein-edit-distance 3.0.1.

<!-- /bench:machine -->

## `matcher` or `closest`

`closest` scans the list for each lookup. `matcher` indexes the list first, and each lookup after that is much faster. For up to about 10 lookups in a list of 10,000 words, `closest` takes less time in total. For more than that, `matcher` does. In the table, every other package is compared with the faster of the two.

<!-- bench:break-even -->

A number of lookups in 10,000 made-up words, within 2 edits.

Milliseconds for all the lookups, building the index included. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | 1 lookup | 3 lookups | 10 lookups | 100 lookups | 1,000 lookups | 10,000 lookups |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| RapidFuzz (all cores) | C++, Python | 0.108 · 2.7× faster | 0.127 · 1.1× faster | 0.176 · 3.8× slower | 0.373 · 2.1× slower | 1.87 · 1.7× faster | 16.1 · 2.8× faster |
| **ludishtein matcher** | TypeScript, WebAssembly | **0.743** | **0.744** | **0.745** | **0.775** | **1.09** | **5.66** |
| RapidFuzz (many at once) | C++, Python | 0.137 · 3.5× faster | 0.259 · 2.2× faster | 0.512 · 1.3× slower | 2.86 · 3.6× faster | 23.9 · 21× faster | 229 · 40× faster |
| **ludishtein closest** | TypeScript, WebAssembly | **0.039** | **0.113** | **0.661** | **8.33** | **83.3** | **824** |
| mnemonist (Pass-Join) | JavaScript | 2.10 · 53× faster | 2.09 · 18× faster | 2.15 · 3.2× faster | 3.16 · 4.0× faster | 12.3 · 11× faster | 106 · 18× faster |
| RapidFuzz (one at a time) | C++, Python | 0.136 · 3.5× faster | 0.309 · 2.7× faster | 1.19 · 1.7× faster | 12.8 · 16× faster | 127 · 116× faster | 1,267 · 223× faster |
| rapidfuzz-js | TypeScript | 0.416 · 10× faster | 0.970 · 8.5× faster | 3.26 · 4.9× faster | 32.7 · 42× faster | 343 · 314× faster | 3,428 · 605× faster |
| fastest-levenshtein | TypeScript | 0.357 · 9.1× faster | 1.43 · 12× faster | 5.04 · 7.6× faster | 48.0 · 61× faster | 475 · 435× faster | 4,761 · 841× faster |
| mnemonist (BK-tree) | JavaScript | 3.53 · 90× faster | 3.69 · 32× faster | 4.93 · 7.4× faster | 23.1 · 29× faster | 204 · 187× faster | 1,982 · 350× faster |
| liblevenshtein | CoffeeScript | 9.09 · 233× faster | 9.38 · 82× faster | 10.6 · 16× faster | 25.6 · 33× faster | 172 · 158× faster | 1,618 · 286× faster |
| node-symspell | JavaScript | 43.9 · 1,128× faster | 41.9 · 369× faster | 41.3 · 62× faster | 42.3 · 54× faster | 50.1 · 45× faster | 126 · 22× faster |
| symspell-ts | TypeScript | 47.5 · 1,221× faster | 45.5 · 401× faster | 42.2 · 63× faster | 45.6 · 58× faster | 51.2 · 46× faster | 121 · 21× faster |
| spellchecker-wasm | Rust, WebAssembly | 40.1 · 1,029× faster | 39.9 · 352× faster | 40.0 · 60× faster | 43.3 · 55× faster | 68.1 · 62× faster | 318 · 56× faster |
| mnemonist (SymSpell) | JavaScript | 69.9 · 1,797× faster | 67.2 · 592× faster | 68.1 · 102× faster | 70.2 · 90× faster | 86.5 · 79× faster | 260 · 45× faster |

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

<!-- /bench:growth -->

![Graph: the time to find the closest word as the list grows, one line for each package.](../images/growth.svg)

## How it grows with the word

Long words are cut into long pieces, and few other words share a long piece. So the time of a lookup grows far less than the length of the word.

<!-- bench:word-length -->

Microseconds for each lookup. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | 3 characters | 4 characters | 6 characters | 8 characters | 12 characters | 16 characters |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.220** | **0.315** | **0.365** | **0.358** | **0.342** | **0.362** |
| RapidFuzz (all cores) | C++, Python | 1.01 · 4.5× faster | 0.934 · 2.9× faster | 0.955 · 2.6× faster | 0.973 · 2.7× faster | 1.12 · 3.2× faster | 1.22 · 3.3× faster |
| mnemonist (Pass-Join) | JavaScript | 3.17 · 14× faster | 3.78 · 11× faster | 2.78 · 7.6× faster | 1.97 · 5.5× faster | 1.72 · 5.0× faster | 1.57 · 4.3× faster |
| symspell-ts | TypeScript | 5.52 · 25× faster | 3.79 · 12× faster | 4.07 · 11× faster | 5.91 · 16× faster | 5.40 · 15× faster | 5.63 · 15× faster |
| node-symspell | JavaScript | 6.41 · 29× faster | 4.26 · 13× faster | 3.87 · 10× faster | 6.35 · 17× faster | 5.13 · 15× faster | 5.06 · 13× faster |
| spellchecker-wasm | Rust, WebAssembly | 37.5 · 170× faster | 19.8 · 62× faster | 6.10 · 16× faster | 7.46 · 20× faster | 8.01 · 23× faster | 8.85 · 24× faster |
| RapidFuzz (many at once) | C++, Python | 13.4 · 61× faster | 13.6 · 43× faster | 14.1 · 38× faster | 14.4 · 40× faster | 16.4 · 47× faster | 17.7 · 49× faster |
| mnemonist (SymSpell) | JavaScript | 17.3 · 78× faster | 9.08 · 28× faster | 6.44 · 17× faster | 11.1 · 31× faster | 26.4 · 77× faster | 48.3 · 133× faster |
| fastest-levenshtein | TypeScript | 13.6 · 61× faster | 17.4 · 55× faster | 31.2 · 85× faster | 35.1 · 98× faster | 53.0 · 154× faster | 68.2 · 188× faster |
| levenjs | JavaScript | 18.0 · 81× faster | 21.5 · 68× faster | 30.0 · 82× faster | 35.1 · 97× faster | 46.8 · 136× faster | 54.0 · 149× faster |
| rapidfuzz-js | TypeScript | 21.6 · 98× faster | 27.1 · 86× faster | 38.2 · 104× faster | 40.0 · 111× faster | 41.5 · 121× faster | 41.7 · 115× faster |
| mnemonist (BK-tree) | JavaScript | 21.3 · 96× faster | 25.0 · 79× faster | 33.1 · 90× faster | 41.7 · 116× faster | 49.9 · 145× faster | 54.8 · 151× faster |
| distance-wasm | Rust, WebAssembly | 22.0 · 100× faster | 29.0 · 92× faster | 38.3 · 104× faster | 44.0 · 122× faster | 54.7 · 160× faster | 64.9 · 179× faster |
| ukkonen | JavaScript | 24.9 · 113× faster | 32.2 · 102× faster | 48.7 · 133× faster | 52.6 · 146× faster | 59.8 · 174× faster | 64.3 · 177× faster |
| RapidFuzz (one at a time) | C++, Python | 42.6 · 193× faster | 44.7 · 141× faster | 46.4 · 127× faster | 46.5 · 129× faster | 46.2 · 134× faster | 46.2 · 127× faster |
| leven | JavaScript | 21.8 · 99× faster | 27.0 · 85× faster | 43.4 · 118× faster | 57.8 · 161× faster | 81.5 · 238× faster | 105 · 289× faster |
| js-levenshtein | JavaScript | 18.1 · 82× faster | 23.6 · 74× faster | 40.1 · 109× faster | 55.0 · 153× faster | 117 · 340× faster | 188 · 518× faster |
| string-metrics-wasm | Rust, WebAssembly | 28.5 · 129× faster | 41.2 · 130× faster | 68.8 · 188× faster | 92.4 · 257× faster | 81.2 · 237× faster | 95.2 · 263× faster |
| talisman | JavaScript | 14.6 · 66× faster | 21.6 · 68× faster | 52.0 · 142× faster | 74.0 · 206× faster | 171 · 499× faster | 314 · 868× faster |
| rapid-fuzzy | Rust, native | 29.4 · 133× faster | 45.0 · 142× faster | 78.7 · 215× faster | 107 · 297× faster | 84.3 · 246× faster | 94.4 · 261× faster |
| liblevenshtein | CoffeeScript | 102 · 464× faster | 133 · 421× faster | 158 · 432× faster | 175 · 487× faster | 190 · 556× faster | 187 · 517× faster |
| didyoumean2 | TypeScript | 827 · 3,764× faster | 1,104 · 3,503× faster | 1,265 · 3,461× faster | 1,440 · 4,020× faster | 1,745 · 5,102× faster | 2,054 · 5,680× faster |

| Package | Written in | 24 characters | 32 characters | 33 characters | 48 characters | 64 characters |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.425** | **0.451** | **0.458** | **0.489** | **0.437** |
| mnemonist (Pass-Join) | JavaScript | 1.70 · 4.0× faster | 1.82 · 4.0× faster | 2.05 · 4.4× faster | 2.43 · 4.9× faster | 2.11 · 4.8× faster |
| RapidFuzz (all cores) | C++, Python | 1.91 · 4.5× faster | 2.34 · 5.1× faster | 3.83 · 8.3× faster | 5.53 · 11× faster | 4.58 · 10× faster |
| node-symspell | JavaScript | 5.29 · 12× faster | 5.07 · 11× faster | 5.35 · 11× faster | 5.55 · 11× faster | 5.28 · 12× faster |
| symspell-ts | TypeScript | 5.33 · 12× faster | 5.35 · 11× faster | 5.79 · 12× faster | 5.92 · 12× faster | 6.16 · 14× faster |
| spellchecker-wasm | Rust, WebAssembly | 9.52 · 22× faster | 11.2 · 24× faster | 11.7 · 25× faster | 13.0 · 26× faster | 15.4 · 35× faster |
| rapidfuzz-js | TypeScript | 41.6 · 97× faster | 41.8 · 92× faster | 41.7 · 91× faster | 41.9 · 85× faster | 39.1 · 89× faster |
| RapidFuzz (one at a time) | C++, Python | 46.9 · 110× faster | 46.8 · 103× faster | 46.9 · 102× faster | 46.8 · 95× faster | 45.3 · 103× faster |
| RapidFuzz (many at once) | C++, Python | 28.1 · 66× faster | 35.2 · 78× faster | 57.0 · 124× faster | 83.3 · 170× faster | 70.6 · 161× faster |
| levenjs | JavaScript | 66.1 · 155× faster | 75.0 · 166× faster | 50.5 · 110× faster | 46.5 · 95× faster | 43.8 · 100× faster |
| ukkonen | JavaScript | 73.9 · 173× faster | 84.3 · 186× faster | 86.9 · 189× faster | 105 · 215× faster | 111 · 253× faster |
| mnemonist (BK-tree) | JavaScript | 59.5 · 139× faster | 89.5 · 198× faster | 130 · 284× faster | 156 · 319× faster | 114 · 260× faster |
| rapid-fuzzy | Rust, native | 119 · 279× faster | 140 · 309× faster | 141 · 308× faster | 184 · 377× faster | 181 · 414× faster |
| string-metrics-wasm | Rust, WebAssembly | 120 · 283× faster | 145 · 321× faster | 152 · 332× faster | 206 · 421× faster | 232 · 531× faster |
| liblevenshtein | CoffeeScript | 189 · 445× faster | 190 · 421× faster | 200 · 436× faster | 201 · 412× faster | 197 · 449× faster |
| distance-wasm | Rust, WebAssembly | 87.6 · 206× faster | 114 · 252× faster | 184 · 402× faster | 409 · 836× faster | 473 · 1,082× faster |
| leven | JavaScript | 149 · 349× faster | 185 · 409× faster | 192 · 420× faster | 264 · 539× faster | 294 · 672× faster |
| fastest-levenshtein | TypeScript | 96.3 · 226× faster | 139 · 307× faster | 260 · 568× faster | 386 · 789× faster | 452 · 1,033× faster |
| mnemonist (SymSpell) | JavaScript | 119 · 280× faster | 224 · 496× faster | 243 · 531× faster | 466 · 952× faster | 886 · 2,028× faster |
| js-levenshtein | JavaScript | 394 · 927× faster | 657 · 1,456× faster | 708 · 1,547× faster | 1,433 · 2,933× faster | 2,132 · 4,879× faster |
| talisman | JavaScript | 702 · 1,652× faster | 1,261 · 2,793× faster | 1,340 · 2,928× faster | 2,810 · 5,750× faster | 4,278 · 9,789× faster |
| didyoumean2 | TypeScript | 2,638 · 6,207× faster | 3,203 · 7,097× faster | 3,764 · 8,224× faster | 4,869 · 9,965× faster | 5,513 · 12,614× faster |

<!-- /bench:word-length -->

![Graph: the time of a lookup against the number of characters in the word, one line for each package.](../images/word-length.svg)

## How it grows with the limit

At first, the index covers one edit and two. When 32 lookups have needed more, the matcher extends it to three edits, and later to four and to five. The lookup that extends the index takes longer than the others, and in most lists the lookups after it are fast. With a limit of 1 or 2, the index is never extended.

Beyond five edits, the query is compared with every word whose length is close enough. [How it works](how-it-works.md#the-search) has the details, and what changes with `swaps`.

<!-- bench:edits -->

Microseconds for each lookup. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | Within 0 edits | Within 1 edit | Within 2 edits | Within 3 edits | No limit |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.033** | **0.314** | **0.458** | **0.456** | **0.460** |
| RapidFuzz (all cores) | C++, Python | 1.84 · 55× faster | 2.62 · 8.3× faster | 3.22 · 7.0× faster | 3.31 · 7.2× faster | 3.37 · 7.3× faster |
| symspell-ts | TypeScript | 0.034 · about the same | 1.46 · 4.6× faster | 18.0 · 39× faster | 199 · 436× faster | – |
| node-symspell | JavaScript | 0.035 · about the same | 1.47 · 4.6× faster | 19.8 · 43× faster | 228 · 500× faster | – |
| mnemonist (Pass-Join) | JavaScript | could not | 2.32 · 7.3× faster | 42.8 · 93× faster | 257 · 563× faster | – |
| spellchecker-wasm | Rust, WebAssembly | 0.321 · 9.7× faster | 3.72 · 11× faster | 107 · 234× faster | 1,833 · 4,020× faster | – |
| mnemonist (SymSpell) | JavaScript | could not | 1.90 · 6.0× faster | 63.8 · 139× faster | 889 · 1,951× faster | – |
| RapidFuzz (many at once) | C++, Python | 24.8 · 752× faster | 34.0 · 108× faster | 42.8 · 93× faster | 44.4 · 97× faster | 45.7 · 99× faster |
| mnemonist (BK-tree) | JavaScript | 0.279 · 8.4× faster | 70.4 · 224× faster | 416 · 907× faster | 851 · 1,867× faster | – |
| liblevenshtein | CoffeeScript | 1.77 · 53× faster | 38.3 · 121× faster | 377 · 822× faster | 1,744 · 3,824× faster | – |
| RapidFuzz (one at a time) | C++, Python | 84.5 · 2,562× faster | 130 · 412× faster | 178 · 388× faster | 201 · 441× faster | 201 · 437× faster |
| leven | JavaScript | 7.03 · 213× faster | 466 · 1,482× faster | 517 · 1,128× faster | 565 · 1,240× faster | 585 · 1,271× faster |
| fastest-levenshtein | TypeScript | 135 · 4,105× faster | 251 · 798× faster | 284 · 621× faster | 299 · 656× faster | 334 · 726× faster |
| levenjs | JavaScript | 122 · 3,696× faster | 285 · 908× faster | 317 · 691× faster | 323 · 707× faster | 331 · 718× faster |
| rapidfuzz-js | TypeScript | 227 · 6,892× faster | 382 · 1,215× faster | 479 · 1,046× faster | 473 · 1,037× faster | 515 · 1,120× faster |
| distance-wasm | Rust, WebAssembly | 219 · 6,645× faster | 424 · 1,349× faster | 486 · 1,061× faster | 499 · 1,095× faster | 554 · 1,204× faster |
| js-levenshtein | JavaScript | 250 · 7,583× faster | 499 · 1,587× faster | 506 · 1,105× faster | 546 · 1,197× faster | 616 · 1,338× faster |
| ukkonen | JavaScript | 233 · 7,067× faster | 526 · 1,675× faster | 643 · 1,405× faster | 703 · 1,541× faster | 719 · 1,564× faster |
| didyoumean2 | TypeScript | 575 · 17,427× faster | 567 · 1,805× faster | 562 · 1,226× faster | 565 · 1,240× faster | 565 · 1,228× faster |
| talisman | JavaScript | 344 · 10,423× faster | 613 · 1,951× faster | 709 · 1,547× faster | 684 · 1,499× faster | 784 · 1,705× faster |
| string-metrics-wasm | Rust, WebAssembly | 517 · 15,685× faster | 909 · 2,892× faster | 1,084 · 2,367× faster | 1,125 · 2,468× faster | 1,150 · 2,499× faster |
| rapid-fuzzy | Rust, native | 685 · 20,785× faster | 872 · 2,774× faster | 1,151 · 2,512× faster | 1,415 · 3,103× faster | 972 · 2,112× faster |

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
| **ludishtein** | **0.079** | **0.772** | **7.78** |
| mnemonist (Pass-Join) | 0.276 · 3.5× | 1.82 · 2.4× | 10.3 · 1.3× |
| mnemonist (BK-tree) | 0.198 · 2.5× | 1.97 · 2.5× | 19.9 · 2.6× |
| liblevenshtein | 0.395 · 5.0× | 2.49 · 3.2× | 12.5 · 1.6× |
| symspell-ts | 2.07 · 26× | 17.0 · 22× | 92.6 · 12× |
| spellchecker-wasm | 3.00 · 38× | 17.6 · 23× | 127 · 16× |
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
