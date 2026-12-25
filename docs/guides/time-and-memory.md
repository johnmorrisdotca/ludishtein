---
title: "Complexity and memory use"
section: explanation
order: 27
description: "Time and space complexity of every function and of the other packages, with measurements, what is allocated, how V8 treats the code, and where it is slow."
---

The tables on this page give the time and space complexity of each function: how the work and the memory grow as the strings or the list get longer. [Learn 5](learn-fast-comparison.md) explains the notation from the beginning, and [Performance](performance.md) has the times.

| Symbol | Meaning |
|---|---|
| n | the number of words in the list |
| m | the length of the query or of a word in the list, or of the shorter of two strings |
| l | the length of the longer string |
| k | the limit, or the distance found when there is no limit |
| c | the number of words in the list that share a piece with one query, or for `nearDuplicates` with one entry |

A **cell** is one square of the table that compares two strings, so there are l × m of them. O(…) normally leaves out constant factors. Here "÷ 32" is written, because 32 cells or more are computed at once. ⌈…⌉ means rounded up: a string of 70 characters needs two blocks of 64.

## Searching a list

| Function | Time | Extra memory | Notes |
|---|---|---|---|
| `matcher`, building the index | O(n × m) | O(n), kept | Reads every character of the list once. The memory depends on the number of words, not on their length. After 32 lookups that needed more than 2 edits, it extends the index to 3, and later to 4 and to 5. `prepareFor: 5` makes the whole index at the start. |
| `matcher`, the query is in the list | O(m) | O(1) | One table lookup. |
| `matcher`, a match or a limit within the edits that the index covers: 2 at first, up to 5 later | O(m + c × m), worst O(n × m) | O(1) | Reads only the words that share a piece. Worst when nearly all of them do, as with order numbers that have the same prefix. The number of pieces to look up grows with k³. It is left out here, because k is at most 5. |
| `matcher`, no match within those edits, and a higher limit or none | O(n × m) | O(1) | Searches the index, and then compares every word whose length is close enough. |
| `closest` | O(n × m) | O(1) | Scans the list once, skips words of the wrong length and stops early on the others. |
| `nearDuplicates` | O(n × k³ + n × c × m), worst O(n² × m) | O(n × k), freed at the end | Looks up the pieces of each entry. Worst when most entries are similar, or when the limit is a large part of their length. |
| `ranker`, building | O(n × m) | O(n), kept | Counts the characters of each entry. The default score also sorts the words of each entry. |
| `ranker`, one lookup | O(n), and a score for each entry that can still be the best | about ten kilobytes, for any length of list | Worst when all n are scored: with a score function of your own, or when nothing is similar. |

This table holds for words of up to 32 characters. For longer words, the next table gives the cost of one comparison. With `swaps`, `matcher` extends its index no further than 3 edits, and only for lists of 4,000 words or more.

## Comparing two strings

The common prefix and suffix are skipped first, so m and l count only the characters between them.

| Function | Time | Extra memory | Notes |
|---|---|---|---|
| `distance`, `osaDistance`, `similarity`, one string of up to 32 characters | O(l + m) | O(1) | Reads each string once. |
| The same, both over 32 characters | O(l × ⌈m ÷ 64⌉) | O(m) | 64 cells at once in WebAssembly when one string is over 64 characters. Otherwise, or where WebAssembly is not allowed, 32. |
| The same, both over 64 characters and a few edits apart | O(l + k²) at best, O(l × k) at worst | O(k) | Up to 127 characters, computes a narrow band of the table. From 128, follows the characters that match from one edit to the next. Uses no WebAssembly. |
| The same, similar strings with more edits than that | O(l × ⌈k ÷ 64⌉) | O(m) | Computes only a band along the diagonal of the table. |
| `distance` with a limit | O(l + k²) at best, O(l × ⌈k ÷ 64⌉) at worst | O(k) | For unrelated strings it stops after a few characters. |
| `damerauDistance` | O(l × ⌈m ÷ 32⌉) | O(l) | 32 cells at once. |
| `lcsLength`, `indelDistance`, `ratio` | O(l + m), both over 64 characters O(l × ⌈m ÷ 64⌉) | O(l + m) | Over 64 characters, 64 cells at once in WebAssembly, or 31 where that is not allowed. |
| `hammingDistance` | O(l) | O(1) | Reads both strings once, side by side. |
| `jaro`, `jaroWinkler` | O(l + m) | O(l + m) | Linear, not quadratic. |
| `partialRatio` | from O(l × ⌈m ÷ 31⌉) to O(l × m) | O(l + m). Its tables take 2 MB at most, or 16 bytes for each character of very long strings | Starts again wherever a better match may begin. Long strings and repetitive strings make it do that often. |
| `tokenSortRatio`, `tokenSetRatio`, `weightedRatio` | sorting the words, then as `ratio` or `partialRatio` | O(l + m) | Several comparisons in one call. |
| `editOperations`, `editBlocks` | O(l × ⌈m ÷ 32⌉) | two bits for each cell. At most 8 MB for strings of up to about 100,000 characters | Keeps the table, to trace the edits back through it. A table over 8 MB is not kept whole, but computed twice. For longer strings the memory grows with the length times its square root: two buffers of 22 MB for 200,000 characters. |
| `needlemanWunsch`, `smithWaterman` | O(l × ⌈m ÷ 32⌉), or O(l × m) with costs of your own | O(l + m) | Costs of your own do not fit in single bits. |
| `gotoh` | O(l × m) | O(l + m) | One cell at a time: the cost of a gap depends on whether it is already open. |
| `dice`, `jaccard`, `cosine`, `overlap`, `tversky`, `bagDistance` | O(l + m) | O(l + m) | Counts what each string contains. |

