// The docstrings. Their examples are run by the tests.
#pragma once

namespace docs {

// In the order of `Kind`.
inline constexpr const char* measures[] = {
    R"(distance(first, second, max_distance=None)
--

The Levenshtein distance: the fewest characters to add, remove or replace to turn one string into the other.

With `max_distance` it can stop early. When the distance is more than that, it returns `max_distance + 1`.

>>> from ludishtein_match import distance
>>> distance("kitten", "sitting")
3
>>> distance("Vancouver", "Saskatoon", 2)
3
)",
    R"(osa_distance(first, second, max_distance=None)
--

The Levenshtein distance with a swap of two adjacent characters as one edit (optimal string alignment).

With `max_distance` it can stop early. When the distance is more than that, it returns `max_distance + 1`.

>>> from ludishtein_match import distance, osa_distance
>>> osa_distance("psuh", "push"), distance("psuh", "push")
(1, 2)
)",
    R"(damerau_distance(first, second)
--

The full Damerau-Levenshtein distance: the fewest characters to add, remove or replace, or adjacent characters to swap.

Unlike in `osa_distance`, characters can be added or removed between two that were swapped.

>>> from ludishtein_match import damerau_distance, distance, osa_distance
>>> damerau_distance("ca", "abc"), osa_distance("ca", "abc"), distance("ca", "abc")
(2, 3, 3)
)",
    R"(indel_distance(first, second)
--

The fewest characters to add or remove to turn one string into the other. Replacing a character counts as two edits.

>>> from ludishtein_match import indel_distance
>>> indel_distance("kitten", "sitting")
5
)",
    R"(lcs_length(first, second)
--

The length of the longest common subsequence: the most characters that both strings have in the same order, with or
without others between them.

>>> from ludishtein_match import lcs_length
>>> lcs_length("Saskatoon", "Saskatchewan")
7
)",
    R"(hamming_distance(first, second)
--

The number of positions with a different character. If one string is longer, each of its extra characters counts as one.

>>> from ludishtein_match import hamming_distance
>>> hamming_distance("V8W 1P6", "V8V 1P5"), hamming_distance("commit", "commits")
(2, 1)
)",
    R"(similarity(first, second)
--

The similarity of two strings, 0 to 1: 1 minus the Levenshtein distance divided by the longer length.

>>> from ludishtein_match import similarity
>>> similarity("Toronto", "Toronto"), round(similarity("Taranto", "Toronto"), 3), similarity("abc", "xyz")
(1.0, 0.714, 0.0)
)",
    R"(jaro(first, second)
--

The Jaro similarity, 0 to 1, made for matching the names of people.

It counts the characters that both have at about the same position, and lowers the score for those in another order.

>>> from ludishtein_match import jaro
>>> round(jaro("Martha", "Marhta"), 3), round(jaro("Dwayne", "Duane"), 3)
(0.944, 0.822)
)",
    R"(jaro_winkler(first, second, prefix_weight=0.1)
--

The Jaro similarity, raised for strings with a common prefix of up to four characters.

Names seldom have a typo at the start. Pairs with a Jaro similarity of 0.7 or less are not raised. `prefix_weight` is
how much each character of the prefix counts, 0 to 1. The result is never above 1.

>>> from ludishtein_match import jaro, jaro_winkler
>>> round(jaro("Tremblay", "Trembley"), 3), round(jaro_winkler("Tremblay", "Trembley"), 3)
(0.917, 0.95)
)",
    R"(ratio(first, second)
--

The similarity of two strings, 0 to 100: twice the length of their longest common subsequence, divided by the length of
both strings together.

>>> from ludishtein_match import ratio
>>> round(ratio("this is a test", "this is a test!"), 1)
96.6
)",
    R"(quick_ratio(first, second)
--

The same as `ratio`, but 0 if either string is empty, even if both are.

