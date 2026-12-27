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
import { closest } from "@johnmorrisdotca/ludishtein";

console.log(closest("psuh", ["pull", "push"], 1));
// undefined
console.log(closest("psuh", ["pull", "push"], 1, { swaps: true }));
// { word: 'push', index: 1, distance: 1 }
```

## Case and accents

`fold` converts a string to lower case and removes its accents. It also converts full-width letters to normal width, and half-width kana to full width. It writes `ß` as `ss`, `æ` as `ae`, `œ` as `oe` and `þ` as `th`, and `ø`, `ł`, `đ`, `ð`, `ħ`, `ŧ` and `ı` as `o`, `l`, `d`, `d`, `h`, `t` and `i`.

```ts
import { fold, matcher } from "@johnmorrisdotca/ludishtein";

const city = matcher(["Montréal", "Québec"], { normalize: fold });

console.log(city("quebec"));
// { word: 'Québec', index: 1, distance: 0 }
console.log(fold("ＴＯＫＹＯ"), fold("ﾄｳｷｮｳ"));
// tokyo トウキョウ
```

![Figure: QUEBCE as typed and Québec from the list are both folded, to quebce and quebec. With swaps they are one edit apart, and the answer is Québec as it is written in the list.](../images/learn/fold-steps.svg)

So `fold` can make a string longer: `Straße` becomes `strasse`. It keeps か and が apart.

## The order of words

`sortWords` puts the words of a string in alphabetical order, so "Smith John" finds "John Smith". To ignore case too, call `fold` first, because capitals sort before small letters.

```ts
import { fold, matcher, sortWords } from "@johnmorrisdotca/ludishtein";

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
import { fold, matcher } from "@johnmorrisdotca/ludishtein";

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

Microseconds for each lookup or pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Package | Written in | The 5 closest words, within 2 edits | The 5 closest words, no limit | 20,377 words, within 2 edits, a swap as one edit | Two strings, a swap as one edit | Case and accents ignored, within 2 edits |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **6.89** | **18.0** | **0.733** | **0.037** | **0.628** |
| RapidFuzz (all cores) | C++, Python | 3.49 · 2.0× slower | 3.95 · 4.6× slower | 3.59 · 4.9× faster | 0.016 · 2.3× slower | 3.83 · 6.0× faster |
| symspell-ts | TypeScript | 21.2 · 3.0× faster | – | 4.68 · 6.3× faster | – | – |
| node-symspell | JavaScript | 22.8 · 3.3× faster | – | 4.86 · 6.6× faster | – | – |
| mnemonist (Pass-Join) | JavaScript | 45.9 · 6.6× faster | – | – | – | – |
| mnemonist (SymSpell) | JavaScript | 63.7 · 9.2× faster | – | 8.82\* · 12× faster | – | – |
| RapidFuzz (many at once) | C++, Python | 47.1 · 6.8× faster | 56.6 · 3.1× faster | 46.6 · 63× faster | 0.061 · 1.6× faster | 46.8 · 74× faster |
| spellchecker-wasm | Rust, WebAssembly | 110 · 15× faster | – | 15.5 · 21× faster | – | – |
| RapidFuzz (one at a time) | C++, Python | 222 · 32× faster | 290 · 16× faster | 251 · 342× faster | 0.083 · 2.2× faster | 179 · 284× faster |
| fastest-levenshtein | TypeScript | 479 · 69× faster | 576 · 32× faster | – | – | – |
| levenjs | JavaScript | 594 · 86× faster | 699 · 38× faster | – | – | – |
| mnemonist (BK-tree) | JavaScript | 431 · 62× faster | – | – | – | – |
| js-levenshtein | JavaScript | 874 · 126× faster | 968 · 53× faster | – | – | – |
| talisman | JavaScript | 1,139 · 165× faster | 1,267 · 70× faster | 1,164 · 1,588× faster | 0.134 · 3.6× faster | – |
| string-metrics-wasm | Rust, WebAssembly | 1,926 · 279× faster | 1,793 · 99× faster | 932 · 1,272× faster | 0.116 · 3.1× faster | – |
| distance-wasm | Rust, WebAssembly | 746 · 108× faster | 883 · 49× faster | 1,201 · 1,638× faster | 0.519 · 14× faster | – |
| rapidfuzz-js | TypeScript | 862 · 125× faster | 1,189 · 66× faster | 699 · 953× faster | 0.065 · 1.7× faster | 697 · 1,109× faster |
| leven | JavaScript | 1,107 · 160× faster | 1,430 · 79× faster | – | – | – |
| ukkonen | JavaScript | 1,278 · 185× faster | 1,799 · 100× faster | – | – | – |
| rapid-fuzzy | Rust, native | 2,084 · 302× faster | 2,220 · 123× faster | 1,847 · 2,520× faster | 0.214 · 5.8× faster | – |
| fastest-damerau-levenshtein | TypeScript | – | – | 2,417 · 3,297× faster | 0.313 · 8.5× faster | – |
| liblevenshtein | CoffeeScript | 386 · 56× faster | – | 427 · 582× faster | – | – |
| didyoumean2 | TypeScript | 562 · 81× faster | 1,805 · 100× faster | – | – | 2,037 · 3,243× faster |
| damerau-levenshtein | JavaScript | – | – | 4,349 · 5,935× faster | 1.90 · 51× faster | – |

\* Some results were different, so it is not counted as the fastest: mnemonist (SymSpell) in 1 of 5.

damerauDistance, and the packages that have only that, count a swap in a slightly different way; their results are checked by their own rule.

<!-- /bench:modes -->

![Graph: the time of a lookup for several words, with swaps as one edit and with case ignored, one row for each and one mark for each package.](../images/modes.svg)

## What the distance means

Edits are counted between the normalized strings, so a `distance` of 0 can mean that the two differ only in case. If that matters, compare `word` with the query.
