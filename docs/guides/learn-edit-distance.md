---
title: "Learn 1: Edit distance"
section: learn
order: 28
description: "What it means for two words to be nearly the same, counted by hand from kitten to sitting, then with a table that always works."
---

`recieve` is almost the same word as `receive`. You see that at once. To a computer they are two different words, and it cannot tell that they are close until someone gives it a way to measure that.

This page explains a simple way: count how many small changes it takes to turn one word into the other. It is the first of eleven lessons. For the first ones, a pencil and paper are enough. The later ones explain the methods that search engines use.

## What "different" can mean

There is more than one way to say how different two words are.

- **Count the positions that differ.** Write one word under the other and compare letter by letter. This goes wrong as soon as a letter is missing. `kiten` lacks one `t`, and three positions no longer match, because every letter after the gap has moved.
- **Count the letters they share.** Then `listen` and `silent` are the same word.
- **Compare how they sound, or what they mean.** That is useful too, but it is a different question. [Page 9](learn-where-it-is-used.md#where-it-is-the-wrong-tool) comes back to it.

Edit distance asks something else: what would you have to *do* to one word to get the other?

## Three small changes

You may do three things, and each of them is one **edit**.

| Edit | Before | After |
|---|---|---|
| Add a letter | `kiten` | `kitten` |
| Remove a letter | `kittten` | `kitten` |
| Replace a letter | `kittan` | `kitten` |

The **edit distance** between two words is the smallest number of edits that turns one into the other. "Smallest" matters. You can turn `kitten` into `sitting` by removing six letters and adding seven, but nobody would call that the distance.

It is also called the **Levenshtein distance**, after Vladimir Levenshtein, who described it in 1965. [Page 2](learn-damerau-levenshtein.md#levenshtein-and-the-lost-bits) says what he wanted it for. It was not spelling.

## From kitten to sitting by hand

![Figure: kitten becomes sitting in three edits. The k is replaced with s, the e is replaced with i, and a g is added at the end. The count beside the words goes from 0 to 3.](../images/learn/learn-kitten-steps.svg)

1. Replace `k` with `s`: `sitten`.
2. Replace `e` with `i`: `sittin`.
3. Add `g`: `sitting`.

Three edits are enough. Could two be? No. `sitting` has an `s`, a `g` and a second `i`, and `kitten` has none of the three. One edit adds at most one letter, so it takes at least three edits. The distance is 3.

That last step was luck. For most pairs of words there is no such short proof, and trying every way of editing takes far too long. So we need a method that always works.

## A table that always works

The idea is to answer small questions first, and to build the large one out of them. How far is `kit` from `sit`? How far is `kitt` from `sitt`? Every one of these goes into a table. The rows are for the letters of `kitten`, the columns for the letters of `sitting`. The cell in row `e` and the second column `i` says how far `kitte` is from `sitti`: always the *start* of each word, up to and including that letter.

The first row and the first column are easy. From nothing to `sit` takes three added letters. From `kit` to nothing takes three removed ones.

```text
         s  i  t  t  i  n  g
      0  1  2  3  4  5  6  7
   k  1
   i  2
   t  3
   t  4
   e  5
   n  6
```

Every other cell is calculated from three neighbours that are already filled in:

- **from above, plus 1:** the letter of this row is removed;
- **from the left, plus 1:** the letter of this column is added;
- **from above left, plus 0 or 1:** the two letters are paired. That costs nothing when they are the same, and 1 when one has to be replaced with the other.

The smallest of the three goes into the cell.

Take row `e` and the second column `i`. Above it is 2, which makes 3. On its left is 2, which makes 3. Above left is 1, and `e` is not `i`, so that makes 2. The cell gets 2.

![Figure: the whole table for kitten and sitting. One cell is marked with the three neighbours it comes from, 1, 2 and 2, and the answer, 3, stands in the bottom right corner.](../images/learn/learn-table.svg)

The bottom right corner compares the two whole words. It says 3.

Why are three neighbours enough? Take any shortest list of edits, and look at the last letter of each word. Either the last letter of the first word is removed, or the last letter of the second is added, or the two are paired. There is no fourth case. Whatever is left is a smaller question, and its answer is in the table already.

Solving a problem by solving its small parts first, and writing the answers down, is called **dynamic programming**. Robert Wagner and Michael Fischer published the table for comparing strings in 1974. They were not the first to find it. Esko Ukkonen's paper of 1985 names several others, among them Vintsyuk in 1968, for speech, and Needleman and Wunsch in 1970, for proteins.

## Reading the edits back

The corner says how many edits there are. The path back through the table says which ones. Start in the corner, ask which neighbour the value came from, go there, and ask again.

![Figure: the same table with one path from the bottom right corner to the top left. Under it, the letters of the two words stand in pairs, with a cost of 1 for k and s, for e and i, and for the added g.](../images/learn/learn-table-path.svg)

From the corner: `g` was added (3 to 2). `n` and `n` are the same (2). `e` was replaced with `i` (2 to 1). `t`, `t` and `i` are the same (1). `k` was replaced with `s` (1 to 0). Read from the other end, those are the three edits we found by hand.

Sometimes two paths are equally short. From `kiten` to `kitten`, was the first `t` added or the second? Nobody can say, and the distance is 1 either way. A program picks one by a fixed rule.

## What the number says

- It is the same in both directions. A letter added on the way there is a letter removed on the way back.
- It is never smaller than the difference between the two lengths, and never larger than the longer length.
- It treats all letters the same. Typing `s` for `z` counts as much as typing `s` for `m`.
- It means little without the length. One edit is a third of `cat`, and hardly anything in `congratulations`. [Choosing a limit](choosing-a-limit.md) turns that into a rule.

## In code

`distance` returns the number, and `editOperations` the path back through the table.

```ts
import { distance, editOperations } from "@johnmorrisdotca/ludishtein-match";

console.log(distance("kitten", "sitting"));
// 3
console.log(distance("kiten", "kitten"));
// 1
console.log(editOperations("kitten", "sitting").map((edit) => edit.kind).join(", "));
// replace, replace, insert
```

On [page 10](learn-try-it.md) you can write the table yourself. It takes about a dozen lines.

## Sources

- Robert A. Wagner and Michael J. Fischer, "The String-to-String Correction Problem", *Journal of the ACM* 21(1), 1974, pages 168–173. [doi:10.1145/321796.321811](https://doi.org/10.1145/321796.321811). The table, and the path back through it.
- Esko Ukkonen, "Algorithms for Approximate String Matching", *Information and Control* 64, 1985, pages 100–118. [Author's copy](https://www.cs.helsinki.fi/u/ukkonen/InfCont85.PDF). Its first pages name the people who found the table independently.
- T. K. Vintsyuk, "Speech discrimination by dynamic programming", *Cybernetics* 4(1), 1968, pages 52–57. [doi:10.1007/BF01074755](https://doi.org/10.1007/BF01074755)
- Saul B. Needleman and Christian D. Wunsch, "A general method applicable to the search for similarities in the amino acid sequence of two proteins", *Journal of Molecular Biology* 48(3), 1970, pages 443–453. [doi:10.1016/0022-2836(70)90057-4](https://doi.org/10.1016/0022-2836%2870%2990057-4)
- V. I. Levenshtein, "Binary codes capable of correcting deletions, insertions, and reversals", *Soviet Physics Doklady* 10(8), 1966, pages 707–710. The Russian original is of 1965: [mathnet.ru](https://www.mathnet.ru/eng/dan31411).
