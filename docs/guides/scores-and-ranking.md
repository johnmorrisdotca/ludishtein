---
title: "Scores and ranking"
section: how-to
order: 9
description: "Compare phrases with a score from 0 to 100, choose a lowest score, and rank a list of titles or products."
---

An edit distance suits single words. `maple syrup` is many edits from `Pure maple syrup, 500 ml`, but most people would call it a match. A ratio scores such pairs from 0 to 100. The ratios come from [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz), and FuzzyWuzzy before it.

## Rank a list

```ts
import { fold, ranker } from "@johnmorrisdotca/ludishtein-match";

const products = ["Pure maple syrup, 500 ml", "Maple candy, 100 g", "Pancake mix, 1 kg"];
const rank = ranker(products, { normalize: fold });

console.log(rank("mapel sirup", 60)?.word);
// Pure maple syrup, 500 ml
console.log(rank("garlic", 60));
// undefined
```

`ranker` reads the list once and returns a function, as `matcher` does. The second argument is the lowest score you accept. For several results, best first:

```ts
import { fold, ranker } from "@johnmorrisdotca/ludishtein-match";

const products = ["Pure maple syrup, 500 ml", "Maple candy, 100 g", "Pancake mix, 1 kg"];
const rank = ranker(products, { normalize: fold });

for (const { word, score } of rank.search("syrup maple", 2, 60)) console.log(Math.round(score), word);
// 86 Pure maple syrup, 500 ml
// 86 Maple candy, 100 g
```

You can change the list later. `add` takes an array of words and puts them at the end, `clear` removes all the words, and `size` is how many there are:

```ts
import { ranker } from "@johnmorrisdotca/ludishtein-match";

const rank = ranker(["Maple candy, 100 g"]);
rank.add(["Pancake mix, 1 kg", "Birch syrup, 250 ml"]);

console.log(rank("Birch syrup")?.word, rank.size);
// Birch syrup, 250 ml 3
```

## Which ratio

`ranker` uses `weightedRatio` unless you pass another as `score`. It tries several of the others and keeps the best, so start with it.

| Ratio | What it ignores | Good for |
|---|---|---|
| `ratio` | nothing | two strings of about the same length |
| `partialRatio` | text before and after the match | a short string inside a long one |
| `tokenSortRatio` | the order of words | names, addresses |
| `tokenSetRatio` | order, repeated words and extra words | titles with something added |
| `tokenRatio` | the higher score of the last two | names or titles |
| `partialTokenSortRatio`, `partialTokenSetRatio`, `partialTokenRatio` | the same as those three, and text before and after the match | long descriptions |
| `weightedRatio` | the best of these, with a slightly lower score for some of them | when you do not know in advance |
| `quickRatio` | nothing, but an empty string scores 0 | lists with empty entries |

All of them come from the Indel distance. `ratio` is 100 × (1 − Indel distance ÷ the two lengths added together). `partialRatio` is the best `ratio` of the shorter string with any part of the longer one that is no longer than it. `tokenSortRatio` first puts the words of each string in alphabetical order. `tokenSetRatio` compares the words that both have with the words of each, so extra words count little.

`weightedRatio` depends on the lengths. If the longer string is less than 1.5 times as long as the shorter, it is the higher of `ratio` and 0.95 × `tokenRatio`. Otherwise it is the highest of `ratio`, 0.9 × `partialRatio` and 0.9 × 0.95 × `partialTokenRatio`. When one string is more than 8 times as long as the other, 0.6 takes the place of 0.9.

```ts
import { partialRatio, ratio, tokenSetRatio, tokenSortRatio } from "@johnmorrisdotca/ludishtein-match";

const pairs = [["maple leafs", "leafs maple"], ["maple leafs", "toronto maple leafs"]];

for (const score of [ratio, partialRatio, tokenSortRatio, tokenSetRatio]) {
  console.log(score.name, ...pairs.map(([one, other]) => Math.round(score(one, other))));
}
// ratio 45 73
// partialRatio 63 100
// tokenSortRatio 100 73
// tokenSetRatio 100 100
```

Be careful with the partial and set ratios. One word in common can be enough for 100.

