# Changelog

## Unreleased

## 1.1.0

Many distances at once, on every core. The answers of what was there before are the same.

- `distance_table` and `osa_distance_table`, which compare many words at once where the words have no more than 256 different characters, behind the new `threads` feature.
- `score_table` and `Matcher::closest_many`, which share a batch over threads, behind the new `threads` feature. The answers and their order are those of one thread.

## 1.0.1

The crate has a new name, `ludishtein`. The code is the same as in 1.0.0.

- `ludishtein-match` 1.0.1 only passes on this crate, so that code which uses the old name goes on compiling.
- To move, change `ludishtein-match` to `ludishtein` in `Cargo.toml`, and `ludishtein_match::` to `ludishtein::` in your code.

## 1.0.0

The first release of the Rust version. It returns the same results as the TypeScript version.

- `distance`: the Levenshtein distance between two strings of any length. `osa_distance` counts a swap of two adjacent
  characters as 1 edit (optimal string alignment). `distance_within` and `osa_distance_within` stop early when only
  distances up to a limit matter.
- `Matcher`: an index of a list for many lookups. `closest` returns the closest word and `search` the closest few.
- `closest`: the closest word for a single lookup, without an index.
- `damerau_distance`, `indel_distance`, `lcs_length`, `hamming_distance`, `similarity`, `jaro` and `jaro_winkler`: other
  ways to compare two strings.
- `ratio`, `partial_ratio`, `token_sort_ratio`, `token_set_ratio`, `weighted_ratio` and the other RapidFuzz ratios:
  scores from 0 to 100. `partial_match` also says which part of the longer string is the most similar.
- `Ranker`: the entries of a list with the best scores, by any of these scores or by a function of your own.
- `edit_operations` and `edit_blocks`: what changed between two strings. `apply_edits` applies the edits.
- `near_duplicates`: every pair of entries in a list that are close to each other.
- `MatchOptions`: count a swap of two adjacent characters as 1 edit, change strings before they are compared, for example
  to ignore case, and prepare a `Matcher` for lookups of more than 2 edits.
- `sort_words`: match names and titles in which the order of the words does not matter.
