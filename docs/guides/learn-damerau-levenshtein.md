---
title: "Learn 2: Damerau, Levenshtein and swapped letters"
section: learn
order: 29
description: "Who the two names belong to, why a swap of two letters should count as one mistake, and the two ways of counting it that give different answers."
---

Two men worked on two different problems, one year and an ocean apart. Their names now share a hyphen.

## Damerau and the rejected words

In 1964 Fred Damerau worked at IBM's research centre in Yorktown Heights, New York. A system there looked up documents by index words, and it rejected every word that was not on its list. Many of the rejected words were on the list, only misspelled. Some of the errors were made by people and some by machines, above all the paper tape equipment.

He looked at the words that had been rejected for their spelling. More than 80 percent had one mistake, and it was one of four kinds:

![Figure: four ways to mistype planet. planrt has a wrong letter, plaet a missing one, plannet an extra one, and plaent has two letters swapped. Levenshtein counts 1, 1, 1 and 2. With swaps counted as one edit, all four are 1.](../images/learn/learn-four-mistakes.svg)

So he wrote a program that took a word that was not on the list and asked, for each word that was: could it be this one, with one of these four mistakes? There is no distance in his paper. The question was yes or no, for one mistake.

## Levenshtein and the lost bits

In 1965 Vladimir Levenshtein was thinking about messages made of 0 and 1. A line can lose a bit, add one, or turn a 0 into a 1. How different must two code words be, so that the receiver can still tell which one was sent? To answer that he had to say what "different" meant, and he took the fewest losses, additions and changed bits that lead from one to the other.