![Figure: what ratio, tokenSortRatio, partialRatio and tokenSetRatio each look at, for maple leafs against leafs maple and toronto maple leafs, with the score of each.](../images/learn/ratio-words.svg)

## Where the match is

`partialMatch` returns the part of the longer string that matches best:

```ts
import { partialMatch } from "@johnmorrisdotca/ludishtein-match";

const label = "Pure maple syrup, 500 ml";
const { start, end } = partialMatch("maple sirup", label);

console.log(label.slice(start, end));
// maple syrup
```

If you do not know which string is longer, check `within`. It is `"first"` or `"second"`, for the argument that has the part.

## Records with several fields

A customer has a name, a company and a city, and people type a bit of each. `recordRanker`, from the [`/extra` import](extra-measures.md), scores every field and returns the mean. `weight` is how much a field counts compared with the others.

```js
import { fold } from "@johnmorrisdotca/ludishtein-match";
import { recordRanker } from "@johnmorrisdotca/ludishtein-match/extra";

const customers = [
  { name: "Ann Lee", company: "Maple Press", city: "Ottawa" },
  { name: "Anne Leigh", company: "Blue Door Café", city: "Montréal" },
  { name: "Omar Haddad", company: "Maple Tools", city: "Halifax" },
];
const keys = [
  { get: (one) => one.name, weight: 3 },
  { get: (one) => one.company, weight: 2 },
  { get: (one) => one.city },
];
const find = recordRanker(customers, keys, { normalize: fold });
const found = find("ann lee ottawa");

console.log(found.record.name, Math.round(found.score), found.scores.map(Math.round));
// Ann Lee 71 [ 90, 32, 90 ]
```

`scores` has the score of each field, in the order of the keys. The company did not match here, which lowers the mean, so accept a lower score than you would for a single field.

## Choosing the lowest score

No number suits every list. To find yours:

1. Take a few dozen searches that people really made.
2. Print the best result and its score for each.
3. Sort by score, and see where the wrong results begin. Set the lowest score a little above that.

For `weightedRatio`, start with 60 to 70. A string found whole inside a longer one scores about 90, not 100, because `weightedRatio` lowers the score of partial matches.

A score is not a probability. 80 does not mean "80 percent sure".

## Case and punctuation

The ratios compare strings as they are, so `Maple` and `maple` differ. Pass `normalize: fold` to `ranker`. To drop punctuation as well:

```ts
import { fold, ratio } from "@johnmorrisdotca/ludishtein-match";

const words = (text: string) => fold(text).replace(/[^\p{L}\p{N}]+/gu, " ").trim();

console.log(ratio(words("Blue Door Café (Halifax)"), words("blue door cafe, halifax")));
// 100
```

## Text without spaces

Japanese and Chinese have no spaces between words, so the token ratios see one long word. Use `partialRatio`, or split the text into words first and join them with spaces.

## Benchmarks

<!-- bench:ranking -->

Microseconds for each name looked up. Lower is better.

