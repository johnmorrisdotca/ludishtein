# Changelog

## [Unreleased]

- `@johnmorrisdotca/ludishtein-match/small`: `distance` and `closest` in under 2 kB, minified and gzipped, with the same answers and errors as the main import.
- The site and the README list the other packages of the family.
- The guide to the measures says how `jaro` rounds.
- The README and the overview point to the other text processing packages.
- The READMEs have tables in the place of their pictures.
- The README says when no index is needed, and that the package works where WebAssembly is not allowed.
- The figures of the guides are drawn in the page: they follow its colours, and their words can be selected.

## [1.0.0] - 2026-12-24

The first release.

### Searching a list

- `matcher`: indexes a list of words and finds the closest one to a query, or several with `search`.
- `closest`: the same for a single lookup, without an index.
- `nearDuplicates`: every pair of entries in a list that are within a limit of each other.
- `ranker`: the best matches by score, for titles, names and addresses. `add` adds words to its list.
- `swaps` and `normalize`: count two swapped letters as one edit, and ignore case, accents, width or word order with `fold` and `sortWords`.

### Comparing two strings

- `distance` and `osaDistance`: how many edits apart they are. With a limit, they stop early if the two are further apart.
- `damerauDistance`, `indelDistance`, `hammingDistance`, `lcsLength`, `jaro`, `jaroWinkler` and `similarity`.
- `ratio`, `partialRatio`, `tokenSortRatio`, `tokenSetRatio`, `weightedRatio` and variants of them: scores from 0 to 100.
- `editOperations`, `editBlocks` and `applyEdits`: list what changed between two strings, and apply those changes.

### `/extra`

- Alignment (`smithWaterman`, `needlemanWunsch`, `gotoh`), n-grams (`dice`, `jaccard`, `cosine`, `overlap`, `tversky`, `bagDistance`), names (`matchRating`, `mongeElkan`), `sift4`, `ratcliffObershelp`, `commonSubstring` and more.
- `compare`: any of the measures by name, from 0 to 1.
- `recordRanker`: the best matches among records with several fields.

### Other languages and benchmarks

- C++, Python and Rust versions that return the same results.
- `compare/`: benchmarks against other packages, which anyone can run.
