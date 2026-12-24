"""What each package can do in the tests of overall.py, and how.

The function for a package gets a test, and returns nothing or the ways to do it: for each a call that does the first n
of the questions, and what turns its results into plain ones. A way that goes through a whole list row by row also gives
the number of rows, and its call does n of them, evenly spread over the list.
"""

from functools import partial
from itertools import pairwise

from overall_loops import looped, ranked, spread

# Tests of a whole list. The others have items: queries, or pairs of strings.
WHOLE = ("duplicates", "table", "table_osa")
# The measures of two strings, in the order of compare/tasks.mjs, by the names that they have here.
MEASURES = (
    "distance",
    "osa",
    "damerau_distance",
    "indel_distance",
    "lcs_length",
    "hamming_distance",
    "jaro",
    "jaro_winkler",
)
RATIOS = (
    "ratio",
    "partial_ratio",
    "token_sort_ratio",
    "token_set_ratio",
    "token_ratio",
    "partial_token_sort_ratio",
    "partial_token_set_ratio",
    "partial_token_ratio",
    "weighted_ratio",
    "quick_ratio",
)
SCORES = (*MEASURES[2:], *RATIOS)


def cut(call, first, second):
    return lambda n: [call(a, b) for a, b in zip(first[:n], second[:n])]


def ludishtein_match(kind, limit, hint, first, second):
    import ludishtein_match as lm

    if kind in ("closest", "closest_osa"):
        matcher = lm.Matcher(second, swaps=kind == "closest_osa")
        return [(lambda n: matcher.closest_many(first[:n], limit), lambda found: [m and m.index for m in found])]
    if kind == "closest_once":
        return [
            (
                lambda n: [lm.closest(query, second, limit) for query in first[:n]],
                lambda found: [m and m.index for m in found],
            )
        ]
    if kind == "distance":
        return [(cut(lm.distance if limit is None else lambda a, b: lm.distance(a, b, limit), first, second), list)]
    if kind == "osa":
        return [(cut(lm.osa_distance, first, second), list)]
    if kind in SCORES:
        return [(cut(getattr(lm, kind), first, second), list)]
    if kind.startswith("best "):
        ranker = lm.Ranker(second, getattr(lm, kind[5:]))
        if limit == 1:
            return [(lambda n: ranker.best_many(first[:n]), lambda found: [[m.index] for m in found])]
        return [
            (
                lambda n: [ranker.search(query, limit) for query in first[:n]],
                lambda found: [[m.index for m in one] for one in found],
            )
        ]
    if kind == "duplicates":
        return [(lambda n: lm.near_duplicates(first, limit), lambda found: [list(pair) for pair in found])]
    if kind in ("table", "table_osa"):
        measure = lm.distance if kind == "table" else lm.osa_distance
        return [
            (
                lambda n: lm.score_table(measure, first, second),
                lambda found: [value for row in found.tolist() for value in row],
            )
        ]
    return [
        (
            cut(lm.edit_operations if kind == "edits" else lm.edit_blocks, first, second),
            lambda found: [[list(edit) for edit in edits] for edits in found],
        )
    ]


def rapidfuzz_scorers():
    from rapidfuzz import distance, fuzz

    return scorers_of(distance, fuzz)


def scorers_of(d, fuzz):
    return {
        **{
            name: getattr(fuzz, {"weighted_ratio": "WRatio", "quick_ratio": "QRatio"}.get(name, name))
            for name in RATIOS
        },
        "distance": d.Levenshtein.distance,
        "osa": d.OSA.distance,
        "damerau_distance": d.DamerauLevenshtein.distance,
        "indel_distance": d.Indel.distance,
        "lcs_length": d.LCSseq.similarity,
        "hamming_distance": d.Hamming.distance,
        "jaro": d.Jaro.similarity,
        "jaro_winkler": d.JaroWinkler.similarity,
        "similarity": d.Levenshtein.normalized_similarity,
    }


