---
title: "Scores and ranking"
section: how-to
order: 9
description: "Compare phrases with a score from 0 to 100, choose a lowest score, and rank a list of titles or products."
---

An edit distance suits single words. `maple syrup` is many edits from `Pure maple syrup, 500 ml`, but most people would call it a match. A ratio scores such pairs from 0 to 100. The ratios come from [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz), and FuzzyWuzzy before it.

## Rank a list

```ts
import { fold, ranker } from "@johnmorrisdotca/ludishtein";

const products = ["Pure maple syrup, 500 ml", "Maple candy, 100 g", "Pancake mix, 1 kg"];
const rank = ranker(products, { normalize: fold });

console.log(rank("mapel sirup", 60)?.word);
// Pure maple syrup, 500 ml
console.log(rank("garlic", 60));
// undefined
```

`ranker` reads the list once and returns a function, as `matcher` does. The second argument is the lowest score you accept. For several results, best first:

```ts
import { fold, ranker } from "@johnmorrisdotca/ludishtein";

const products = ["Pure maple syrup, 500 ml", "Maple candy, 100 g", "Pancake mix, 1 kg"];
const rank = ranker(products, { normalize: fold });

for (const { word, score } of rank.search("syrup maple", 2, 60)) console.log(Math.round(score), word);
// 86 Pure maple syrup, 500 ml
// 86 Maple candy, 100 g
```

You can change the list later. `add` takes an array of words and puts them at the end, `clear` removes all the words, and `size` is how many there are:

```ts
import { ranker } from "@johnmorrisdotca/ludishtein";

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
import { partialRatio, ratio, tokenSetRatio, tokenSortRatio } from "@johnmorrisdotca/ludishtein";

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
import { partialMatch } from "@johnmorrisdotca/ludishtein";

const label = "Pure maple syrup, 500 ml";
const { start, end } = partialMatch("maple sirup", label);

console.log(label.slice(start, end));
// maple syrup
```

If you do not know which string is longer, check `within`. It is `"first"` or `"second"`, for the argument that has the part.

## Records with several fields

A customer has a name, a company and a city, and people type a bit of each. `recordRanker`, from the [`/extra` import](extra-measures.md), scores every field and returns the mean. `weight` is how much a field counts compared with the others.

```js
import { fold } from "@johnmorrisdotca/ludishtein";
import { recordRanker } from "@johnmorrisdotca/ludishtein/extra";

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
import { fold, ratio } from "@johnmorrisdotca/ludishtein";

const words = (text: string) => fold(text).replace(/[^\p{L}\p{N}]+/gu, " ").trim();

console.log(ratio(words("Blue Door Café (Halifax)"), words("blue door cafe, halifax")));
// 100
```

## Text without spaces

