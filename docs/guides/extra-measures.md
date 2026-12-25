---
title: "Extra measures"
section: how-to
order: 10
description: "Alignment, n-grams, names and phrases: what each function of the /extra import measures, with an example and when to use it."
---

These functions have an import of their own:

```ts
import { dice } from "@johnmorrisdotca/ludishtein/extra";

console.log(dice("night", "nacht", { size: 2 }));
// 0.25
```

They are separate so that the main import stays small. Most programs never need them, and a page that uses only `matcher` does not load them. If you are not sure which measure you need, start with [Choosing a measure](choosing-a-measure.md).

## At a glance

| Function | Returns | Use it when |
|---|---|---|
| `commonSubstring` | the length of the longest common substring, and where it is | you want the part that two strings have in common |
| `ratcliffObershelp` | 0 to 1 | you want a similarity like that of Python's `difflib` |
| `smithWaterman` | a score, 0 or more | a passage may be inside a longer text |
| `needlemanWunsch` | a score | two strings should be aligned from start to end |
| `gotoh` | a score | whole words were added or left out |
| `dice`, `jaccard`, `cosine`, `overlap`, `tversky` | 0 to 1 | the order of characters should not matter |
| `bagDistance` | a number of characters | you want a fast lower bound for `distance` |
| `mongeElkan` | 0 to 1 | names have their parts in a different order |
| `matchRating` | codes, and whether they match | English names may sound alike |
| `commonPrefixLength`, `commonSuffixLength` | a number of characters | only the start or the end matters |
| `lengthSimilarity` | 0 to 1 | you want to rule out pairs before a slow measure |
| `sift4` | a number of characters, approximate | you need the same results as a program that already uses it |
| `recordRanker` | the best record, with a score of 0 to 100 | you search objects by several fields |
| `compare` | 0 to 1 | the measure is chosen by name, in a setting or a test |

## Alignment

An alignment writes two strings one above the other, with gaps where one has characters that the other does not. Matches add to the score and gaps subtract from it. These methods come from biology, where the strings are proteins or DNA.

**`smithWaterman`** scores the parts of the two strings that match best. The characters around those parts cost nothing.

```ts
import { smithWaterman } from "@johnmorrisdotca/ludishtein/extra";

console.log(smithWaterman("maple", "a maple leaf"), smithWaterman("maple", "staple"));
// 5 4
```

**`needlemanWunsch`** scores both strings from start to end.

```ts
import { needlemanWunsch } from "@johnmorrisdotca/ludishtein/extra";

console.log(needlemanWunsch("kitten", "sitting"), needlemanWunsch("a", "maple"));
// 3 -3
```

**`gotoh`** does the same, but one long gap costs less than many short ones. An added word is one long gap.

```ts
import { gotoh, needlemanWunsch } from "@johnmorrisdotca/ludishtein/extra";

const [short, long] = ["Anne Shirley", "Anne of Green Gables Shirley"];

console.log(gotoh(short, long), needlemanWunsch(short, long));
// 3.5 -4
```

Pass your own costs as the third argument. The defaults are:

| Name | For | Default |
|---|---|---|
| `match` | all three | 1 |
| `mismatch` | all three | 0 |
| `gap` | `smithWaterman`, `needlemanWunsch` | `-1` for each character |
| `gapOpen` | `gotoh` | `-1` for the first character of a gap |
| `gapExtend` | `gotoh` | `-0.5` for each character after it |

`gapOpen` must be no higher than `gapExtend`, or `gotoh` throws a `RangeError`.

```ts
import { needlemanWunsch, smithWaterman } from "@johnmorrisdotca/ludishtein/extra";

console.log(needlemanWunsch("GATTACA", "GCATGCU", { match: 1, mismatch: -1, gap: -1 }));
// 0
console.log(smithWaterman("ACACACTA", "AGCACACA", { match: 2, mismatch: -1, gap: -2 }));
// 10
```

![Figure: maple against a maple leaf, scored three ways. The five matches add 5. smithWaterman takes nothing for the rest and gives 5, needlemanWunsch gives −2 and gotoh 0.5.](../images/learn/alignment-costs.svg)

## Common substrings

**`commonSubstring`** finds the longest run of characters that both strings have, with nothing in between. (`lcsLength`, in the main import, allows other characters in between.)

```ts
import { commonSubstring } from "@johnmorrisdotca/ludishtein/extra";

const { length, firstStart } = commonSubstring("Newfoundland", "the lost and found");

console.log("Newfoundland".slice(firstStart, firstStart + length));
// found
```

**`ratcliffObershelp`** takes that run, then the longest one on each side of it, and so on. The score is the share of characters that are in one of those runs.

```ts
import { ratcliffObershelp } from "@johnmorrisdotca/ludishtein/extra";

console.log(ratcliffObershelp("WIKIMEDIA", "WIKIMANIA").toFixed(3));
// 0.778
```

## Characters in any order, and n-grams

These functions compare which characters two strings have, and ignore their order, so *listen* and *silent* get a score of 1. To take some of the order into account, compare pairs of characters (bigrams) with `{ size: 2 }`. A run of n characters is called an n-gram, and a run of two a bigram. One that occurs twice in both strings counts twice.