>>> from ludishtein_match import quick_ratio, ratio
>>> ratio("", ""), quick_ratio("", ""), quick_ratio("abcd", "abxd")
(100.0, 0.0, 75.0)
)",
    R"(partial_ratio(first, second)
--

The `ratio` of the shorter string and the most similar part of the longer one.

>>> from ludishtein_match import partial_ratio, ratio
>>> partial_ratio("Blue Jays", "Toronto Blue Jays"), round(ratio("Blue Jays", "Toronto Blue Jays"), 1)
(100.0, 69.2)
)",
    R"(token_sort_ratio(first, second)
--

The `ratio` of two strings with the words of each sorted first, so that the order of the words does not matter.

>>> from ludishtein_match import ratio, token_sort_ratio
>>> token_sort_ratio("Margaret Atwood", "Atwood Margaret"), round(ratio("Margaret Atwood", "Atwood Margaret"), 1)
(100.0, 53.3)
)",
    R"(token_set_ratio(first, second)
--

A score for the words that two strings have in common, 0 to 100, in any order.

It is 100 when every word of one string is in the other. A repeated word counts once.

>>> from ludishtein_match import token_set_ratio
>>> token_set_ratio("Montreal Canadiens", "Canadiens de Montreal")
100.0
)",
    R"(token_ratio(first, second)
--

The higher of `token_sort_ratio` and `token_set_ratio`, faster than calling both.

>>> from ludishtein_match import token_ratio
>>> token_ratio("Banff National Park", "National Park Banff Alberta")
100.0
)",
    R"(partial_token_sort_ratio(first, second)
--

The `partial_ratio` of two strings with the words of each sorted first.

>>> from ludishtein_match import partial_token_sort_ratio
>>> partial_token_sort_ratio("Erie Lake", "Lake Erie Shore")
100.0
)",
    R"(partial_token_set_ratio(first, second)
--

100 when two strings have a word in common, otherwise the `partial_ratio` of their sorted words, without repeats.

>>> from ludishtein_match import partial_token_set_ratio
>>> partial_token_set_ratio("Port Moody", "Moody Blues"), round(partial_token_set_ratio("Regina", "Virginia Woolf"), 1)
(100.0, 66.7)
)",
    R"(partial_token_ratio(first, second)
--

The higher of `partial_token_sort_ratio` and `partial_token_set_ratio`, faster than calling both.

>>> from ludishtein_match import partial_token_ratio
>>> partial_token_ratio("Port Moody", "Moody Blues")
100.0
)",
    R"(weighted_ratio(first, second)
--

A good general-purpose score for two strings, 0 to 100.

It is the highest of `ratio`, `token_ratio` and, when one string is at least 1.5 times as long as the other,
`partial_ratio` and `partial_token_ratio`. The less strict ones are multiplied by a weight below 1.

>>> from ludishtein_match import weighted_ratio
>>> weighted_ratio("Atwood Margaret", "Margaret Atwood"), weighted_ratio("Blue Jays", "Toronto Blue Jays")
(95.0, 90.0)
)",
};

inline constexpr const char* partial_match = R"(partial_match(first, second)
--

The part of the longer string that is most similar to the shorter one, and its score. If several parts have that score,
it returns the first. `within` says which string has the part, "first" or "second": it can be either if they are equally
long.

>>> from ludishtein_match import partial_match
>>> title = "The Hockey Sweater, by Roch Carrier"
>>> score, within, start, end = partial_match("Hockey Sweeter", title)
>>> round(score, 1), within, title[start:end]
(92.9, 'second', 'Hockey Sweater')
)";

inline constexpr const char* edits =
    "A sequence of edits, which are made when they are read. It cannot be changed. `list` turns it into an ordinary "
    "list.";

inline constexpr const char* edit_operations = R"(edit_operations(source, target)
--

The shortest list of edits that turns one string into another, in order. Its length is the `distance` of the two.

It is a sequence that makes each `EditOperation` when you read it. `list` turns it into an ordinary list.