def rapidfuzz(kind, limit, hint, first, second):
    from rapidfuzz import distance as d
    from rapidfuzz import process

    scorers = rapidfuzz_scorers()
    best = lambda found: [None if index < 0 else int(index) for index in found.indices[:, 0]]
    if kind in ("closest", "closest_osa"):
        matcher = process.Matcher(second, d.Levenshtein.distance if kind == "closest" else d.OSA.distance)
        ways = [lambda n: matcher.topk(first[:n], k=1, score_cutoff=limit)]
        return [
            (way, best)
            for way in ways + ([lambda n: matcher.topk(first[:n], k=1, score_hint=2)] if limit is None else [])
        ]
    if kind == "closest_once":
        return [
            (
                lambda n: [
                    process.extractOne(query, second, scorer=d.Levenshtein.distance, score_cutoff=limit)
                    for query in first[:n]
                ],
                lambda found: [m and m[2] for m in found],
            )
        ]
    if kind == "distance":
        return [
            (cut(partial(d.Levenshtein.distance, score_cutoff=limit), first, second), list),
            (cut(partial(d.Levenshtein.distance, score_cutoff=limit, score_hint=hint), first, second), list),
        ] + ([(cut(d.Levenshtein.distance, first, second), list)] if limit is None else [])
    if kind == "osa":
        return [(cut(d.OSA.distance, first, second), list)]
    if kind in SCORES:
        return [(cut(scorers[kind], first, second), list)]
    if kind.startswith("best "):
        matcher, scorer = process.Matcher(second, scorers[kind[5:]]), scorers[kind[5:]]
        all_at_once = (
            lambda n: matcher.topk(first[:n], k=limit),
            lambda found: [[int(index) for index in row if index >= 0] for row in found.indices],
        )
        if limit == 1:
            return [
                all_at_once,
                (
                    lambda n: [process.extractOne(query, second, scorer=scorer) for query in first[:n]],
                    lambda found: [[m[2]] for m in found],
                ),
            ]
        return [
            all_at_once,
            (
                lambda n: [process.extract(query, second, scorer=scorer, limit=limit) for query in first[:n]],
                lambda found: [[m[2] for m in one] for one in found],
            ),
        ]
    if kind == "duplicates":
        plain = lambda found: sorted(
            [int(a), int(b), int(s)] for a, b, s in zip(found.query_indices, found.indices, found.scores) if a < b
        )
        return [
            (
                lambda n: process.Matcher(first, d.Levenshtein.distance).within(score_cutoff=limit, exclude_self=True),
                plain,
            )
        ]
    if kind in ("table", "table_osa"):
        scorer = d.Levenshtein.distance if kind == "table" else d.OSA.distance
        return [(lambda n: process.cdist(first, second, scorer=scorer), lambda found: found.ravel().tolist())]
    if kind == "blocks":
        plain = lambda found: [
            [[one.tag, one.src_start, one.src_end, one.dest_start, one.dest_end] for one in blocks] for blocks in found
        ]
        return [(cut(d.Levenshtein.opcodes, first, second), plain)]
    plain = lambda found: [[[edit.tag, edit.src_pos, edit.dest_pos] for edit in edits] for edits in found]
    return [
        (cut(d.Levenshtein.editops, first, second), plain),
        (cut(partial(d.Levenshtein.editops, score_hint=hint), first, second), plain),
    ]


def levenshtein(kind, limit, hint, first, second):
    import Levenshtein as module

    if kind == "distance":
        return [
            (cut(partial(module.distance, score_cutoff=limit), first, second), list),
            (cut(partial(module.distance, score_cutoff=limit, score_hint=hint), first, second), list),
        ] + ([(cut(module.distance, first, second), list)] if limit is None else [])
    if kind == "ratio":
        return [(cut(module.ratio, first, second), lambda found: [100 * score for score in found])]
    if kind in ("jaro", "jaro_winkler", "hamming_distance"):
        return [
            (
                cut(
                    {"jaro": module.jaro, "jaro_winkler": module.jaro_winkler, "hamming_distance": module.hamming}[
                        kind
                    ],
                    first,
                    second,
                ),
                list,
            )
        ]
    if kind in ("edits", "blocks"):
        return [
            (
                cut(module.editops if kind == "edits" else module.opcodes, first, second),
                lambda found: [[list(edit) for edit in edits] for edits in found],
            )
        ]
    if kind == "best ratio":
        return ranked(limit, first, second, module.ratio, "call(query, word, score_cutoff=least)")
    return looped(kind, limit, first, second, module.distance, "call(query, word, score_cutoff=most)")


def jellyfish(kind, limit, hint, first, second):
    import jellyfish as module

    call = {
        "distance": module.levenshtein_distance,
        "damerau_distance": module.damerau_levenshtein_distance,
        "hamming_distance": module.hamming_distance,
        "jaro": module.jaro_similarity,
        "jaro_winkler": module.jaro_winkler_similarity,
    }.get(kind)
    if call:
        return [(cut(call, first, second), list)]
    return looped(kind, limit, first, second, module.levenshtein_distance)


