---
title: "Getting started"
section: tutorial
order: 3
description: "Install the package, find the closest word to a misspelled one, set a limit, and ignore case, accents and swapped letters."
---

This page builds a "Did you mean?" for a list of cities.

## Install

```sh
npm install @johnmorrisdotca/ludishtein-match
```

It needs Node 22 or later, or a current browser. It is an ES module with TypeScript types and no dependencies. [Installation](installation.md) covers Yarn, Deno, a script tag and the other languages.

## Find the closest word

Save this as `cities.mjs` and run `node cities.mjs`:

```js
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"]);

console.log(didYouMean("Tornto"));
// { word: 'Toronto', index: 4, distance: 1 }
```

`matcher` indexes the list once and returns a function. Call that function with the word to look up. The result has the closest word, its index in the list, and its distance: the number of edits between the two words. One edit adds, removes or replaces one letter.

## Set a limit

Without a limit there is always a result, even when no word is close. The second argument is the largest number of edits you allow:

```js
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"]);

console.log(didYouMean("pizza")?.word);
// Ottawa
console.log(didYouMean("pizza", 2));
// undefined
```

`undefined` means that no word is close enough, so show no suggestion. [Choosing a limit](choosing-a-limit.md) has a table to start from.

## Ignore case, accents and swapped letters

```js
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"], { swaps: true, normalize: fold });

console.log(didYouMean("QUEBCE", 2));
// { word: 'Québec', index: 3, distance: 1 }
```

`fold` removes differences of case and accents. With `swaps`, two adjacent letters that are swapped count as one edit. The result still has the word as it is in the list. [Case, accents and swapped letters](forgiving-matching.md) has more.

## Get several results

`search` takes the number of results you want, and then the limit. The closest come first.

```js
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["commit", "comment", "command", "push"]);

console.log(didYouMean.search("commt", 3, 2).map(({ word }) => word));
// [ 'commit', 'comment' ]
```

## Search a list of objects

`matcher` takes strings. If your list has objects, pass their names, and use `index` to get the object:

```js
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const cities = [
  { name: "Halifax", province: "Nova Scotia" },
  { name: "Toronto", province: "Ontario" },
];
const didYouMean = matcher(cities.map(({ name }) => name));

const found = didYouMean("Halifaks", 2);
if (found) console.log(cities[found.index].province);
// Nova Scotia
```

## Look up one word only

For a single lookup, `closest` returns the same result without building an index.

```js
import { closest } from "@johnmorrisdotca/ludishtein-match";

console.log(closest("Otawa", ["Halifax", "Ottawa", "Toronto"], 2)?.word);
// Ottawa
```

## How long it takes

Whole jobs on a small computer, with the time to build the index:

![Graph: how long whole jobs take on a Mac mini with an Apple M2, with a dot for each package and a line at 0.1 seconds.](../images/wait.svg)

Next: [a web page](in-a-web-page.md), [a command line](command-line-suggestions.md) or [a list with duplicates](finding-duplicates.md). To learn what a distance is and how it is calculated, start with [Learn 1](learn-edit-distance.md).