| Task | ludishtein-match | The others, and how ludishtein-match compares |
| --- | ---: | --- |
| The best of 1,000, Weighted ratio | **6.05** | RapidFuzz (all cores) 18.1 (2.9× faster), rapidfuzz-js 173 (28× faster), RapidFuzz (many at once) 251 (41× faster), RapidFuzz (one at a time) 257 (42× faster), rapid-fuzzy 675\* (111× faster) |
| The 5 best of 1,000, Weighted ratio | **61.3** | RapidFuzz (all cores) 22.8 (2.7× slower), rapidfuzz-js 253 (4.1× faster), RapidFuzz (many at once) 306 (4.9× faster), RapidFuzz (one at a time) 312 (5.0× faster), rapid-fuzzy 680\* (11× faster) |
| The best of 1,000, Ratio | **14.4** | RapidFuzz (all cores) 0.319 (46× slower), RapidFuzz (many at once) 4.22 (3.5× slower), RapidFuzz (one at a time) 19.1 (1.3× faster), rapidfuzz-js 23.2 (1.6× faster), rapid-fuzzy 61.0 (4.2× faster), string-metrics-wasm 110 (7.6× faster) |
| The 5 best of 1,000, Ratio | **18.9** | RapidFuzz (all cores) 0.422 (45× slower), RapidFuzz (many at once) 5.62 (3.4× slower), RapidFuzz (one at a time) 19.1 (about the same), rapidfuzz-js 32.0 (1.6× faster), rapid-fuzzy 65.5 (3.4× faster), string-metrics-wasm 118 (6.2× faster) |
| The best of 1,000, Levenshtein similarity | **17.5** | RapidFuzz (all cores) 0.592 (30× slower), RapidFuzz (many at once) 7.96 (2.3× slower), RapidFuzz (one at a time) 30.5 (1.7× faster), distance-wasm 57.2 (3.2× faster), rapid-fuzzy 73.7 (4.2× faster), rapidfuzz-js 74.1 (4.2× faster), string-metrics-wasm 127 (7.2× faster) |
| The 5 best of 1,000, Levenshtein similarity | **28.5** | RapidFuzz (all cores) 0.688 (42× slower), RapidFuzz (many at once) 9.47 (3.1× slower), RapidFuzz (one at a time) 34.6 (1.2× faster), distance-wasm 57.8 (2.0× faster), rapid-fuzzy 78.0 (2.7× faster), rapidfuzz-js 99.1 (3.4× faster), string-metrics-wasm 135 (4.7× faster) |
| The best of 10,000, Weighted ratio | **37.9** | RapidFuzz (all cores) 168 (4.4× faster), rapidfuzz-js 1,661 (43× faster), RapidFuzz (many at once) 2,393 (63× faster), RapidFuzz (one at a time) 2,408 (63× faster), rapid-fuzzy 6,902\* (182× faster) |
| The 5 best of 10,000, Weighted ratio | **203** | RapidFuzz (all cores) 224 (1.1× faster), rapidfuzz-js 2,405 (11× faster), RapidFuzz (one at a time) 2,954 (14× faster), RapidFuzz (many at once) 2,999 (14× faster), rapid-fuzzy 6,956\* (34× faster) |
| The best of 10,000, Ratio | **63.4** | RapidFuzz (all cores) 2.71 (24× slower), RapidFuzz (many at once) 38.1 (1.7× slower), RapidFuzz (one at a time) 203 (3.1× faster), rapidfuzz-js 237 (3.7× faster), rapid-fuzzy 648 (10× faster), string-metrics-wasm 1,113 (17× faster) |
| The 5 best of 10,000, Ratio | **121** | RapidFuzz (all cores) 2.97 (41× slower), RapidFuzz (many at once) 41.3 (3.0× slower), RapidFuzz (one at a time) 180 (1.4× faster), rapidfuzz-js 307 (2.5× faster), rapid-fuzzy 660 (5.4× faster), string-metrics-wasm 1,138 (9.3× faster) |
| The best of 10,000, Levenshtein similarity | **76.4** | RapidFuzz (all cores) 5.40 (15× slower), RapidFuzz (many at once) 75.3 (about the same), RapidFuzz (one at a time) 279 (3.6× faster), distance-wasm 556 (7.2× faster), rapidfuzz-js 639 (8.3× faster), rapid-fuzzy 803 (10× faster), string-metrics-wasm 1,294 (16× faster) |
| The 5 best of 10,000, Levenshtein similarity | **155** | RapidFuzz (all cores) 5.62 (28× slower), RapidFuzz (many at once) 78.9 (2.0× slower), RapidFuzz (one at a time) 312 (2.0× faster), distance-wasm 551 (3.5× faster), rapid-fuzzy 780 (5.0× faster), rapidfuzz-js 810 (5.2× faster), string-metrics-wasm 1,364 (8.7× faster) |

\* Some results were different, so it is not counted as the fastest: rapid-fuzzy in 4 of 12.

**Records of two fields**

Microseconds for each name looked up. Lower is better.

