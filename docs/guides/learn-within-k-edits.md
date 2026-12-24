---
title: "Learn 6: Within k edits"
section: learn
order: 33
description: "Asking \"at most k?\" instead of \"how far?\": a narrow band of the table, the furthest points on its diagonals, and why a few edits in a very long text are fast to find."
---

"How far apart are these two texts?" is an expensive question. "Are they within 3 edits?" is a cheap one. Many programs need only the second, and ask the first.

The number you allow is usually written **k**. This page shows two ways to use it. The first makes the table narrower. The second does without the table.

## A narrower band

[Page 5](learn-fast-comparison.md#a-band-is-enough) left out every cell more than k steps off the diagonal. You can leave out more. A path through the table that leaves the diagonal also has to come back, and coming back costs edits too.

Take two words of 10 letters and k = 2. Two steps off the diagonal cost 2 edits, and two steps back cost 2 more. That is 4, which is over the limit. There is room for one step out and one step back, and no more. The band goes from 5 diagonals to 3, and for `successful` and `sucessfull` from 49 cells to 31.

If the lengths differ, that difference has to be paid in any case. Only what is left of k can be spent on detours, and half of that is needed to come back.

This is in Esko Ukkonen's paper of 1985. The work is about k times the length of the shorter text, where the whole table takes one length times the other.

## When you do not know k

Guess. Try k = 1. If the answer is "further than that", try 2, then 4, then 8.

That sounds wasteful, but it is not. 1 + 2 + 4 + 8 is 15, less than twice the last try. So all the failed tries together cost less than the one that works. Ukkonen's paper has this too.

## The furthest points

Now ask the question the other way round. Instead of "how many edits to this cell?", ask **"how far can I get with this many edits?"**

It rests on two facts about the table:

- Along a diagonal the values never go down, and they go up by 1 at most. [Page 8](learn-why-no-word-is-missed.md#the-same-start-and-the-same-end) shows why.
- So for each diagonal and each number of edits, a single number is worth knowing: the last cell with that value. Call it the **furthest point**.

Here it is step by step, for `successful` and `sucessfull`.

![Figure: the grid for successful and sucessfull with a path through it. With 0 edits it runs down the diagonal to the third letter. One edit steps down a row, and equal letters then carry it to the last row. A second edit steps right into the corner. Letters were compared 14 times, and the band has 49 cells.](../images/learn/learn-furthest.svg)

1. **0 edits.** Start in the corner and go down the diagonal for as long as the letters are equal: `s`, `u`, `c`. The fourth letters are `c` and `e`, so you are stuck.
2. **1 edit.** From there, try all three edits. Replacing a letter gets you one step further, and adding one is no better. Removing the second `c` moves you to the next diagonal, and there `essful` matches `essful`. You reach the end of the first word.
3. **2 edits.** One `l` is still missing from the second word. Add it, and you are in the last corner. The distance is 2.

Equal letters cost nothing, so you slide over them. There is work to do only where the texts differ, and there you try every edit from every furthest point.

Each round needs only the points of the round before. If round k ends and the corner has not been reached, the answer is "more than k", and you stop.

```js
function within(first, second, limit) {
  const end = second.length - first.length; // both texts end on this diagonal
  const row = (points, diagonal) => points.get(diagonal) ?? -Infinity;
  let reached = new Map([[0, -1]]); // the furthest row on each diagonal
  for (let edits = 0; edits <= limit; edits++) {
    const next = new Map();
    for (let d = -edits; d <= edits; d++) {
      // One more edit: replace a letter, add one, or remove one.
      let i = Math.max(row(reached, d) + 1, row(reached, d - 1), row(reached, d + 1) + 1);
      i = Math.min(i, first.length, second.length - d);
      if (i < 0 || i + d < 0) continue;
      // Equal letters cost nothing.
      while (i < first.length && i + d < second.length && first[i] === second[i + d]) i++;
      next.set(d, i);
    }
    if (next.get(end) === first.length) return edits;
    reached = next;
  }
  return undefined; // further apart than the limit
}

console.log(within("successful", "sucessfull", 2));
// 2
console.log(within("kitten", "sitting", 2));
// undefined
console.log(within("kitten", "sitting", 3));
// 3
```

## Why a long text with few edits is fast

We made a random text of 10,000 letters, and replaced three of them. The table for the two texts has 100 million cells. The program above compared letters 10,012 times: once for each letter, and 12 times more to get past the three mistakes.

Two texts that have nothing in common are fast to compare as well, *if there is a limit*. With k = 3, two random texts of 1,000 letters, made from the 26 letters of the alphabet, were told apart after 16 to 18 comparisons of letters.

The slow case is in between: texts that differ in many places, and no limit. We tried 30 such pairs of random texts without a limit. They were 879 to 893 edits apart, and the program made about 730,000 comparisons for each pair. That is not far from the million cells of the table, so little is saved. For such pairs, the [whole columns in one number](learn-fast-comparison.md#a-whole-column-in-one-number) are better.

In the best case, according to Ukkonen, the time grows with the length of the shorter text plus the square of the number of edits. Double the length, and the first part doubles. Double the edits, and the second part becomes four times as large.

## You have used this already

`git diff` works this way unless you tell it otherwise. In 1986 Eugene Myers described the same idea for two edits only, adding and removing, and with the lines of a file instead of letters. Two versions of a file have most of their lines in common, so it slides over nearly all of them.

## In this library

Every search takes the limit as an argument, and the lower it is, the faster the search.

```ts
import { closest } from "@johnmorrisdotca/ludishtein-match";

console.log(closest("sucessfull", ["successful", "successive", "stressful"], 2));
// { word: 'successful', index: 0, distance: 2 }
console.log(closest("sucessfull", ["successive", "stressful"], 2));
// undefined
```

`distance` and `osaDistance` take one too. When the words are further apart than that, the result is the limit + 1, which only means "more than the limit":

```ts
import { distance } from "@johnmorrisdotca/ludishtein-match";

console.log(distance("comit", "branch"), distance("comit", "branch", 2));
// 6 3
```

[Choosing a limit](choosing-a-limit.md) says which number to take for a word of each length. [Performance](performance.md) shows how it affects the time.

## Sources

- Esko Ukkonen, "Algorithms for Approximate String Matching", *Information and Control* 64, 1985, pages 100–118. [Author's copy](https://www.cs.helsinki.fi/u/ukkonen/InfCont85.PDF). The narrower band is on pages 104 to 106, doubling the limit on page 107, the furthest points on pages 108 to 111, and the best case on page 112.
- Eugene W. Myers, "An O(ND) difference algorithm and its variations", *Algorithmica* 1, 1986, pages 251–266. [doi:10.1007/BF01840446](https://doi.org/10.1007/BF01840446)
- [The manual of `git diff`](https://git-scm.com/docs/git-diff), which names Myers's method as the default.
- We counted the cells and the comparisons with a program. The function above was checked against the plain table on 20,000 pairs of random words.