Every index is a position in the original strings.

>>> from ludishtein_match import edit_operations
>>> for edit in edit_operations("kitten", "sitting"):
...     print(edit)
EditOperation(kind='replace', source_index=0, target_index=0)
EditOperation(kind='replace', source_index=4, target_index=4)
EditOperation(kind='insert', source_index=6, target_index=6)
)";

inline constexpr const char* edit_blocks = R"(edit_blocks(source, target)
--

The difference between two strings as a list of blocks that together cover both: what is equal, replaced, inserted or
deleted. Useful for showing a diff.

It is a sequence that makes each `EditBlock` when you read it. `list` turns it into an ordinary list.

>>> from ludishtein_match import edit_blocks
>>> source, target = "Winnepeg MB", "Winnipeg"
>>> for kind, start, end, new_start, new_end in edit_blocks(source, target):
...     print(kind, repr(source[start:end]), repr(target[new_start:new_end]))
equal 'Winn' 'Winn'
replace 'e' 'i'
equal 'peg' 'peg'
delete ' MB' ''
)";

inline constexpr const char* score_pairs = R"(score_pairs(score, first, second, *, threads=1)
--

Applies one of the measures of this package to pairs of strings: the first of each list, then the second of each, and so
on.

Returns a memoryview, which works with `list` and, without a copy, with `numpy.asarray`. `threads=None` uses all cores.

>>> from ludishtein_match import distance, score_pairs
>>> list(score_pairs(distance, ["kitten", "Regina"], ["sitting", "Regina"]))
[3, 0]
)";

inline constexpr const char* score_table = R"(score_table(score, rows, columns, *, threads=1)
--

Applies one of the measures of this package to every string of one list with every string of another.

Returns a memoryview with two dimensions, which has `tolist` and works without a copy with `numpy.asarray`.
`threads=None` uses all cores.

>>> from ludishtein_match import distance, score_table
>>> table = score_table(distance, ["push", "pull"], ["push", "pushed", "pulley"])
>>> table.tolist()
[[0, 2, 4], [2, 4, 2]]
>>> table[0, 1]
2
)";

inline constexpr const char* closest = R"(closest(query, words, max_distance=None, *, swaps=False, normalize=None)
--

The closest word in a list, for a single lookup without an index. For more lookups in the same list, use `Matcher`.

>>> from ludishtein_match import closest
>>> closest("Ludishtein", ["Einstein", "Levenshtein", "Rubinstein"])
Match(word='Levenshtein', index=1, distance=4)
)";

inline constexpr const char* near_duplicates =
    R"(near_duplicates(words, max_distance, *, swaps=False, normalize=None, threads=1)
--

Every pair of entries within `max_distance` edits of each other, in list order. `threads=None` uses all cores.

>>> from ludishtein_match import near_duplicates
>>> near_duplicates(["Jon Smith", "Mary Jones", "John Smith"], 1)
[Pair(first=0, second=2, distance=1)]
)";

inline constexpr const char* matcher = R"(Matcher(words, *, swaps=False, normalize=None, prepare_for=0)
--

An index of a list, for finding the closest word to a query.

`swaps` counts a swap of two adjacent characters as one edit. `normalize` is a function that is applied to every string
before it is compared, in the list and in the query, such as `fold`. The result still has the word as it is in the list.
The list is copied. A Matcher can be used from several threads at once.

There is one index for each number of edits up to 5. With `swaps` there are two, and a third for lists of 16,000 words
or more. A lookup makes the index that it needs if it is not there yet. Those for 3 edits or more wait until ten lookups
have needed them, and until then the whole list is searched. For 100,000 words, each index takes about 3 milliseconds to
make and 25 to 75 bytes a word. `prepare_for` makes the indexes for up to that many edits at once, so that no lookup has
to wait for one. None, or more than there are indexes for, makes all of them.

