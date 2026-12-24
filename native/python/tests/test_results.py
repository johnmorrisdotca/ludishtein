"""Compares the results with simple reference implementations written here, and with RapidFuzz if it is installed.

python -m unittest discover -s native/python/tests
"""

import random
import unittest

import ludishtein_match as lm

try:
    from rapidfuzz import distance as rd
    from rapidfuzz import fuzz, process
except ImportError:
    fuzz = None

ALPHABETS = (
    "ab",
    "abcdefghijklmnopqrstuvwxyz",
    "abcé üßÀ\xa0ÿ ",
    "あいうえおか東京都 　",
    "ab😀𝒳é東 \u3000",
    "ACGT",
    "aA \t\n b",
)
rnd = random.Random(20261223)


def text(alphabet, longest):
    return "".join(rnd.choice(alphabet) for _ in range(rnd.randint(0, longest)))


def mistype(word, edits, alphabet):
    letters = list(word)
    for _ in range(edits):
        at, how = rnd.randint(0, len(letters)), rnd.randrange(4)
        if how == 0:
            letters.insert(at, rnd.choice(alphabet))
        elif at < len(letters) and how == 1:
            del letters[at]
        elif at < len(letters) and how == 2:
            letters[at] = rnd.choice(alphabet)
        elif 0 < at < len(letters):
            letters[at - 1], letters[at] = letters[at], letters[at - 1]
    return "".join(letters)


def two_texts(longest=40):
    alphabet = rnd.choice(ALPHABETS)
    first = text(alphabet, longest)
    # Sometimes the two strings have characters of different widths.
    second = (
        mistype(first, rnd.randint(0, 6), alphabet)
        if rnd.random() < 0.6
        else text(rnd.choice(ALPHABETS) if rnd.random() < 0.2 else alphabet, longest)
    )
    return first, second


