---
title: "API quick reference"
section: explanation
order: 20
description: "Every function, argument and default on one page."
---

[The full reference](https://johnmorrisdotca.github.io/ludishtein-match/docs/) has a page for each function, with its types and an example. This page lists all of them.

## One lookup or many

| | One lookup | Many lookups in the same list |
|---|---|---|
| The closest word | `closest` | `matcher` |
| Several close words | `matcher(words).search` | `matcher`, then `search` |
| The best score | `ranker(words)` | `ranker` |

## Lists

| Call | Returns |
|---|---|
| `matcher(words, options?)` | a `Matcher`: the function `lookup` in the next two rows |
| `lookup(query, maxDistance?)` | a `Match`, or `undefined` |
| `lookup.search(query, count, maxDistance?)` | an array of matches, closest first |
| `closest(query, words, maxDistance?, options?)` | a `Match`, or `undefined` |
| `nearDuplicates(words, maxDistance, options?)` | an array of `Pair`, in list order |
| `ranker(words, options?)` | a `Ranker`: the function `rank` in the next rows |
| `rank(query, minimum?)` | the best match and its `score`, or `undefined` |
| `rank.search(query, count, minimum?)` | an array of them, best first |
| `rank.add(words)` | nothing; adds an array of words to the end of the list |
| `rank.clear()` | nothing; removes all the words |
| `rank.size` | how many words the list has |

## Two strings

| Call | Returns |
|---|---|
| `distance(one, other, limit?)`, `osaDistance(one, other, limit?)` | a number of edits; `limit + 1` when there are more than `limit` |
| `damerauDistance`, `indelDistance`, `hammingDistance` | a number of edits |
| `lcsLength` | the number of characters in common, in the same order |
| `similarity`, `jaro`, `jaroWinkler` | 0 to 1 |
| `ratio`, `partialRatio`, `tokenSortRatio`, `tokenSetRatio`, `tokenRatio`, `partialTokenSortRatio`, `partialTokenSetRatio`, `partialTokenRatio`, `weightedRatio`, `quickRatio` | 0 to 100 |
| `partialMatch` | `{ score, within, start, end }`; `within` is `"first"` or `"second"`, the string that has the part |
| `editOperations(from, to)` | an array of single edits |
| `editBlocks(from, to)` | an array of blocks that cover both strings |
| `applyEdits(edits, from, to)` | the string after those edits |

[Choosing a measure](choosing-a-measure.md) explains what each one counts.

## Measures in the second import

From `@johnmorrisdotca/ludishtein-match/extra`. [Extra measures](extra-measures.md) has an example of each.

| Call | Returns |
|---|---|
| `commonSubstring` | `{ length, firstStart, secondStart }` |
| `ratcliffObershelp` | 0 to 1 |
| `smithWaterman`, `needlemanWunsch`, `gotoh` | a score; the third argument sets the costs |
| `dice`, `jaccard`, `cosine`, `overlap` | 0 to 1; `{ size: 2 }` compares pairs of characters |
| `tversky(one, other, alpha?, beta?, options?)` | 0 to 1 |
| `bagDistance` | a number of characters |
| `mongeElkan` | 0 to 1; options `score` and `symmetric` |
| `matchRating` | `{ codes, rating, minimum, match }` |
| `commonPrefixLength`, `commonSuffixLength` | a number of characters |
| `lengthSimilarity` | 0 to 1 |
| `sift4(one, other, maxOffset?)` | a number of characters, approximate |
| `compare(one, other, name, options?)` | 0 to 1, for any measure of the package |
| `recordRanker(records, keys, options?)` | a `RecordRanker`, which ranks records by several fields |

## The small import

From `@johnmorrisdotca/ludishtein-match/small`: `distance` and `closest` in under 2 kB, minified and gzipped. They take the same arguments, give the same answers and throw the same errors as those of the main import.

| Call | Returns |
|---|---|
| `distance(one, other, limit?)` | a number of edits; `limit + 1` when there are more than `limit` |
| `closest(query, words, maxDistance?, options?)` | a `Match`, or `undefined`; the options are `swaps` and `normalize` |

```ts
import { closest, distance } from "@johnmorrisdotca/ludishtein-match/small";

console.log(distance("kitten", "sitting"), closest("comit", ["add", "commit", "push"])?.word);
// 3 commit
```

It is plain JavaScript, without the WebAssembly and the shortcuts of the main import, so it is slower on many inputs, most of all on long strings: [the times](comparison.md#the-small-import). It has no `matcher`, no `fold` and no other measure. A `normalize` function of your own works, and so does `fold` from the main import, which then adds to the size.

## One string

| Call | Returns |
|---|---|
| `fold(text)` | the string in lower case and without accents |
| `sortWords(text)` | the string with its words in alphabetical order |

## Arguments

| Name | Type | Default |
|---|---|---|
| `words` | `string[]` | required |
| `query` | `string` | required |
| `maxDistance` | a number, 0 or more | any distance; required for `nearDuplicates` |
| `limit` | a number, 0 or more | no limit |
| `minimum` | a number, 0 to 100 for the ratios | any score |
| `count` | a number, 1 or more, or `Infinity` | required |

## Options

| Name | For | Default | What it does |
|---|---|---|---|
| `swaps` | `matcher`, `closest`, `nearDuplicates` | `false` | Counts a swap of two adjacent characters as one edit. |
| `normalize` | the same, and `ranker` | none | Changes every string before it is compared. The result keeps the original word. |
| `prepareFor` | `matcher` | 2 | Up to how many edits the index covers from the start, 5 at most. The answers are the same with any value. |
| `score` | `ranker` | `weightedRatio` | The score to rank by. |

## Types

A `Match` has `word`, `index` (its position in the list) and `distance`. A `Pair` has `first` and `second` (the indexes of the two entries) and `distance`.

```ts
import { type Match, type Matcher, type MatchOptions, closest, fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const options: MatchOptions = { swaps: true, normalize: fold };
const lookup: Matcher = matcher(["Montréal", "Québec"], options);
const found: Match | undefined = lookup("quebce", 1);

console.log(found?.word, closest("quebce", ["Montréal", "Québec"], 1, options)?.index);
// Québec 1
```

[Notes and limitations](notes-and-limits.md#wrong-arguments) lists the errors.
