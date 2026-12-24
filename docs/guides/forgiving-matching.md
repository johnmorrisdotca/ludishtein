---
title: "Case, accents and swapped letters"
section: how-to
order: 5
description: "Ignore swapped letters, case, accents and word order, or write a function of your own."
---

By default, every difference counts. Two options change that: `swaps` and `normalize`. They work in `matcher`, `closest` and `nearDuplicates`.

## Swapped letters

Most typos are of four kinds. Three of them are one edit. The fourth, two adjacent letters in the wrong order, is two:

![Figure: planet mistyped in four ways: a wrong letter, a missing letter, an extra letter and two letters swapped. Each is one edit, but the swap is two unless swaps are counted as one.](../images/learn/learn-four-mistakes.svg)

With `swaps: true`, it is one.

```ts
import { closest } from "@johnmorrisdotca/ludishtein-match";

console.log(closest("psuh", ["pull", "push"], 1));
// undefined
console.log(closest("psuh", ["pull", "push"], 1, { swaps: true }));
// { word: 'push', index: 1, distance: 1 }
```

## Case and accents

`fold` converts a string to lower case and removes its accents. It also converts full-width letters to normal width, and half-width kana to full width.

```ts
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const city = matcher(["Montréal", "Québec"], { normalize: fold });

console.log(city("quebec"));
// { word: 'Québec', index: 1, distance: 0 }
console.log(fold("ＴＯＫＹＯ"), fold("ﾄｳｷｮｳ"));
// tokyo トウキョウ
```

![Figure: QUEBCE as typed and Québec from the list are both folded, to quebce and quebec. With swaps they are one edit apart, and the answer is Québec as it is written in the list.](../images/learn/fold-steps.svg)

In Unicode, `ø`, `ł` and `ß` are letters of their own, not letters with an accent, so `fold` does not change them. It also keeps か and が apart.

## The order of words

`sortWords` puts the words of a string in alphabetical order, so "Smith John" finds "John Smith". To ignore case too, call `fold` first, because capitals sort before small letters.

```ts
import { fold, matcher, sortWords } from "@johnmorrisdotca/ludishtein-match";

const people = matcher(["Ann Lee", "John Smith"], { normalize: (text) => sortWords(fold(text)) });

console.log(people("smith jon", 1)?.word);
// John Smith
```

For phrases where words may also be missing, a [score](scores-and-ranking.md) works better.

## Custom normalization

`normalize` can be any function that takes a string and returns one. It runs once for each word of the list, when the matcher is created, and once for the query at each lookup. It must always return the same result for the same string.

### Company names without "Inc."

`fold` also turns the single character ㈱ into (株), so one pattern catches both.

```ts
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const company = (name: string) => fold(name).replace(/[.,]|株式会社|\(株\)/g, "").replace(/ (inc|ltd|llc)$/, "").trim();
const customers = matcher(["Acme Tools, Inc.", "株式会社サクラ商事"], { normalize: company });

console.log(customers("ACME Tools"));
// { word: 'Acme Tools, Inc.', index: 0, distance: 0 }
console.log(customers("サクラ商事㈱"));
// { word: '株式会社サクラ商事', index: 1, distance: 0 }
```

### Accents that matter

`é` can be stored as one character or as an `e` and an accent. The two look the same but are not equal. `fold` solves this by removing the accent. To keep accents, use `(text) => text.normalize("NFC")`.

### Japanese

