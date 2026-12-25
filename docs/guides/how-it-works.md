---
title: "How it works"
section: explanation
order: 21
description: "How the distance is computed, how an index lets a search skip most of the list, and the papers behind both."
---

The fastest comparison is the one you do not make, so most of this page is about skipping words.

## The distance

The Levenshtein distance is the fewest characters to add, remove or replace to turn one string into another. From `kitten` to `sitting` it is 3.

![Figure: kitten becomes sitting in three steps, one changed letter to a line, with the count beside each.](../images/learn/learn-kitten-steps.svg)

The textbook method fills in a table, with a row for each character of one word and a column for each character of the other. Each cell is computed from three of its neighbours.

![Figure: the whole table for kitten and sitting, with arrows from three neighbours into one cell and the answer, 3, in the last corner.](../images/learn/learn-table.svg)

Neighbouring cells never differ by more than one, which was known by 1980. So a column needs no numbers. For each step down, it is enough to know whether the value goes up, goes down or stays. In 1999 Gene Myers put those steps into the bits of two numbers, and found a few operations that compute the whole next column at once. Heikki Hyyrö added swaps in 2003.

![Figure: one column of the table for kitten and sitting. Each cell is one more, one less or the same as the one above it, and those steps become two binary numbers.](../images/learn/learn-bits.svg)

Before any of that, the common prefix and suffix are skipped, because they do not change the distance.

[Learn 5](learn-fast-comparison.md) explains this one step at a time.

A word of up to 32 characters fits in one 32-bit number, and a longer string takes several. For long strings there is a small WebAssembly module, because WebAssembly has 64-bit numbers.

`ranker` with `similarity`, `ratio` or `quickRatio` can also compare many words with the typed one at once, each word in its own part of a 128-bit WebAssembly register. It does so where that saves time: for short words in a list of up to about 1,000, and where several words are wanted with no minimum score. A list is made ready for this the 32nd time it would help. The answers are the same as one word at a time, which is what happens where WebAssembly or its 128-bit vectors are not there.

## The search

`matcher` builds an index once, so that each lookup does less work.

1. **Exact match.** If the query is in the list, one table lookup finds it.
2. **Pieces.** Cut `commit` into `com` and `mit`. One edit can change only one of the two, so a word one edit away from `commit` still has the other piece intact. `matcher` cuts every word of the list this way and records which words have which piece. A lookup then compares only the words that share a piece with the query, at about the same position. For two edits, words are cut into three pieces. This is Pass-Join, by Guoliang Li, Dong Deng, Jiannan Wang and Jianhua Feng.
3. **Common prefixes.** In a list of order numbers, the words of one length often all start with the same characters. When many of them share a piece, the lookup compares that prefix with the start of the query once. If the two are too different, all of those words are skipped together.
4. **Characters.** The index also records which characters each word has, and which it has twice or three times. If too many are missing, the word is skipped without a comparison.
5. **Stopping early.** Once a word is certain to be further away than the best so far, the comparison stops.

![Figure: commit cut into com and mit. Four typing mistakes are shown under it, and each leaves at least one of the two pieces whole.](../images/learn/learn-pieces.svg)

A lookup goes from the cheapest step to the most expensive, and stops at the first that finds a word:

![Figure: a lookup first checks whether the word is in the list, then whether a word is within one edit, then within two. Then it checks three to five edits, if the index covers them by now. Only after that does it compare every word whose length is close enough.](../images/learn/lookup-path.svg)

This is the share of a list that a lookup compares in full:

<!-- bench:skipped -->

The average for one query: how many words of the list have their characters checked, and how many are compared in full.

