# Changelog

## [Unreleased]

## [1.4.1] - 2026-12-28

- The demo and guides now use the shared family header and footer. The demo has tabs for the search, how it works, comparisons, duplicates, other text packages and installation.
- The demo and the docs site have the family's new header, tabs, buttons and footer, from Kazoku UI 2.1. / デモとドキュメントサイトのヘッダー、タブ、ボタン、フッターを、Kazoku UI 2.1 の新しいものにしました。

## [1.4.0] - 2026-12-27

- `fold` now writes `ß` as `ss`, `æ` as `ae`, `œ` as `oe` and `þ` as `th`, and `ø`, `ł`, `đ`, `ð`, `ħ`, `ŧ` and `ı` as `o`, `l`, `d`, `d`, `h`, `t` and `i`, in TypeScript and Python. **Searches with `fold`, and the `ludishtein` command, can now find more matches**, and folded strings can be longer than before. `matchRating` can give other codes for names with these letters.
- `fold` is faster for plain English text and for letters with accents, so building a list with it takes less time.

## [1.3.0] - 2026-12-27

- `ludishtein`: a command with two jobs. `closest <word>` writes the closest lines of a word list, and `duplicates` writes the lines that are the same or nearly. Two swapped letters count as one mistake, and capitals and accents are ignored. It reads files or standard input, and writes JSON with `--json`.
- A Perl version, `Text::Ludishtein`, in `perl/`, with the same results. It is not on CPAN yet.

## [1.2.0] - 2026-12-25

Faster in places, with the same answers.

- `matcher`: in a list whose words of one length all start alike, such as order numbers, that start is compared once for each query. Lookups in 10,000 order numbers take about two fifths less time, and a search with no limit that finds nothing close takes half the time.
- `distance` with a limit of 1: strings of 256 letters or more take about a quarter less time.
- `lengthSimilarity`: faster when it is called for many pairs.
- `ranker` with `similarity`, `ratio` or `quickRatio` compares many words at once, in the 128-bit vectors of WebAssembly. Lookups in lists of 1,000 words are two to three times faster, and the best few of 10,000 about twice as fast. One best word of 10,000, and a lookup with a minimum score among more than 1,000 words, take as long as before. The answers are the same, and without the vectors it works one word at a time. Lists use up to 65 WebAssembly memories between them, however many rankers there are. A bundle with `ranker` is about 2 kB larger, minified and gzipped.

## [1.1.0] - 2026-12-25

New: a small import, splitting of words written without spaces, common words first, and many distances at once on every core. The answers of what was there before are the same.

- `ludishtein-bench`: a benchmark of under a minute beside five other packages, run with `npx`. It uses no network, starts no program and writes no file, and the package still has no dependencies.
- `@johnmorrisdotca/ludishtein/parallel`: `distanceTable`, `distancePairs` and `closestMany`, shared over every core with worker threads or Web Workers when that pays.
- A large `distanceTable` compares many words at once, in the 128-bit vectors of WebAssembly: several times faster on one core where the words have no more than 256 different characters, with the same answers. Without them it works one at a time.
- Rust: `distance_table`, `osa_distance_table`, `score_table` and `Matcher::closest_many`, with the `threads` feature. The first two compare many words at once.
- `@johnmorrisdotca/ludishtein/small`: `distance` and `closest` in under 2 kB, minified and gzipped, with the same answers and errors as the main import.
- `splitter`: splits words written without spaces, such as `thequickbrownfox`, with typing mistakes allowed.
- The `counts` option of `matcher` and `closest`: of words equally close, the commonest comes first. Without it the answers are the same as before.

## [1.0.1] - 2026-12-25

The package has a new name, and better documentation. The code is the same as in 1.0.0.

- The package is now `@johnmorrisdotca/ludishtein`. The old name, `@johnmorrisdotca/ludishtein-match`, is no longer on npm.
- To move, change the name in your imports: `@johnmorrisdotca/ludishtein-match` to `@johnmorrisdotca/ludishtein`, and `@johnmorrisdotca/ludishtein-match/extra` to `@johnmorrisdotca/ludishtein/extra`.
- For C++: include `ludishtein.hpp`, use the namespace `ludishtein`, and in CMake `find_package(ludishtein)` and the target `ludishtein::ludishtein`. Macros that began `LUDISHTEIN_MATCH_` begin `LUDISHTEIN_`.
- The site and the README list the other packages of the family.
- The guide to the measures says how `jaro` rounds.
- The README and the overview point to the other text processing packages.
- The READMEs have tables in the place of their pictures.
- The README starts with a benchmark.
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