def some_list(size, longest=14):
    alphabet = rnd.choice(ALPHABETS)
    words = [text(alphabet, longest) for _ in range(size)]
    return words + [mistype(rnd.choice(words), rnd.randint(0, 3), alphabet) for _ in range(size // 2)], alphabet


def slow(first, second, swaps=False):
    before, row = [], list(range(len(second) + 1))
    for i, a in enumerate(first, 1):
        older, before, row = before, row, [i]
        for j, b in enumerate(second, 1):
            best = min(before[j] + 1, row[-1] + 1, before[j - 1] + (a != b))
            if swaps and i > 1 and j > 1 and a == second[j - 2] and first[i - 2] == b:
                best = min(best, older[j - 2] + 1)
            row.append(best)
    return row[-1]


class Distances(unittest.TestCase):
    def test_against_the_textbook(self):
        for _ in range(3000):
            a, b = two_texts()
            for swaps, measure in ((False, lm.distance), (True, lm.osa_distance)):
                want = slow(a, b, swaps)
                self.assertEqual(measure(a, b), want, (a, b))
                limit = rnd.randint(0, 8)
                self.assertEqual(measure(a, b, limit), min(want, limit + 1), (a, b, limit))
                self.assertEqual(measure(a, b, max_distance=limit), min(want, limit + 1), (a, b, limit))

    def test_edits(self):
        for _ in range(1500):
            a, b = two_texts()
            edits = lm.edit_operations(a, b)
            self.assertEqual(len(edits), lm.distance(a, b))
            self.assertEqual(lm.apply_edits(edits, a, b), b)
            made, at, place = "", 0, 0
            for kind, source_start, source_end, target_start, target_end in lm.edit_blocks(a, b):
                self.assertEqual((source_start, target_start), (at, place))
                made += a[source_start:source_end] if kind == "equal" else b[target_start:target_end]
                at, place = source_end, target_end
            self.assertEqual((made, at, place), (b, len(a), len(b)))


class Lists(unittest.TestCase):
    def test_every_way_to_ask(self):
        for turn in range(60):
            words, alphabet = some_list(rnd.choice((0, 1, 5, 60, 300)) if turn else 0)
            swaps = turn % 2 == 1
            matcher = lm.Matcher(words, swaps=swaps)
            close = [mistype(rnd.choice(words), rnd.randint(0, 3), alphabet) for _ in range(6)] if words else ["ab"]
            queries = [*close, "", "😀"]
            ready = lm.Matcher(words, swaps=swaps, prepare_for=rnd.choice((0, 1, 3, 5, 9, None)))
            for limit in (0, 1, 2, 3, 5, None):
                results = []
                for one in queries:
                    every = sorted((slow(one, word, swaps), index) for index, word in enumerate(words))
                    want = [
                        lm.Match(words[index], index, edits)
                        for edits, index in every
                        if limit is None or edits <= limit
                    ]
                    results.append(want[0] if want else None)
                    self.assertEqual(matcher.closest(one, limit), results[-1])
                    self.assertEqual(lm.closest(one, words, limit, swaps=swaps), results[-1])
                    self.assertEqual(matcher.search(one, 4, limit), want[:4])
                    self.assertEqual(matcher.search(one, None, limit), want)
                self.assertEqual(matcher.closest_many(queries, limit), results)
                self.assertEqual(ready.closest_many(queries, limit), results)
                self.assertEqual(matcher.closest_many(queries, limit, threads=None), results)

    def test_mixed_lists(self):
        # Words at random beside order numbers, links and addresses of several lengths, before and after the indexes for
        # more edits are there.
        abc, digits = "abcdefghijklmnopqrstuvwxyz", "0123456789"
        kinds = (
            lambda: "".join(rnd.choices(abc, k=rnd.randint(3, 14))),
            lambda: "INV-2026-" + "".join(rnd.choices(digits, k=3)) + rnd.choice("ABCD"),
            lambda: "INV-2025-" + "".join(rnd.choices(digits, k=rnd.randint(4, 6))),
            lambda: "https://example.ca/p/" + "".join(rnd.choices(abc, k=rnd.randint(2, 6))),
            lambda: "".join(rnd.choices(digits, k=rnd.randint(3, 6))) + "@mail.example",
            lambda: "PO" + "".join(rnd.choices(digits, k=rnd.randint(1, 3))) + "-2026",
        )
        for turn in range(4):
            words = [make() for make in rnd.sample(kinds, 3) for _ in range(rnd.choice((30, 120, 250)))]
            rnd.shuffle(words)
            swaps = turn % 2 == 1
            later, ready = lm.Matcher(words, swaps=swaps), lm.Matcher(words, swaps=swaps, prepare_for=5)
            for _ in range(20):
                query = mistype(rnd.choice(words), rnd.randint(0, 5), abc + digits + "-")
                edits, index = min((slow(query, word, swaps), index) for index, word in enumerate(words))
                for limit in range(1, 6):
                    want = (words[index], index, edits) if edits <= limit else None
                    self.assertEqual(later.closest(query, limit), want, (query, limit))
                    self.assertEqual(ready.closest(query, limit), want, (query, limit))
            some, measure = words[:120], lm.osa_distance if swaps else lm.distance
            for limit in (1, 2, 3):
                want = [
                    (first, second, edits)
                    for first in range(len(some))
                    for second in range(first + 1, len(some))
                    if (edits := measure(some[first], some[second])) <= limit
                ]
                self.assertEqual(lm.near_duplicates(some, limit, swaps=swaps), want)

    def test_more_than_two_edits(self):
        words = ["".join(rnd.choices("abcdefgh", k=rnd.randint(7, 11))) for _ in range(500)]
        later, ready = lm.Matcher(words), lm.Matcher(words, prepare_for=5)
        for _ in range(60):
            query = mistype(rnd.choice(words), rnd.randint(3, 6), "abcdefgh")
            every = sorted((slow(query, word), index) for index, word in enumerate(words))
            for limit in (3, 4, 5, 6, None):
                want = [
                    lm.Match(words[index], index, edits) for edits, index in every if limit is None or edits <= limit
                ]
                for matcher in (later, ready):
                    self.assertEqual(matcher.closest(query, limit), want[0] if want else None)
                    self.assertEqual(matcher.search(query, 5, limit), want[:5])

    def test_near_duplicates(self):
        for turn in range(30):
            words, _ = some_list(rnd.choice((0, 5, 60)))
            swaps = turn % 2 == 1
            for limit in (0, 1, 2, 3):
                want = [
                    (i, j, edits)
                    for i, a in enumerate(words)
                    for j, b in enumerate(words[i + 1 :], i + 1)
                    if (edits := slow(a, b, swaps)) <= limit
                ]
                self.assertEqual(lm.near_duplicates(words, limit, swaps=swaps), want)
                self.assertEqual(lm.near_duplicates(words, limit, swaps=swaps, threads=None), want)


SCORES = [
    "similarity",
    "jaro",
    "jaro_winkler",
    "ratio",
    "quick_ratio",
    "partial_ratio",
    "token_sort_ratio",
    "token_set_ratio",
    "token_ratio",
    "partial_token_sort_ratio",
    "partial_token_set_ratio",
    "partial_token_ratio",
    "weighted_ratio",
]
COUNTS = ["distance", "osa_distance", "damerau_distance", "indel_distance", "lcs_length", "hamming_distance"]


class Rankers(unittest.TestCase):
    def test_the_answer_of_scoring_every_word(self):
        for name in SCORES:
            score = getattr(lm, name)
            for turn in range(8):
                words, alphabet = some_list(rnd.choice((1, 30, 500)), 30)
                ranker = lm.Ranker(words, score)
                queries = [mistype(rnd.choice(words), rnd.randint(0, 4), alphabet) for _ in range(5)] + [""]
                for minimum in (None, 0.8 if turn % 2 else 60):
                    best = []
                    for one in queries:
                        every = sorted((-score(one, word), index) for index, word in enumerate(words))
                        want = [
                            lm.Ranked(words[index], index, -value)
                            for value, index in every
                            if minimum is None or -value >= minimum
                        ]
                        best.append(want[0] if want else None)
                        self.assertEqual(ranker.best(one, minimum), best[-1], name)
                        self.assertEqual(ranker.search(one, 7, minimum), want[:7], name)
                    self.assertEqual(ranker.best_many(queries, minimum, threads=None), best, name)

    def test_tables_and_pairs(self):
        for name in COUNTS + SCORES:
            score = getattr(lm, name)
            for size in (0, 2, 40, 300):
                rows, _ = some_list(size, 30)
                columns, _ = some_list(20, 90)
                for first, second in ((rows, columns), (columns, rows)):
                    table = lm.score_table(score, first, second)
                    self.assertEqual(table.shape, (len(first), len(second)))
                    fewer = first[:: 9 if size == 300 else 1]
                    if not fewer:
                        continue
                    if size == 300:
                        table = lm.score_table(score, fewer, second, threads=None)
                    self.assertEqual(table.tolist(), [[score(a, b) for b in second] for a in fewer], name)
                    both = min(len(fewer), len(second), 20)
                    pairs = lm.score_pairs(score, fewer[:both], second[:both]).tolist()
                    self.assertEqual(pairs, [score(fewer[i], second[i]) for i in range(both)], name)

    def test_one_against_a_long_list(self):
        words = [text(ALPHABETS[i // 150 % 7], 14) for i in range(1200)]
        words[600:602] = "ちちb", "\U00020061b"  # These become "aab" and "ab" when only the last byte is read.
        # The last is long enough for the list to be copied, so that other Python threads can run.
        for one, many in (("aab", words), ("", words[:256]), ("ab東 " * 9, words), ("abba" * 2000, words)):
            for name in COUNTS + SCORES if len(one) < 100 else ("distance", "ratio", "hamming_distance"):
                score = getattr(lm, name)
                want = [score(one, word) for word in many]
                for threads in (1, None):
                    self.assertEqual(lm.score_table(score, [one], many, threads=threads).tolist(), [want], name)
                    down = lm.score_table(score, tuple(many), (one,), threads=threads)
                    self.assertEqual(down.shape, (len(many), 1))
                    self.assertEqual(down.tolist(), [[value] for value in want], name)

    def test_long_lists_of_pairs(self):
        first = [text(ALPHABETS[i // 150 % 7], 14) for i in range(1200)]
        second = [mistype(word, 2, "ab") for word in first]
        first[600:602] = "aab", "aab"
        second[600:602] = "ちちb", "\U00020061b"
        # One pair is so long that the work, which is begun as if all were short, is begun again.
        few, long = first[:300], second[:300]
        few[271], long[271] = ("".join(rnd.choices("abc", k=30000)) for _ in range(2))
        for one, other in (
            (first, second),
            ([word * 40 for word in first], tuple(word * 40 for word in second)),
            (few, long),
        ):
            for name in COUNTS + SCORES if one is first else ("distance", "ratio", "hamming_distance"):
                score = getattr(lm, name)
                want = [score(a, b) for a, b in zip(one, other, strict=True)]
                for threads in (1, None):
                    self.assertEqual(lm.score_pairs(score, one, other, threads=threads).tolist(), want, name)


@unittest.skipIf(fuzz is None, "RapidFuzz is not installed")
class AsRapidFuzz(unittest.TestCase):
    def setUp(self):
        self.same = {
            "distance": rd.Levenshtein.distance,
            "osa_distance": rd.OSA.distance,
            "damerau_distance": rd.DamerauLevenshtein.distance,
            "indel_distance": rd.Indel.distance,
            "lcs_length": rd.LCSseq.similarity,
            "hamming_distance": rd.Hamming.distance,
            "similarity": rd.Levenshtein.normalized_similarity,
            "jaro": rd.Jaro.similarity,
            "jaro_winkler": rd.JaroWinkler.similarity,
            "ratio": fuzz.ratio,
            "quick_ratio": fuzz.QRatio,
            "partial_ratio": fuzz.partial_ratio,
            "token_sort_ratio": fuzz.token_sort_ratio,
            "token_set_ratio": fuzz.token_set_ratio,
            "token_ratio": fuzz.token_ratio,
            "partial_token_sort_ratio": fuzz.partial_token_sort_ratio,
            "partial_token_set_ratio": fuzz.partial_token_set_ratio,
            "partial_token_ratio": fuzz.partial_token_ratio,
            "weighted_ratio": fuzz.WRatio,
        }

    def test_every_measure(self):
        self.assertEqual(sorted(self.same), sorted(COUNTS + SCORES))
        for _ in range(6000):
            a, b = two_texts(rnd.choice((8, 30, 70, 150)))
            for name, theirs in self.same.items():
                self.assertAlmostEqual(getattr(lm, name)(a, b), theirs(a, b), 9, (name, a, b))

    def test_partial_match(self):
        for _ in range(3000):
            a, b = two_texts(rnd.choice((8, 30, 100)))
            found = lm.partial_match(a, b)
            of_first = found.within == "first"
            if a and b:
                whole, part = (b, a[found.start : found.end]) if of_first else (a, b[found.start : found.end])
                self.assertAlmostEqual(lm.ratio(whole, part), found.score, 9)
            if len(a) != len(b):
                theirs = fuzz.partial_ratio_alignment(a, b)
                self.assertEqual(of_first, len(a) > len(b))
                self.assertAlmostEqual(found.score, theirs.score, 9)
                # Of several parts with the same score, ours is the first, and RapidFuzz can return a later one.
                self.assertLessEqual(found.start, theirs.dest_start if len(a) < len(b) else theirs.src_start, (a, b))

    def test_ranking(self):
        for name in SCORES:
            for size in (20, 800):
                words, alphabet = some_list(size, 30)
                ranker = lm.Ranker(words, getattr(lm, name))
                for _ in range(8):
                    one = mistype(rnd.choice(words), 2, alphabet)
                    theirs = process.extract(one, words, scorer=self.same[name], limit=5)
                    found = ranker.search(one, 5)
                    self.assertEqual([m.index for m in found], [m[2] for m in theirs], (name, one))
                    for mine, other in zip(found, theirs, strict=True):
                        self.assertAlmostEqual(mine.score, other[1], 9)


if __name__ == "__main__":
    unittest.main()