| Queries | Limit | Words in the list | Characters checked | Compared in full | Share compared |
| --- | ---: | ---: | ---: | ---: | ---: |
| Made-up words | 1 | 1,000 | 6.9 | 0.85 | 0.085% |
| Made-up words | 2 | 1,000 | 15 | 1.6 | 0.16% |
| Made-up words | 3 | 1,000 | 15 | 1.6 | 0.16% |
| Made-up words | none | 1,000 | 15 | 1.6 | 0.16% |
| Made-up words | 1 | 10,000 | 10 | 1.1 | 0.011% |
| Made-up words | 2 | 10,000 | 43 | 3.4 | 0.034% |
| Made-up words | 3 | 10,000 | 43 | 3.4 | 0.034% |
| Made-up words | none | 10,000 | 43 | 3.4 | 0.034% |
| Made-up words | 1 | 100,000 | 36 | 1.9 | 0.0019% |
| Made-up words | 2 | 100,000 | 196 | 9 | 0.009% |
| Made-up words | 3 | 100,000 | 196 | 9 | 0.009% |
| Made-up words | none | 100,000 | 196 | 9 | 0.009% |
| English words | 1 | 20,377 | 29 | 1.9 | 0.0092% |
| English words | 2 | 20,377 | 101 | 4 | 0.02% |
| English words | 3 | 20,377 | 101 | 4 | 0.02% |
| English words | none | 20,377 | 101 | 4 | 0.02% |
| Japanese words in kana | 1 | 23,101 | 31 | 2.1 | 0.0092% |
| Japanese words in kana | 2 | 23,101 | 112 | 8.9 | 0.039% |
| Japanese words in kana | 3 | 23,101 | 112 | 8.9 | 0.039% |
| Japanese words in kana | none | 23,101 | 112 | 8.9 | 0.039% |
| English words, a query of 3 characters | 2 | 20,377 | 12 | 1.8 | 0.0089% |
| English words, a query of 4 characters | 2 | 20,377 | 15 | 3.3 | 0.016% |
| English words, a query of 5 characters | 2 | 20,377 | 55 | 4.1 | 0.02% |
| English words, a query of 6 characters | 2 | 20,377 | 157 | 5.7 | 0.028% |
| English words, a query of 7 characters | 2 | 20,377 | 129 | 4.5 | 0.022% |
| English words, a query of 8 characters | 2 | 20,377 | 135 | 3.3 | 0.016% |
| English words, with a close match | 2 | 10,000 | 62 | 2.9 | 0.029% |
| English words, with a close match | none | 10,000 | 62 | 2.9 | 0.029% |
| English words, no close match | 2 | 10,000 | 120 | 0.65 | 0.0065% |
| English words, no close match | none | 10,000 | 3,268 | 764 | 7.6% |
| Order numbers, with a close match | 2 | 10,000 | 311 | 102 | 1% |
| Order numbers, with a close match | none | 10,000 | 311 | 102 | 1% |
| Order numbers, no close match | 2 | 10,000 | 0 | 0 | 0% |
| Order numbers, no close match | none | 10,000 | 10,500 | 10,000 | 100% |

Counted in the running code on 25 December 2026, so it is the same on every computer.

<!-- /bench:skipped -->

![Graph: a list as a field of dots, one for each word. A few of them are marked as looked at, and fewer still as compared.](../images/index-work.svg)

Beyond two edits, a new `matcher` compares every word whose length is close enough, starting with the closest length. After 32 lookups that needed this, it extends the index to three edits. After 32 more that had to go further, it extends the index to four, and then to five. So the first lookups beyond two edits are slower, and in most lists the later ones are fast. With `swaps` the index stops at three edits, and covers them only for lists of 4,000 words or more. The option `prepareFor: 5` makes the whole index at the start, so that no later lookup has to wait for it.

Beyond the edits that the index covers, every word whose length is close enough is compared. That is why a low limit is faster than none. Words of a length that fewer than 24 words of the list have are not indexed, because comparing them is just as fast. So a short list has no index at all.

`nearDuplicates` uses the same kind of index, built for the limit you pass, and looks up each entry among the others. `closest` builds no index. It scans the list once, skips words of the wrong length and stops early on the others.

## Swaps

One swap can change two pieces, if it falls on the cut between them. With `swaps`, there are two solutions to that, and the package uses both.