For hiragana and katakana, long vowels and romaji, see [Japanese words](japanese-words.md#one-word-many-spellings).

## Speed

With `normalize`, creating a matcher and each lookup take longer by the time of your function. With `swaps`, a lookup checks a few more pieces of the index.

<!-- bench:modes -->

Microseconds for each lookup or pair. Lower is better. After the dot: how much faster or slower ludishtein-match is than the package of that row.

| Package | Written in | The 5 closest words, within 2 edits | The 5 closest words, no limit | 20,377 words, within 2 edits, a swap as one edit | Two strings, a swap as one edit | Case and accents ignored, within 2 edits |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **6.71** | **17.5** | **0.611** | **0.037** | **0.627** |
| RapidFuzz (all cores) | C++, Python | 3.24 · 2.1× slower | 3.67 · 4.8× slower | 3.38 · 5.5× faster | 0.015 · 2.5× slower | 3.56 · 5.6× faster |
| symspell-ts | TypeScript | 19.1 · 2.8× faster | – | 4.29 · 7.0× faster | – | – |
| node-symspell | JavaScript | 22.0 · 3.2× faster | – | 4.60 · 7.5× faster | – | – |
| mnemonist (Pass-Join) | JavaScript | 44.3 · 6.6× faster | – | – | – | – |
| RapidFuzz (many at once) | C++, Python | 43.6 · 6.5× faster | 50.6 · 2.8× faster | 43.6 · 71× faster | 0.058 · 1.5× faster | 43.0 · 68× faster |
| mnemonist (SymSpell) | JavaScript | 66.1 · 9.8× faster | – | 8.66\* · 14× faster | – | – |
| spellchecker-wasm | Rust, WebAssembly | 111 · 16× faster | – | 14.7 · 24× faster | – | – |
| RapidFuzz (one at a time) | C++, Python | 210 · 31× faster | 278 · 15× faster | 241 · 394× faster | 0.080 · 2.1× faster | 179 · 285× faster |
| fastest-levenshtein | TypeScript | 476 · 70× faster | 564 · 32× faster | – | – | – |
| levenjs | JavaScript | 535 · 79× faster | 649 · 37× faster | – | – | – |
| mnemonist (BK-tree) | JavaScript | 415 · 61× faster | – | – | – | – |
| js-levenshtein | JavaScript | 867 · 129× faster | 932 · 53× faster | – | – | – |
| talisman | JavaScript | 1,135 · 169× faster | 1,230 · 70× faster | 1,209 · 1,980× faster | 0.124 · 3.3× faster | – |
| string-metrics-wasm | Rust, WebAssembly | 1,820 · 271× faster | 1,715 · 98× faster | 836 · 1,369× faster | 0.108 · 2.9× faster | – |
| distance-wasm | Rust, WebAssembly | 740 · 110× faster | 851 · 48× faster | 1,180 · 1,931× faster | 0.503 · 13× faster | – |
| rapidfuzz-js | TypeScript | 841 · 125× faster | 1,205 · 69× faster | 728 · 1,192× faster | 0.062 · 1.6× faster | 672 · 1,070× faster |
| leven | JavaScript | 1,089 · 162× faster | 1,392 · 79× faster | – | – | – |
| ukkonen | JavaScript | 1,234 · 183× faster | 1,699 · 97× faster | – | – | – |
| rapid-fuzzy | Rust, native | 1,945 · 289× faster | 2,172 · 124× faster | 1,891 · 3,096× faster | 0.199 · 5.4× faster | – |
| fastest-damerau-levenshtein | TypeScript | – | – | 2,374 · 3,886× faster | 0.304 · 8.3× faster | – |
| liblevenshtein | CoffeeScript | 377 · 56× faster | – | 382 · 625× faster | – | – |
| didyoumean2 | TypeScript | 561 · 83× faster | 1,722 · 98× faster | – | – | 1,966 · 3,134× faster |
| damerau-levenshtein | JavaScript | – | – | 4,366 · 7,149× faster | 1.84 · 50× faster | – |

\* Some results were different, so it is not counted as the fastest: mnemonist (SymSpell) in 1 of 5.

damerauDistance, and the packages that have only that, count a swap in a slightly different way; their results are checked by their own rule.

<!-- /bench:modes -->

![Graph: the time of a lookup for several words, with swaps as one edit and with case ignored, one row for each and one mark for each package.](../images/modes.svg)

## What the distance means

Edits are counted between the normalized strings, so a `distance` of 0 can mean that the two differ only in case. If that matters, compare `word` with the query.
