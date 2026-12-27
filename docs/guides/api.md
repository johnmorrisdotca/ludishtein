---
title: "API quick reference"
section: explanation
order: 20
description: "Every function, argument and default on one page."
---

[The full reference](https://johnmorrisdotca.github.io/ludishtein/docs/) has a page for each function, with its types and an example. This page lists all of them.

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

From `@johnmorrisdotca/ludishtein/extra`. [Extra measures](extra-measures.md) has an example of each.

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

From `@johnmorrisdotca/ludishtein/small`: `distance` and `closest` in under 2 kB, minified and gzipped. They take the same arguments, give the same answers and throw the same errors as those of the main import.

| Call | Returns |
|---|---|
| `distance(one, other, limit?)` | a number of edits; `limit + 1` when there are more than `limit` |
| `closest(query, words, maxDistance?, options?)` | a `Match`, or `undefined`; the options are `swaps`, `normalize` and `counts` |

```ts
import { closest, distance } from "@johnmorrisdotca/ludishtein/small";

console.log(distance("kitten", "sitting"), closest("comit", ["add", "commit", "push"])?.word);
// 3 commit
```

It is plain JavaScript, without the WebAssembly and the shortcuts of the main import, so it is slower on many inputs, most of all on long strings: [the times](comparison.md#the-small-import). It has no `matcher`, no `fold` and no other measure. A `normalize` function of your own works, and so does `fold` from the main import, which then adds to the size.

## Words written without spaces

| Call | Returns |
|---|---|
| `splitter(words, options?)` | a function `split` |
| `split(text)` | a `Split`: `{ text, distance, words }`, where each of `words` is `{ word, index, distance, start, end }` |

```ts
import { splitter } from "@johnmorrisdotca/ludishtein";

const words = ["the", "quick", "brown", "fox"];
const split = splitter(words, { counts: [500, 20, 10, 5], swaps: true });

console.log(split("thequikcbrownfox").text);
// the quick brown fox
```

It tries the ways of cutting the text into words and takes the likeliest one: the commoner the words, and the fewer the edits, the likelier. A part that no word explains is given as typed, with `index: -1`. Spaces already in the text are kept. `maxDistance` in the options is the most edits in one word, 1 when left out; parts of one letter get none, and parts of two or three at most one. A larger number finds more words typed with two mistakes, and takes longer: [how often it is right, and how long it takes](comparison.md#splitting-words-and-common-words).

A part longer than the longest word by more than `maxDistance` is not tried. So where `normalize` makes a text shorter, do that to the text before it is split. `splitter` is in the TypeScript version, not in the Python, C++ or Rust ones.

## Many at once, on every core

From `@johnmorrisdotca/ludishtein/parallel`. None of it is in the size of the other imports.

| Call | Resolves to |
|---|---|
| `distanceTable(queries, choices, options?)` | `{ rows, columns, distances }`: every query with every choice, row by row, in an `Int32Array` |
| `distancePairs(first, second, options?)` | an `Int32Array` of `first[i]` with `second[i]` |
| `closestMany(queries, words, options?)` | for each query, what `matcher(words, options)(query, maxDistance)` gives |
| `stopWorkers()` | nothing: it ends the workers now |

```ts
import { distanceTable } from "@johnmorrisdotca/ludishtein/parallel";

const { distances } = await distanceTable(["comit", "psh"], ["commit", "push"]);
console.log(distances);
// Int32Array(4) [ 1, 5, 6, 1 ]
```

The options are `limit` (or `maxDistance` for `closestMany`), `swaps`, `normalize`, `counts` (`closestMany`), `threads`, `share` and `worker`. `threads` is the most workers, never more than the cores; with 1, all is done on the calling thread. More workers are used only when that is likely to save time: [when more cores pay](comparison.md#many-at-once-on-every-core). On a quiet computer that is decided well for batches far from the point where sharing starts to pay. Near it, and on a busy computer, it can be misjudged, and a batch can then take longer than on one thread; `threads: 1` rules that out. `share: "always"` shares even where it saves no time, for measuring. The answers and their order are those of one thread. `normalize` runs on the calling thread.

Node, Bun and Deno use their worker threads; browsers use Web Workers. Where workers cannot be started, the calling thread does the work. A bundler has to see the worker being made: Vite finds it by itself, and with another bundler you can pass `worker: () => new Worker(new URL("@johnmorrisdotca/ludishtein/parallel-worker", import.meta.url), { type: "module" })`. An idle worker does not keep a program running, and ends after ten seconds.

A large table compares many words in each step, with the 128-bit vectors of WebAssembly, when its words have up to 64 characters and the longer list has no more than 256 different characters between them. Where WebAssembly or its vectors are not there, the words are compared one at a time, with the same answers.

The calling thread is busy while it does its own part, so in a page call these from a worker if the batch is large.

## One string

| Call | Returns |
|---|---|
| `fold(text)` | the string in lower case and without accents, with `ß` as `ss`, `ø` as `o` and [the like](forgiving-matching.md#case-and-accents) |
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
| `swaps` | `matcher`, `closest`, `nearDuplicates`, `splitter` | `false` | Counts a swap of two adjacent characters as one edit. |
| `normalize` | the same, and `ranker` | none | Changes every string before it is compared. The result keeps the original word. |
| `counts` | `matcher`, `closest`, `splitter` | none | How often each word is used: one number of 0 or more for each word. Of words equally close, the commonest comes first. |
| `maxDistance` | `splitter` | 1 | The most edits in one word. |
| `prepareFor` | `matcher` | 2 | Up to how many edits the index covers from the start, 5 at most. The answers are the same with any value. |
| `score` | `ranker` | `weightedRatio` | The score to rank by. |

## Types

A `Match` has `word`, `index` (its position in the list) and `distance`. A `Pair` has `first` and `second` (the indexes of the two entries) and `distance`.

```ts
import { type Match, type Matcher, type MatchOptions, closest, fold, matcher } from "@johnmorrisdotca/ludishtein";

const options: MatchOptions = { swaps: true, normalize: fold };
const lookup: Matcher = matcher(["Montréal", "Québec"], options);
const found: Match | undefined = lookup("quebce", 1);

console.log(found?.word, closest("quebce", ["Montréal", "Québec"], 1, options)?.index);
// Québec 1
```

[Notes and limitations](notes-and-limits.md#wrong-arguments) lists the errors.