- **Swap the characters back.** The lookup also tries the query with the two characters at each cut swapped back. The pieces stay long, and few words share a long piece. `matcher` does this for one or two edits, and `nearDuplicates` for a limit of 1 or 2. In a list of 4,000 words or more, both do it for three as well.
- **Cut more pieces:** one more than twice the limit. Then at least one piece is still intact, however many of the edits are swaps. `nearDuplicates` does this for any higher limit. `matcher` never does: beyond its index, it compares every word whose length is close enough.

## Which function uses which method

"Cells" are the cells of the table above, one length times the other.

| Function | Method | Its time grows with | Memory it uses |
|---|---|---|---|
| `distance`, up to 32 characters | Myers, 1999 | the two lengths added together | a few numbers |
| `osaDistance`, up to 32 characters | Hyyrö, 2003 | the two lengths added together | a few numbers |
| Both, for longer strings | the same, 64 cells at a time with WebAssembly and 32 without. For similar strings, only a band along the diagonal | the cells | a few bytes for each character of the shorter string |
| Both, for 65 to 127 characters and a few edits, or for 33 to 128 characters with a limit | a narrow band of the table, in one 32-bit number. `distance` uses two for a limit of 30 to 61 | the length | a few numbers |
| Both, from 128 characters and a few edits | how far each number of edits can reach: Ukkonen, 1985, and from both ends, Myers, 1986 | the length | a few bytes for each edit |
| `damerauDistance` | Hyyrö, 2003, with the longer swaps of Zhao and Sahni, 2019 | the cells, 32 at a time | a byte for each character of the longer string |
| `lcsLength`, `indelDistance`, `ratio` | Hyyrö, 2004. Up to 64 characters, in one or two 32-bit numbers. For long similar strings, only a band along the diagonal | the cells, 64 at a time with WebAssembly and 31 without | a few bytes for each character |
| `hammingDistance` | both strings once, side by side | the length | nothing |
| `jaro`, `jaroWinkler` | positions as bits up to 32 characters, lists of positions after that | the length, not its square | a few numbers for each character |
| `editOperations`, `editBlocks` | Myers, 1999, with the columns kept, and the edits traced back from the last cell | the cells, 32 at a time | two bits for each cell. A very large table is computed twice, so that it is never stored whole |
| `closest` | the distance, word by word | the list | nothing |
| `matcher`, a match within the edits that the index covers: two at first, up to five later | Pass-Join, 2011 | the words that share a piece | the pieces of every word |
| `matcher`, no match within those edits | every word whose length is close enough | the list | the same pieces |
| `nearDuplicates` | Pass-Join, with pieces for your limit | the entries, and those that share a piece with each | the pieces, until it returns |
| `ranker` | the highest score each entry could get, starting with the most promising | the list | which characters each entry has |

The distance and score functions also use a table with an entry for each of the 65,536 UTF-16 units. It is allocated when the package is imported and reused by every call. Very short words do not need that table. When only three or four characters of each word are left to compare, `distance` uses a small table of known results, which it fills as it goes. When five are left, it compares each character with each of the others directly.

## Why no word is missed

Skipping words is only correct if none of them could have been the result. [Learn 8](learn-why-no-word-is-missed.md) proves it for each step, swaps included, with school math. [Learn 7](learn-searching-a-list.md) shows the other ways to search a list.

## Build time and memory

Creating a matcher takes time and memory, because the pieces of every word are stored. [Performance](performance.md) shows how much, and after how many lookups it is faster than `closest`.

## What counts as a character

A character is a UTF-16 code unit, as `"text".length` counts them. [Notes and limitations](notes-and-limits.md#what-counts-as-a-character) explains what that means for emoji and accents.

## The papers

[References and credits](references.md#making-it-fast) lists the papers behind each step, with links. The three that matter most for a search are by Gene Myers (1999), Heikki Hyyrö (2003), and Guoliang Li, Dong Deng, Jiannan Wang and Jianhua Feng (2011).
