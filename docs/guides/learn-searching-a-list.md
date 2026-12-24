---
title: "Learn 7: Searching a list"
section: learn
order: 34
description: "How to find the closest word without comparing them all: filters by length and letters, trees of distances, tries, lists of deletions, and words cut into pieces."
---

Someone types `comit`, and the program knows 131 commands. The word they typed is the **query**. The simplest method is to compare it with all 131 commands and keep the closest. With 131 words, nobody will notice how long that takes. With 100,000 words, and results expected before the next key is pressed, they will.

Yet a person sees at a glance that `comit` is not `cherry-pick`. All the methods on this page try to see that without comparing.

They promise one thing: **no word within the limit is missed**. They may let through a word that turns out to be too far away. That costs one comparison and does no harm.

## Two cheap questions

**Is the length possible?** One edit changes the length by at most 1. With a limit of 1, `comit` can only be a word of 4 to 6 letters.

**Are the letters possible?** One edit takes away at most one kind of letter. `clone` lacks the `m`, `i` and `t` of `comit`. That is three kinds of letter, so at least three edits. The letters of a word fit into one number, with a bit for each letter, and two numbers are compared in a step or two.

![Figure: a funnel. Of 131 git commands, 38 have a length of 4 to 6. Of these, the letters of 2 fit: citool and commit. One is within 1 edit: commit.](../images/learn/learn-filters.svg)

Fred Damerau did both of these in 1964. His computer kept 28 bits for each word, to say which letters were in it.

**Cost:** one small number for each word. You still look at every word of a possible length, but only for a moment.

## A tree of distances

In 1973 W. A. Burkhard and R. M. Keller used the distance itself to organize the list. One of the trees in their paper is now called a **BK-tree**.

Put any word at the top. Every other word goes below it, on the branch marked with its distance from the top. If there is a word on that branch already, go on from there in the same way.

![Figure: a tree of nine words. Salt is at the top, with malt at distance 1, silk at 2, milk at 3 and tea at 4. Looking for silt with a limit of 1, only salt, malt, silk and sail are compared. The branches marked 3 and 4 are never looked at.](../images/learn/learn-bk-tree.svg)

