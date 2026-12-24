"""The loops that a careful person writes around a package's distance or score, for packages that have no function for
the test. They are the same loops as for npm packages and Rust crates: the best so far is the limit for the next word,
and a word whose length alone rules it out is skipped."""

from bisect import insort

# CALL is the package's own call. It is written into the loop because a function around it would take time as well.
CLOSEST = """
def loop(queries, words, limit):
    found, longest = [], max(map(len, words))
    for query in queries:
        size, best = len(query), None
        most = max(size, longest) if limit is None else limit
        for index, word in enumerate(words):
            if -most <= len(word) - size <= most:
                edits = CALL
                if 0 <= edits <= most:
                    best = index
                    if not edits:
                        break
                    most = edits - 1
        found.append(best)
    return found
"""
DUPLICATES = """
def loop(rows, words, most):
    found = []
    for row in rows:
        query = words[row]
        size = len(query)
        for index, word in enumerate(words[row + 1 :], row + 1):
            if -most <= len(word) - size <= most:
                edits = CALL
                if 0 <= edits <= most:
                    found.append([row, index, edits])
    return found
"""
BEST = """
def loop(queries, words, count):
    found = []
    for query in queries:
        best, least = [], 0
        for index, word in enumerate(words):
            score = CALL
            if score > least or len(best) < count:
                insort(best, (-score, index))
                del best[count:]
                if len(best) == count:
                    least = -best[-1][0]
        found.append([index for _, index in best])
    return found
"""


def written(loop, expression, call):
    names = {"call": call, "insort": insort}
    exec(loop.replace("CALL", expression), names)
    return names["loop"]


def spread(size, count):
    """The numbers of `count` rows of a list, evenly spread over it."""
    return [(2 * i + 1) * size // (2 * count) for i in range(count)]


def looped(kind, limit, first, second, call, within="call(query, word)", swaps=False):
    """A test of a list, with a loop. `within` is the call with the limit `most`, for a package that takes one, and
    `swaps` is for a call that counts a swap as one edit. Its result may be anything above the limit, or below 0."""
    if kind in (("closest_osa",) if swaps else ("closest", "closest_once")):
        closest = written(CLOSEST, within, call)
        return [(lambda n: closest(first[:n], second, limit), list)]
    if kind == "duplicates" and not swaps:
        duplicates = written(DUPLICATES, within, call)
        return [(lambda n: duplicates(spread(len(first), n), first, limit), list, len(first))]
    if kind == ("table_osa" if swaps else "table"):
        return [
            (
                lambda n: [[call(first[row], column) for column in second] for row in spread(len(first), n)],
                lambda found: [value for row in found for value in row],
                len(first),
            )
        ]
    return None


def ranked(count, first, second, call, expression):
    """The indices of the highest scores, with a loop. `expression` is the call, and `least` the lowest useful score."""
    best = written(BEST, expression, call)
    return [(lambda n: best(first[:n], second, count), list)]
