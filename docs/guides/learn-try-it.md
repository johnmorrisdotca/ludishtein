---
title: "Learn 10: Try it yourself"
section: learn
order: 37
description: "Ten small exercises with answers, from pencil and paper to a dozen lines of JavaScript that you can check against the library."
---

Ten exercises, from easy to less easy. The first eight need paper and a pencil. For the last two you need [Node](https://nodejs.org/) or a browser's console. The answers are at the end of the page, and each exercise links to its own.

## Exercises

### Exercise 1: by eye

How many edits are there between these words? Add, remove or replace one letter at a time.

- `cart` and `cat`
- `cat` and `cot`
- `cat` and `act`

[Answer 1](#answer-1)

### Exercise 2: fill in a table

Work out the table for `sea` and `ear`. The first row and the first column are given. Each other cell is the smallest of three: above + 1, left + 1, above left + 0 or 1. ([How the table works](learn-edit-distance.md#a-table-that-always-works))

```text
         e  a  r
      0  1  2  3
   s  1  .  .  .
   e  2  .  .  .
   a  3  .  .  .
```

[Answer 2](#answer-2)

### Exercise 3: read the path back

Start in the last corner of that table and go back to the first. Which edits turn `sea` into `ear`?

[Answer 3](#answer-3)

### Exercise 4: one pair, three measures

Take `stop` and `tops`. What is the Hamming distance? How long is the longest common subsequence? And what, from that, is the Indel distance? ([The measures](learn-other-measures.md))

[Answer 4](#answer-4)

### Exercise 5: two rules for a swap

How far is `to` from `oat`, if a swap of two neighbouring letters counts as one edit? Work it out twice: once when swapped letters may not be touched again, and once when they may. ([The two rules](learn-damerau-levenshtein.md#two-ways-to-count-a-swap))

[Answer 5](#answer-5)

### Exercise 6: Jaro and Jaro-Winkler

Work out both for `DWAYNE` and `DUANE`. You need the window, the letters that match, the transpositions, and the average of three fractions. ([The steps](learn-jaro-winkler.md#jaro-by-hand-martha-and-marhta))

[Answer 6](#answer-6)

### Exercise 7: be a filter

Someone typed `brnch`, and the limit is 1. This is the list:

`bench`, `bra`, `branch`, `breakfast`, `brunch`, `crunch`, `lunch`, `ranch`

Which words can you rule out by their length? Which by their letters? What has to be compared, and what is found? ([The two questions](learn-searching-a-list.md#two-cheap-questions))

[Answer 7](#answer-7)

### Exercise 8: which piece is whole?

`status` is cut into `sta` and `tus`. Which piece is still whole in each of these? They are all one edit away, if a swap counts as one.

- `statsu`
- `sttus`
- `sttaus`

One of them causes trouble. How many pieces would have helped? ([Pieces and swaps](learn-why-no-word-is-missed.md#with-swaps-a-piece-more-is-lost))

[Answer 8](#answer-8)

### Exercise 9: write the table

Write a function that takes two words and returns their edit distance. Keep only one row of the table, plus the one you are filling in. Check it against `distance`, with words you know and with random ones.

[Answer 9](#answer-9)

### Exercise 10: add the swap

Now let a swap of two neighbouring letters count as one edit. It takes one more line in the inner loop, and one more row to remember. Check it against `osaDistance`. Then try `to` and `oat`: which of the two rules have you written?

[Answer 10](#answer-10)

## Answers

### Answer 1

`cart` and `cat`: 1, remove the `r`. `cat` and `cot`: 1, replace the `a`. `cat` and `act`: 2. Remove the `c` and put it back after the `a`, or replace the first two letters. If a swap counts as one edit, it is 1.

[Back to exercise 1](#exercise-1-by-eye)

### Answer 2

```text
         e  a  r
      0  1  2  3
   s  1  1  2  3
   e  2  1  2  3
   a  3  2  1  2
```

The distance is 2. Look at the diagonal below the main one: 1, 1, 1. That is `ea` in both words, one position apart.

[Back to exercise 2](#exercise-2-fill-in-a-table)

### Answer 3

The corner, 2, came from the left: `r` was added. The 1 before it came from above left, because `a` is `a`. So did the next one, because `e` is `e`. The last step goes up, from 1 to 0: `s` was removed.

From the front: remove `s`, keep `e` and `a`, add `r`.

[Back to exercise 3](#exercise-3-read-the-path-back)

### Answer 4

The Hamming distance is 4: no letter is at the same position in both. The longest common subsequence is `top`, 3 letters. So Indel is 4 + 4 − 2 × 3 = 2: remove the `s` at the front, add one at the end. By one measure, the two words are as far apart as they can be. By another, they are quite close.

[Back to exercise 4](#exercise-4-one-pair-three-measures)

### Answer 5

If swapped letters may not be touched again, 3. You cannot swap and then put an `a` in between, so one way is to replace `t` with `o`, replace `o` with `a`, and add `t`.

If they may, 2. Swap to get `ot`, and add an `a` in the middle.

[Back to exercise 5](#exercise-5-two-rules-for-a-swap)

### Answer 6

The longer name has 6 letters, so the window is 6 ÷ 2 − 1 = 2 positions. `D`, `A`, `N` and `E` match. They come in the same order in both names, so there is no transposition.

Jaro: (4/6 + 4/5 + 4/4) ÷ 3 = 0.822

The names share one letter at the start, `D`.

Jaro-Winkler: 0.822 + 1 × 0.1 × (1 − 0.822) = 0.840

[Back to exercise 6](#exercise-6-jaro-and-jaro-winkler)

### Answer 7

With a limit of 1, only words of 4 to 6 letters are possible. That rules out `bra` and `breakfast`.

`lunch` has neither `b` nor `r`. Two kinds of letter are gone, so it is at least 2 edits away. That rules it out as well.

`bench`, `branch`, `brunch`, `crunch` and `ranch` are left to compare. `bench`, `branch` and `brunch` are 1 away and are found. `crunch` and `ranch` are 2 away. The filters let them through, and the comparison rejects them. That does no harm. A filter that ruled out one of the three words within the limit would be wrong.

[Back to exercise 7](#exercise-7-be-a-filter)

### Answer 8

- `statsu`: `sta` is whole.
- `sttus`: `tus` is whole.
- `sttaus`: neither. The swap took one letter from each side of the cut.

Three pieces would have helped: `st`, `at`, `us`. In `sttaus`, both `st` and `us` are whole.

[Back to exercise 8](#exercise-8-which-piece-is-whole)

### Answer 9

```js
import { distance } from "@johnmorrisdotca/ludishtein-match";

function editDistance(first, second) {
  let above = Array.from({ length: second.length + 1 }, (_, j) => j);
  for (let i = 1; i <= first.length; i++) {
    const row = [i];
    for (let j = 1; j <= second.length; j++) {
      const together = above[j - 1] + (first[i - 1] === second[j - 1] ? 0 : 1);
      row[j] = Math.min(above[j] + 1, row[j - 1] + 1, together);
    }
    above = row;
  }
  return above[second.length];
}

const word = () => Array.from({ length: Math.floor(Math.random() * 10) }, () => "abcd"[Math.floor(Math.random() * 4)]).join("");
let different = 0;
for (let n = 0; n < 10000; n++) {
  const [a, b] = [word(), word()];
  if (editDistance(a, b) !== distance(a, b)) different++;
}
console.log(editDistance("kitten", "sitting"), different);
// 3 0
```

Four letters are enough for the random words. With 26, two random words have hardly anything in common, and the test would hardly try anything but replacing letters.

[Back to exercise 9](#exercise-9-write-the-table)

### Answer 10

```js
import { damerauDistance, osaDistance } from "@johnmorrisdotca/ludishtein-match";

function withSwaps(first, second) {
  let before = [];
  let above = Array.from({ length: second.length + 1 }, (_, j) => j);
  for (let i = 1; i <= first.length; i++) {
    const row = [i];
    for (let j = 1; j <= second.length; j++) {
      const together = above[j - 1] + (first[i - 1] === second[j - 1] ? 0 : 1);
      row[j] = Math.min(above[j] + 1, row[j - 1] + 1, together);
      const swapped = i > 1 && j > 1 && first[i - 1] === second[j - 2] && first[i - 2] === second[j - 1];
      if (swapped) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    before = above;
    above = row;
  }
  return above[second.length];
}

console.log(withSwaps("planet", "plaent"), osaDistance("planet", "plaent"));
// 1 1
console.log(withSwaps("to", "oat"), osaDistance("to", "oat"), damerauDistance("to", "oat"));
// 3 3 2
```

It is the first rule, optimal string alignment. The new line jumps over both letters at once, so nothing can be added between them. For the second rule you would have to remember, for each letter, where it last appeared.

[Back to exercise 10](#exercise-10-add-the-swap)

## What to try next

- Turn the row into a band, and give up when nothing in it is within the limit. ([Page 5](learn-fast-comparison.md#a-band-is-enough))
- Remember where each value came from, and print the edits.
- Make the cost of replacing a letter depend on how far apart the two keys are.
- Look for the closest word in a real list, first with your function and then with `closest`, and time both.