>>> from ludishtein_match import Matcher
>>> git = Matcher(["add", "commit", "comment", "push"], swaps=True)
>>> git.closest("psuh")
Match(word='push', index=3, distance=1)
>>> len(git), git.words[0]
(4, 'add')
)";

inline constexpr const char* matcher_closest = R"(closest($self, /, query, max_distance=None)
--

The closest word within `max_distance` edits, or at any distance without it. If two words are equally close, it returns
the first in the list. Returns None when there is no close match.

>>> from ludishtein_match import Matcher
>>> git = Matcher(["add", "commit", "comment", "push"])
>>> git.closest("comit", 2)
Match(word='commit', index=1, distance=1)
>>> print(git.closest("xyzzy", 2))
None
)";

inline constexpr const char* matcher_search = R"(search($self, /, query, count, max_distance=None)
--

The closest `count` words, closest first and then in list order. With None as the count, it returns every word within
`max_distance`.

>>> from ludishtein_match import Matcher
>>> git = Matcher(["add", "commit", "comment", "push"])
>>> [match.word for match in git.search("commt", 2)]
['commit', 'comment']
)";

inline constexpr const char* matcher_closest_many = R"(closest_many($self, /, queries, max_distance=None, *, threads=1)
--

`closest` for many queries in one call, which is faster. `threads=None` uses all cores.

>>> from ludishtein_match import Matcher
>>> git = Matcher(["add", "commit", "comment", "push"])
>>> [match.word for match in git.closest_many(["comit", "psh"])]
['commit', 'push']
)";

inline constexpr const char* ranker = R"(Ranker(words, score=None, *, normalize=None)
--

An index of a list, for finding the words with the highest scores.

The result is the same as from scoring every word, but the index rules out most of them, which is much faster. Use it
for names, titles and phrases, where words can be missing, added or in another order. For typos in single words,
`Matcher` is faster.

`score` is any similarity or ratio of this package, `weighted_ratio` if it is None, or a function of your own that takes
two strings and returns a number, higher for more similar strings. A distance is lower for those, so it is refused.
`normalize` is the same as in `Matcher`.

>>> from ludishtein_match import Ranker, fold
>>> cities = ["Saint John, New Brunswick", "St. John's, Newfoundland", "Victoria, British Columbia"]
>>> Ranker(cities, normalize=fold).best("newfoundland st johns").word
"St. John's, Newfoundland"
)";

inline constexpr const char* ranker_best = R"(best($self, /, query, minimum=None)
--

The word with the highest score, if that is at least `minimum`. If two words have the same score, it returns the first
in the list. Returns None when no word reaches `minimum`.

>>> from ludishtein_match import Ranker
>>> provinces = Ranker(["Ontario", "Quebec"])
>>> provinces.best("Quebec City")
Ranked(word='Quebec', index=1, score=90.0)
>>> print(provinces.best("Tokyo", 60))
None
)";

inline constexpr const char* ranker_search = R"(search($self, /, query, count, minimum=None)
--

The `count` words with the highest scores, highest first and then in list order. With None as the count, it returns
every word that reaches `minimum`.

>>> from ludishtein_match import Ranker, token_sort_ratio
>>> writers = Ranker(["Margaret Atwood", "Alice Munro", "Margaret Laurence"], token_sort_ratio)
>>> [found.word for found in writers.search("Atwood Margaret", 2)]
['Margaret Atwood', 'Margaret Laurence']
)";

inline constexpr const char* ranker_best_many = R"(best_many($self, /, queries, minimum=None, *, threads=1)
--

`best` for many queries in one call, which is faster. `threads=None` uses all cores, except with a scorer of your own.

>>> from ludishtein_match import Ranker
>>> provinces = Ranker(["Ontario", "Quebec"])
>>> [found.word for found in provinces.best_many(["Quebec City", "Ontari"])]
['Quebec', 'Ontario']
)";

}  // namespace docs
