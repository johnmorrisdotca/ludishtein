---
title: "Choosing a measure"
section: how-to
order: 8
description: "What each distance and score counts, with one example each, and a table from your question to the function."
---

To look up a word in a list of words, use `matcher`. For phrases, use `ranker`. This page is for when neither does what you need. If the names below are new to you, the [Learn pages](learn-other-measures.md) explain each one from the beginning.

## From question to function

![Figure: a tree from what you compare to the function. One text against a list: matcher for a word, ranker for a phrase. A list against itself: nearDuplicates. Two texts: osaDistance, jaroWinkler, weightedRatio, hammingDistance or editBlocks.](../images/learn/choose-measure.svg)

| Question | Use |
|---|---|
| Which word did they mean? | [`matcher`](getting-started.md) |
| Which product, title or address did they mean? | [`ranker`](scores-and-ranking.md) |
| Which entries are duplicates? | [`nearDuplicates`](finding-duplicates.md) |
| How many typos apart are two words? | `osaDistance` |
| How similar are two words, from 0 to 1? | `similarity` |
| How similar are two short names? | `jaroWinkler` |
| How similar are two phrases, from 0 to 100? | [a ratio](scores-and-ranking.md) |
| In how many positions do two codes of the same length differ? | `hammingDistance` |
| How many characters do two strings have in common, in the same order? | `lcsLength` |
| What exactly changed? | [`editOperations`](showing-differences.md) |

## Distances

A distance counts edits. 0 means that the strings are the same, and a higher number means that they differ more.

- `distance` (Levenshtein): add, remove or replace one character.
- `osaDistance` (optimal string alignment, OSA): the same, or swap two adjacent characters. The swapped characters may not be edited again.
- `damerauDistance` (Damerau-Levenshtein): the same, but the swapped characters may be edited again.

```ts
import { damerauDistance, distance, osaDistance } from "@johnmorrisdotca/ludishtein";

console.log(distance("psuh", "push"), osaDistance("psuh", "push"), damerauDistance("psuh", "push"));
// 2 1 1
console.log(distance("ca", "abc"), osaDistance("ca", "abc"), damerauDistance("ca", "abc"));
// 3 3 2
```

![Figure: two ways from CA to ABC. With optimal string alignment it takes three edits. With Damerau-Levenshtein it takes two: swap the letters, then add B between them.](../images/learn/learn-ca-abc.svg)

- `indelDistance`: add or remove only. Replacing a character counts as two edits.
- `hammingDistance`: replace only. For codes of the same length, such as serial numbers.

```ts
import { hammingDistance, indelDistance } from "@johnmorrisdotca/ludishtein";

console.log(indelDistance("kitten", "sitting"), hammingDistance("AB-1024", "AB-1204"));
// 5 2
```

Some indexes need a distance that keeps the [triangle rule](learn-damerau-levenshtein.md#the-triangle-rule). `distance`, `damerauDistance`, `indelDistance` and `hammingDistance` keep it. `osaDistance` does not, and neither do 1 − `jaro` and 1 − `jaroWinkler`.

## Longest common subsequence

`lcsLength` counts the most characters that both strings have in the same order, with or without others between them. A higher number means that they are more similar.

```ts
import { lcsLength } from "@johnmorrisdotca/ludishtein";

console.log(lcsLength("kitten", "sitting"));
// 4
```

## Similarity from 0 to 1

- `similarity`: 1 minus the distance divided by the length of the longer string.
- `jaro`: based on the characters that both strings have at about the same position. Designed for people's names. Half the number of characters that are out of order counts against the score, rounded down as in Winkler's original program; packages that do not round give a slightly lower score for some pairs.
- `jaroWinkler`: the same, with a higher score for a common prefix, because people seldom get the first letters wrong.

```ts
import { jaro, jaroWinkler, similarity } from "@johnmorrisdotca/ludishtein";

for (const measure of [similarity, jaro, jaroWinkler]) console.log(measure.name, measure("Martha", "Marhta").toFixed(2));
// similarity 0.67
// jaro 0.94
// jaroWinkler 0.96
```

The three scales cannot be compared: a threshold that suits one does not suit another. They do not even put the same pairs in the same order. After Martha / Marhta, the next most similar pair is kitten / sitting by `similarity`, stop / tops by `jaro`, and international / internet by `jaroWinkler`:

![Graph: five pairs of words, each measured in five ways on a scale from 0 to 1. The bars for one pair differ widely, most of all for Ann Lee and Lee Ann.](../images/learn/learn-measures-disagree.svg)

## More measures

Alignment, n-grams, names that sound alike and a few others are in a second import, `/extra`. [Extra measures](extra-measures.md) has an example of each.

## When `matcher` is better than a score

- **The list is long, and its entries are single words.** `matcher` skips more of the list than a score can.
- **You want to explain the result.** "One letter off" means something to people. "0.94" does not.
- **You need no result when nothing matches.** A limit of one or two edits is easier to choose than a lowest score.

## Benchmarks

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

![Graph: the time of each measure on the same pairs of texts, one row for each measure and one mark for each package that has it.](../images/measures.svg)

All of them count characters [as JavaScript does](notes-and-limits.md#what-counts-as-a-character).
