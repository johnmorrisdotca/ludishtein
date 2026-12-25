# Text::Ludishtein and other CPAN modules

Written by `sh compare/perl/run.sh`. **The times are provisional:** they were not measured on a quiet computer.

Perl 5.42.3, aarch64-linux-gnu, in Docker. Every answer of a module is first checked against a textbook
implementation. A cell with a time had every answer right; otherwise it says how many answers were wrong, or how
often the module died, and has no time. Each cell is measured in a process of its own. A time is for one pair (or one
query), the best of three runs.
Of words equally close, `Text::Fuzzy` gives the last one, as its documentation says. The fastest right answer in a column is bold. Lower is better.

- Text::Ludishtein 1.000
- Text::Levenshtein::XS 0.503
- Text::LevenshteinXS 0.03
- Text::Levenshtein::Flexible 0.10
- Text::Levenshtein::BV 0.08
- Text::Fuzzy 0.29
- Text::Levenshtein::Damerau::XS 3.2
- String::Approx 3.28
- Text::JaroWinkler 0.1

## Levenshtein distance of two strings

| Module | English words | Japanese, 2 to 8 characters | Emoji and rare kanji | Long strings, 200 characters |
|---|---:|---:|---:|---:|
| Text::Ludishtein | **170 ns** | 251 ns | 256 ns | **640 ns** |
| Text::Levenshtein::XS | 1.16 µs | 710 ns | 767 ns | 169 µs |
| Text::LevenshteinXS | 330 ns | wrong: 903 of 1000 | wrong: 792 of 1000 | 110 µs |
| Text::Levenshtein::Flexible | 179 ns | **178 ns** | **199 ns** | 38.1 µs |
| Text::Levenshtein::BV (takes array references: the split is timed) | 4.18 µs | 2.79 µs | 2.84 µs | 312 µs |
| Text::Fuzzy | 646 ns | 728 ns | 930 ns | 104 µs |

## Distance with a limit of 2

| Module | English words | Japanese, 2 to 8 characters | Emoji and rare kanji | Long strings, 200 characters |
|---|---:|---:|---:|---:|
| Text::Ludishtein | **226 ns** | 310 ns | 304 ns | **430 ns** |
| Text::Levenshtein::XS | 1.21 µs | 759 ns | 810 ns | 110 µs |
| Text::Levenshtein::Flexible | 239 ns | **230 ns** | **240 ns** | 746 ns |
| Text::Fuzzy | 638 ns | 750 ns | 987 ns | 12.2 µs |

## With swaps: optimal string alignment

| Module | English words | Japanese, 2 to 8 characters | Emoji and rare kanji | Long strings, 200 characters |
|---|---:|---:|---:|---:|
| Text::Ludishtein osa_distance | **172 ns** | **253 ns** | **252 ns** | **687 ns** |

## With swaps: full Damerau-Levenshtein distance

| Module | English words | Japanese, 2 to 8 characters | Emoji and rare kanji | Long strings, 200 characters |
|---|---:|---:|---:|---:|
| Text::Ludishtein damerau_distance | **177 ns** | **253 ns** | **250 ns** | **3.9 µs** |
| Text::Levenshtein::Damerau::XS | 1.95 µs | 862 ns | 957 ns | 419 µs |

## The closest of 20,000 English words, within 2 edits

| Module | Time for one query | Gave a later word of equal distance |
|---|---:|---:|
| Text::Ludishtein Matcher (index) | **1.36 µs** | 0 |
| Text::Ludishtein closest (no index) | 375 µs | 0 |
| Text::Fuzzy nearest | 438 µs | 23 |
| Text::Levenshtein::Flexible levenshtein_l_all | 638 µs | 0 |

## The closest of 20,000 English words, with no limit given

| Module | Time for one query | Gave a later word of equal distance |
|---|---:|---:|
| Text::Ludishtein Matcher (index) | **1.34 µs** | 0 |
| Text::Ludishtein closest (no index) | 393 µs | 0 |
| Text::Fuzzy nearest | 946 µs | 23 |

Making a Matcher for these words and one lookup takes 2.86 ms. The other rows build no index beforehand.

## Jaro-Winkler, English words

| Module | Time for one pair |
|---|---:|
| Text::Ludishtein jaro_winkler | **195 ns** |
| Text::JaroWinkler strcmp95 | 669 ns |

These two are not the same measure: the scores differed on 931 of 1,000 pairs. `strcmp95` is Winkler's later
program, which also counts similar-looking characters; `jaro_winkler` is the plain Jaro-Winkler score.

`String::Approx` answers another question (whether a pattern is found approximately **inside** a text), so it is in no
table: its `adist` gave the Levenshtein distance on only 466 of the 1,000 English pairs.