## The other packages

What the documentation of some of the packages says about method, time and memory, read on 23 December 2026:

| Package | What its documentation says |
|---|---|
| [fastest-levenshtein](https://github.com/ka-weihe/fastest-levenshtein) | Nothing about the method, the time or the memory. |
| [js-levenshtein](https://github.com/gustf/js-levenshtein) | The Wagner–Fischer algorithm, which takes [O(l × m) time](https://doi.org/10.1145/321796.321811). It keeps one row of the table instead of all of it, and skips the common prefix and suffix. |
| [leven](https://github.com/sindresorhus/leven) | It does not say how the distance is computed. Without a limit, the time grows with the product of the two lengths, and with one (`maxDistance`) with the length times the limit. |
| [levenjs](https://github.com/mammothb/levenjs) | It does not say how the distance is computed. It skips the common prefix and suffix, and a limit (`maxDist`) makes it faster. |
| [rapidfuzz-js](https://github.com/sarunast/rapidfuzz-js) | [Bit-parallel where that is faster](https://github.com/sarunast/rapidfuzz-js/blob/main/docs/src/content/docs/guides/performance.md). A limit (`threshold`) stops a comparison early. `createMatcher` [prepares every word and scores them one at a time](https://github.com/sarunast/rapidfuzz-js/blob/main/docs/src/content/docs/concepts/matchers.md). |
| [distance-wasm](https://github.com/DemoMacro/nlptools) | Levenshtein by the method of Myers, in blocks of 32 bits. |
| [ukkonen](https://github.com/sunesimonsen/ukkonen) | Ukkonen's algorithm, with ideas from Berghel and Roach. [Ukkonen's paper](https://www.sciencedirect.com/science/article/pii/S0019995885800462) gives O(k × m) time and O(min(k, m)) memory. |
| [mnemonist (SymSpell)](https://yomguithereal.github.io/mnemonist/symspell) | An index for small limits, such as 2 or 3. With a higher limit it needs a lot of memory and becomes less efficient. |
| [mnemonist (Pass-Join)](https://yomguithereal.github.io/mnemonist/passjoin-index) | O(n × k) memory, O(n × k) time to build the index, and about O(k³) for a lookup. The real time depends on the words. |

The two tables below were measured by calling each package as its documentation shows. The first is for comparing two strings, and shows how many times longer it takes when they are **twice as long**. ×2 means that the time grows with the length, and ×4 that it grows with the square of the length.

<!-- table:other-strings -->

| Twice as long | Unrelated, 8 to 32 characters | Unrelated, 2,048 to 16,384 | 8 characters changed, 2,048 to 16,384 | Unrelated, limit 3, 2,048 to 16,384 | Memory kept, kB | Garbage per call, bytes |
|---|---|---|---|---|---|---|
| ludishtein | ×1.8 | ×3.8 | ×1.2 | ×1.1 | 2,447 | 84 |
| fastest-levenshtein | ×1.8 | ×4.0 | ×4.0 | – | 262 | 1,092 |
| js-levenshtein | ×3.2 | ×4.0 | ×2.3 | – | 0 | 69,922 |
| leven | ×2.9 | ×4.0 | ×2.4 | ×2.0 | 0 | 4 |
| levenjs | ×1.9 | ×4.0 | ×3.5 | ×1.0 | 262 | 1,092 |
| rapidfuzz-js | ×1.6 | ×3.9 | ×3.3 | ×1.0 | 7 | 252 |
| ukkonen | ×2.9 | ×4.0 | ×1.9 | ×2.1 | 0 | 32,762 |

Measured on 2026-12-25, Apple M5 Max, Node 26.15.1.

<!-- /table:other-strings -->

A dash means that the package documents no limit. "Memory kept" counts the typed arrays and the WebAssembly memory after the first comparisons, but not ordinary arrays. "Garbage per call" is for two unrelated strings of 1,000 characters.

The second is for finding a word with one typo in a list of 12,500 to 100,000 words, with a limit of 2. `closest` of fastest-levenshtein has no limit, so it ran without one. `closest` and `closestMatch` take the list as it is, so there is no index to build. The bytes do not include the words themselves. The words are from an English dictionary and have 9 letters on average. The [memory benchmark](comparison.md#build-time-and-memory) uses made-up words, which are a little shorter, so its numbers differ, above all for SymSpell.

<!-- table:other-lists -->

| Twice as many words | Building the index | One lookup | Bytes per word, 10,000 words | Bytes per word, 100,000 words |
|---|---|---|---|---|
| ludishtein, `matcher` | ×2.2 | ×1.1 | 83 | 79 |
| rapidfuzz-js, `createMatcher` | ×2.1 | ×2.3 | 18 | 16 |
| mnemonist (SymSpell) | ×2.2 | ×1.2 | 4,226 | 3,987 |
| mnemonist (Pass-Join) | ×2.0 | ×1.9 | 278 | 152 |
| ludishtein, `closest` | – | ×2.1 | – | – |
| fastest-levenshtein, `closest` | – | ×2.0 | – | – |
| leven, `closestMatch` | – | ×2.0 | – | – |

Measured on 2026-12-25, Apple M5 Max, Node 26.15.1.

<!-- /table:other-lists -->

So `matcher` is not the only index where a lookup takes only a little longer in a list twice as long. The same is true of SymSpell. [The comparison](comparison.md#build-time-and-memory) has the build time and the memory of each index.

What each package needs for its lookups, next to how fast they are:

![Graph: the time of one lookup against the memory of the index, one mark for each package.](../images/cost.svg)

## Measured growth

Each time was measured at three to five lengths, each twice the one before. The table shows how many times longer it takes when the strings, or the list, are **twice as long**:

<!-- table:growth -->

| What is measured | Expected | Measured |
|---|---|---|
| `distance`, unrelated, 8 to 32 characters | ×2 | **×1.9** |
| `distance`, unrelated, 2,048 to 16,384 characters | ×4 | **×3.8** |
| `distance`, 8 characters changed, 16,384 to 131,072 characters | ×1 to ×2 | **×1.4** |
| `distance` with a limit of 3, unrelated, 2,048 to 16,384 characters | ×1 | **×1.0** |
| `lcsLength`, unrelated, 2,048 to 16,384 characters | ×4 | **×3.9** |
| `jaroWinkler`, unrelated, 2,048 to 16,384 characters | ×2 | **×2.0** |
| `editOperations`, unrelated, 512 to 4,096 characters | ×4 | **×3.8** |
| `partialRatio`, 256 to 2,048 characters in a string ten times as long | ×4 to ×6 | **×5.4** |
| `matcher`, building the index | ×2 | **×2.0** |
| `matcher`, a word with one typo | ×1 to ×2 | **×1.1** |
| `matcher`, no close match, limit 2 | ×1 to ×2 | **×1.3** |
| `matcher`, no close match, no limit | ×2 | **×2.4** |
| `closest` | ×2 | **×2.1** |
| `nearDuplicates`, limit 1 | ×2 to ×4 | **×2.5** |
| `ranker`, one lookup | ×1 to ×2 | **×1.8** |

Measured on 2026-12-25, Apple M5 Max, Node 26.15.1.

<!-- /table:growth -->

How many words one lookup of `matcher` checks, which takes one or two steps for each, and how many of those it compares in full:

<!-- table:work -->

| The list and the lookup | Checked | Compared |
|---|---|---|
| 1,000 dictionary words, a match within 2 edits | 14 | 2 |
| 10,000 dictionary words, a match within 2 edits | 43 | 3 |
| 100,000 dictionary words, a match within 2 edits | 196 | 9 |
| 10,000 order numbers, a match within 2 edits | 311 | 6 |
| 10,000 English words, no close match, no limit | 3,261 | 764 |
| 10,000 order numbers, no close match, no limit | 10,500 | 0 |

<!-- /table:work -->

## What it allocates

The index of a list, not counting the words themselves:

<!-- table:bytes -->

| Bytes per word, by the number of words | `matcher` | `matcher`, indexed for 3 to 5 edits too | `ranker` |
|---|---|---|---|
| 10,000 | 83 | 236 | 210 |
| 100,000 | 79 | 222 | 187 |
| 500,000 | 70 | 211 | 171 |

<!-- /table:bytes -->

The lookup tables that are allocated when the package is imported, once for the whole program. A bundler that removes unused code also removes its tables:

<!-- table:once -->

| What you import | MB |
|---|---|
| Everything | 4.93 |
| Everything in `/extra` | 5.64 |
| Only `matcher` | 1.46 |
| Only `distance` | 1.14 |
| Only `jaroWinkler` | 0.53 |
| Added by the first long string | 1.31 |

<!-- /table:once -->

The garbage that one call creates, once the program is warm:

<!-- table:calls -->

| One call | Bytes |
|---|---|
| `distance`, 7 characters | 3 |
| `distance`, 1,000 characters, limit 10 | 2,064 |
| `matcher`, one lookup | 51 |
| `closest`, 500 words | 107 |
| `editOperations`, 7 characters | 272 |
| `ranker`, one lookup in 10,000 | 12,310 |

<!-- /table:calls -->

| When | What is allocated | Freed |
|---|---|---|
| When the package is imported | the tables above. Most have an entry for each of the 65,536 UTF-16 units | never |
| With the first long pair | the memory of the WebAssembly module | never |
| With each `matcher` or `ranker` | a copy of the list's array, the index, and a few numbers for each word | when nothing refers to it |
| The 32nd time a `ranker` would gain from comparing all words at once | tables for them, under half a megabyte for 10,000 short names in Latin letters and at most 16 MiB, in WebAssembly memory | with the `ranker`. The first 64 such lists of a program have a memory each. All later ones share one, which stays as large as the largest of their tables |
| After 32 lookups that needed more than 2 edits | the index of that `matcher` for 3 edits. Later the same for 4 and for 5. With `prepareFor`, at the start | together with the `matcher` |
| During a call | buffers for the strings being compared, reused by the next call | those over 65,536 characters: as soon as the running code has finished |

The words are not copied, unless `normalize` changes them. In that case the changed words are kept too.

A program can have many matchers. They share the tables, and each adds only its own list.

## In V8

V8 is the engine in Node, Deno and Chrome. It runs new code slowly at first and compiles what is used often. On the same computer as above:

<!-- table:first -->

| Microseconds per call | 1st | 2nd to 10th | 11th to 1,000th | Warm |
|---|---|---|---|---|
| `distance`, 7 characters | 100 | 4.4 | 0.33 | 0.022 |
| `distance`, 100 characters | 520 | 9.2 | 1.5 | 0.54 |
| `matcher`, a lookup in 10,000 words | 210 | 6.7 | 1.3 | 0.12 |

<!-- /table:first -->

- **Every function is optimized.** With `--trace-opt`, all the functions on this page reach TurboFan, the compiler for the hottest code.
- **Mixed text does not undo that for long.** Each function was called with Latin letters, then kana, then both mixed, then long strings, three times over, with `--trace-deopt`. The first time, V8 discards some of the compiled code and compiles it again. By the third time it hardly does.
- **The WebAssembly module is compiled only when it is needed.** For `distance`, that is the first pair where one string has more than 64 characters and the other more than 32, after the common prefix and suffix are skipped, and the two are more than a few edits apart. For `ratio`, `lcsLength` and `indelDistance`, both must have more than 64, or one more than 32 and the other more than 1,000. That is why the first long pair takes longest. A search in a list of ordinary words never needs it.

## Where it is slow

| What is slow | Why | What to do |
|---|---|---|
| A query with no close match, and no limit | every word whose length is close enough is compared, after the index is searched | Set a limit of 1 or 2. |
| One lookup among many takes much longer | it extends the index first, once each for 3, 4 and 5 edits | Set a limit of 1 or 2, and the index is never extended. |
| Entries that all have the same prefix | most of them share a piece. With no limit and no close match, extending the index even costs a little more time than it saves | Remove the prefix with `normalize`, as below, or set a limit. |
| Creating a `matcher` for each lookup | building the index takes far longer than one lookup | Create it once, outside the loop. For a single lookup use `closest`. |
| `nearDuplicates` with a high limit | the pieces get so short that most entries share one | Keep the limit well below the length of the entries. |
| Two very long strings that differ | twice the length is four times the work | Give `distance` a limit. |
| `partialRatio` with long strings | in the worst case it computes one cell at a time | Shorten the strings, or limit their length. |
| Untrusted input | the time grows with the square of the length | Reject strings that are longer than you need, before you compare them. |
| The first call | nothing is compiled yet | On a server, do one lookup at startup. |
| A page that must use little memory | the tables take more memory than those of any package above | Import only what you use, and use a bundler. |

```ts
import { matcher } from "@johnmorrisdotca/ludishtein";

const orders = ["INV-2026-00017", "INV-2026-00042", "INV-2026-00108"];
const find = matcher(orders, { normalize: (order) => order.replace("INV-2026-", "") });

console.log(find("INV-2026-0042", 2)?.word);
// INV-2026-00042
```

## Measure it yourself

In the repository, `node scripts/time-and-memory.mjs` measures the figures on this page again, and `node compare/facts.mjs` counts the words that a lookup checks.
