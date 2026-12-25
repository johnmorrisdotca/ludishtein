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
import { damerauDistance, distance, osaDistance } from "@johnmorrisdotca/ludishtein-match";

console.log(distance("psuh", "push"), osaDistance("psuh", "push"), damerauDistance("psuh", "push"));
// 2 1 1
console.log(distance("ca", "abc"), osaDistance("ca", "abc"), damerauDistance("ca", "abc"));
// 3 3 2
```

![Figure: two ways from CA to ABC. With optimal string alignment it takes three edits. With Damerau-Levenshtein it takes two: swap the letters, then add B between them.](../images/learn/learn-ca-abc.svg)

- `indelDistance`: add or remove only. Replacing a character counts as two edits.
- `hammingDistance`: replace only. For codes of the same length, such as serial numbers.

```ts
import { hammingDistance, indelDistance } from "@johnmorrisdotca/ludishtein-match";

console.log(indelDistance("kitten", "sitting"), hammingDistance("AB-1024", "AB-1204"));
// 5 2
```

Some indexes need a distance that keeps the [triangle rule](learn-damerau-levenshtein.md#the-triangle-rule). `distance`, `damerauDistance`, `indelDistance` and `hammingDistance` keep it. `osaDistance` does not, and neither do 1 − `jaro` and 1 − `jaroWinkler`.

## Longest common subsequence

`lcsLength` counts the most characters that both strings have in the same order, with or without others between them. A higher number means that they are more similar.

```ts
import { lcsLength } from "@johnmorrisdotca/ludishtein-match";

console.log(lcsLength("kitten", "sitting"));
// 4
```

## Similarity from 0 to 1

- `similarity`: 1 minus the distance divided by the length of the longer string.
- `jaro`: based on the characters that both strings have at about the same position. Designed for people's names. Half the number of characters that are out of order counts against the score, rounded down as in Winkler's original program; packages that do not round give a slightly lower score for some pairs.
- `jaroWinkler`: the same, with a higher score for a common prefix, because people seldom get the first letters wrong.

```ts
import { jaro, jaroWinkler, similarity } from "@johnmorrisdotca/ludishtein-match";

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

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein-match is than the package of that row.

| Task | ludishtein-match | Fastest of the others | RapidFuzz at its best | ludishtein-match is |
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
| **ludishtein-match** | TypeScript, WebAssembly | **38.0** | **43.5** | **68.1** | **36.7** |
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
| **ludishtein-match** | TypeScript, WebAssembly | **35.5** | **27.3** | **61.9** | **63.7** |
| RapidFuzz (one at a time) | C++, Python | 70.5 · 1.9× faster | 36.7 · 1.3× faster | 171 · 2.7× faster | 175 · 2.7× faster |
| talisman | JavaScript | – | 25.1 · about the same | 228 · 3.6× faster | 229 · 3.5× faster |
| rapidfuzz-js | TypeScript | 73.3 · 2.0× faster | 38.2 · 1.3× faster | 241 · 3.8× faster | 245 · 3.8× faster |
| string-metrics-wasm | Rust, WebAssembly | 108 · 3.0× faster | – | 164 · 2.6× faster | 164 · 2.5× faster |
| distance-wasm | Rust, WebAssembly | 228 · 6.4× faster | 51.4 · 1.8× faster | 145\* · 2.3× faster | 144\* · 2.2× faster |
| rapid-fuzzy | Rust, native | – | 87.8 · 3.2× faster | 166 · 2.6× faster | 173 · 2.7× faster |

\* Some results were different, so it is not counted as the fastest: distance-wasm in 8 of 32.

<!-- /bench:measures -->

![Graph: the time of each measure on the same pairs of texts, one row for each measure and one mark for each package that has it.](../images/measures.svg)

All of them count characters [as JavaScript does](notes-and-limits.md#what-counts-as-a-character).