Japanese and Chinese have no spaces between words, so the token ratios see one long word. Use `partialRatio`, or split the text into words first and join them with spaces. [`splitter`](api.md#words-written-without-spaces) can do that with a list of words.

## Benchmarks

<!-- bench:ranking -->

Microseconds for each name looked up. Lower is better.

| Task | ludishtein | The others, and how ludishtein compares |
| --- | ---: | --- |
| The best of 1,000, Weighted ratio | **6.15** | RapidFuzz (all cores) 21.8 (3.5× faster), rapidfuzz-js 174 (28× faster), RapidFuzz (many at once) 265 (43× faster), RapidFuzz (one at a time) 270 (43× faster), rapid-fuzzy 717\* (116× faster) |
| The 5 best of 1,000, Weighted ratio | **62.0** | RapidFuzz (all cores) 26.5 (2.4× slower), rapidfuzz-js 264 (4.2× faster), RapidFuzz (one at a time) 325 (5.2× faster), RapidFuzz (many at once) 326 (5.2× faster), rapid-fuzzy 721\* (11× faster) |
| The best of 1,000, Ratio | **6.39** | RapidFuzz (all cores) 0.338 (19× slower), RapidFuzz (many at once) 4.51 (1.5× slower), RapidFuzz (one at a time) 19.0 (2.9× faster), rapidfuzz-js 24.4 (3.8× faster), rapid-fuzzy 62.3 (9.7× faster), string-metrics-wasm 113 (17× faster) |
| The 5 best of 1,000, Ratio | **7.07** | RapidFuzz (all cores) 0.456 (16× slower), RapidFuzz (many at once) 6.05 (1.2× slower), RapidFuzz (one at a time) 18.7 (2.6× faster), rapidfuzz-js 33.0 (4.6× faster), rapid-fuzzy 65.4 (9.2× faster), string-metrics-wasm 122 (17× faster) |
| The best of 1,000, Levenshtein similarity | **8.13** | RapidFuzz (all cores) 0.656 (13× slower), RapidFuzz (many at once) 8.53 (about the same), RapidFuzz (one at a time) 30.3 (3.7× faster), distance-wasm 60.2 (7.3× faster), rapidfuzz-js 77.6 (9.5× faster), rapid-fuzzy 78.6 (9.6× faster), string-metrics-wasm 133 (16× faster) |
| The 5 best of 1,000, Levenshtein similarity | **9.34** | RapidFuzz (all cores) 0.759 (13× slower), RapidFuzz (many at once) 10.2 (about the same), RapidFuzz (one at a time) 35.5 (3.7× faster), distance-wasm 60.9 (6.5× faster), rapid-fuzzy 83.6 (8.9× faster), rapidfuzz-js 104 (11× faster), string-metrics-wasm 145 (15× faster) |
| The best of 10,000, Weighted ratio | **39.7** | RapidFuzz (all cores) 210 (5.2× faster), rapidfuzz-js 1,738 (43× faster), RapidFuzz (many at once) 2,525 (63× faster), RapidFuzz (one at a time) 2,545 (64× faster), rapid-fuzzy 7,411\* (186× faster) |
| The 5 best of 10,000, Weighted ratio | **205** | RapidFuzz (all cores) 271 (1.3× faster), rapidfuzz-js 2,419 (11× faster), RapidFuzz (many at once) 3,140 (15× faster), RapidFuzz (one at a time) 3,152 (15× faster), rapid-fuzzy 7,230\* (35× faster) |
| The best of 10,000, Ratio | **66.5** | RapidFuzz (all cores) 2.90 (23× slower), RapidFuzz (many at once) 41.0 (1.7× slower), RapidFuzz (one at a time) 224 (3.3× faster), rapidfuzz-js 247 (3.7× faster), rapid-fuzzy 703 (10× faster), string-metrics-wasm 1,148 (17× faster) |
| The 5 best of 10,000, Ratio | **61.3** | RapidFuzz (all cores) 3.07 (20× slower), RapidFuzz (many at once) 44.3 (1.4× slower), RapidFuzz (one at a time) 201 (3.2× faster), rapidfuzz-js 320 (5.2× faster), rapid-fuzzy 666 (10× faster), string-metrics-wasm 1,206 (19× faster) |
| The best of 10,000, Levenshtein similarity | **80.0** | RapidFuzz (all cores) 5.92 (14× slower), RapidFuzz (many at once) 80.7 (about the same), RapidFuzz (one at a time) 295 (3.6× faster), distance-wasm 583 (7.2× faster), rapidfuzz-js 663 (8.2× faster), rapid-fuzzy 860 (10× faster), string-metrics-wasm 1,359 (16× faster) |
| The 5 best of 10,000, Levenshtein similarity | **78.9** | RapidFuzz (all cores) 6.02 (14× slower), RapidFuzz (many at once) 84.2 (about the same), RapidFuzz (one at a time) 331 (4.1× faster), distance-wasm 582 (7.3× faster), rapid-fuzzy 851 (10× faster), rapidfuzz-js 856 (10× faster), string-metrics-wasm 1,392 (17× faster) |

\* Some results were different, so it is not counted as the fastest: rapid-fuzzy in 4 of 12.

**Records of two fields**

Microseconds for each name looked up. Lower is better.

| Task | ludishtein | The others, and how ludishtein compares |
| --- | ---: | --- |
| The best of 1,000 names in two fields | **17.4** | RapidFuzz (all cores) 1.78 (9.8× slower), RapidFuzz (many at once) 6.48 (2.7× slower), RapidFuzz (one at a time) 46.4 (2.6× faster), distance-wasm 93.6 (5.3× faster), rapidfuzz-js 168 (9.6× faster), string-metrics-wasm 221 (12× faster), rapid-fuzzy 289 (16× faster) |
| The best of 10,000 names in two fields | **192** | RapidFuzz (all cores) 17.0 (12× slower), RapidFuzz (many at once) 66.4 (3.0× slower), RapidFuzz (one at a time) 452 (2.3× faster), distance-wasm 929 (4.8× faster), rapidfuzz-js 1,710 (8.8× faster), string-metrics-wasm 2,412 (12× faster), rapid-fuzzy 3,003 (15× faster) |

<!-- /bench:ranking -->

![Graph: the time to find the best score in a list of names, one mark for each package.](../images/ranking.svg)

<!-- bench:ratios -->

Nanoseconds for each pair. Lower is better. After the dot: how much faster or slower ludishtein is than the package of that row.

| Task | ludishtein | Fastest of the others | RapidFuzz at its best | ludishtein is |
| --- | ---: | ---: | ---: | ---: |
| Ratio, names | **35.3** | RapidFuzz (many at once) 53.9 | RapidFuzz (many at once) 53.9 · 1.5× faster | **1.5× faster** |
| Ratio, sentences | **231** | RapidFuzz (many at once) 140 | RapidFuzz (many at once) 140 · 1.7× slower | **1.7× slower** |
| Ratio, paragraphs | **1,425** | RapidFuzz (many at once) 714 | RapidFuzz (many at once) 714 · 2.0× slower | **2.0× slower** |
| Partial ratio, names | **138** | RapidFuzz (many at once) 270 | RapidFuzz (many at once) 270 · 1.9× faster | **1.9× faster** |
| Partial ratio, sentences | **1,200** | RapidFuzz (many at once) 1,324 | RapidFuzz (many at once) 1,324 · 1.1× faster | **1.1× faster** |
| Partial ratio, paragraphs | **17,327** | RapidFuzz (one at a time) 11,699 | RapidFuzz (one at a time) 11,699 · 1.5× slower | **1.5× slower** |
| Token sort ratio, names | **131** | RapidFuzz (many at once) 155 | RapidFuzz (many at once) 155 · 1.1× faster | **1.1× faster** |
| Token sort ratio, sentences | **890** | RapidFuzz (many at once) 849 | RapidFuzz (many at once) 849 · about the same | **about the same** |
| Token sort ratio, paragraphs | **7,285** | RapidFuzz (many at once) 6,366 | RapidFuzz (many at once) 6,366 · 1.2× slower | **1.2× slower** |
| Token set ratio, names | **172** | RapidFuzz (many at once) 261 | RapidFuzz (many at once) 261 · 1.5× faster | **1.5× faster** |
| Token set ratio, sentences | **1,220** | RapidFuzz (many at once) 1,147 | RapidFuzz (many at once) 1,147 · about the same | **about the same** |
| Token set ratio, paragraphs | **8,350** | RapidFuzz (many at once) 8,014 | RapidFuzz (many at once) 8,014 · about the same | **about the same** |
| Token ratio, names | **185** | RapidFuzz (many at once) 333 | RapidFuzz (many at once) 333 · 1.7× faster | **1.7× faster** |
| Token ratio, sentences | **1,338** | RapidFuzz (many at once) 1,375 | RapidFuzz (many at once) 1,375 · about the same | **about the same** |
| Token ratio, paragraphs | **9,705** | RapidFuzz (many at once) 9,276 | RapidFuzz (many at once) 9,276 · about the same | **about the same** |
| Partial token sort ratio, names | **222** | RapidFuzz (many at once) 350 | RapidFuzz (many at once) 350 · 1.5× faster | **1.5× faster** |
| Partial token sort ratio, sentences | **1,819** | RapidFuzz (many at once) 2,126 | RapidFuzz (many at once) 2,126 · 1.1× faster | **1.1× faster** |
| Partial token sort ratio, paragraphs | **21,719** | RapidFuzz (many at once) 17,443 | RapidFuzz (many at once) 17,443 · 1.3× slower | **1.3× slower** |
| Partial token set ratio, names | **178** | RapidFuzz (many at once) 259 | RapidFuzz (many at once) 259 · 1.4× faster | **1.4× faster** |
| Partial token set ratio, sentences | **1,462** | RapidFuzz (many at once) 1,275 | RapidFuzz (many at once) 1,275 · 1.2× slower | **1.2× slower** |
| Partial token set ratio, paragraphs | **9,121** | RapidFuzz (many at once) 8,469 | RapidFuzz (many at once) 8,469 · about the same | **about the same** |
| Partial token ratio, names | **192** | RapidFuzz (many at once) 266 | RapidFuzz (many at once) 266 · 1.3× faster | **1.3× faster** |
| Partial token ratio, sentences | **1,457** | RapidFuzz (many at once) 1,303 | RapidFuzz (many at once) 1,303 · 1.2× slower | **1.2× slower** |
| Partial token ratio, paragraphs | **9,910** | RapidFuzz (many at once) 9,215 | RapidFuzz (many at once) 9,215 · about the same | **about the same** |
| Weighted ratio, names | **168** | RapidFuzz (many at once) 300 | RapidFuzz (many at once) 300 · 1.7× faster | **1.7× faster** |
| Weighted ratio, sentences | **1,661** | RapidFuzz (many at once) 1,632 | RapidFuzz (many at once) 1,632 · about the same | **about the same** |
| Weighted ratio, paragraphs | **9,037** | RapidFuzz (many at once) 8,505 | RapidFuzz (many at once) 8,505 · about the same | **about the same** |
| Quick ratio, names | **40.0** | RapidFuzz (many at once) 54.7 | RapidFuzz (many at once) 54.7 · 1.3× faster | **1.3× faster** |
| Quick ratio, sentences | **237** | RapidFuzz (many at once) 132 | RapidFuzz (many at once) 132 · 1.8× slower | **1.8× slower** |
| Quick ratio, paragraphs | **1,423** | RapidFuzz (many at once) 721 | RapidFuzz (many at once) 721 · 2.0× slower | **2.0× slower** |

**Pairs of names, all packages**

| Package | Written in | Ratio | Partial ratio | Token sort ratio | Token set ratio | Token ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **35.3** | **138** | **131** | **172** | **185** |
| RapidFuzz (many at once) | C++, Python | 53.9 · 1.5× faster | 270 · 1.9× faster | 155 · 1.1× faster | 261 · 1.5× faster | 333 · 1.7× faster |
| RapidFuzz (one at a time) | C++, Python | 165 · 4.6× faster | 371 · 2.6× faster | 263 · 2.0× faster | 362 · 2.0× faster | 437 · 2.3× faster |
| rapid-fuzzy | Rust, native | 139 · 3.9× faster | 370\* · 2.6× faster | 242\* · 1.8× faster | 560\* · 3.2× faster | – |
| string-metrics-wasm | Rust, WebAssembly | 111 · 3.1× faster | 299\* · 2.1× faster | 359 · 2.7× faster | 796\* · 4.6× faster | – |
| rapidfuzz-js | TypeScript | 75.1 · 2.1× faster | 707 · 5.1× faster | 336 · 2.5× faster | 574 · 3.3× faster | 790 · 4.2× faster |

| Package | Written in | Partial token sort ratio | Partial token set ratio | Partial token ratio | Weighted ratio | Quick ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **222** | **178** | **192** | **168** | **40.0** |
| RapidFuzz (many at once) | C++, Python | 350 · 1.5× faster | 259 · 1.4× faster | 266 · 1.3× faster | 300 · 1.7× faster | 54.7 · 1.3× faster |
| RapidFuzz (one at a time) | C++, Python | 458 · 2.0× faster | 357 · 2.0× faster | 366 · 1.9× faster | 413 · 2.4× faster | 166 · 4.1× faster |
| rapidfuzz-js | TypeScript | 915 · 4.1× faster | 798 · 4.4× faster | 829 · 4.3× faster | 776 · 4.6× faster | – |
| rapid-fuzzy | Rust, native | – | – | – | 1,011\* · 6.0× faster | – |

\* Some results were different, so it is not counted as the fastest: rapid-fuzzy in 12 of 30, string-metrics-wasm in 6 of 30.

<!-- /bench:ratios -->

![Graph: the time of each ratio, one row for each ratio and one mark for each package that has it.](../images/ratios.svg)