def polyleven(kind, limit, hint, first, second):
    from polyleven import levenshtein as call

    if kind == "distance":
        return [(cut(call if limit is None else lambda a, b: call(a, b, limit), first, second), list)]
    return looped(kind, limit, first, second, call, "call(query, word, most)")


def editdistpy(kind, limit, hint, first, second):
    from sys import maxsize

    from editdistpy import damerau_osa, levenshtein

    call = damerau_osa.distance if kind.endswith("osa") else levenshtein.distance
    if kind in ("distance", "osa"):
        most = maxsize if limit is None else limit
        plain = lambda found: [most + 1 if distance < 0 else distance for distance in found]
        return [(cut(lambda a, b: call(a, b, most), first, second), plain)]
    if kind in ("table", "table_osa"):
        return looped(kind, limit, first, second, lambda a, b: call(a, b, maxsize), swaps=kind == "table_osa")
    return looped(kind, limit, first, second, call, "call(query, word, most)", swaps=kind == "closest_osa")


def editdistance(kind, limit, hint, first, second):
    import editdistance as module

    if kind == "distance":
        return [(cut(module.eval, first, second), list)]
    return looped(kind, limit, first, second, module.eval)


def edlib(kind, limit, hint, first, second):
    import edlib as module

    if kind == "distance":
        return [
            (
                cut(partial(module.align, k=-1 if limit is None else limit), first, second),
                lambda found: [one["editDistance"] if one["editDistance"] >= 0 else limit + 1 for one in found],
            )
        ]
    if kind == "edits":
        return [
            (
                cut(partial(module.align, task="path"), first, second),
                lambda found: [from_cigar(one["cigar"]) for one in found],
            )
        ]
    if kind == "table":
        return looped(kind, limit, first, second, lambda a, b: module.align(a, b)["editDistance"])
    return looped(kind, limit, first, second, module.align, 'call(query, word, k=most)["editDistance"]')


def from_cigar(cigar):
    edits, i, j, size = [], 0, 0, ""
    for sign in cigar or "":
        if sign.isdigit():
            size += sign
            continue
        for _ in range(int(size)):
            if sign != "=":
                edits.append([{"X": "replace", "I": "delete", "D": "insert"}[sign], i, j])
            i, j = i + (sign != "D"), j + (sign != "I")
        size = ""
    return edits


def symspellpy(kind, limit, hint, first, second):
    if kind not in ("closest", "closest_osa", "duplicates") or limit is None:
        return None
    from symspellpy import SymSpell, Verbosity
    from symspellpy.editdistance import DistanceAlgorithm, EditDistance

    algorithm = DistanceAlgorithm.DAMERAU_OSA_FAST if kind == "closest_osa" else DistanceAlgorithm.LEVENSHTEIN_FAST
    make = lambda: SymSpell(max_dictionary_edit_distance=limit, distance_comparer=EditDistance(algorithm))
    if kind != "duplicates":
        return symspell(make(), Verbosity.TOP, limit, first, second)

    def duplicates(n):
        checker, pairs = make(), []
        for word in first:
            checker.create_dictionary_entry(word, 1)
        where = {word: index for index, word in enumerate(first)}
        for one, word in enumerate(first):
            for match in checker.lookup(word, Verbosity.ALL, max_edit_distance=limit):
                if where[match.term] > one:
                    pairs.append([one, where[match.term], match.distance])
        return pairs

    return [(duplicates, sorted)]


def symspellcpppy(kind, limit, hint, first, second):
    if kind != "closest_osa":  # It always counts a swap as one edit.
        return None
    from SymSpellCppPy import SymSpell, Verbosity

    return symspell(SymSpell(max_dictionary_edit_distance=limit), Verbosity.TOP, limit, first, second)


def symspell(checker, verbosity, limit, first, second):
    for index, word in enumerate(second):
        # The earlier of two equally close words is to come first.
        checker.create_dictionary_entry(word, len(second) - index)
    where = {word: index for index, word in enumerate(second)}
    return [
        (
            lambda n: [checker.lookup(query, verbosity, max_edit_distance=limit) for query in first[:n]],
            lambda found: [where[m[0].term] if m else None for m in found],
        )
    ]


def pyspellchecker(kind, limit, hint, first, second):
    # It tries every string within the limit, for which a Japanese word has too many letters to choose from.
    if kind not in ("closest", "closest_osa") or limit is None or not all(map(str.isascii, second)):
        return None
    from spellchecker import SpellChecker

    checker = SpellChecker(language=None, distance=limit, case_sensitive=True)
    # Of two equally close words it takes the more frequent one, which is to be the earlier one.
    checker.word_frequency.load_json({word: len(second) - index for index, word in enumerate(second)})
    where = {word: index for index, word in enumerate(second)}
    return [(lambda n: [checker.correction(query) for query in first[:n]], lambda found: [where.get(m) for m in found])]


