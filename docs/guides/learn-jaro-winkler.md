---
title: "Learn 3: Jaro and Jaro-Winkler"
section: learn
order: 30
description: "A similarity made for matching names in a census: calculated by hand for MARTHA and MARHTA, with its window, its bonus, and the cases where it fails."
---

A census misses people. To find out how many, a statistics office counts a few neighbourhoods a second time, and then looks for the same people in both lists. There is no number that both lists share. There are names, addresses and ages, written down by different people on different days.

Names are where it goes wrong. In one such pair of lists, with the true answer known, almost 20 percent of the last names and 25 percent of the first names of the *same* people were not spelled the same. Accepting only exact matches would have missed more than 30 percent of the pairs.

Matthew Jaro made a measure for this at the United States Census Bureau, and described it in the manual of a program in the 1970s. His paper of 1989 is about matching the 1985 test census of Tampa, Florida, with a second, independent survey. William Winkler of the Census Bureau added to it in 1990, for the check on that year's census.

The result is a number from 0 to 1. At 1 the two names are the same. At 0 no letter of one is found in the other at about the same position.

## Jaro by hand: MARTHA and MARHTA

**Step 1. Find the letters that match.** Two letters match when they are the same and at about the same position. How far apart they may be is called the **window**: half the longer length, rounded down, minus one. Both names have 6 letters, so the window is 6 ÷ 2 − 1 = 2 positions. Each letter can be used once.

`M`, `A`, `R` and the last `A` are at the same position in both. `T` and `H` are one position off, which is within 2. So all 6 letters match.

**Step 2. Count the letters that are out of order.** Write the matching letters of each name in their own order, one under the other:

```text
M A R T H A
M A R H T A
      ^ ^
```

Two positions differ. Half of that is the number of **transpositions**: 1.

**Step 3. Take the average of three fractions.**

- Of the letters of the first name, how many match? 6 of 6, which is 1.
- Of the letters of the second name? 6 of 6, which is 1.
- Of the matching letters, how many are in order, after subtracting the transpositions? 6 − 1 = 5 of 6, which is 0.833.

(1 + 1 + 0.833) ÷ 3 = **0.944**

![Figure: MARTHA above MARHTA, with lines between the matching letters. The lines for T and H cross. Below are the three fractions, 6 of 6, 6 of 6 and 5 of 6, and their average, 0.944.](../images/learn/learn-jaro-steps.svg)

If no letter matches, the result is 0, and there is nothing to average.

## The window matters: MARYANN and ANNMARY

These two have the same seven letters. A person might take them for the same name, with its halves the other way round. Jaro does not.

The window is 2 positions, since 7 ÷ 2 is 3 when rounded down, minus one. The `M` of `MARYANN` is at position 1. The `M` of `ANNMARY` is at position 4, three positions away, and does not count. Only the two `A`s find a partner.

![Figure: MARYANN above ANNMARY. Only two pairs of the letter A are within two positions of each other. Dotted lines show the other letters, which are too far apart to match. The sum is 2 of 7, 2 of 7 and 2 of 2, on average 0.524.](../images/learn/learn-jaro-window.svg)

(2/7 + 2/7 + 2/2) ÷ 3 = **0.524**

Without the window all seven letters would match, and the result would be 0.857. The window makes sure that a letter counts only when it is close to its position in the other name. The drawback is that names whose parts have been swapped are not recognized.

## Winkler's bonus

Winkler's change is one line long. People who misspell a name usually get its start right, so two names with the same start get a slightly higher score:

**Jaro-Winkler = Jaro + letters shared at the start × 0.1 × (1 − Jaro)**

At most 4 letters count. `MARTHA` and `MARHTA` share `MAR`, which is 3, so

0.944 + 3 × 0.1 × 0.056 = **0.961**

1 − Jaro is what is missing from a perfect 1. The bonus adds a tenth of that for each letter, so the result can never go above 1.

To see the bonus alone, put one wrong letter into `CHARLTON`, first at position 1, then at position 2, and so on:

![Graph: Jaro and Jaro-Winkler for CHARLTON with one wrong letter, by the number of letters shared at the start. Jaro stays at 0.917. Jaro-Winkler rises from 0.917 to 0.950 at four letters and stays there.](../images/learn/learn-winkler-bonus.svg)

To Jaro, one wrong letter is one wrong letter. To Winkler, it is worse the earlier it comes.

## A similarity, not a distance