| Task | ludishtein-match | The others, and how ludishtein-match compares |
| --- | ---: | --- |
| The best of 1,000 names in two fields | **17.0** | RapidFuzz (all cores) 1.67 (11× slower), RapidFuzz (many at once) 6.20 (2.8× slower), RapidFuzz (one at a time) 45.7 (2.6× faster), distance-wasm 91.3 (5.3× faster), rapidfuzz-js 162 (9.5× faster), string-metrics-wasm 218 (12× faster), rapid-fuzzy 277 (16× faster) |
| The best of 10,000 names in two fields | **185** | RapidFuzz (all cores) 16.4 (12× slower), RapidFuzz (many at once) 63.6 (3.0× slower), RapidFuzz (one at a time) 441 (2.3× faster), distance-wasm 924 (4.9× faster), rapidfuzz-js 1,614 (8.7× faster), string-metrics-wasm 2,315 (12× faster), rapid-fuzzy 2,894 (15× faster) |

<!-- /bench:ranking -->

![Graph: the time to find the best score in a list of names, one mark for each package.](../images/ranking.svg)

<!-- bench:ratios -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein-match is than the package of that row.

| Task | ludishtein-match | Fastest of the others | RapidFuzz at its best | ludishtein-match is |
| --- | ---: | ---: | ---: | ---: |
| Ratio, names | **36.8** | RapidFuzz (many at once) 50.3 | RapidFuzz (many at once) 50.3 · 1.3× faster | **1.3× faster** |
| Ratio, sentences | **224** | RapidFuzz (many at once) 125 | RapidFuzz (many at once) 125 · 1.8× slower | **1.8× slower** |
| Ratio, paragraphs | **1,381** | RapidFuzz (many at once) 695 | RapidFuzz (many at once) 695 · 2.0× slower | **2.0× slower** |
| Partial ratio, names | **138** | RapidFuzz (many at once) 259 | RapidFuzz (many at once) 259 · 1.8× faster | **1.8× faster** |
| Partial ratio, sentences | **1,195** | RapidFuzz (many at once) 1,240 | RapidFuzz (many at once) 1,240 · about the same | **about the same** |
| Partial ratio, paragraphs | **17,038** | RapidFuzz (many at once) 11,227 | RapidFuzz (many at once) 11,227 · 1.6× slower | **1.6× slower** |
| Token sort ratio, names | **126** | RapidFuzz (many at once) 148 | RapidFuzz (many at once) 148 · 1.1× faster | **1.1× faster** |
| Token sort ratio, sentences | **862** | RapidFuzz (many at once) 835 | RapidFuzz (many at once) 835 · about the same | **about the same** |
| Token sort ratio, paragraphs | **6,928** | RapidFuzz (many at once) 5,990 | RapidFuzz (many at once) 5,990 · 1.2× slower | **1.2× slower** |
| Token set ratio, names | **164** | RapidFuzz (many at once) 246 | RapidFuzz (many at once) 246 · 1.5× faster | **1.5× faster** |
| Token set ratio, sentences | **1,232** | RapidFuzz (many at once) 1,057 | RapidFuzz (many at once) 1,057 · 1.2× slower | **1.2× slower** |
| Token set ratio, paragraphs | **7,922** | RapidFuzz (many at once) 7,476 | RapidFuzz (many at once) 7,476 · about the same | **about the same** |
| Token ratio, names | **182** | RapidFuzz (many at once) 312 | RapidFuzz (many at once) 312 · 1.7× faster | **1.7× faster** |
| Token ratio, sentences | **1,379** | RapidFuzz (many at once) 1,286 | RapidFuzz (many at once) 1,286 · about the same | **about the same** |
| Token ratio, paragraphs | **9,525** | RapidFuzz (many at once) 8,618 | RapidFuzz (many at once) 8,618 · 1.2× slower | **1.2× slower** |
| Partial token sort ratio, names | **228** | RapidFuzz (many at once) 336 | RapidFuzz (many at once) 336 · 1.4× faster | **1.4× faster** |
| Partial token sort ratio, sentences | **1,855** | RapidFuzz (many at once) 1,994 | RapidFuzz (many at once) 1,994 · about the same | **about the same** |
| Partial token sort ratio, paragraphs | **21,721** | RapidFuzz (many at once) 16,560 | RapidFuzz (many at once) 16,560 · 1.4× slower | **1.4× slower** |
| Partial token set ratio, names | **183** | RapidFuzz (many at once) 246 | RapidFuzz (many at once) 246 · 1.3× faster | **1.3× faster** |
| Partial token set ratio, sentences | **1,442** | RapidFuzz (many at once) 1,221 | RapidFuzz (many at once) 1,221 · 1.2× slower | **1.2× slower** |
| Partial token set ratio, paragraphs | **8,750** | RapidFuzz (many at once) 7,852 | RapidFuzz (many at once) 7,852 · 1.2× slower | **1.2× slower** |
| Partial token ratio, names | **178** | RapidFuzz (many at once) 248 | RapidFuzz (many at once) 248 · 1.3× faster | **1.3× faster** |
| Partial token ratio, sentences | **1,382** | RapidFuzz (many at once) 1,221 | RapidFuzz (many at once) 1,221 · 1.2× slower | **1.2× slower** |
| Partial token ratio, paragraphs | **9,523** | RapidFuzz (many at once) 8,512 | RapidFuzz (many at once) 8,512 · 1.2× slower | **1.2× slower** |
| Weighted ratio, names | **176** | RapidFuzz (many at once) 279 | RapidFuzz (many at once) 279 · 1.5× faster | **1.5× faster** |
| Weighted ratio, sentences | **1,638** | RapidFuzz (many at once) 1,536 | RapidFuzz (many at once) 1,536 · about the same | **about the same** |
| Weighted ratio, paragraphs | **8,663** | RapidFuzz (many at once) 7,975 | RapidFuzz (many at once) 7,975 · about the same | **about the same** |
| Quick ratio, names | **39.8** | RapidFuzz (many at once) 50.8 | RapidFuzz (many at once) 50.8 · 1.2× faster | **1.2× faster** |
| Quick ratio, sentences | **230** | RapidFuzz (many at once) 124 | RapidFuzz (many at once) 124 · 1.9× slower | **1.9× slower** |
| Quick ratio, paragraphs | **1,386** | RapidFuzz (many at once) 699 | RapidFuzz (many at once) 699 · 2.0× slower | **2.0× slower** |

