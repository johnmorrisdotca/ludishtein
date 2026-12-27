# Changelog

## 1.4.0

- `fold` now writes `ß` as `ss`, `æ` as `ae`, `œ` as `oe` and `þ` as `th`, and `ø`, `ł`, `đ`, `ð`, `ħ`, `ŧ` and `ı` as `o`, `l`, `d`, `d`, `h`, `t` and `i`. **Searches with `fold` can now find more matches**, and folded strings can be longer than before.
- The version number follows the TypeScript version, which has the same `fold`.

## 1.1.0

The version number follows the TypeScript and Rust versions. The code is the same as in 1.0.1.

## 1.0.1

The package has a new name, `ludishtein`. The code is the same as in 1.0.0, and the README has a table in place of a graph.

- `ludishtein-match` 1.0.1 only passes on this package, and warns that the name has changed.
- To move, install `ludishtein`, and change `import ludishtein_match` to `import ludishtein`.

## 1.0.0

The first release of the Python version. It returns the same results as the TypeScript version, and its scores are the same as those of RapidFuzz.

- `Matcher`: an index of a list for many lookups. `closest` returns the closest word, `search` the closest few, and `closest_many` the closest word for each of a list of queries.
- `Ranker`: the best matches by score, for titles, names and addresses, with `best`, `search` and `best_many`.
- `closest`: the closest word for a single lookup, without an index.
- `near_duplicates`: every pair of entries in a list that are close to each other.
- `swaps` and `normalize`: count a swap of two adjacent characters as one edit, and ignore case, accents or word order with `fold` and `sort_words`.
- `prepare_for`: make the index for up to 5 edits when a `Matcher` is created, so that no lookup has to wait for it.
- `distance`, `osa_distance`, `damerau_distance`, `indel_distance`, `hamming_distance`, `lcs_length`, `similarity`, `jaro` and `jaro_winkler`.
- `ratio`, `partial_ratio`, `token_sort_ratio`, `token_set_ratio`, `weighted_ratio` and the others like them: scores from 0 to 100.
- `partial_match`, `edit_operations`, `edit_blocks` and `apply_edits`: which part matches, which characters changed, and the change made again.
- `score_pairs` and `score_table`: one measure for many pairs of strings, on one or all cores.
- Wheels for Linux and macOS on x86-64 and arm64, and for Windows on x86-64, for Python 3.10 to 3.15.
