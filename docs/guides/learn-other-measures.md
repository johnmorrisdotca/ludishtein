---
title: "Learn 4: Other measures"
section: learn
order: 31
description: "Hamming, longest common subsequence, Indel, similarity from 0 to 1 and phrases compared word by word: what each was made for, and what they all say about the same pairs."
---

Edit distance is one answer to "how different are these?". There are others, and each was made for a particular job. Outside that job it still gives a number, but not a useful one.

## Hamming: how many positions differ

Write two strings of the same length one under the other, and count the positions that do not match.

```text
1 0 1 1 0
1 1 1 0 0
  ^   ^      2 positions
```

**Made for** codes. Richard Hamming's paper of 1950 tells of two computers that Bell Telephone Laboratories had built out of 8,900 relays. Two or three relays failed every day. The machines noticed, and stopped or went on to the next problem, and at night and on weekends nobody was there to fix them. He looked for codes with which a machine can find a wrong digit and correct it by itself. For that, the code words have to be far enough apart, and he measured how far by the number of positions in which they differ.

**Good for** anything of a fixed length in which nothing can go missing: part numbers, bits, readings from a row of switches.

**Bad for** typed words. One missing letter moves all the letters after it. `kiten` and `kitten` are one edit apart, but differ at three positions.

Strictly, it is not defined for strings of different lengths. `hammingDistance` in this library counts every extra letter as one more difference.

## Longest common subsequence: what stayed the same

Cross out letters in both words until the same text is left in both, and keep as much as you can. The letters stay in their order, but they need not stand next to each other.

From `kitten` and `sitting` you can keep `ittn`: 4 letters.

**Made for** comparing long texts in which parts have been added or removed. A program that shows the changes between two versions of a file does this with whole lines in place of letters. The lines it can keep are the ones that did not change, and the rest is shown as removed or added.

**Bad for** comparing pairs of different lengths. 4 letters in common is a lot for short words, and very little for long ones.

## Indel: no replacing

Allow only two edits, adding and removing. Then a wrong letter costs 2: take it out, put the right one in. This is the **Indel distance**, from *insertion* and *deletion*.

It is the other side of the longest common subsequence. Whatever you cannot keep has to be removed from one word or added from the other:

letters of both words − 2 × letters kept: 6 + 7 − 2 × 4 = **5**

![Figure: kitten above sitting. Four letters, i, t, t and n, are kept in both. Two are deleted from kitten and three are added for sitting, so the Indel distance is 5.](../images/learn/learn-kept-letters.svg)

Levenshtein's paper of 1965 starts with this distance, and allows replacing only afterwards.

**Good for** texts in which a replaced letter really is a larger difference than a missing one. `cat` and `cut` are two different words. `color` and `colour` are the same one.

## Jaro-Winkler: names

It looks for the same letters at about the same position, subtracts a little when their order differs, and adds a bonus when both words start the same way. The result is between 0 and 1. It was made for matching names in a census, and it has [a page of its own](learn-jaro-winkler.md).

## From a distance to a similarity

A distance of 2 is a lot for `cat`, and little for `international`. To compare pairs of different lengths, take the length into account. There are two common ways:

- **1 − distance ÷ the longer length.** For `kitten` and `sitting` that is 1 − 3 ÷ 7 = 0.57. Here it is called `similarity`.
- **1 − Indel ÷ both lengths together**, usually given out of 100. For `kitten` and `sitting`: 1 − 5 ÷ 13 = 61.5 out of 100. Here it is called `ratio`.

Both start at 0, and reach their maximum when the two words are the same. They are not the same scale, though. 0.57 and 61.5 describe the same pair of words.

A similarity has a drawback of its own. With a limit of "at least 0.8", a word of 3 letters may have no mistake at all, and one of 20 letters may have four. For short words, a number of edits is easier to choose and to explain.

## Phrases, word by word

`Ann Lee` and `Lee Ann` are 6 edits apart. Every measure so far reads from left to right, and none of them sees that two words have changed places.

The solution is to split the phrase into words first.

- **Sort the words, then compare.** Both become `Ann Lee`, and the ratio goes from 42.9 to 100. (`tokenSortRatio`)
- **Set aside the words that both have, then compare.** `green tea ice cream` and `ice cream` get 100, because the second has nothing that is missing from the first. (`tokenSetRatio`)

These two became widely known through FuzzyWuzzy, a Python package that a ticket search company, SeatGeek, described in 2011. The same game was called "New York Mets vs Atlanta Braves" by one seller, and the other way round by the next.

