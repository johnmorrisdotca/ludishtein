---
title: "Notes and limitations"
section: explanation
order: 25
description: "What counts as a character, empty strings, repeated words, ties, wrong arguments, and what the package does not do."
---

## What counts as a character

The package counts UTF-16 code units, as `"text".length` does. In Latin, Greek and Cyrillic letters, and in Chinese, Japanese and Korean, one unit is nearly always one visible character. In some other scripts, such as Devanagari and Thai, vowel signs and other marks are units of their own, so one visible character can count as two or more. Two more cases differ.

**Emoji** are two units or more:

```ts
import { distance } from "@johnmorrisdotca/ludishtein";

console.log(distance("ok", "ok👍"), distance("👍", "👎"));
// 2 1
```

**An accent can be a character of its own.** Then `é` is two characters, and does not equal the `é` that is one:

```ts
import { distance } from "@johnmorrisdotca/ludishtein";

const typed = "cafe\u0301";

console.log(distance("café", typed), distance("café", typed.normalize("NFC")));
// 2 0
```

![Figure: café written with one é and with an e and a separate accent: four units and five, two edits apart. Below it two emoji, each made of two units, one edit apart.](../images/learn/letter-units.svg)

Pass `normalize: fold`, or `(text) => text.normalize("NFC")` to keep the accents.

## Case

`PUSH` and `push` are four edits apart. Pass `normalize: fold` to ignore case.

## Empty strings

The distance from an empty string to a word is the length of the word. So with no limit, an empty query finds the shortest word of the list.

```ts
import { closest } from "@johnmorrisdotca/ludishtein";

console.log(closest("", ["yes", "no"])?.word, closest("", ["yes", "no"], 0));
// no undefined
console.log(closest("yes", []));
// undefined
```

## Two words equally close

The first in the list is always returned, so put the most common words first, or give each word a number with the `counts` option. `search` returns the closest first, and words that are equally close in the order of the list.

## Repeated words

Every entry of the list counts separately. `search` can return a repeated word more than once, and `nearDuplicates` returns it as a pair at distance 0. If `normalize` makes two words the same, a lookup returns the first.

## Changing the list afterwards

`matcher` copies the list, so it does not find a word that you add to your array later. Create a new matcher.

```ts
import { matcher } from "@johnmorrisdotca/ludishtein";

const pets = ["cat"];
const didYouMean = matcher(pets);
pets.push("dog");

console.log(didYouMean("dog", 0));
// undefined
```

## Wrong arguments

Every function follows the same rule, and the message says what is wrong. Nothing is converted to a string for you.

| What is wrong | Error | Examples |
|---|---|---|
| The type of a value | `TypeError` | a list that is not an array, an entry or a query that is not a string, a limit of `null`, a missing count, a `normalize` function that does not return a string, a scorer that does not return a number, a distance used as the scorer |
| A number out of range | `RangeError` | a negative limit or `prepareFor`, a count under 1, `NaN` |

`applyEdits` also throws a `RangeError` when the edits do not fit the strings, because they were made from other strings, or because a position is not a whole number. An edit of an unknown kind is a `TypeError`.

A limit or a count of `1.9` counts as 1. `Infinity` is allowed for the limit and for the count.

## Very long strings

There is no maximum length, but comparing two different strings of a hundred thousand characters takes a noticeable time. For whole files, a tool that compares line by line, such as `diff`, usually gives a more useful result.

For long strings, large tables and `ranker`, the package uses small WebAssembly modules, which are included in it. If the Content Security Policy of a page does not allow that (`'wasm-unsafe-eval'`), JavaScript computes the same results more slowly.

## Swaps

`osaDistance` counts a swap as one edit only if the two characters are not edited again. From `ca` to `abc` it returns 3. `damerauDistance` has no such restriction and returns 2. [Choosing a measure](choosing-a-measure.md) has both.

## Exact, not approximate

The index only skips words that cannot be close enough. The result is the same as from comparing every word.

## What it does not do

This list is about the JavaScript package. [Languages](languages.md) says what the other versions have.

- **Weighted edits**, such as a lower cost for neighbouring keys.
- **Arrays of numbers or tokens.** It compares strings only.
- **Sound.** `night` and `knight` are close because of their letters, not their sound.
- **Word frequency.** It comes with no counts of its own. Of two words that are equally close it returns the first, unless you give the `counts` option, and then the commoner one. A commoner word never beats a closer one.
- **More than one core in an ordinary call.** Only the many-at-once calls of [`/parallel`](api.md#many-at-once-on-every-core) share their work over cores.

[When to use another package](comparison.md#when-to-use-another-package) names packages that do these.
