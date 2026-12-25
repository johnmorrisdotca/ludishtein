---
title: "Choosing a limit"
section: how-to
order: 4
description: "How many edits to allow for a word of each length, how to word the suggestion, and when to show none."
---

The limit is the largest number of edits allowed between the query and a suggestion. If it is too low, real typos get no suggestion. If it is too high, people see unrelated words.

## Start with this table

| Letters in the query | Limit | Why |
|---|---|---|
| 1 or 2 | 0 | Almost every short word is an edit or two from every other. |
| 3 to 5 | 1 | One typo is likely. Two edits usually lead to an unrelated word. |
| 6 or more | 2 | With two typos, the word is still easy to recognize. |

```ts
import { matcher } from "@johnmorrisdotca/ludishtein";

const limitFor = (typed: string) => (typed.length < 3 ? 0 : typed.length < 6 ? 1 : 2);
const didYouMean = matcher(["cp", "ls", "mkdir", "touch"], { swaps: true });

for (const typed of ["mv", "mkdr", "tuoch"]) console.log(typed, didYouMean(typed, limitFor(typed))?.word);
// mv undefined
// mkdr mkdir
// tuoch touch
```

With a limit of 2, `mv` would get "Did you mean `cp`?", which helps nobody. This is why short words need a low limit:

![Figure: the share of git commands that have another command within the limit, by length of the command. For one or two letters, every command has one within 2 edits. For six letters or more, few do.](../images/learn/limit-strangers.svg)

Elasticsearch uses [the same limits](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/common-options#fuzziness) when its fuzziness is `AUTO`. It counts a swap as one edit, so add `swaps: true` to do the same. For long entries, such as full names or titles, 3 can be right. Try `swaps: true` before you raise the limit: it covers a common typo, two letters in the wrong order, and changes less than a higher limit.

## What each limit finds

How often the intended word comes first, by limit, with and without `swaps`:

<!-- bench:found -->

How often the intended word ranks first: with a swap as two edits · with `swaps`, as one.

| List | Typos | Limit 1 | Limit 2 | Limit 3 |
| --- | ---: | ---: | ---: | ---: |
| English words (20,377) | 1 | 52% · 58% | 52% · 58% | 52% · 58% |
| English words (20,377) | 2 | 15% · 17% | 33% · 36% | 33% · 36% |
| English words (20,377) | 3 | 8% · 8% | 16% · 18% | 21% · 23% |
| Japanese words in kana (23,101) | 1 | 64% · 67% | 65% · 67% | 65% · 67% |
| Japanese words in kana (23,101) | 2 | 14% · 15% | 48% · 50% | 49% · 50% |
| Japanese words in kana (23,101) | 3 | 12% · 13% | 24% · 26% | 39% · 42% |

2,000 misspelled words for each line, the same for every limit. When another word is just as close, the intended word may not rank first.

Words: English words: SCOWL (its own licence), from `@johnmorrisdotca/kotoba` 1.15.1; Japanese words in kana: JMdict (CC BY-SA 4.0), from `@johnmorrisdotca/jisho` 2.13.0.

<!-- /bench:found -->

![Graph: how often the intended word comes first, by the number of typos and the limit, with swaps on and with swaps off.](../images/found.svg)

## Japanese

The same table works, by the number of characters. Japanese words are shorter, so they mostly get a limit of 1 where English ones get 2. [Japanese words](japanese-words.md#the-limit) has examples, and what to do with words of two characters.

## When to show no suggestion

- **The word is in the list.** Its `distance` is 0. With `normalize`, that includes words that differ only in what you chose to ignore.
- **No word is close enough.** The result is `undefined`. Show the whole list, or a search, instead.
- **The field is empty.** An empty string is only a few edits from a short word. The limit of 0 in the table covers this.

## How to word it

- Show both words: *No command "comit". Did you mean "commit"?*
- Make the suggestion a button or a link. Do not act on it automatically, above all when the action deletes or pays for something.
- Offer three at most.

When two words are equally close, the first in the list is returned, so put the most common words first, or give a count for each word with the `counts` option. To get every word that is as close as the closest one:

```ts
import { matcher } from "@johnmorrisdotca/ludishtein";

const didYouMean = matcher(["cat", "cot", "cut", "dog"]);
const best = didYouMean("cit", 1);

if (best) console.log(didYouMean.search("cit", Number.POSITIVE_INFINITY, best.distance).map(({ word }) => word));
// [ 'cat', 'cot', 'cut' ]
```

## A score instead of a limit

`similarity` returns a score from 0 to 1 that takes the length into account. For phrases, or a short text inside a longer one, use a [ratio](scores-and-ranking.md) instead of a limit.

```ts
import { similarity } from "@johnmorrisdotca/ludishtein";

console.log(similarity("commt", "commit").toFixed(2));
// 0.83
```