It is tempting to call 1 − Jaro a distance. Many programs do. It is not one in the strict sense, because it breaks the [triangle rule](learn-damerau-levenshtein.md#the-triangle-rule):

- from `ANNA` to `ALAN` is 0.278,
- from `ALAN` to `ELLEN` is 0.367,
- from `ANNA` to `ELLEN` is 1, although the way through `ALAN` comes to about 0.64.

So do not put it in a tree that relies on the triangle rule. For sorting a list of candidates by similarity, it does not matter.

## Where it does well, and where it does not

It was made for **short strings that people typed**, and it is at its best with names.

It does badly with

- **Names that start differently.** `JEFFREY` and `GEOFFREY` get 0.869. `JEFFREY` and `JEFFERSON` get 0.871, which is higher only because of the bonus. By edit distance the first pair is 2 apart, and the second 4.
- **Words in another order.** The window rules them out, as shown above. Sort the words first, or compare them one by one.
- **Long texts.** The window grows with the length, and in a long text there is always an `e` somewhere near. "The ferry to Victoria leaves at nine in the morning." and "Snow is expected in the mountains later this evening." have nothing to do with each other, and Jaro gives them 0.732. The similarity based on the edit distance is 0.264.

## Why two programs give two answers

There are many versions of this measure. Before you compare numbers from two programs, check four things.

- **When the bonus is given.** The Census Bureau's own program gives it only when Jaro is above 0.7. Winkler's paper of 1990 has no such rule. This library does what the program does. Others always give it. `JACK` and `JANE` get 0.667 by the first rule and 0.733 by the second.
- **Half transpositions.** When an odd number of letters is out of order, there is a half left over. Winkler's paper keeps it. The Census Bureau's program rounds it down, and so do RapidFuzz and this library. For `listen` and `silent`, 5 letters are out of order, and the answer is 0.889 rounded down, or 0.861 with the half.
- **The window.** Winkler's paper and the program take half of the *longer* length, minus one. A later report from the same office describes it as half of the *shorter* length.
- **Extra rules.** The Census Bureau's program also has an adjustment for long names, and one for letters that are easily confused. Most libraries have neither.

Even the papers differ. The table in Winkler's paper of 1990 gives `MARTHA` and `MARHTA` 0.9667. The formula in the same paper gives 0.9611, and so do the tables in the reports of 1994 and 1997. It is not the only such row. In that table, 16 pairs share a start, and 15 of them fit if one letter too many is counted for the bonus. The paper does not say why.

## Which to choose

| You have | Use |
|---|---|
| First and last names, one at a time | Jaro-Winkler |
| Words from a list, with a limit on the number of mistakes | [Edit distance](learn-edit-distance.md) |
| Full names whose parts may be in another order | [Words sorted first](learn-other-measures.md#phrases-word-by-word) |
| Sentences, titles, addresses | [A ratio](learn-other-measures.md#from-a-distance-to-a-similarity) |

The best limit depends on your names. Take some pairs that you know to be the same, and some that you know to be different, and look for the score that separates them.

```ts
import { jaro, jaroWinkler } from "@johnmorrisdotca/ludishtein-match";

console.log(jaro("MARTHA", "MARHTA").toFixed(3), jaroWinkler("MARTHA", "MARHTA").toFixed(3));
// 0.944 0.961
console.log(jaro("MARYANN", "ANNMARY").toFixed(3));
// 0.524
console.log(jaroWinkler("JEFFREY", "GEOFFREY").toFixed(3), jaroWinkler("JEFFREY", "JEFFERSON").toFixed(3));
// 0.869 0.871
```

## Sources

- Matthew A. Jaro, "Advances in Record-Linkage Methodology as Applied to Matching the 1985 Census of Tampa, Florida", *Journal of the American Statistical Association* 84(406), 1989, pages 414–420. [doi:10.1080/01621459.1989.10478785](https://doi.org/10.1080/01621459.1989.10478785). We could read only the summary. The manual of the program, UNIMATCH, we have not seen. Winkler's report of 1994 dates it 1976, and van der Loo's paper 1978.
- William E. Winkler, "String Comparator Metrics and Enhanced Decision Rules in the Fellegi-Sunter Model of Record Linkage", 1990. [eric.ed.gov](https://files.eric.ed.gov/fulltext/ED325505.pdf). The rules for matching letters, the bonus, and the table with 0.9667.
- William E. Winkler, "Advanced Methods for Record Linkage", Census Bureau report RR94/05, 1994. [census.gov](https://www.census.gov/content/dam/Census/library/working-papers/1994/adrm/rr94-5.pdf). The percentages of names that did not agree, the reason for the bonus, and the adjustments.
- Edward H. Porter and William E. Winkler, "Approximate String Comparison and its Effect on an Advanced Record Linkage System", Census Bureau report RR97/02, 1997. [census.gov](https://www.census.gov/content/dam/Census/library/working-papers/1997/adrm/rr97-2.pdf)
- William E. Yancey, "Evaluating String Comparator Performance for Record Linkage", Census Bureau report RRS2005/05, 2005. [census.gov](https://www.census.gov/content/dam/Census/library/working-papers/2005/adrm/rrs2005-05.pdf). It tests the bonus and the adjustments, and rounds half transpositions down.
- The Census Bureau's program in C, `strcmp95`, 1994: [an archived copy](https://web.archive.org/web/2010/http://www.census.gov/geo/msb/stand/strcmp.c).
- Mark P. J. van der Loo, "The stringdist Package for Approximate String Matching", *The R Journal* 6(1), 2014. [journal.r-project.org](https://journal.r-project.org/articles/RJ-2014-011/). It shows with another example that Jaro and Jaro-Winkler break the triangle rule.