```ts
import { cosine, dice, jaccard, overlap } from "@johnmorrisdotca/ludishtein/extra";

console.log(dice("listen", "silent"), dice("listen", "silent", { size: 2 }));
// 1 0.2
for (const measure of [dice, jaccard, cosine, overlap]) console.log(measure.name, measure("Banff", "Banff Park", { size: 2 }).toFixed(2));
// dice 0.62
// jaccard 0.44
// cosine 0.67
// overlap 1.00
```

| | Divides what the two have in common by |
|---|---|
| `dice` | the mean size of the two |
| `jaccard` | everything that either of them has |
| `cosine` | the lengths of the two as vectors. Here, "in common" is the counts of each character in the two strings, multiplied and added up |
| `overlap` | the size of the smaller one |
| `tversky` | what they have in common, plus the share you choose of what only one of them has |

![Figure: Banff and Banff Park share 4 pairs of letters. Divided in four ways, that gives overlap 1.00, cosine 0.67, dice 0.62 and jaccard 0.44.](../images/learn/shared-pairs.svg)

**`tversky`** treats the two strings differently. Its third argument is the weight of what only the first string has, and its fourth the weight of what only the second has. Both are 1 by default, which gives the same result as `jaccard`. Here, what only the second string has does not count:

```ts
import { tversky } from "@johnmorrisdotca/ludishtein/extra";

console.log(tversky("maple", "maple syrup", 1, 0), tversky("maple syrup", "maple", 1, 0).toFixed(3));
// 1 0.455
```

**`bagDistance`** ignores the order. It counts the characters that only the first string has, and those that only the second has, and returns the larger number. For *kitten* and *sitting*, these are 2 (k, e) and 3 (s, i, g). It is never more than `distance`, and for long strings it is far less work.

```ts
import { bagDistance } from "@johnmorrisdotca/ludishtein/extra";

console.log(bagDistance("kitten", "sitting"), bagDistance("listen", "silent"));
// 3 0
```

## Names and phrases

**`mongeElkan`** finds the most similar word of the second string for each word of the first, and returns the mean of those scores. The order of the words makes no difference.

```ts
import { jaroWinkler } from "@johnmorrisdotca/ludishtein";
import { mongeElkan } from "@johnmorrisdotca/ludishtein/extra";

console.log(mongeElkan("Munro Alice", "Alice Ann Munro"));
// 1
console.log(mongeElkan("Gordie Howe", "Howe, Gordy", { score: jaroWinkler, symmetric: true }).toFixed(3));
// 0.927
```

Without `symmetric`, words that only the second string has are ignored. `score` is the function that compares two words.

**`matchRating`** was developed by an airline in 1977 to find passengers whose names sound alike. It is for names in English spelling.

```ts
import { matchRating } from "@johnmorrisdotca/ludishtein/extra";

console.log(matchRating("Catherine", "Kathryn"));
// { codes: [ 'CTHRN', 'KTHRYN' ], rating: 4, minimum: 3, match: true }
```

**`commonPrefixLength`**, **`commonSuffixLength`** and **`lengthSimilarity`** compare only the start, the end or the length.

```ts
import { commonPrefixLength, commonSuffixLength, lengthSimilarity } from "@johnmorrisdotca/ludishtein/extra";

console.log(commonPrefixLength("Saskatoon", "Saskatchewan"), commonSuffixLength("Kingston", "Hamilton"), lengthSimilarity("Yukon", "Yellowknife").toFixed(2));
// 6 3 0.45
```

**`sift4`** estimates the distance in one pass over both strings. The estimate can be too low or too high. `distance` is exact, so use `sift4` only if you need the same results as a program that already uses it. The third argument, `maxOffset`, is how far apart two equal characters may be. The default is 5.

```ts
import { sift4 } from "@johnmorrisdotca/ludishtein/extra";

console.log(sift4("kitten", "sitting"), sift4("Winnipeg", "Winipeg"));
// 3 1
```

## Records

`recordRanker` finds objects by several of their fields at once, each with a weight.

```ts
import { recordRanker } from "@johnmorrisdotca/ludishtein/extra";

const books = [
  { title: "The Stone Angel", author: "Margaret Laurence" },
  { title: "The Blind Assassin", author: "Margaret Atwood" },
];
const find = recordRanker(books, [{ get: ({ title }) => title, weight: 2 }, { get: ({ author }) => author }]);

console.log(find("blind asassin")?.record.author);
// Margaret Atwood
```

[Scores and ranking](scores-and-ranking.md#records-with-several-fields) has a longer example.

## Any measure by name

`compare` runs any measure of the package by its name, the main ones included, and always returns 0 to 1. That makes it easy to try several on your own data:

```ts
import { compare, type Measure } from "@johnmorrisdotca/ludishtein/extra";

const tried: Measure[] = ["distance", "jaroWinkler", "dice", "mongeElkan"];

for (const name of tried) console.log(name, compare("Lake Louise", "Louise Lake", name).toFixed(2));
// distance 0.27
// jaroWinkler 0.64
// dice 1.00
// mongeElkan 1.00
```

It brings every measure into your bundle. Once you have chosen one, import that one.

## Benchmarks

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
