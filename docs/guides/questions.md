---
title: "FAQ"
section: explanation
order: 26
description: "Short answers: why another package, how JavaScript can be faster than C++, how it differs from RapidFuzz and Fuse.js, the name, accuracy, package size, tests and citing."
---

## Why another package?

Most JavaScript packages for this are fast at comparing two strings, but they compare the query with every word of the list. Skipping most of the list saves more time. The methods for that were published years ago, and [Mnemonist](https://github.com/Yomguithereal/mnemonist) has several as building blocks. This package puts them behind one function.

## How can a JavaScript package be faster than Rust or C++?

By doing less. A package that compares the query with every word has to do all of those comparisons, however fast each one is. `matcher` skips nearly all of them. [How it works](how-it-works.md#the-search) explains how.

That only helps with a list. When no comparison can be skipped, as with two long strings, compiled code can be faster, and the [benchmarks](comparison.md#two-long-strings) show where. The same method also works in Rust and C++, and the [versions](languages.md) for those languages use it.

## Is this RapidFuzz, rapidfuzz-js or rapid-fuzzy?

No. The names are similar, but these are four projects by different people.

| Package | What it is |
|---|---|
| [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz) | The best-known one, for Python, with C++ inside. It has many measures, and scores for phrases. |
| [rapidfuzz-js](https://github.com/sarunast/rapidfuzz-js) | The same measures and scores in JavaScript, by another author. |
| [rapid-fuzzy](https://github.com/derodero24/rapid-fuzzy) | A search like the one in `fzf`, for JavaScript: it finds entries that contain the typed letters in order, and can also allow typos. It is written in Rust, and has several of the measures. |
| ludishtein | An index that finds the closest word by edit distance, and the same measures and scores. Nothing is compiled when you install it. For long strings, large tables and `ranker` it uses small WebAssembly modules that are part of the package, and it also works where WebAssembly is not allowed. |

If `mon` should find `Montréal`, or `gco` should find `git checkout`, use rapid-fuzzy. If `Montrael` should find `Montréal`, use this package.

## Fuse.js or this package?

They do different things. [Fuse.js](https://github.com/krisk/Fuse) searches records: it finds a query anywhere in the text of one or more fields, and ranks the records by relevance. This package compares whole words, and returns the closest one and its edit distance.

Use Fuse.js for a search box over articles, products or notes. Use this package for "Did you mean?", for checking one value against a long list, and for near-duplicates. To rank records by the similarity of whole fields, see [`recordRanker`](extra-measures.md#records).

## Why the name?

It is "ludicrous" and "Levenshtein" in one word. In the film *Spaceballs* (1987), light speed is too slow, so the ship goes to ludicrous speed. This is that mode for Levenshtein distance, the usual way to count typos, which Vladimir Levenshtein described in 1965.

It is also Levenshtein, misspelled. If you misspelled his name on the way here, you have already met the problem this package solves.

## Is it Levenshtein or Damerau-Levenshtein?

`matcher` uses Levenshtein distance. With `swaps: true`, a swap of two adjacent characters also counts as one edit. `damerauDistance` is the full Damerau-Levenshtein distance. [Choosing a measure](choosing-a-measure.md) shows the difference.

## Is it exact or approximate?

Exact. It returns the same result as comparing the query with every word.

## Does it work in Japanese?

Yes, and in any script. [Japanese words](japanese-words.md) covers limits, hiragana and katakana, long vowels, readings and romaji.

## Does it come with a dictionary?

No. It searches the list you give it.

## Is it a spelling checker?

Not by itself. It finds the closest words, and with the `counts` option it puts the commoner of equally close words first, but the counts must come from you, and it does not know which word fits the sentence.

## Can it search while somebody types?

It compares whole words. To match the start of a word (`mon` for `Montréal`), use `startsWith` first, and this package when that finds nothing.

## How large is the package?

The npm download is about 200 kB and has no dependencies. In a web page, a bundler includes only the functions you import. [Bundle size](comparison.md#bundle-size) lists the minified and gzipped size beside the other packages.

## Does it send data anywhere?

No. It makes no network requests and writes no files. Your words stay in your program.

## How do you know the results are right?

The tests compare every function with a simple reference implementation that shares no code with it. The distances are tested on every pair of short words that can be made from three letters, and on many random strings in several scripts. The examples on these pages that can run are also run before each release.

## Do I need a fast computer or a GPU?

No. No version uses a graphics card, and each uses one processor core unless you ask for more: [many at once](api.md#many-at-once-on-every-core) in TypeScript, the `threads` feature in Rust, and a number of threads in Python and C++. The [Overview](overview.md#on-an-ordinary-laptop) shows what to expect on an ordinary laptop.

## Is it really the fastest?

<!-- bench:score -->

On an Apple M5 Max (macOS 27.0), ludishtein was fastest in 418 of 429 timed tests against the other npm packages, and in 302 of 429 when RapidFuzz's C++ on all 18 cores is included.

<!-- /bench:score -->

So it is not the fastest at everything. [Benchmarks](comparison.md#where-other-packages-are-faster) shows where other packages are faster, and how to run the benchmarks yourself.

## How do I cite it?

Use "Cite this repository" on [GitHub](https://github.com/johnmorrisdotca/ludishtein). For the methods, cite [the papers](references.md).

## How can I help?

Report a wrong result, a page that is hard to follow, or a package that is missing from the benchmarks. [Contributing](https://github.com/johnmorrisdotca/ludishtein/blob/main/CONTRIBUTING.md) explains how.