def pyxdameraulevenshtein(kind, limit, hint, first, second):
    import pyxdameraulevenshtein as module

    if kind == "osa":
        return [(cut(module.damerau_levenshtein_distance, first, second), list)]
    if kind == "table_osa":
        return [
            (
                lambda n: [module.damerau_levenshtein_distance_seqs(row, second) for row in first],
                lambda found: [int(value) for row in found for value in row],
            )
        ]
    ways = looped(kind, limit, first, second, module.damerau_levenshtein_distance, swaps=True)
    if kind != "closest_osa":
        return ways

    def nearest(query):
        edits = module.damerau_levenshtein_distance_seqs(query, second)
        least = min(edits)
        return edits.index(least) if limit is None or least <= limit else None

    return [*ways, (lambda n: [nearest(query) for query in first[:n]], list)]


def thefuzz(kind, limit, hint, first, second):
    from thefuzz import fuzz, process

    scorers = {
        name: getattr(fuzz, {"weighted_ratio": "WRatio", "quick_ratio": "QRatio"}.get(name, name), None)
        for name in RATIOS
    }
    if scorers.get(kind):
        call = scorers[kind] if kind in ("ratio", "partial_ratio") else partial(scorers[kind], full_process=False)
        return [(cut(call, first, second), list)]
    if kind in ("best ratio", "best weighted_ratio"):
        where, scorer = {word: index for index, word in enumerate(second)}, scorers[kind[5:]]
        if limit == 1:
            return [
                (
                    lambda n: [process.extractOne(query, second, processor=None, scorer=scorer) for query in first[:n]],
                    lambda found: [[where[m[0]]] for m in found],
                )
            ]
        return [
            (
                lambda n: [
                    process.extract(query, second, processor=None, scorer=scorer, limit=limit) for query in first[:n]
                ],
                lambda found: [[where[m[0]] for m in one] for one in found],
            )
        ]
    return None


def textdistance(kind, limit, hint, first, second):
    import textdistance as module

    call = {
        "distance": module.levenshtein,
        "osa": module.damerau_levenshtein,
        "damerau_distance": module.DamerauLevenshtein(restricted=False),
        "lcs_length": module.lcsseq.similarity,
        "hamming_distance": module.hamming,
        "jaro": module.jaro,
        "jaro_winkler": module.jaro_winkler,
    }.get(kind)
    if call:
        return [(cut(call, first, second), list)]
    if kind == "best similarity":
        return ranked(limit, first, second, module.levenshtein.normalized_similarity, "call(query, word)")
    swaps = kind.endswith("osa")
    call = module.damerau_levenshtein if swaps else module.levenshtein
    return looped(kind, limit, first, second, call, swaps=swaps)


def nltk(kind, limit, hint, first, second):
    from nltk.metrics import distance as module

    call = {
        "distance": module.edit_distance,
        "damerau_distance": partial(module.edit_distance, transpositions=True),
        "jaro": module.jaro_similarity,
        "jaro_winkler": module.jaro_winkler_similarity,
    }.get(kind)
    if call:
        return [(cut(call, first, second), list)]
    if kind == "edits":
        plain = lambda found: [from_places(places, first[i], second[i]) for i, places in enumerate(found)]
        return [(cut(module.edit_distance_align, first, second), plain)]
    return looped(kind, limit, first, second, module.edit_distance)


def from_places(places, one, other):
    edits = []
    for (i, j), (to, at) in pairwise(places):
        if to == i or at == j or one[i] != other[j]:
            edits.append(["insert" if to == i else "delete" if at == j else "replace", i, j])
    return edits


