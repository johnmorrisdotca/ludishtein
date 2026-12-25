---
title: "Overview"
section: tutorial
order: 1
description: "What the package does, how to install it, a first example, its speed, and where to read next."
---

Ludishtein Match (LDM) is a fuzzy string matching library for JavaScript and TypeScript that finds the closest word in a list, with versions for [C++, Python and Rust](languages.md). If somebody types `comit` and your program knows `commit`, it finds `commit` and tells you how far apart the two are.

The name is a joke: Levenshtein distance in [ludicrous mode](questions.md#why-the-name).

## Key features

- **Search and compare.** Finds the closest words, the best matches by score and near-duplicates in a list, and compares two strings by [Levenshtein, Jaro-Winkler, the RapidFuzz ratios and other measures](choosing-a-measure.md).
- **Fast on long lists.** An index lets a search skip most of the list. See the [benchmarks](comparison.md), which include the tests where other packages are faster.
- **No index for a small list.** `closest` compares the words directly. `matcher` is for a longer list, or one that is searched often.
- **No dependencies.** It runs in Node 22 or later, Bun, Deno and current browsers, and sends no data anywhere. TypeScript types are included. WebAssembly only speeds up long strings: where a page does not allow it, JavaScript gives the same results.
- **The same results in every language.** The C++, Python and Rust versions are tested against the results of the TypeScript version. Only [emoji and rare characters](languages.md#what-counts-as-a-character) can be counted differently.
- **Unicode.** Works with text in any script, counted in [UTF-16 units](notes-and-limits.md#what-counts-as-a-character), and [Japanese](japanese-words.md) has its own guide.

## How the packages compare

![Graph: every JavaScript/TypeScript package against every other, with the percentage of shared tests in which it was faster.](../images/head-to-head-javascript.svg)

[How the packages compare](how-the-packages-compare.md) has all the packages, the overall ranking, and the tables for C++, Rust and Python.

## On an ordinary laptop

You do not need a fast computer, several cores or a graphics card (GPU). These simple jobs were measured on a small desktop computer: a Mac mini with an Apple M2, the chip of the 2022 MacBook Air, and 8 GB of memory. fastest-levenshtein, a widely used package that compares two words at a time, is shown for comparison.

<!-- bench:everyday -->

| Job | ludishtein-match | fastest-levenshtein | ludishtein-match is | Would you notice? |
| --- | ---: | ---: | ---: | ---: |
| Compare two words | **under 0.01 ms** | under 0.01 ms | 1.6× faster | No, both feel instant |
| Find the closest of 20,377 English words | **under 0.01 ms** | 0.502 ms | 682× faster | No, both feel instant |
| Correct 1,000 words with a list of 10,000 | **1.79 ms** | 656 ms | 365× faster | Yes |
| Find near-duplicates in 1,000 names | **0.659 ms** | 31.7 ms | 48× faster | No, both feel instant |
| Find near-duplicates in 10,000 names | **10.9 ms** | 3.12 seconds | 286× faster | Yes |

Measured on one core of an Apple M2, macOS 27.2, Node 26.13.0, 24 December 2026. A wait of less than a tenth of a second counts as instant. The English words are indexed once, in 1.83 ms. An index of 10,000 words takes 0.785 MB of memory, and the search adds 10.8 kB to a web page (gzipped).

<!-- /bench:everyday -->

![Graph: how long whole jobs take on a Mac mini with an Apple M2, with a dot for each package and a line at 0.1 seconds.](../images/wait.svg)

For a short list, any package is fast enough, so choose by [what it can do](comparison.md#features). Speed matters with long lists, many words at once, or a search for near-duplicates.

## Installation

```sh
npm install @johnmorrisdotca/ludishtein-match
```

[Installation](installation.md) has the commands for the other languages, and for a page without a build step.

## Usage

```ts
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["add", "commit", "push", "pull"]);

console.log(didYouMean("comit", 2));
// { word: 'commit', index: 1, distance: 1 }
console.log(didYouMean("xyzzy", 2));
// undefined
```

The `2` is the limit: the largest number of edits (characters added, removed or replaced) allowed. When no word is that close, the result is `undefined`, and your page can show no suggestion.

By default, case, accents and swapped letters all count as edits. [Options](forgiving-matching.md) make it ignore them.

## Benchmarks

The task is to find the closest word in a list of about 20,000 English words, within 2 edits. This is how many times faster it was than each of the other packages, measured on one computer:

<!-- bench:headline -->

The closest of 20,377 English words to a misspelled one, within 2 edits. The time is for one lookup.

| Package | Written in | Time | ludishtein-match is |
| --- | --- | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | 0.514 µs |  |
| RapidFuzz (all cores) | C++, Python | 3.24 µs | **6.3× faster** |
| symspell-ts | TypeScript | 20.0 µs | **39× faster** |
| node-symspell | JavaScript | 22.6 µs | **43× faster** |
| RapidFuzz (many at once) | C++, Python | 42.7 µs | **83× faster** |
| mnemonist (Pass-Join) | JavaScript | 48.5 µs | **94× faster** |
| mnemonist (SymSpell) | JavaScript | 68.5 µs | **133× faster** |
| spellchecker-wasm | Rust, WebAssembly | 108 µs | **210× faster** |
| RapidFuzz (one at a time) | C++, Python | 178 µs | **347× faster** |
| fastest-levenshtein | TypeScript | 310 µs | **603× faster** |
| levenjs | JavaScript | 357 µs | **695× faster** |
| liblevenshtein | CoffeeScript | 380 µs | **739× faster** |
| mnemonist (BK-tree) | JavaScript | 459 µs | **893× faster** |
| rapidfuzz-js | TypeScript | 473 µs | **920× faster** |
| distance-wasm | Rust, WebAssembly | 533 µs | **1,038× faster** |
| js-levenshtein | JavaScript | 564 µs | **1,097× faster** |
| leven | JavaScript | 567 µs | **1,104× faster** |
| didyoumean2 | TypeScript | 632 µs | **1,231× faster** |
| ukkonen | JavaScript | 683 µs | **1,328× faster** |
| talisman | JavaScript | 765 µs | **1,488× faster** |
| string-metrics-wasm | Rust, WebAssembly | 1,139 µs | **2,217× faster** |
| rapid-fuzzy | Rust, native | 1,359 µs | **2,644× faster** |

On 23,101 Japanese words in kana, ludishtein-match is again the fastest, 4.8× faster than RapidFuzz (all cores).

Words: English words: SCOWL (its own licence), from `@johnmorrisdotca/kotoba` 1.15.1; Japanese words in kana: JMdict (CC BY-SA 4.0), from `@johnmorrisdotca/jisho` 2.13.0.

<!-- /bench:headline -->

Most of the other packages compare the query with every word, so the difference grows with the length of the list. The [Benchmarks](comparison.md) page has the other tasks, and the [tests where another package is faster](comparison.md#where-other-packages-are-faster).

## Documentation

| Task | Function | Guide |
|---|---|---|
| Show "Did you mean?" in a search box, a form or a command line | `matcher`, `closest` | [Getting started](getting-started.md) |
| Find the best match among titles, products or addresses | `ranker` | [Scores and ranking](scores-and-ranking.md) |
| Find entries of a list that are probably the same | `nearDuplicates` | [Finding duplicates](finding-duplicates.md) |
| Measure how different two strings are | `distance`, `similarity`, `jaroWinkler`, `ratio` and more | [Choosing a measure](choosing-a-measure.md) |
| Show what changed between two strings | `editBlocks`, `editOperations` | [Showing differences](showing-differences.md) |
| Add only a distance or a closest word to a web page, in under 2 kB | the `/small` import | [The small import](api.md#the-small-import) |
| Use an alignment, n-grams or another special measure | the `/extra` import | [Extra measures](extra-measures.md) |

- **Examples to copy:** [a web page](in-a-web-page.md) with plain HTML, React, Vue, Svelte or Angular, and [a command line](command-line-suggestions.md).
- **Replacing another package:** [the calls side by side](coming-from-another-package.md).
- **How it works:** [the method, with pictures](how-it-works.md), [complexity and memory use](time-and-memory.md), and [the papers](references.md).
- **Learning the subject:** [Learn 1: Edit distance](learn-edit-distance.md) starts from the beginning and needs only school math.

## More text processing packages

Each one does a different job.

- [Kirimoji](https://johnmorrisdotca.github.io/kirimoji/): splits Japanese text into words, with their readings, dictionary forms and furigana.
