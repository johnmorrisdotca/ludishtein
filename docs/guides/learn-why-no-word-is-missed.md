---
title: "Learn 8: Why no word is missed"
section: learn
order: 35
description: "The proofs behind the shortcuts, with school math: why a piece stays whole and where to find it, what swaps change, and why a search may stop early."
---

A search that is slow gets noticed. A search that misses a word now and then does not. So every shortcut on the last pages needs a reason why it can never miss one.

Here are the reasons. They need counting, and nothing harder. The letter **k** is the limit: the largest number of edits allowed.

## One piece stays whole

Cut a word of the list into k + 1 pieces. Someone types it with at most k edits. **At least one piece is still there, whole.**

*Why:* look at where each edit falls. A replaced or removed letter was in one piece, and spoils that one. An added letter lands inside a piece and spoils it, or exactly on a cut and spoils none. So k edits spoil at most k pieces, and there are k + 1.

It does not matter where the cuts are.

A word of k letters or fewer is too short for that, and is cut into single letters. If none of them is left in the query, every letter was replaced or removed, and the distance is the length of the longer of the two. That is k or less only when the query has at most k letters too. In that case, all words that short are compared.

## Where to look for it

Knowing that a piece is there is not enough. Looking for each piece at every position takes time, and finds words that merely happen to have those letters somewhere.

Take `pharmacy`, cut into four for a limit of 3, and someone who types `farmasy`. That is three edits: `p` is removed, `h` becomes `f`, and `c` becomes `s`.

Number the pieces from 0: `ph` is 0, `ar` is 1, `ma` is 2, `cy` is 3. Now walk along the word, and at every cut write down

**the edits so far, minus the pieces so far.**

An added letter that sits exactly on a cut counts as before the cut.

![Figure: pharmacy cut into ph, ar, ma and cy, above farmasy with its three edits. Below, a line shows edits minus pieces at each cut: 0, 1, 0, minus 1, minus 1. The last cut at 0 or above is the one before ma, and ma is whole.](../images/learn/learn-pieces-proof.svg)

Three things are true of this line, whatever the word and the edits:

1. **It starts at 0 or above.** No piece has gone by yet.
2. **It ends below 0.** By then there have been at most k edits, and k + 1 pieces.
3. **It falls by at most 1 from one cut to the next**, and only if there was no edit in the piece between them. One more piece has gone by, and the number of edits cannot have gone down.

So the line has to go below 0 somewhere. Take the **last cut at which it is 0 or above**. At the next cut it is below. A step down of at most 1, from 0 or above to below 0, can only be the step from 0 to −1.

- It went down, so the piece in between has no edit. It is whole.
- It stood at 0, so there are exactly as many edits before the piece as there are pieces before it.

**So there is a piece, number p, that is whole, with exactly p edits before it and at most k − p after it.**

In the figure it is `ma`, number 2, with two edits before it and one after.

### From edits to positions

One edit moves the letters after it by at most one position. With p edits before it, piece p can have moved at most p positions, to the left or to the right. That is the first bound.

You can count from the other end just as well. There are at most k − p edits after the piece, so its distance from the *end* of the word has changed by at most k − p. That is the second bound. A position has to satisfy both.

For `pharmacy` and a query of 7 letters, counting positions from 0:

| Piece | Position in the word | Possible positions in the query | So look up |
|---|---|---|---|
| 0: `ph` | 0 | 0 | `fa` |
| 1: `ar` | 2 | 1, 2, 3 | `ar`, `rm`, `ma` |
| 2: `ma` | 4 | 2, 3, 4 | `rm`, `ma`, `as` |
| 3: `cy` | 6 | 5 | `sy` |

Eight lookups are enough. Without the bounds there would be 24, six positions for each of the four pieces.

Pass-Join calls this rule *multi-match-aware* selection. It has a simpler one as well, *position-aware* selection, which asks only this: the edits needed to move the piece here, plus the edits needed to make up the rest of the length after it, must not be more than k. That holds for *every* piece that stayed whole, so it is the one to use when a word is cut into more than k + 1 pieces. Here it would give 12 lookups.

## With swaps, a piece more is lost

A swap of two neighbouring letters is one edit, and can spoil *two* pieces: when one of the letters stands before a cut and the other after it.

`branch` is cut into `bra` and `nch`. Someone types `brnach`. That is one swap, and both pieces are gone.

k swaps across k different cuts can spoil 2k pieces. So the plain method needs **2k + 1** pieces to be sure of one. For one swap, that is three: `br`, `an`, `ch`. In `brnach`, both `br` and `ch` are whole.

![Figure: branch and brnach, cut in two and in three. Cut in two, the swap spoils both pieces. Cut in three, br and ch are whole.](../images/learn/learn-swap-cut.svg)

There is another way, which keeps the pieces longer. If a swap lies across a cut, swap the two letters back in the query. That edit is then gone, and the new query is within k − 1 edits of the word. So look up the new query in the same way, with a limit of k − 1: if another swap lies across a cut, it is swapped back in turn. After at most k rounds, no swap lies across a cut. Then each edit that is left spoils at most one piece, and one piece is whole. The other edits can have moved the two letters, so each round also tries up to k − 1 positions on each side of the cut. In this library, `matcher` and `nearDuplicates` do that for 1 and 2 edits, and in a list of 4,000 words or more for 3 as well. (A `matcher` adds the pieces for 3 only when 32 lookups have needed them.) Beyond that, `nearDuplicates` cuts each entry into 2k + 1 pieces, and `matcher` compares every word whose length and letters fit.

## The same start and the same end

Before two words are compared, the letters they share at the start and at the end can be taken away. `successful` and `sucessfull` both start with `suc`, and that part never needs a cell. Why does it change nothing?