There is no spelling in his paper, and no method for calculating the number. [The table](learn-edit-distance.md#a-table-that-always-works) came later. The Russian original is of 1965 and the English translation of 1966, so you will see both years given.

One word in the translation misleads people: "reversals". It means a 0 that became a 1, or a 1 that became a 0. In our terms that is a replaced letter. The Russian title is clearer: it says *replacements*. The word does not mean two letters that changed places.

## A swap is one mistake

Type `plaent` for `planet`, and your fingers made one mistake. The Levenshtein distance is 2, because without a swap it takes two edits to repair: replace `e` with `n`, and `n` with `e`. With a limit of one edit, the right word would not be found.

The solution is a fourth edit: **swapping two neighbouring letters** costs 1.

How often does it happen? It depends on who is typing, and what.

| Counted | Mistakes | Swaps |
|---|---|---|
| Damerau, 1964: words, most of them garbled by faulty equipment | 964 | 2.4% |
| Gimenes and others, 2015: texts that 452 people typed for a study, in Brazilian Portuguese | 1,139 | 3.7% |
| The same authors: travel blogs in Brazilian Portuguese | 1,260 | 0.2% |
| Kuznetsov and Urdiales, 2021: search queries that were one mistake from a common one | 195,665 | 10.8% |

A swap is a common mistake, then, but not the most common one. In the last of these studies, that was a wrong letter, with 38.8%. The reason to count a swap as one edit is that it is *one mistake*, and the plain distance counts it as two.

## Two ways to count a swap

There are two rules, and they do not always agree.

- **Optimal string alignment** (OSA for short): once two letters have been swapped, nothing else may be done to them.
- **Damerau-Levenshtein distance**: after the swap you may go on editing, even between the two letters.

No pair shorter than `CA` and `ABC` shows the difference:

![Figure: from CA to ABC by two rules. Optimal string alignment deletes C, adds B and adds C, which makes 3. Damerau-Levenshtein swaps C and A and then adds B between them, which makes 2.](../images/learn/learn-ca-abc.svg)

It happens with real words too. From `on` to `neo` is 3 by the first rule, and 2 by the second: swap to get `no`, then put an `e` in the middle.

It does not happen often. We compared every pair of 131 git commands, 8,515 pairs in all. The two rules disagreed on 64 of them, and none of those were within two edits of each other. With a limit of 1 they can never disagree. If one edit is enough, there is no second one that could touch the swapped letters.

The names are confusing. Many programs use the first rule and call it by the second name. Lucene's documentation gives both at once: "Damerau-Levenshtein (optimal string alignment)". To find out what a library does, ask it for the distance from `ca` to `abc`. The answer is 3 or 2.

The full rule was published by Roy Lowrance and Robert Wagner in 1975, with a table like the one on page 1 and one more thing to remember for each letter: where it last appeared.

## The triangle rule

Going straight from A to C should never be longer than going through B. That is the **triangle inequality**. The Levenshtein distance keeps it, and so does the full Damerau-Levenshtein distance. Optimal string alignment does not:

![Figure: two drawings of CA, AC and ABC. By optimal string alignment, CA to AC is 1 and AC to ABC is 1, but CA to ABC is 3. By Damerau-Levenshtein, CA to ABC is 2, the same as the way through AC.](../images/learn/learn-triangle.svg)

Does that matter? If you compare two words and look at the number, no. It matters when a program uses the rule to skip words without looking at them.

Take a tree of words such as the one on [page 7](learn-searching-a-list.md#a-tree-of-distances). At the top is `on`. Below it hangs `neo`, marked with its distance from `on`, which is 3 by optimal string alignment. Now somebody searches for `no` with a limit of 1. `no` is 1 away from `on`. So, says the rule, only the branches marked 0, 1 and 2 can hold a word within the limit, and `neo` is skipped. But `neo` is 1 away from `no`. The tree has lost a word it should have found. With the full distance, `neo` hangs at 2, and is found.

## Which to use

| For | Use | In this library |
|---|---|---|
| Typed words, with a limit of 1 or 2 | Optimal string alignment | `osaDistance`, or `swaps: true` in a search |
| A search that relies on the triangle rule, or a number others can check against the full definition | Damerau-Levenshtein | `damerauDistance` |
| Data that nobody typed, and results that must match other tools | Levenshtein | `distance` |

This library can use the first rule in its searches, because it never uses the triangle rule to skip a word. [Page 8](learn-why-no-word-is-missed.md) shows what it relies on instead.

```ts
import { damerauDistance, distance, osaDistance } from "@johnmorrisdotca/ludishtein-match";

for (const [first, second] of [["planet", "plaent"], ["ca", "abc"], ["on", "neo"]] as const) {
  console.log(first, second, distance(first, second), osaDistance(first, second), damerauDistance(first, second));
}
// planet plaent 2 1 1
// ca abc 3 3 2
// on neo 3 3 2
```

## Sources

- Fred J. Damerau, "A technique for computer detection and correction of spelling errors", *Communications of the ACM* 7(3), 1964, pages 171–176. [doi:10.1145/363958.363994](https://doi.org/10.1145/363958.363994). The count in the table above is from his Table 4: 23 swaps among 964.
- V. I. Levenshtein, "Binary codes capable of correcting deletions, insertions, and reversals", *Soviet Physics Doklady* 10(8), 1966, pages 707–710. Russian original, 1965: [mathnet.ru](https://www.mathnet.ru/eng/dan31411).
- Roy Lowrance and Robert A. Wagner, "An Extension of the String-to-String Correction Problem", *Journal of the ACM* 22(2), 1975, pages 177–183. [doi:10.1145/321879.321880](https://doi.org/10.1145/321879.321880)
- Priscila A. Gimenes, Norton T. Roman and Ariadne M. B. R. Carvalho, "Spelling Error Patterns in Brazilian Portuguese", *Computational Linguistics* 41(1), 2015, pages 175–183. [aclanthology.org](https://aclanthology.org/J15-1011.pdf), Tables 1 and 2.
- Alex Kuznetsov and Hector Urdiales, "Spelling Correction with Denoising Transformer", 2021. [arXiv:2105.05977](https://arxiv.org/pdf/2105.05977), Table 1.
- Mark P. J. van der Loo, "The stringdist Package for Approximate String Matching", *The R Journal* 6(1), 2014, pages 111–122. [journal.r-project.org](https://journal.r-project.org/articles/RJ-2014-011/). On the two rules, how often they are confused, and which of them breaks the triangle rule.
- Apache Lucene, [FuzzyQuery](https://lucene.apache.org/core/10_0_0/core/org/apache/lucene/search/FuzzyQuery.html).
- The pairs of git commands were counted with a program, over `demo/git-commands.txt` in this repository.