def rustfuzz(kind, limit, hint, first, second):
    from rustfuzz import distance as d
    from rustfuzz import fuzz, process

    scorers = scorers_of(d, fuzz)
    if kind == "distance":
        return [
            (cut(partial(d.Levenshtein.distance, score_cutoff=limit), first, second), list),
            *([(cut(d.Levenshtein.distance, first, second), list)] if limit is None else []),
        ]
    if kind in scorers:
        return [(cut(scorers[kind], first, second), list)]
    if kind.startswith("best "):
        scorer = scorers[kind[5:]]
        if limit == 1:
            return [
                (
                    lambda n: [process.extractOne(query, second, scorer=scorer) for query in first[:n]],
                    lambda found: [[m[2]] for m in found],
                )
            ]
        return [
            (
                lambda n: [process.extract(query, second, scorer=scorer, limit=limit) for query in first[:n]],
                lambda found: [[m[2] for m in one] for one in found],
            )
        ]
    if kind in ("edits", "blocks"):
        call = d.Levenshtein.editops if kind == "edits" else d.Levenshtein.opcodes
        plain = lambda edit: (
            [edit.tag, edit.src_pos, edit.dest_pos]
            if kind == "edits"
            else [edit.tag, edit.src_start, edit.src_end, edit.dest_start, edit.dest_end]
        )
        return [(cut(call, first, second), lambda found: [[plain(edit) for edit in edits] for edits in found])]
    # Its own functions for a list look for the highest score, so a distance needs a loop.
    swaps = kind.endswith("osa")
    call = scorers["osa" if swaps else "distance"]
    return looped(kind, limit, first, second, call, "call(query, word, score_cutoff=most)", swaps)


def stringzilla(kind, limit, hint, first, second):
    if kind not in ("closest", "closest_once", "duplicates", "table"):
        return None
    import numpy as np
    import stringzilla as sz
    import stringzillas as szs

    scope, columns = szs.DeviceScope(cpu_cores=1), sz.Strs(second)
    ascii_only = all(map(str.isascii, (*first, *second)))
    engine = (szs.LevenshteinDistances if ascii_only else szs.LevenshteinDistancesUTF8)(capabilities=scope)
    if kind == "table":
        rows, out = sz.Strs(first), np.zeros((len(first), len(second)), np.uint64)
        return [
            (
                lambda n: engine(rows, columns, device=scope, out=out),
                lambda found: [int(value) for value in out.ravel()],
            )
        ]

    # It has no distance of two strings, only of one list to another, so here it does a whole list in one call.
    def closest(n):
        found = []
        for query in first[:n]:
            edits = engine(sz.Strs([query]), columns, device=scope)[0]
            best = int(edits.argmin())
            found.append(best if limit is None or edits[best] <= limit else None)
        return found

    def duplicates(n):
        found = []
        for row in spread(len(first), n):
            if row + 1 < len(first):
                edits = engine(sz.Strs([first[row]]), columns[row + 1 :], device=scope)[0]
                found += [[row, row + 1 + int(at), int(edits[at])] for at in np.flatnonzero(edits <= limit)]
        return found

    return [(duplicates, list, len(first))] if kind == "duplicates" else [(closest, list)]


PYTHON = {
    "ludishtein-match": ludishtein_match,
    "RapidFuzz": rapidfuzz,
    "Levenshtein": levenshtein,
    "jellyfish": jellyfish,
    "polyleven": polyleven,
    "editdistance": editdistance,
    "edlib": edlib,
    "symspellpy": symspellpy,
    "SymSpellCppPy": symspellcpppy,
    "pyxDamerauLevenshtein": pyxdameraulevenshtein,
    "thefuzz": thefuzz,
    "textdistance": textdistance,
    "stringzillas-cpus": stringzilla,
    "pyspellchecker": pyspellchecker,
    "editdistpy": editdistpy,
    "nltk": nltk,
    "rustfuzz": rustfuzz,
}
CPP = (
    "ludishtein-match",
    "rapidfuzz-cpp",
    "edlib",
    "StringZilla",
    "WFA2-lib",
    "symspell-c99",
    "seqan3",
    "liblevenshtein-cpp",
    "levenshtein.c",
)
# The language that does the work, as each package's own page says.
WRITTEN = {
    "ludishtein-match": "C++",
    "RapidFuzz": "C++",
    "Levenshtein": "C++",
    "jellyfish": "Rust",
    "polyleven": "C",
    "editdistance": "C++",
    "edlib": "C++",
    "symspellpy": "Python",
    "pyxDamerauLevenshtein": "Cython",
    "thefuzz": "Python",
    "textdistance": "Python",
    "stringzillas-cpus": "C++",
    "pyspellchecker": "Python",
    "editdistpy": "Rust",
    "nltk": "Python",
    "rustfuzz": "Rust",
    "rapidfuzz-cpp": "C++",
    "StringZilla": "C++",
    "SymSpellCppPy": "C++",
    "WFA2-lib": "C",
    "symspell-c99": "C",
    "seqan3": "C++",
    "liblevenshtein-cpp": "C++",
    "levenshtein.c": "C",
}
