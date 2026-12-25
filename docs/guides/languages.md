---
title: "Languages: JavaScript, C++, Python, Rust and Perl"
section: how-to
order: 15
description: "The JavaScript, C++, Python, Rust and Perl versions: how to install each, the same program in each, what each one has, and what it counts as a character."
---

There are five versions, and they return the same results for the same characters. Only [what counts as a character](#what-counts-as-a-character) differs, for emoji, rare characters and UTF-8 in C++. The JavaScript version is the reference: the C++ and Rust code is tested against its results, and the Python and Perl versions are built on the C++ code.

| Language | Published on | Install |
|---|---|---|
| JavaScript, TypeScript | [npm](https://www.npmjs.com/package/@johnmorrisdotca/ludishtein) | `npm install @johnmorrisdotca/ludishtein` |
| Python 3.10 or later | [PyPI](https://pypi.org/project/ludishtein/) | `pip install ludishtein` |
| Rust 1.77 or later | [crates.io](https://crates.io/crates/ludishtein) | `cargo add ludishtein` |
| C++20 | [GitHub](https://github.com/johnmorrisdotca/ludishtein/tree/main/native) | header files only: [add them with CMake](installation.md#c) |
| Perl 5.16 or later | [GitHub](https://github.com/johnmorrisdotca/ludishtein/tree/main/perl), not on CPAN yet | [from a copy of the repository](installation.md#perl) |

## The same program in each

A list of three commands, a query with one typo, and a limit of 2 edits.

### JavaScript and TypeScript

```ts
import { matcher } from "@johnmorrisdotca/ludishtein";

const didYouMean = matcher(["add", "commit", "push"]);

console.log(didYouMean("comit", 2));
// { word: 'commit', index: 1, distance: 1 }
```

### Python

```text
from ludishtein import Matcher

did_you_mean = Matcher(["add", "commit", "push"])
print(did_you_mean.closest("comit", 2))
# Match(word='commit', index=1, distance=1)
```

### C++

```text
#include <iostream>
#include <string_view>
#include <vector>
#include "ludishtein.hpp"

int main() {
    const std::vector<std::string_view> words{"add", "commit", "push"};
    const ludishtein::Matcher did_you_mean(words);
    if (const auto found = did_you_mean.closest("comit", 2)) std::cout << found->word << ' ' << found->distance << '\n';
    // commit 1
}
```

### Rust

```text
use ludishtein::Matcher;

fn main() {
    let words = ["add", "commit", "push"];
    let did_you_mean = Matcher::new(&words);
    if let Some(found) = did_you_mean.closest("comit", 2) {
        println!("{} {}", words[found.index], found.distance);
        // commit 1
    }
}
```

### Perl

```text
use Text::Ludishtein;

my $did_you_mean = Text::Ludishtein::Matcher->new([qw(add commit push)]);
my $found = $did_you_mean->closest('comit', 2);
print "$found->{word} $found->{distance}\n";
# commit 1
```

The Perl version is not on CPAN yet: [install it from a copy of the repository](installation.md#perl).

## What each version has

| | JavaScript | C++ | Python | Rust |
|---|---|---|---|---|
| Index a list, find the closest word | `matcher` | `Matcher::closest` | `Matcher.closest` | `Matcher::closest` |
| Index a list, find the best score | `ranker` | `Ranker::best` | `Ranker.best` | `Ranker::best` |
| Rank records by several fields, each with a weight | `recordRanker` in `/extra` | no | no | no |
| The index for 3, 4 and 5 edits is built | after 32 lookups that need it | after 10 | after 10 | after 32 |
| Build that index at the start | `prepareFor` | `prepare_for` | `prepare_for` | `prepare_for` |
| The index for 3 edits, when a swap counts as one edit | from 4,000 words | from 16,000 words | from 16,000 words | from 16,000 words |
| Several results for one query | `search` | `search` | `search` | `search` |
| Add words to a list that is already indexed | `ranker` only: `add`, `clear` | no | no | no |
| Many queries in one call | no | `closest_many`, `best_many` | `closest_many`, `best_many` | no |
| A single lookup, without an index | `closest` | `closest` | `closest` | `closest` |
| Near-duplicates in a list | `nearDuplicates` | `near_duplicates` | `near_duplicates` | `near_duplicates` |
| The distance between two strings | `distance` | `distance` | `distance` | `distance` |
| A swap as one edit | `swaps`, `osaDistance` | `swaps`, `osa_distance` | `swaps`, `osa_distance` | `swaps`, `osa_distance` |
| The other distances, `similarity`, Jaro-Winkler and the ratios | yes | yes | yes | yes |
| Edit operations and blocks | yes | yes | yes | yes |
| Every score between two lists | no | `score_table`, `score_pairs` | `score_table`, `score_pairs` | no |
| Change every string before it is compared | `normalize` | `normalize` | `normalize` | `normalize` |
| Ignore case and accents | `fold` | no | `fold` | no |
| Ignore the order of words | `sortWords` | `sort_words` | `sort_words` | `sort_words` |
| Several cores | no | yes | yes | no |
| Lists of numbers instead of strings | no | yes, when comparing two | no | no |
| The measures of [`/extra`](extra-measures.md) | yes | no | no | no |

In every version, `matcher` or `Matcher` has the index for 1 and 2 edits from the start. When a swap counts as one edit, there is no index for 4 or 5. [Complexity and memory use](time-and-memory.md) shows what the index costs and what it saves.

The C++, Python and Rust versions have no `add` and `clear`: when the list changes, create a new `Ranker`. They also have none of the [extra measures](extra-measures.md), such as alignment and n-grams. Ranking records by several fields is only in the JavaScript/TypeScript version. C++ and Rust have no `fold` either: pass a function of your own as `normalize`.

The names are the same in each language, in its usual style: `tokenSetRatio` is `token_set_ratio` in C++, Python and Rust. In JavaScript, `matcher` and `ranker` return a function that you call with the query. In the other languages, you call `closest` or `best` on the `Matcher` or `Ranker`.

The Perl version has less than the others in this table: `Matcher` (`closest`, `search`), `closest`, `near_duplicates`, the distances, `similarity`, Jaro-Winkler, the ratios, `sort_words` and `edit_operations`, with `swaps`, `normalize` and `prepare_for`. It has no `Ranker`, score tables, edit blocks, many queries in one call, several cores or `fold`.

## What counts as a character

| Version | One character is |
|---|---|
| JavaScript, Rust | a UTF-16 unit. An emoji is two or more |
| Python, Perl | a code point, as `len` and `length` count. Most emoji are one |
| C++ | one element of the string: a byte in `std::string`, a UTF-16 unit in `std::u16string`, a code point in `std::u32string` |

So JavaScript, Python, Perl and Rust return the same distances for all text without emoji or very rare characters. In C++, use `std::u16string` or `std::u32string` for text with accents or Japanese. In a `std::string` with UTF-8, `é` counts as two.

## Which one to use

- **A web page, Node, Bun or Deno:** the JavaScript package. Nothing is compiled when you install it.
- **Python:** this package if finding the closest word in a long list is the slow part of your program, because its `Matcher` skips most of the list. [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz) has been in use for years, returns the same ratios, and also compares lists and arrays. Time both on your own list.
- **C++:** the header files. Any string type works.
- **Perl:** `Text::Ludishtein`. It needs a C++20 compiler to install. Decode text that you read as bytes first.
- **Rust:** the crate. It has no unsafe code. Without its default feature `std` it does not need the standard library, only `alloc`. It then builds the index for 3, 4 and 5 edits only with `prepare_for`.

## Benchmarks

Each version compared with packages in its own language:

<!-- bench:languages -->

**C++, called from Python: The closest word**

Microseconds for each lookup. Lower is better.

| Package | Version | 20,377 English words, within 2 edits, 1 core | 46,059 Japanese words, within 2 edits, 1 core | 527,291 words from SCOWL, within 2 edits, 1 core | 1,000 made-up words, within 2 edits, 1 core | 10,000 made-up words, within 2 edits, 1 core |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **0.249** | **0.427** | **0.491** | **0.260** | **0.320** |
| RapidFuzz (many at once) | 4.0.1 | 44.4 · 177× faster | 100 · 234× faster | 1,425 · 2,902× faster | 2.36 · 9.0× faster | 24.5 · 76× faster |

| Package | Version | 100,000 made-up words, within 2 edits, 1 core | 10,000 order numbers, within 2 edits, 1 core |
| --- | --- | ---: | ---: |
| **ludishtein** | 1.0.0 | **0.479** | **0.628** |
| RapidFuzz (many at once) | 4.0.1 | 263 · 548× faster | 67.2 · 106× faster |

| Package | Version | 20,377 English words, within 2 edits, all cores | 46,059 Japanese words, within 2 edits, all cores | 527,291 words from SCOWL, within 2 edits, all cores | 1,000 made-up words, within 2 edits, all cores | 10,000 made-up words, within 2 edits, all cores |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **0.094** | **0.110** | **0.097** | **0.098** | **0.102** |
| RapidFuzz (all cores) | 4.0.1 | 3.27 · 34× faster | 7.23 · 65× faster | 101 · 1,044× faster | 0.190 · 1.9× faster | 1.71 · 16× faster |

| Package | Version | 100,000 made-up words, within 2 edits, all cores | 10,000 order numbers, within 2 edits, all cores |
| --- | --- | ---: | ---: |
| **ludishtein** | 1.0.0 | **0.087** | **0.120** |
| RapidFuzz (all cores) | 4.0.1 | 18.8 · 215× faster | 4.76 · 39× faster |

**C++, called from Python: Two strings**

Nanoseconds for each pair. Lower is better.

| Package | Version | 5 characters, unrelated strings | 10 characters, unrelated strings | 10 characters, a few typos | 31 characters, unrelated strings | 31 characters, a few typos |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **17.4** | **29.4** | **9.05** | **73.8** | **10.4** |
| RapidFuzz (many at once) | 4.0.1 | 55.5 · 3.1× faster | 71.5 · 2.4× faster | 30.7 · 3.3× faster | 133 · 1.7× faster | 33.9 · 3.2× faster |

| Package | Version | 64 characters, unrelated strings | 64 characters, a few typos | 100 characters, unrelated strings | 100 characters, a few typos | 256 characters, unrelated strings |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **143** | **104** | **394** | **109** | **1,146** |
| RapidFuzz (many at once) | 4.0.1 | 225 · 1.5× faster | 163 · 1.5× faster | 627 · 1.5× faster | 443 · 4.0× faster | 2,194 · 1.9× faster |

| Package | Version | 256 characters, a few typos | 1,000 characters, unrelated strings | 1,000 characters, a few typos | 4,000 characters, unrelated strings | 4,000 characters, a few typos |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **343** | **12,712** | **3,025** | **149,660** | **29,272** |
| RapidFuzz (many at once) | 4.0.1 | 1,475 · 4.3× faster | 24,564 · 1.9× faster | 6,523 · 2.1× faster | 368,620 · 2.4× faster | 37,421 · 1.2× faster |

**C++, called from Python: Batch distances, StringZilla too**

Nanoseconds for each distance. Lower is better.

| Package | Version | 5 characters, 1 core | 10 characters, 1 core | 20 characters, 1 core | 31 characters, 1 core | 64 characters, 1 core |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **1.09** | **2.23** | **6.53** | **9.77** | **34.6** |
| RapidFuzz (many at once) | 4.0.1 | 1.68 · 1.5× faster | 3.54 · 1.5× faster | 14.5 · 2.2× faster | 26.5 · 2.7× faster | 124 · 3.5× faster |
| StringZilla | 5.3.2 | 11.0 · 10× faster | 18.8 · 8.4× faster | 34.3 · 5.2× faster | 49.8 · 5.1× faster | 96.9 · 2.8× faster |

| Package | Version | 100 characters, 1 core | 256 characters, 1 core | 1,000 characters, 1 core |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **135** | **593** | **8,975** |
| StringZilla | 5.3.2 | 352 · 2.6× faster | 1,031 · 1.7× faster | 14,004 · 1.5× faster |
| RapidFuzz (many at once) | 4.0.1 | 393 · 2.9× faster | 1,050 · 1.7× faster | 14,554 · 1.6× faster |

| Package | Version | 5 characters, all cores | 10 characters, all cores | 20 characters, all cores | 31 characters, all cores | 64 characters, all cores |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **1.13** | **1.19** | **1.82** | **2.09** | **4.32** |
| StringZilla | 5.3.2 | 1.50 · 1.3× faster | 2.52 · 2.1× faster | 3.93 · 2.1× faster | 6.68 · 3.2× faster | 9.53 · 2.2× faster |
| RapidFuzz (all cores) | 4.0.1 | 4.12 · 3.6× faster | 4.47 · 3.7× faster | 7.67 · 4.2× faster | 11.4 · 5.4× faster | 27.1 · 6.2× faster |

| Package | Version | 100 characters, all cores | 256 characters, all cores | 1,000 characters, all cores |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **14.1** | **57.1** | **809** |
| StringZilla | 5.3.2 | 25.3 · 1.7× faster | 82.0 · 1.4× faster | 1,067 · 1.3× faster |
| RapidFuzz (all cores) | 4.0.1 | 42.7 · 3.0× faster | 77.8 · 1.3× faster | 1,115 · 1.3× faster |

**Rust: The closest word**

Microseconds for each lookup. Lower is better.

| Package | Version | 1,000 made-up words, within 2 edits | 10,000 made-up words, within 2 edits | 100,000 made-up words, within 2 edits | 20,377 English words, within 2 edits | 46,056 Japanese words, within 2 edits |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **0.215** | **0.287** | **0.531** | **0.187** | **0.348** |
| **ludishtein closest** | 1.0.0 | **2.26** | **26.9** | **320** | **26.8** | **94.1** |
| rapidfuzz | 0.5.0 | 5.64 · 26× faster | 64.3 · 224× faster | 629 · 1,184× faster | 61.2 · 326× faster | 140 · 401× faster |
| distance-wasm | 0.0.8 | 5.01 · 23× faster | 68.7 · 239× faster | 818 · 1,541× faster | 150 · 802× faster | – |
| levenshtein_automata | 0.2.1 | 21.8 · 101× faster | 58.4 · 203× faster | 120 · 225× faster | 92.5 · 493× faster | 1,108 · 3,186× faster |
| editdistancek | 1.0.2 | 11.0 · 51× faster | 113 · 394× faster | 1,270 · 2,392× faster | 284 · 1,516× faster | – |
| levenshtein | 1.0.5 | 16.3 · 75× faster | 180 · 626× faster | 2,019 · 3,804× faster | 378 · 2,016× faster | 517 · 1,487× faster |
| strsim | 0.11.1 | 16.8 · 78× faster | 188 · 655× faster | 2,085 · 3,927× faster | 337 · 1,800× faster | 566 · 1,628× faster |
| edit-distance | 2.2.2 | 18.0 · 83× faster | 207 · 722× faster | 2,169 · 4,087× faster | 373 · 1,990× faster | 560 · 1,610× faster |
| triple_accel | 0.4.0 | 20.9 · 97× faster | 224 · 782× faster | 2,402 · 4,525× faster | 564 · 3,011× faster | – |
| fst | 0.4.7 | 284 · 1,325× faster | 284 · 991× faster | 409 · 770× faster | 155 · 827× faster | 733\* · 2,109× faster |
| bk-tree | 0.5.0 | 32.6 · 151× faster | 274 · 954× faster | 2,898 · 5,459× faster | 577 · 3,081× faster | – |
| distance | 0.4.0 | 46.7 · 217× faster | 518 · 1,806× faster | 6,004 · 11,312× faster | 1,180 · 6,295× faster | 1,485 · 4,271× faster |

\* Some results were different, so it is not counted as the fastest: fst in 1 of 5.

triple_accel: measured with the plain code, because the SIMD code is only for x86.

**Rust: Two strings**

Nanoseconds for each pair. Lower is better.

| Package | Version | 4 characters, unrelated strings | 8 characters, unrelated strings | 16 characters, unrelated strings | 31 characters, unrelated strings | 64 characters, unrelated strings |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **6.10** | **12.1** | **27.1** | **69.5** | **107** |
| verbora-distance | 0.2.0 | 7.70 · 1.2× faster | 35.7 · 2.9× faster | 58.3 · 2.1× faster | 99.5 · 1.4× faster | 188 · 1.7× faster |
| distance-wasm | 0.0.8 | 8.70 · 1.4× faster | 16.7 · 1.3× faster | 37.5 · 1.3× faster | 82.9 · 1.1× faster | 676 · 6.2× faster |
| rust-edlib | 0.13.1 | 28.5 · 4.6× faster | 37.6 · 3.1× faster | 60.5 · 2.2× faster | 87.2 · 1.2× faster | 144 · 1.3× faster |
| ferrisfuzz-core | 0.1.1 | 26.2 · 4.2× faster | 38.4 · 3.1× faster | 61.4 · 2.2× faster | 102 · 1.4× faster | 192 · 1.7× faster |
| rapidfuzz, with a hint | 0.5.0 | 24.8 · 4.0× faster | 64.7 · 5.3× faster | 62.4 · 2.3× faster | 106 · 1.5× faster | 200 · 1.8× faster |
| rapidfuzz | 0.5.0 | 24.8 · 4.0× faster | 65.1 · 5.3× faster | 62.4 · 2.3× faster | 106 · 1.5× faster | 200 · 1.8× faster |
| strsim | 0.11.1 | 17.3 · 2.8× faster | 42.3 · 3.4× faster | 149 · 5.5× faster | 520 · 7.4× faster | 2,408 · 22× faster |
| fuzzt | 0.3.1 | 19.9 · 3.2× faster | 43.9 · 3.6× faster | 157 · 5.8× faster | 548 · 7.8× faster | 2,535 · 23× faster |
| levenshtein | 1.0.5 | 19.4 · 3.1× faster | 46.2 · 3.8× faster | 157 · 5.7× faster | 643 · 9.2× faster | 3,223 · 30× faster |
| edit-distance | 2.2.2 | 21.2 · 3.4× faster | 52.1 · 4.3× faster | 177 · 6.5× faster | 770 · 11× faster | 3,953 · 36× faster |
| stringmetrics | 2.2.2 | 19.6 · 3.2× faster | 51.7 · 4.2× faster | 210 · 7.7× faster | 846 · 12× faster | 4,023 · 37× faster |
| textdistance | 1.1.2 | 23.6 · 3.8× faster | 67.7 · 5.5× faster | 294 · 10× faster | 687 · 9.8× faster | 3,207 · 29× faster |
| fuzzy-score | 0.3.0 | 41.9 · 6.8× faster | 112 · 9.2× faster | 286 · 10× faster | 744 · 10× faster | 3,064 · 28× faster |
| natural | 0.5.0 | 54.0 · 8.8× faster | 143 · 11× faster | 334 · 12× faster | 966 · 13× faster | 4,463 · 41× faster |
| editdistancek | 1.0.2 | 46.6 · 7.6× faster | 118 · 9.7× faster | 381 · 14× faster | 1,238 · 17× faster | 4,813 · 44× faster |
| triple_accel | 0.4.0 | 56.2 · 9.2× faster | 121 · 9.9× faster | 352 · 12× faster | 1,297 · 18× faster | 9,677 · 90× faster |
| distance | 0.4.0 | 69.2 · 11× faster | 142 · 11× faster | 467 · 17× faster | 1,808 · 26× faster | 5,437 · 50× faster |
| nltk-metrics | 0.4.0 | 192 · 31× faster | 544 · 44× faster | 2,178 · 80× faster | 7,311 · 105× faster | 24,383 · 227× faster |

| Package | Version | 256 characters, unrelated strings | 1,024 characters, unrelated strings | 4 characters, a few typos | 8 characters, a few typos | 16 characters, a few typos |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **1,483** | **15,011** | **6.60** | **4.70** | **12.4** |
| rust-edlib | 0.13.1 | 2,902 · 1.9× faster | 16,393 · about the same | 7.60 · 1.1× faster | 9.70 · 2.0× faster | 13.9 · 1.1× faster |
| verbora-distance | 0.2.0 | 1,609 · about the same | 37,179 · 2.4× faster | 10.7 · 1.6× faster | 11.0 · 2.3× faster | 13.9 · 1.1× faster |
| rapidfuzz | 0.5.0 | 2,318 · 1.5× faster | 28,872 · 1.9× faster | 18.2 · 2.7× faster | 19.4 · 4.1× faster | 21.2 · 1.7× faster |
| rapidfuzz, with a hint | 0.5.0 | 4,138 · 2.7× faster | 41,386 · 2.7× faster | 18.6 · 2.8× faster | 19.9 · 4.2× faster | 21.5 · 1.7× faster |
| ferrisfuzz-core | 0.1.1 | 2,557 · 1.7× faster | 24,896 · 1.6× faster | 33.1 · 5.0× faster | 38.8 · 8.2× faster | 61.5 · 4.9× faster |
| distance-wasm | 0.0.8 | 9,980 · 6.7× faster | 154,550 · 10× faster | 12.5 · 1.8× faster | 18.0 · 3.8× faster | 39.1 · 3.1× faster |
| stringmetrics | 2.2.2 | 70,093 · 47× faster | 1,146,631 · 76× faster | 15.2 · 2.3× faster | 17.4 · 3.7× faster | 21.7 · 1.7× faster |
| editdistancek | 1.0.2 | 65,922 · 44× faster | 1,019,400 · 67× faster | 35.4 · 5.3× faster | 38.1 · 8.1× faster | 48.2 · 3.8× faster |
| strsim | 0.11.1 | 41,483 · 27× faster | 684,820 · 45× faster | 24.6 · 3.7× faster | 52.5 · 11× faster | 156 · 12× faster |
| fuzzt | 0.3.1 | 41,390 · 27× faster | 684,430 · 45× faster | 26.4 · 4.0× faster | 55.5 · 11× faster | 165 · 13× faster |
| levenshtein | 1.0.5 | 55,759 · 37× faster | 909,050 · 60× faster | 20.9 · 3.1× faster | 49.2 · 10× faster | 152 · 12× faster |
| edit-distance | 2.2.2 | 69,660 · 46× faster | 1,139,900 · 75× faster | 26.8 · 4.0× faster | 57.7 · 12× faster | 183 · 14× faster |
| textdistance | 1.1.2 | 55,977 · 37× faster | 910,260 · 60× faster | 28.2 · 4.2× faster | 72.0 · 15× faster | 294 · 23× faster |
| fuzzy-score | 0.3.0 | 45,199 · 30× faster | 698,830 · 46× faster | 54.8 · 8.3× faster | 123 · 26× faster | 292 · 23× faster |
| natural | 0.5.0 | 75,579 · 50× faster | 1,231,800 · 82× faster | 67.8 · 10× faster | 155 · 33× faster | 336 · 27× faster |
| distance | 0.4.0 | 81,481 · 54× faster | 1,452,100 · 96× faster | 73.3 · 11× faster | 152 · 32× faster | 476 · 38× faster |
| triple_accel | 0.4.0 | 196,280 · 132× faster | 3,395,400 · 226× faster | 60.2 · 9.1× faster | 124 · 26× faster | 385 · 31× faster |
| nltk-metrics | 0.4.0 | 273,700 · 184× faster | 4,176,100 · 278× faster | 229 · 34× faster | 553 · 117× faster | 1,836 · 148× faster |

| Package | Version | 31 characters, a few typos | 64 characters, a few typos | 256 characters, a few typos | 1,024 characters, a few typos |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | 1.0.0 | **14.4** | **93.2** | **541** | **4,753** |
| rust-edlib | 0.13.1 | 20.0 · 1.3× faster | 97.5 · about the same | 1,432 · 2.6× faster | 8,035 · 1.6× faster |
| editdistancek | 1.0.2 | 59.5 · 4.1× faster | 147 · 1.5× faster | 982 · 1.8× faster | 9,558 · 2.0× faster |
| rapidfuzz, with a hint | 0.5.0 | 28.2 · 1.9× faster | 185 · 1.9× faster | 1,743 · 3.2× faster | 9,654 · 2.0× faster |
| verbora-distance | 0.2.0 | 19.1 · 1.3× faster | 138 · 1.4× faster | 1,473 · 2.7× faster | 35,870 · 7.5× faster |
| rapidfuzz | 0.5.0 | 28.1 · 1.9× faster | 184 · 1.9× faster | 2,266 · 4.1× faster | 28,645 · 6.0× faster |
| ferrisfuzz-core | 0.1.1 | 103 · 7.1× faster | 192 · 2.0× faster | 2,567 · 4.7× faster | 25,208 · 5.3× faster |
| distance-wasm | 0.0.8 | 84.1 · 5.8× faster | 495 · 5.3× faster | 6,484 · 11× faster | 98,954 · 20× faster |
| stringmetrics | 2.2.2 | 29.3 · 2.0× faster | 1,611 · 17× faster | 55,166 · 102× faster | 1,076,600 · 226× faster |
| strsim | 0.11.1 | 539 · 37× faster | 2,421 · 25× faster | 41,610 · 76× faster | 686,420 · 144× faster |
| fuzzt | 0.3.1 | 565 · 39× faster | 2,534 · 27× faster | 41,473 · 76× faster | 685,910 · 144× faster |
| triple_accel | 0.4.0 | 1,254 · 87× faster | 3,717 · 39× faster | 17,705 · 32× faster | 545,602 · 114× faster |
| fuzzy-score | 0.3.0 | 754 · 52× faster | 2,964 · 31× faster | 44,260 · 81× faster | 696,710 · 146× faster |
| levenshtein | 1.0.5 | 627 · 43× faster | 3,231 · 34× faster | 55,759 · 103× faster | 909,650 · 191× faster |
| textdistance | 1.1.2 | 688 · 47× faster | 3,209 · 34× faster | 55,989 · 103× faster | 911,296 · 191× faster |
| edit-distance | 2.2.2 | 775 · 53× faster | 3,955 · 42× faster | 69,658 · 128× faster | 1,140,119 · 239× faster |
| natural | 0.5.0 | 969 · 67× faster | 4,480 · 48× faster | 75,609 · 139× faster | 1,234,100 · 259× faster |
| distance | 0.4.0 | 1,881 · 130× faster | 8,887 · 95× faster | 81,728 · 151× faster | 1,547,100 · 325× faster |
| nltk-metrics | 0.4.0 | 6,180 · 429× faster | 21,968 · 235× faster | 271,950 · 503× faster | 4,229,300 · 889× faster |

triple_accel: measured with the plain code, because the SIMD code is only for x86.

![Graph: two panels, "C++, called from Python" and "Rust", with the time of the same lookup and one mark for each package.](../images/languages.svg)

Apple M5 Max, 24 December 2026.

<!-- /bench:languages -->

### One core or all of them

The Python and C++ versions can look up many words on several cores at once. In most lists, the index still saves more time than extra cores do:

![Graph: the time for one word in seven lists, for the Python versions of ludishtein and RapidFuzz, each on one core and on all cores.](../images/cores.svg)

