---
title: "Migrating from another package"
section: how-to
order: 16
description: "Replace fastest-levenshtein, js-levenshtein, leven, didyoumean2, RapidFuzz, rapidfuzz-js, rapid-fuzzy, distance-wasm, ukkonen or levenjs, call by call."
---

Two things differ from most packages. The result is an object, `{ word, index, distance }`, not only the word. And for many lookups in the same list, `matcher` indexes the list once.

## fastest-levenshtein

```diff
-import { closest, distance } from "fastest-levenshtein";
+import { closest, distance } from "@johnmorrisdotca/ludishtein-match";

 distance("kitten", "sitting");
-closest(typed, words);
+closest(typed, words)?.word;
```

Both packages return the first of two equally close words. Here `closest` also takes a limit: `closest(typed, words, 2)`. In a CommonJS file, see [CommonJS](platforms.md#es-modules-and-commonjs).

## js-levenshtein

```diff
-const levenshtein = require("js-levenshtein");
+import { distance } from "@johnmorrisdotca/ludishtein-match";

-levenshtein("kitten", "sitting");
+distance("kitten", "sitting");
```

## leven

```diff
-import leven, { closestMatch } from "leven";
+import { closest, distance } from "@johnmorrisdotca/ludishtein-match";

-leven("cat", "cow");
+distance("cat", "cow");
-closestMatch(typed, words, { maxDistance: 2 });
+closest(typed, words, 2)?.word;
```

`leven(one, other, { maxDistance: 2 })` returns 2 when the real distance is higher. `distance(one, other, 2)` returns 3, so you can tell "2 away" from "too far".

## levenjs and ukkonen

```diff
-import levenjs from "levenjs";
+import { distance } from "@johnmorrisdotca/ludishtein-match";

-levenjs("distance", "dist", 2);
+distance("distance", "dist", 2);
```

`ukkonen(one, other, 2)` changes in the same way. Both of them return the limit when the distance is higher. `distance` returns one more than the limit.

## didyoumean2

It ignores case, accents and extra spaces by default. Here, a `normalize` function does that:

```ts
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const tidy = (text: string) => fold(text.trim().replace(/\s+/g, " "));
const didYouMean = matcher(["Montréal", "Québec", "Trois-Rivières"], { normalize: tidy });

console.log(didYouMean(" trois-rivieres ", 2)?.word);
// Trois-Rivières
```

| didyoumean2 | Here |
|---|---|
| `didYouMean(typed, words)` | `didYouMean(typed, limit)?.word` |
| `null` when nothing is found | `undefined` |
| `thresholdType: "edit-distance"`, `threshold: 2` | a limit of 2 |
| `threshold: 0.4`, a similarity (the default) | a limit by length ([Choosing a limit](choosing-a-limit.md)), or `ranker` with `similarity` |
| `returnType: "all-sorted-matches"` | `didYouMean.search(typed, Infinity, limit)` |
| `returnType: "all-closest-matches"` | [two calls](choosing-a-limit.md#how-to-word-it) |
| `returnType: "first-match"` | none: the closest is always returned |
| `matchPath: ["name"]` | pass the names, then use [`index`](getting-started.md#search-a-list-of-objects) |
| `caseSensitive: true`, `deburr: false`, `trimSpaces: false` | leave `normalize` out |

Its `deburr` also changes `ø` to `o` and `ß` to `ss`. `fold` keeps both as they are.

## RapidFuzz and rapidfuzz-js

| RapidFuzz (Python) | rapidfuzz-js | Here |
|---|---|---|
| `Levenshtein.distance` | `levenshtein`: `distance` | `distance` |
| `Levenshtein.normalized_similarity` | `levenshtein`: `normalizedSimilarity` | `similarity` |
| `OSA.distance` | `osa`: `distance` | `osaDistance` |
| `DamerauLevenshtein.distance` | `damerau-levenshtein`: `distance` | `damerauDistance` |
| `Indel.distance` | `indel`: `distance` | `indelDistance` |
| `LCSseq.similarity` | `lcs`: `similarity` | `lcsLength` |
| `Hamming.distance` | `hamming`: `distance` | `hammingDistance` |
| `Jaro.similarity` | `jaro`: `similarity` | `jaro` |
| `JaroWinkler.similarity` | `jaro-winkler`: `similarity` | `jaroWinkler` |
| `Levenshtein.editops` | `levenshtein`: `editops` | `editOperations` |
| `Levenshtein.opcodes` | `levenshtein`: `opcodes` | `editBlocks` |
| `fuzz.ratio` | `ratio` | `ratio` |
| `fuzz.partial_ratio` | `partialRatio` | `partialRatio` |
| `fuzz.partial_ratio_alignment` | `partialRatioAlignment` | `partialMatch` |
| `fuzz.token_sort_ratio` | `tokenSortRatio` | `tokenSortRatio` |
| `fuzz.token_set_ratio` | `tokenSetRatio` | `tokenSetRatio` |
| `fuzz.token_ratio` | `tokenRatio` | `tokenRatio` |
| `fuzz.partial_token_…_ratio` | `partialToken…Ratio` | the same names as rapidfuzz-js |
| `fuzz.WRatio` | `weightedRatio` | `weightedRatio` |
| `fuzz.QRatio` | none | `quickRatio` |

And for lists:

| RapidFuzz (Python) | rapidfuzz-js | Here |
|---|---|---|
| `process.extractOne`, by score | `bestMatch` | `ranker(words)(typed, minimum)` |
| `process.extract(…, limit=3)`, by score | `search` with `limit: 3` | `ranker(words).search(typed, 3, minimum)` |
| `process.extractOne`, by `Levenshtein.distance` | `bestMatch` with a distance scorer | `closest(typed, words, limit)` |
| `process.Matcher` | `createMatcher` | `matcher` for a distance, `ranker` for a score |
| `Matcher.within(exclude_self=True)` | none | `nearDuplicates`, which returns each pair once, not twice |
| `score_cutoff` | `threshold` | the last argument: `limit` or `minimum` |
| `processor` | `normalize` | `normalize` |
| `utils.default_process` | `normalizeText` | `fold`, which removes accents and keeps punctuation |
| `process.cdist`, `cpdist` | `scoreMatrix`, `scorePairs` | none: use a loop |
| `workers=-1` | none | none: one thread |
| Lists and arrays | lists and arrays | none: strings only |

RapidFuzz and rapidfuzz-js count an emoji as one character. This package counts two or more, as JavaScript does. For strings without emoji or very rare characters, the results are the same.

## rapid-fuzzy

| rapid-fuzzy | Here |
|---|---|
| `levenshtein`, `damerauLevenshtein`, `indel` | `distance`, `damerauDistance`, `indelDistance` |
| `hamming`, `null` for strings of different lengths | `hammingDistance`, which counts each extra character as an edit |
| `normalizedLevenshtein`, `jaro`, `jaroWinkler` | `similarity`, `jaro`, `jaroWinkler` |
| `partialRatio`, `tokenSortRatio`, `tokenSetRatio`, `weightedRatio`, 0 to 1 | the same names, 0 to 100 |
| `levenshteinMany(typed, words)` | a loop with `distance` |
| `search`, `closest`, `FuzzyIndex` | none: they look for the typed letters in order, while `matcher` looks for the fewest edits |
| `searchObjects` | `recordRanker` |

The ratios here are the same as those of RapidFuzz. The ones in rapid-fuzzy are often a little different, so choose your lowest score again.

## distance-wasm

The measures in the right column that are not in the main import come from [`/extra`](extra-measures.md).

| `@nlptools/distance-wasm` | Here |
|---|---|
| `levenshtein`, `damerau_levenshtein`, `hamming` | `distance`, `damerauDistance`, `hammingDistance` |
| `jaro`, `jarowinkler`, `lcs_seq` | `jaro`, `jaroWinkler`, `lcsLength` |
| `lcs_str` | `commonSubstring`, which also says where it is |
| `ratcliff_obershelp` | `ratcliffObershelp` |
| `smith_waterman`, `needleman_wunsch`, `gotoh` | `smithWaterman`, `needlemanWunsch`, `gotoh` |
| `sorensen`, `jaccard`, `cosine`, `overlap`, `tversky` | `dice`, `jaccard`, `cosine`, `overlap`, `tversky` |
| `jaccard_bigram`, `cosine_bigram` | `jaccard` and `cosine` with `{ size: 2 }` |
| `bag_distance` | `bagDistance` |
| `monge_elkan`, `monge_elkan_symmetric` | `mongeElkan`, and with `{ symmetric: true }` |
| `mra` | `matchRating(one, other).rating` |
| `sift4_simple` | `sift4` |
| `prefix`, `suffix`, `length` | `commonPrefixLength`, `commonSuffixLength` and `lengthSimilarity` |
| `…_normalized` | `compare(one, other, name)`, always 0 to 1 |
| `compare(one, other, "jaro")` | `compare(one, other, "jaro")`, with the names of this package |
| `find_best_match`, `FuzzySearch` | `matcher` for a distance, `ranker` for a score |
| `MultiKeyFuzzySearch` | `recordRanker` |

There is no module to initialize first, and no memory to free afterwards.

Most results are the same. These differ from version 0.0.8 of distance-wasm:

| Function | There | Here |
|---|---|---|
| All of them, for characters outside ASCII | counts UTF-8 bytes, so `é` and `e` are 2 edits apart | counts characters as JavaScript does, so they are 1 edit apart |
| `levenshtein`, `monge_elkan` | throw an error for such characters, as in `Québec` | return the distance and the score |
| `cosine` | the characters in common, divided by √(length × length) | the usual cosine, which differs when a character repeats |
| `mra` | returns 1 for *Byrne* and *Boern* | returns 5, the rating in the published method |
| `jaro` | counts half a transposition | rounds down, as RapidFuzz does |
| `jarowinkler` | adds the bonus for a common prefix to every score | adds it only when `jaro` is above 0.7 |
