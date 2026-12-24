---
title: "Learn 5: Comparing two words fast"
section: learn
order: 32
description: "Why the table is slow, and five ways to improve on it: one row, a band, stopping early, a whole column in one number, and many comparisons at once."
---

[The table](learn-edit-distance.md#a-table-that-always-works) is always right, and slow. Two words of 8 letters need 64 cells. Two texts of 10,000 letters need 100 million.

One comparison of two words is nothing to a computer. But a search compares one word with a whole list, and does it again at every key you press. So people have looked for ways to do less.

There seems to be a limit to how far this can go. In 2015 Arturs Backurs and Piotr Indyk showed that no method can be much faster than the table for *every* pair of long texts, unless a widely believed conjecture about computing turns out to be false. The faster methods below do not contradict that. They do less work when the two texts are similar, or they do the same work on many cells at once.

## One row is enough

Each cell needs the row above it and nothing older. So keep one row, and write the next one over it. The number of steps stays the same, but the memory shrinks from the whole table to one row: from 100 million cells to 10,001.

The drawback is that the path back is lost. You get the number of edits, not the edits themselves.

## A band is enough

Often you do not want the distance itself. You want to know whether it is at most 2.

A cell that lies 3 steps off the diagonal compares starts of words whose lengths differ by 3. It takes at least 3 edits to make up for that. So its value is 3 or more, and no path through it can end at 2. You can leave it out, and every cell further away as well.

![Figure: the table for successful and sucessfull. Only the cells within two steps of the diagonal are filled in, 49 of 121. The answer in the corner is 2. A note says that every value outside the band is 3 or more.](../images/learn/learn-band.svg)

For `successful` and `sucessfull`, 49 cells of 121 are left. For longer words the saving grows: the table grows with the square of the length, and the band only with the length. Esko Ukkonen described this in 1985. [Page 6](learn-within-k-edits.md) goes on from here.

## Stopping early

Work row by row, and look at the smallest value in each row. It can never go down from one row to the next, because every path to a cell passes through the row above. So once a whole row is over the limit, you can stop.

With a limit of 1, `comit` against `branch` gives rows whose smallest values are 0, 1, 2. After two letters of five, the comparison can stop. Most words in a list are as different as these, so most comparisons end almost at once.

There is a second way to stop early, explained on [the page of proofs](learn-why-no-word-is-missed.md#giving-up-early).

## A whole column in one number

This step needs a little binary.

### Only the changes count

Look at one column of the table for `kitten` and `sitting`, the one under the second `t`: 4, 4, 3, 2, 1, 2, 3. From one cell to the next it stays the same, goes down by 1, or goes up by 1. That is so in every column and every row of every such table. William Masek and Michael Paterson proved it in 1980.

So you need not store the values. The changes are enough, and there are only three kinds. Two rows of bits hold them: one has a 1 wherever the value rises, the other wherever it falls.

![Figure: the column under the second t of sitting. Beside each value stands its change, then a 1 in the column of rises or of falls. Read from the bottom up, the rises are 110000 and the falls 001110.](../images/learn/learn-bits.svg)

A number in a computer is a row of 32 or 64 bits. So one number holds the rises of a column of 32 letters, and a second one the falls.

### One step for the whole column

In 1999 Gene Myers found how to get from one column to the next without going through its cells. A few operations on whole numbers do it, 17 by his count, and each of them works on all the bits at once. It takes the same 17 for a word of 5 letters and for one of 32.

One question has to be answered for every cell: is the step from above left free? It is free where the letters are equal. It is also free where the neighbour on the left, or the one above, is already low enough. That last case is the hard one, because it can run down a column, from cell to cell to cell.

Myers uses an addition for that. Add 1 to 0111 in binary and you get 1000. The carry has run through three digits by itself. Put the right bits into an addition, and its carry runs down the column in the same way, in a single operation.

![Figure: the column for kitten before and after the letter k. The rises are six ones. Adding a single one at k makes them all 0, because the carry runs down the whole column. The new values are 1, 0, 1, 2, 3, 4, 5.](../images/learn/learn-carry.svg)

Here it is, in the shorter form that Heikki Hyyrö gave it, for a first word of up to 32 letters. You can run it.

```js
function fewSteps(first, second) {
  if (first.length === 0) return second.length;
  // For each letter, the places where it stands in the first word, as bits.
  const places = new Map();
  for (let i = 0; i < first.length; i++) places.set(first[i], (places.get(first[i]) ?? 0) | (1 << i));

  let rises = -1; // the first column is 0, 1, 2, 3 …: it rises everywhere
  let falls = 0;
  let answer = first.length; // the value in the bottom cell
  const bottom = 1 << (first.length - 1);

  for (const letter of second) {
    const same = places.get(letter) ?? 0;
    // Where the step from above left is free. The addition carries it down the column.
    const free = (((same & rises) + rises) ^ rises) | same | falls;
    // How each value changes from the last column to this one.
    let up = falls | ~(free | rises);
    let down = rises & free;
    if (up & bottom) answer++;
    if (down & bottom) answer--;
    // The rises and falls of the new column.
    up = (up << 1) | 1;
    down <<= 1;
    rises = down | ~(free | up);
    falls = up & free;
  }
  return answer;
}

console.log(fewSteps("kitten", "sitting"));
// 3
console.log(fewSteps("successful", "sucessfull"));
// 2
```

There is one loop, over the letters of the second word. The loop over the first word is gone.

Hyyrö also added swapped letters. For words longer than one number, the column is cut into blocks, and what happens at the bottom of one block is passed on to the next. That was in Myers's paper too.

Programs had packed several cells into one number before. What Myers found was a way for a column of any length up to the size of a number, in so few operations and without large tables of precomputed results.

## Many at once

Processors have wide registers, of 128, 256 or 512 bits, and instructions that treat one of them as a row of small numbers. This is called **SIMD**: single instruction, multiple data. One addition adds sixteen pairs of small numbers. With it, a program can compare one word with sixteen others at a time, or work on many cells of one large table. Programs in C, C++ and Rust can use it directly. JavaScript cannot, except through WebAssembly.

## Side by side

What each method costs, for a longer text of n letters, a shorter one of m, a limit of k edits, and numbers of w bits:

| Method | Time grows with | Memory grows with | Shows the edits |
|---|---|---|---|
| The whole table | n × m | n × m | yes |
| One row | n × m | m | no |
| [A band](#a-band-is-enough) | k × m | k | only if the whole band is kept: k × m |
| [Furthest points](learn-within-k-edits.md#the-furthest-points) | k × m at worst, m + k² at best | k | only if every round is kept: k² |
| [A column in one number](#a-whole-column-in-one-number) | n × ⌈m ÷ w⌉ | ⌈m ÷ w⌉ for each kind of letter | only if every column is kept: n × ⌈m ÷ w⌉ |

Programmers write the first of these as O(n × m), and call it the *time complexity* and the *space complexity*. It says how the cost grows, not how large it is. (⌈…⌉ means rounded up: 70 letters need two numbers of 64 bits.) Twice the letters in both texts means four times the cells. How long one cell takes is another matter, and only a measurement tells you that.

## What this library does

It skips the letters that both words share at the start and at the end. It uses whole columns in one number for short words and blocks for long ones, stops early when there is a limit, and uses the band where that is less work. [How it works](how-it-works.md) says more, [Performance](performance.md) shows how the time grows, and [Benchmarks](comparison.md) compares it with other packages.

The fastest comparison, though, is the one you do not make. That is [page 7](learn-searching-a-list.md).

## Sources

- Arturs Backurs and Piotr Indyk, "Edit Distance Cannot Be Computed in Strongly Subquadratic Time (unless SETH is false)", *STOC 2015*, pages 51–58. [arXiv:1412.0348](https://arxiv.org/abs/1412.0348)
- Esko Ukkonen, "Algorithms for Approximate String Matching", *Information and Control* 64, 1985, pages 100–118. [Author's copy](https://www.cs.helsinki.fi/u/ukkonen/InfCont85.PDF). One row, the band, and stopping when the band has no value left within the limit.
- William J. Masek and Michael S. Paterson, "A faster algorithm computing string edit distances", *Journal of Computer and System Sciences* 20(1), 1980, pages 18–31. [doi:10.1016/0022-0000(80)90002-1](https://doi.org/10.1016/0022-0000%2880%2990002-1). We know its result about neighbouring cells from Myers's paper, which gives it as Lemma 1 and names Masek and Paterson and also Ukkonen (1985) for it.
- Gene Myers, "A fast bit-vector algorithm for approximate string matching based on dynamic programming", *Journal of the ACM* 46(3), 1999, pages 395–415. [doi:10.1145/316542.316550](https://doi.org/10.1145/316542.316550)
- Heikki Hyyrö, "A Bit-Vector Algorithm for Computing Levenshtein and Damerau Edit Distances", *Nordic Journal of Computing* 10(1), 2003. [A copy of the conference version](https://gwern.net/doc/cs/algorithm/2003-hyyro.pdf)
- The program above was compared with the plain table on 20,000 pairs of random words, and gave the same result every time.