**Pairs of names, all packages**

| Package | Written in | Ratio | Partial ratio | Token sort ratio | Token set ratio | Token ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **36.8** | **138** | **126** | **164** | **182** |
| RapidFuzz (many at once) | C++, Python | 50.3 · 1.3× faster | 259 · 1.8× faster | 148 · 1.1× faster | 246 · 1.5× faster | 312 · 1.7× faster |
| RapidFuzz (one at a time) | C++, Python | 155 · 4.2× faster | 365 · 2.6× faster | 250 · 1.9× faster | 345 · 2.1× faster | 420 · 2.3× faster |
| rapid-fuzzy | Rust, native | 133 · 3.6× faster | 352\* · 2.5× faster | 235\* · 1.8× faster | 534\* · 3.2× faster | – |
| string-metrics-wasm | Rust, WebAssembly | 110 · 2.9× faster | 282\* · 2.0× faster | 351 · 2.7× faster | 767\* · 4.6× faster | – |
| rapidfuzz-js | TypeScript | 71.9 · 1.9× faster | 690 · 4.9× faster | 333 · 2.6× faster | 575 · 3.5× faster | 764 · 4.1× faster |

| Package | Written in | Partial token sort ratio | Partial token set ratio | Partial token ratio | Weighted ratio | Quick ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **228** | **183** | **178** | **176** | **39.8** |
| RapidFuzz (many at once) | C++, Python | 336 · 1.4× faster | 246 · 1.3× faster | 248 · 1.3× faster | 279 · 1.5× faster | 50.8 · 1.2× faster |
| RapidFuzz (one at a time) | C++, Python | 446 · 1.9× faster | 348 · 1.9× faster | 359 · 2.0× faster | 387 · 2.1× faster | 154 · 3.8× faster |
| rapidfuzz-js | TypeScript | 885 · 3.8× faster | 771 · 4.2× faster | 822 · 4.6× faster | 731 · 4.1× faster | – |
| rapid-fuzzy | Rust, native | – | – | – | 1,023\* · 5.7× faster | – |

\* Some results were different, so it is not counted as the fastest: rapid-fuzzy in 12 of 30, string-metrics-wasm in 6 of 30.

<!-- /bench:ratios -->

![Graph: the time of each ratio, one row for each ratio and one mark for each package that has it.](../images/ratios.svg)