We show a little more. Put any one letter at the end of each word, `x` after the first and `y` after the second. **The distance does not get smaller.**

*Why:* take a shortest list of edits that turns the longer first word into the longer second word. From it we make a list for the shorter words that costs no more. What happens to `x` and `y`?

- **They are paired**, as the same letter or as one replaced with the other. Leave that step out.
- **`x` is removed and `y` is added.** Leave both out. That is 2 cheaper.
- **`x` is removed, and `y` is paired with an earlier letter** of the first word. Leave `y` out. The earlier letter has lost its partner, so remove it. That costs at most 1, and removing `x` is saved. (If `y` was in a swap with earlier letters, keep the other letter of the pair and remove the partner of `y`. That costs 1, as the swap did.) The mirror image, where `y` is added and `x` has an earlier partner, works the same way.
- **They are the two ends of one swap**: the first word ends in `ab` and the second in `ba`. Leave out the last letter of each. An `a` and a `b` are left, and replacing one with the other costs 1, as the swap did.

There is no other case. Nor does the distance grow by more than 1, because `x` and `y` can always be paired.

If `x` and `y` are the same letter, pairing them costs nothing, so the distance does not grow at all. It does not get smaller either. So it stays as it is, and a shared last letter can be taken away. For a shared first letter, read the words backwards.

For the table, this means: **the value in a cell is never lower than the value above left of it, and at most 1 higher.** The [furthest points](learn-within-k-edits.md#the-furthest-points) of page 6 rely on that.

## Giving up early

Put a letter at the end of *one* of the words. **The distance changes by at most 1.**

*Why:* it cannot grow by more than 1, because one more edit adds the letter. It cannot shrink by more than 1 either. Take a shortest list of edits for the longer word, and leave the new letter out. If it was added, one edit is saved. If it had a partner, remove the partner, which costs at most 1. If it was part of a swap, keep the other letter of the pair and remove the partner of this one. That costs 1, as the swap did.

So neighbouring cells differ by at most 1, and this gives a way to stop. Go through the table column by column, and watch only the bottom cell. If it says 5, and two letters are still to come, the distance cannot be below 3:

**the bottom cell, minus the number of letters left, is a lower bound for the distance.**

Take `comit` against `restore`, with a limit of 2:

| After | – | `r` | `e` | `s` | `t` | `o` | `r` | `e` |
|---|---|---|---|---|---|---|---|---|
| Bottom cell | 5 | 5 | 5 | 5 | 4 | 5 | 6 | 7 |
| Letters left | 7 | 6 | 5 | 4 | 3 | 2 | 1 | 0 |
| At least | −2 | −1 | 0 | 1 | 1 | 3 | 5 | 7 |

![Graph: the bottom cell and the lowest value the end can have, for comit against restore, letter by letter. The lower bound rises from −2 and reaches 3 after resto, over the limit of 2.](../images/learn/learn-lower-bound.svg)

After `resto` the distance is certain to be 3 or more, and the program can go on to the next word. This suits the method with [a whole column in one number](learn-fast-comparison.md#a-whole-column-in-one-number), because the bottom cell is the one value it always knows.

## Which letters a word has

Write down which kinds of letter a word has, not how many of each. One edit changes little about that:

- Removing a letter takes away at most one kind.
- Adding one brings in at most one kind.
- Replacing one does both, once each.
- Swapping two does neither.

So after k edits, **at most k kinds are gone, and at most k kinds are new.** `comit` has `m`, `i` and `t`, and `clone` has none of them. So the two are at least 3 edits apart, and with a limit of 2 there is no need to compare them. (They are 4 apart.)

A program keeps these kinds as bits, and there may be more letters in the world than bits in the number. Then two letters share a bit. That is safe. A shared bit can hide a difference, so a word that is too far away gets through and is compared. It can never show a difference that is not there.

## A proof and a test

A proof shows that the method is right. It says nothing about mistakes in the program. So we also tested the claims with programs that do not rely on the proofs.

- The positions for the whole piece: 300,000 pairs of random words, cut at random places, with limits of 1 to 3.
- Swaps: 100,000 random pairs, with limits of 1 to 3, both with 2k + 1 pieces and the simpler rule for the positions, and with k + 1 pieces and the letters swapped back.
- Shared ends and neighbouring cells: 60,000 random pairs, with the plain distance and with both ways of counting swaps.
- Kinds of letter: 100,000 random pairs.

There was no exception.

## Sources

- Guoliang Li, Dong Deng, Jiannan Wang and Jianhua Feng, "Pass-Join: A Partition-based Method for Similarity Joins", *Proceedings of the VLDB Endowment* 5(3), 2011, pages 253–264. [arXiv:1111.7171](https://arxiv.org/abs/1111.7171). The pieces are its Lemma 1, and the two rules for the positions its sections 4.1 and 4.2. The argument with the line is ours. It leads to the same positions.
- Esko Ukkonen, "Algorithms for Approximate String Matching", *Information and Control* 64, 1985, pages 100–118. [Author's copy](https://www.cs.helsinki.fi/u/ukkonen/InfCont85.PDF). Lemma 3 is the statement about the neighbour above left, without swaps. The case with swaps is ours.
- Gene Myers, "A fast bit-vector algorithm for approximate string matching based on dynamic programming", *Journal of the ACM* 46(3), 1999, pages 395–415. [doi:10.1145/316542.316550](https://doi.org/10.1145/316542.316550). Its Lemma 1 says that neighbouring cells differ by at most 1, and gives Masek and Paterson (1980) and Ukkonen (1985) as the source.
- Fred J. Damerau, "A technique for computer detection and correction of spelling errors", *Communications of the ACM* 7(3), 1964, pages 171–176. [doi:10.1145/363958.363994](https://doi.org/10.1145/363958.363994). It already compares the kinds of letter before the words.
