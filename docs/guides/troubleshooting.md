---
title: "Troubleshooting"
section: troubleshooting
order: 50
description: "Wrong suggestions, missing suggestions, error messages and slow lookups, and what to do about each."
---

## It suggests an unrelated word

There is no limit, or it is too high. Pass one: `didYouMean(typed, 2)`. Short words need a lower one. [Choosing a limit](choosing-a-limit.md) has a table.

## It suggests a word for an empty field

An empty string is close to every short word. Use a limit of 0 for a query of fewer than three letters.

## It does not find a word that differs only in case or accents

Every difference counts by default. Pass `normalize: fold`. See [Case and accents](forgiving-matching.md#case-and-accents).

## Two swapped letters are too far apart

A swap is two edits by default. Pass `swaps: true`.

## It does not find a word inside a longer text

`matcher` compares whole strings, so `apple` is far from `apple pie with cream`. Use a [score](scores-and-ranking.md) instead.

## It does not find a word I just added

The matcher copied the list when it was created. Create a new one. A `ranker` can take more words with [`add`](scores-and-ranking.md#rank-a-list).

## "Cannot read properties of undefined (reading 'word')"

No word was close enough, so the result was `undefined`. Write `didYouMean(typed, 2)?.word`, or check the result first.

## "words[3] is not a string"

The entry at that index is `null`, a number or an object. Pass strings: `rows.map(({ name }) => name)`. If some names are missing, remove those rows first, and use `index` in the rows that are left.

## "maxDistance must be a number"

Often this means that the options were passed in the place of the limit. In `closest` they are the fourth argument:

```ts
import { closest } from "@johnmorrisdotca/ludishtein-match";

console.log(closest("psuh", ["pull", "push"], Number.POSITIVE_INFINITY, { swaps: true })?.word);
// push
```

## "maxDistance must be zero or more"

The limit is negative or `NaN`. A number field that is empty often reads as `NaN`.

## "count must be a number"

`search` takes the count second and the limit third: `didYouMean.search(typed, 3, 2)`.

## "require() of ES Module … not supported"

Your Node is older than 22.12. Update it, or use `await import("@johnmorrisdotca/ludishtein-match")`.

## It is slow

- The matcher is created again for each lookup. Create it once and keep it.
- There is no limit, and the query has no close match. Pass a limit of 1 or 2.
- The page freezes while a very long list is indexed. Move the work to [a worker](platforms.md#in-a-worker).

## Something else

[Open an issue](https://github.com/johnmorrisdotca/ludishtein-match/issues) with the list, the query and the result you expected.
