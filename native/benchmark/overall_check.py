"""Counts the results in overall.py that are wrong."""

from overall_loops import spread
from overall_packages import WHOLE, rapidfuzz_scorers


class Checker:
    """Counts the results that are wrong, by comparing them with RapidFuzz's."""

    def __init__(self, lists):
        self.lists, self.known = lists, {}

    def scorer(self, kind):
        return rapidfuzz_scorers().get(
            {"table_osa": "osa", "closest_osa": "osa"}.get(kind, kind), rapidfuzz_scorers()["distance"]
        )

    def expected(self, number, test):
        from rapidfuzz import process

        if number not in self.known:
            first, second, kind = self.lists[test["first"]], self.lists[test["second"]], test["kind"]
            if kind.startswith("closest"):
                self.known[number] = [
                    found and found[1]
                    for found in (
                        process.extractOne(query, second, scorer=self.scorer(kind), score_cutoff=test["limit"])
                        for query in first
                    )
                ]
            elif kind.startswith("best "):
                self.known[number] = [
                    [
                        found[1]
                        for found in process.extract(query, second, scorer=self.scorer(kind[5:]), limit=test["limit"])
                    ]
                    for query in first
                ]
            elif kind == "duplicates":
                found = process.Matcher(first, self.scorer(kind)).within(
                    score_cutoff=test["limit"], exclude_self=True, workers=-1
                )
                self.known[number] = sorted(
                    [int(a), int(b), int(s)]
                    for a, b, s in zip(found.query_indices, found.indices, found.scores)
                    if a < b
                )
            elif kind in WHOLE:
                self.known[number] = process.cdist(first, second, scorer=self.scorer(kind)).ravel().tolist()
            else:
                self.known[number] = [self.scorer(kind)(a, b) for a, b in zip(first, second)]
        return self.known[number]

    def wrong(self, number, test, found, whole_numbers, items):
        first, second, kind, limit = self.lists[test["first"]], self.lists[test["second"]], test["kind"], test["limit"]
        expected = self.expected(number, test)
        near = lambda a, b: a == round(b) if whole_numbers else abs(a - b) <= 1e-6 * max(1, abs(b))
        if kind in WHOLE:
            if items < len(first):
                rows = spread(len(first), items)
                if kind == "duplicates":
                    done = set(rows)
                    expected = [pair for pair in expected if pair[0] in done]
                else:
                    expected = [value for row in rows for value in expected[row * len(second) :][: len(second)]]
            return sum(a != b for a, b in zip(found, expected)) + abs(len(found) - len(expected))
        if kind.startswith("closest"):
            return sum(
                best is not None
                if index is None
                else best is None or self.scorer(kind)(first[i], second[index]) != best
                for i, (index, best) in enumerate(zip(found, expected))
            )
        if kind.startswith("best "):  # Which of two equal scores comes first is each package's own rule.
            scorer = self.scorer(kind[5:])
            scored = [[scorer(first[i], second[index]) for index in one] for i, one in enumerate(found)]
            return sum(
                len(one) != len(best) or not all(near(round(a) if whole_numbers else a, b) for a, b in zip(one, best))
                for one, best in zip(scored, expected)
            )
        if kind == "blocks":
            return sum(
                rebuilt(blocks, first[i], second[i]) != distance
                for i, (blocks, distance) in enumerate(zip(found, expected))
            )
        if kind == "edits":
            return sum(
                len(edits) != distance or applied(edits, first[i], second[i]) != second[i]
                for i, (edits, distance) in enumerate(zip(found, expected))
            )
        if limit is not None:
            return sum(min(a, limit + 1) != min(b, limit + 1) for a, b in zip(found, expected))
        return sum(not near(a, b) for a, b in zip(found, expected))


def applied(edits, source, target):
    out, done = [], 0
    for kind, at, place in edits:
        out.append(source[done:at])
        if kind != "delete":
            out.append(target[place])
        done = at + (kind != "insert")
    return "".join(out) + source[done:]


def rebuilt(blocks, source, target):
    """How many edits the blocks have, or None if they do not turn one string into the other."""
    at = to = edits = 0
    for kind, start, end, first, last in blocks:
        same = source[start:end] == target[first:last]
        if (
            (start, first) != (at, to)
            or same != (kind == "equal")
            or (kind == "replace" and end - start != last - first)
        ):
            return None
        at, to = end, last
        edits += 0 if same else max(end - start, last - first)
    return edits if (at, to) == (len(source), len(target)) else None