Look for `silt` with a limit of 1. The distance to `salt` is 1. By the [triangle rule](learn-damerau-levenshtein.md#the-triangle-rule), a word within 1 of `silt` is at a distance of 0 to 2 from `salt`. So the branches marked 3 and 4 can be skipped, with everything on them. Four words are compared, five are not, and `salt` and `silk` are found.

**Cost:** one link for each word, and that is very little. But the numbers on the branches are small and close together, so a limit of 2 already lets most of them through. And it works only with a distance that keeps the triangle rule.

## Words that share a start

Write the words into a tree of letters, so that `commit` and `common` share `comm` and split after it. That is a **trie**.

Now go through the tree with the query, and fill in one row of [the table](learn-edit-distance.md#a-table-that-always-works) for each letter you pass. For all the words that start with `comm`, the first four rows are filled in only once. And when a whole row is over the limit, you can skip everything below that letter.

Klaus Schulz and Stoyan Mihov took this further in 2002. From the query they build a small machine, a **Levenshtein automaton**. It reads a word letter by letter, and knows after each one whether the word can still be within the limit. The rows of the table are not calculated again and again, because they are built into the machine. Send it through the tree, and it visits only the branches that can still lead to a match.

**Cost:** the tree has a node for almost every letter of the list, unless it is compressed. Searching time depends on the limit far more than on the length of the list. It is a good choice when the words are already stored in such a tree.

## Lists of deletions

Another way is to make every word that is one edit from `comit`, and look each one up. With 26 letters there are 286 ways to do that: 5 to remove a letter, 125 to replace one, 156 to add one. With the thousands of characters of Japanese or Chinese, it is hopeless.

Removing letters is enough, if you do it **on both sides**. M. Mor and A. S. Fraenkel used this for one mistake in 1982, and T. Bocek, E. Hunt and B. Stiller for several in 2007. Wolf Garbe's **SymSpell** of 2012 works this way too. Store each word of the list, and also every form of it with one letter taken out. Later, do the same with the query, and look for a form that both have.

![Figure: planet and planrt, each with one letter taken out in the six possible ways. Both lists contain plant.](../images/learn/learn-deletions.svg)

`planet` and `planrt` differ in one letter. Remove that letter from both, and they are the same: `plant`. An extra or a missing letter is found too, because the whole words are among the forms, and so are two swapped letters. A match is only a candidate, so the distance is still checked at the end.

**Cost:** a lookup takes a few steps, however long the list is, but the entries take a lot of memory. For a word of 8 different letters, there are 9 entries with a limit of 1, counting the word itself, and 37 with a limit of 2, and 93 with 3. For 12 letters it is 13, 79 and 299.

## Pieces

Cut `commit` into two pieces, `com` and `mit`. One edit can spoil only one of them. So a word one edit away from `commit` still has the other piece in it, whole, and at about the same position.

![Figure: commit cut into com and mit. Four typing mistakes are shown under it, and in each at least one of the two pieces is still whole.](../images/learn/learn-pieces.svg)

This is the **pigeonhole principle**: put k balls into k + 1 boxes, and one box stays empty. In the same way, k edits cannot reach all of k + 1 pieces, and one is always left. (A swap can spoil two. [Page 8](learn-why-no-word-is-missed.md#with-swaps-a-piece-more-is-lost) deals with that.)

So store every word of the list under each of its pieces. Later, look up the parts of the query that could be such a piece. Only words that share one with it are compared.

Guoliang Li, Dong Deng, Jiannan Wang and Jianhua Feng worked this out in 2011, under the name **Pass-Join**. Much of their paper is about *where* to look. A piece can only have moved as far as the edits before it have pushed it, and that leaves very few positions. [Page 8](learn-why-no-word-is-missed.md) has the proof.

**Cost:** k + 1 entries for each word, however long it is. A piece of two or three letters is not rare, so more candidates come through than with deletions, and each has to be compared.

**This library works this way.** For 100,000 words the index takes about 8 MB, less than a tenth of what SymSpell takes, and it is fastest for limits of 1 and 2. The letters are checked before a candidate is compared. [How it works](how-it-works.md#the-search) goes through the steps.

A `matcher` starts with an index of pieces for 1 and 2 edits. When 32 lookups have needed more, it extends the index to 3 edits, and later to 4 and 5 in the same way. Beyond the index, it compares every word whose length and letters fit. With `swaps` on, the index stops at 3 edits, and in a list of fewer than 4,000 words at 2. `prepareFor: 5` makes the whole index at the start.

## The same search with every method

We looked for `comit` among 131 git commands, 1,113 letters in all, with each of these methods. All of them found the same words.

| Method | Stored beforehand | Checked, limit 1 | Checked, limit 2 |
|---|---|---|---|
| Compare all | nothing | 131 words | 131 words |
| Length | the lengths | 38 words | 48 words |
| Length and letters | one number per word | 2 words | 3 words |
| BK-tree | one link per word | 30 words | 54 words |
| Trie | 787 nodes | 103 nodes | 199 nodes |
| Deletions | 1,213 entries for limit 1, 5,989 for limit 2 | 6 lookups, 1 word | 16 lookups, 1 word |
| Pieces | 262 entries for limit 1, 381 for limit 2 | 6 lookups, 2 words | 19 lookups, 7 words |

The 381 pieces are 127 × 3. The other four commands, `am`, `gc`, `mv` and `rm`, have two letters and cannot be cut in three.

These are counts, not times, and the list is small. With a longer list, the first three rows grow in step with it. The lookups in the last two rows stay as they are, however long the list. The candidates do increase, but more slowly than the list. In this library, with a limit of 2 and made-up words, they go from 14 in a list of 1,000 to 201 in a list of 100,000. That is what makes these two methods fast on a long list. For measured times, see [Performance](performance.md) and [Benchmarks](comparison.md).

## Which method to use

- **Up to a few hundred words:** check the length, and compare every word that fits. There is nothing to build and nothing to store.
- **The same list again and again, with a low limit:** pieces or deletions. Deletions take several times the memory.
- **The words are in a trie, or in a sorted file on disk:** an automaton.
- **Things that are not words, but have a distance that keeps the triangle rule:** a BK-tree.
- **No limit at all:** look within 1 edit first, then within 2, and so on, and stop at the first match. When nothing is within a few edits, none of these helps much.

## Sources

- Fred J. Damerau, "A technique for computer detection and correction of spelling errors", *Communications of the ACM* 7(3), 1964, pages 171–176. [doi:10.1145/363958.363994](https://doi.org/10.1145/363958.363994)
- W. A. Burkhard and R. M. Keller, "Some approaches to best-match file searching", *Communications of the ACM* 16(4), 1973, pages 230–236. [doi:10.1145/362003.362025](https://doi.org/10.1145/362003.362025)
- Klaus U. Schulz and Stoyan Mihov, "Fast string correction with Levenshtein automata", *International Journal on Document Analysis and Recognition* 5(1), 2002, pages 67–85. [doi:10.1007/s10032-002-0082-8](https://doi.org/10.1007/s10032-002-0082-8)
- M. Mor and A. S. Fraenkel, "A hash code method for detecting and correcting spelling errors", *Communications of the ACM* 25(12), 1982, pages 935–938. [doi:10.1145/358728.358752](https://doi.org/10.1145/358728.358752)
- T. Bocek, E. Hunt and B. Stiller, "Fast similarity search in large dictionaries", technical report, University of Zurich, 2007. We have read neither this nor the paper before it. Both are described in Daniel Karch, Dennis Luxen and Peter Sanders, "Improved Fast Similarity Search in Dictionaries", 2010, [arXiv:1008.1191](https://arxiv.org/abs/1008.1191).
- Wolf Garbe, ["1000x Faster Spelling Correction algorithm"](https://seekstorm.com/blog/1000x-spelling-correction/), 2012.
- Guoliang Li, Dong Deng, Jiannan Wang and Jianhua Feng, "Pass-Join: A Partition-based Method for Similarity Joins", *Proceedings of the VLDB Endowment* 5(3), 2011, pages 253–264. [arXiv:1111.7171](https://arxiv.org/abs/1111.7171)
- Gonzalo Navarro, "A guided tour to approximate string matching", *ACM Computing Surveys* 33(1), 2001, pages 31–88. [Author's copy](https://users.dcc.uchile.cl/~gnavarro/ps/acmcs01.1.pdf). A survey of all of these and more.
- The table was counted with a program that has all seven ways in it, over `demo/git-commands.txt` in this repository.