The second one is generous. `green tea` gets 100 against `green tea ice cream` as well. [Scores and ranking](scores-and-ranking.md) says how to keep that in check.

## The same pairs through every measure

As distances, where 0 means the same. For the common subsequence, more is better:

| Pair | Levenshtein | With swaps | Hamming | Indel | Letters kept |
|---|---|---|---|---|---|
| `MARTHA` `MARHTA` | 2 | 1 | 2 | 2 | 5 |
| `stop` `tops` | 2 | 2 | 4 | 2 | 3 |
| `international` `internet` | 6 | 6 | – | 7 | 7 |
| `Ann Lee` `Lee Ann` | 6 | 6 | 6 | 8 | 3 |
| `kitten` `sitting` | 3 | 3 | – | 5 | 4 |
| `cat` `cut` | 1 | 1 | 1 | 2 | 2 |

As a similarity, where 1 means the same, with the ratios divided by 100:

| Pair | Edit distance | Indel ratio | Jaro | Jaro-Winkler | Words sorted |
|---|---|---|---|---|---|
| `MARTHA` `MARHTA` | 0.67 | 0.83 | 0.94 | 0.96 | 0.83 |
| `stop` `tops` | 0.50 | 0.75 | 0.83 | 0.83 | 0.75 |
| `international` `internet` | 0.54 | 0.67 | 0.80 | 0.88 | 0.67 |
| `Ann Lee` `Lee Ann` | 0.14 | 0.43 | 0.43 | 0.43 | 1.00 |
| `kitten` `sitting` | 0.57 | 0.62 | 0.75 | 0.75 | 0.62 |
| `cat` `cut` | 0.67 | 0.67 | 0.78 | 0.80 | 0.67 |

![Graph: five pairs of words with a bar for each of five measures. Jaro-Winkler is the highest for MARTHA and MARHTA and for international and internet. For Ann Lee and Lee Ann, sorting the words gives 1.00 and the others give 0.43 or less.](../images/learn/learn-measures-disagree.svg)

Each column puts the pairs in a different order. By edit distance, `kitten` and `sitting` are more similar than `stop` and `tops`. By Jaro it is the reverse. So never use a limit chosen for one measure with another. 0.8 is strict for the first column, and loose for the fourth.

## Which one, then?

[Choosing a measure](choosing-a-measure.md) has a table that leads from your question to the function. In one line each:

- one word against a list of words: edit distance, with swaps;
- first or last names: Jaro-Winkler;
- phrases and titles: a ratio with the words sorted;
- codes of a fixed length: Hamming;
- what changed between two texts: the longest common subsequence.

```ts
import { hammingDistance, indelDistance, lcsLength, ratio, similarity, tokenSortRatio } from "@johnmorrisdotca/ludishtein-match";

console.log(hammingDistance("10110", "11100"), lcsLength("kitten", "sitting"), indelDistance("kitten", "sitting"));
// 2 4 5
console.log(similarity("kitten", "sitting").toFixed(2), ratio("kitten", "sitting").toFixed(1));
// 0.57 61.5
console.log(ratio("Ann Lee", "Lee Ann").toFixed(1), tokenSortRatio("Ann Lee", "Lee Ann"));
// 42.9 100
```

## Sources

- R. W. Hamming, "Error Detecting and Error Correcting Codes", *Bell System Technical Journal* 29(2), 1950, pages 147–160. [archive.org](https://archive.org/details/bstj29-2-147). The relay computers are on its first pages.
- V. I. Levenshtein, "Binary codes capable of correcting deletions, insertions, and reversals", *Soviet Physics Doklady* 10(8), 1966, pages 707–710. Russian original, 1965: [mathnet.ru](https://www.mathnet.ru/eng/dan31411).
- Robert A. Wagner and Michael J. Fischer, "The String-to-String Correction Problem", *Journal of the ACM* 21(1), 1974, pages 168–173. [doi:10.1145/321796.321811](https://doi.org/10.1145/321796.321811). It covers the longest common subsequence as a special case.
- Eugene W. Myers, "An O(ND) difference algorithm and its variations", *Algorithmica* 1, 1986, pages 251–266. [doi:10.1007/BF01840446](https://doi.org/10.1007/BF01840446). Lines kept, added and removed, as `git diff` still shows them by default: [git's own manual](https://git-scm.com/docs/git-diff).
- SeatGeek, ["FuzzyWuzzy: Fuzzy String Matching in Python"](https://chairnerd.seatgeek.com/fuzzywuzzy-fuzzy-string-matching-in-python/), 2011.
- The numbers in the tables were calculated by two programs, this library and a plain one written from the definitions, and they agree.
