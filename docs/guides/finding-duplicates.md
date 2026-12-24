---
title: "Finding duplicates"
section: how-to
order: 12
description: "Find the entries of a list that are probably duplicates, group them, and compare two lists."
---

`nearDuplicates` returns every pair of entries within a limit. Each pair has the index of both entries, and the distance between them. Two identical entries are a pair at distance 0.

```ts
import { nearDuplicates } from "@johnmorrisdotca/ludishtein-match";

const names = ["Jon Smith", "Mary Jones", "John Smith", "Mary Jones"];

console.log(nearDuplicates(names, 1));
// [
//   { first: 0, second: 2, distance: 1 },
//   { first: 1, second: 3, distance: 0 }
// ]
```

## Clean first, then compare

Most duplicates differ in case, accents or an "Inc.", not in spelling. Remove those with [`normalize`](forgiving-matching.md#custom-normalization) and keep the limit low. This is a complete program:

```js
import { fold, nearDuplicates } from "@johnmorrisdotca/ludishtein-match";

const customers = ["Acme Tools Inc.", "Blue Door Café", "Maple Press", "ACME Tools", "Blue Door Cafe", "Maple Pres"];
const tidy = (name) => fold(name).replace(/[.,]/g, "").replace(/ (inc|ltd|llc)$/, "");

for (const { first, second, distance } of nearDuplicates(customers, 1, { normalize: tidy })) {
  console.log(`${distance}: ${customers[first]} / ${customers[second]}`);
}
// 0: Acme Tools Inc. / ACME Tools
// 0: Blue Door Café / Blue Door Cafe
// 1: Maple Press / Maple Pres
```

## Choose the limit

Start with 1 for names and 2 for longer entries, such as addresses. Read a few dozen of the pairs. If most are real duplicates, try a limit one higher. Be careful with numbers: `Unit 12` and `Unit 13` are one edit apart and are not duplicates.

## Let a person decide

A close pair is only a possible duplicate. Ann Lee and Anne Lee may be two people. Show the pairs at distance 0 first, then the rest, and compare a second field, such as an email address, before you merge anything.

## Put pairs into groups

If A is close to B, and B to C, you may want all three together:

```ts
import { nearDuplicates } from "@johnmorrisdotca/ludishtein-match";

const names = ["Jon Smith", "Mary Jones", "John Smith", "Johan Smith"];
const leader = names.map((_, place) => place);
const leaderOf = (place: number): number => (leader[place] === place ? place : leaderOf(leader[place]));
for (const { first, second } of nearDuplicates(names, 1)) leader[leaderOf(second)] = leaderOf(first);

const groups = new Map<number, string[]>();
names.forEach((name, place) => groups.set(leaderOf(place), [...(groups.get(leaderOf(place)) ?? []), name]));
console.log([...groups.values()]);
// [ [ 'Jon Smith', 'John Smith', 'Johan Smith' ], [ 'Mary Jones' ] ]
```

A and C can be further apart than your limit. With a high limit, a group can become a chain of unrelated entries.

![Figure: Jon Smith, John Smith and Johan Smith in a row, each one edit from the next, so they form one group. The first and the last are two edits apart, more than the limit of 1.](../images/learn/group-chain.svg)

## Compare two lists

To find the entries of a new list that are already in an old one, create a matcher from the old list:

```ts
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const known = matcher(["Acme Tools", "Blue Door Café", "Maple Press"], { normalize: fold });

for (const name of ["Blue Dor Cafe", "Cedar Books"]) console.log(name, "->", known(name, 1)?.word ?? "new");
// Blue Dor Cafe -> Blue Door Café
// Cedar Books -> new
```

## Long lists

`nearDuplicates` runs on one thread and returns all the pairs at once. In a web page, run a long list in a [worker](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API), so that the page does not freeze. A high limit takes the most time: there are many more pairs, and the [index](how-it-works.md) rules out fewer of them.

![Graph: the time to find every near-duplicate in lists of names, one row for each list and one mark for each package.](../images/duplicates.svg)

[Benchmarks](comparison.md#near-duplicates) has the times.
