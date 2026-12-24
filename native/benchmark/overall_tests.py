"""The tests of overall.py: lists of strings, and what is asked about them."""

from overall_packages import MEASURES, RATIOS


def text_pairs(kind):
    """The same pairs as `textPairs` in compare/tasks.mjs, for the same questions in every language, and paragraphs
    besides. In turn: mistyped, its words in another order, some of its words missing, and another text altogether."""
    state = 20261223 + len(kind) * 5
    starts = ("b", "c", "d", "f", "g", "h", "k", "l", "m", "n", "p", "r", "s", "t", "v", "st", "tr", "ch", "sh", "pl")
    vowels = ("a", "e", "i", "o", "u", "ai", "ou", "ea")

    def below(count):
        nonlocal state
        state = (state * 1664525 + 1013904223) & 0xFFFFFFFF
        return state / 2**32 * count

    def pick(items):
        return items[int(below(len(items)))]

    def word(syllables):
        out = "".join(pick(starts) + pick(vowels) for _ in range(syllables))
        return out + pick(starts) if below(1) < 0.3 else out

    def sentence():
        return " ".join([word(1 + int(below(3))) for _ in range(8 + int(below(7)))])

    def mistype(text, edits):
        for _ in range(edits):
            at, how = int(below(len(text) + 1)), below(1)
            if how < 0.3 and len(text) > 2:
                text = text[:at] + text[at + 1 :]
            elif how < 0.6:
                text = text[:at] + pick("abcdefghijklmnopqrstuvwxyz") + text[at:]
            elif how < 0.85:
                text = text[:at] + pick("abcdefghijklmnopqrstuvwxyz") + text[at + 1 :]
            elif 0 < at < len(text):
                text = text[: at - 1] + text[at] + text[at - 1] + text[at + 1 :]
        return text

    make = {
        "words": lambda: word(2 + int(below(2))),
        "names": lambda: f"{word(1 + int(below(3)))} {word(2 + int(below(2)))}",
        "sentences": sentence,
        "paragraphs": lambda: " ".join(sentence() for _ in range(5)),
    }[kind]
    pairs = []
    for i in range(1000):
        one = make()
        parts = one.split(" ")
        if i % 4 == 3:
            other = make()
        elif i % 4 == 1 and len(parts) > 1:
            other = mistype(" ".join([*parts[1:], parts[0]]), 1)
        elif i % 4 == 2 and len(parts) > 2:
            other = " ".join(part for at, part in enumerate(parts) if at % 3 != 1)
        else:
            other = mistype(one, max(1, int(len(one) / 12 + 0.5)))
        pairs.append((one, other))
    return [one for one, _ in pairs], [other for _, other in pairs]


def make_tests(shared):
    rnd, mistype = shared.rnd, shared.mistype
    lists, tests = {}, []

    def test(job, name, kind, first, second=None, limit=None, hint=None):
        second = first if second is None else second
        places = []
        for strings in (first, second):
            key = next((key for key, known in lists.items() if known is strings), None)
            if key is None:
                key = str(len(lists))
                lists[key] = strings
            places.append(key)
        tests.append(
            {
                "job": job,
                "name": name,
                "kind": kind,
                "limit": limit,
                "hint": hint,
                "first": places[0],
                "second": places[1],
            }
        )

    made_up, english, japanese = shared.some_words(10000), shared.real("english"), shared.real("japanese")
    for title, words in (
        ("10,000 made-up words", made_up),
        (f"{len(english):,} English words", english),
        (f"{len(japanese):,} Japanese words", japanese),
    ):
        queries = shared.queries_for(words, 1000)
        test("list", f"{title}, within 2", "closest", queries, words, 2)
        if words is not japanese:
            test("list", f"{title}, no limit", "closest", queries, words)
        if words is english:
            test("list", f"{title}, within 1", "closest", queries, words, 1)
            test("list", f"{title}, within 2, a swap as one edit", "closest_osa", queries, words, 2)
            test("list", f"{title}, within 2, without an index", "closest_once", queries, words, 2)

    for length in (10, 100, 1000):
        edits = max(1, length // 16)
        first, other = shared.strings_of(length, shared.PAIRS), shared.strings_of(length, shared.PAIRS)
        close = [mistype(string, edits) for string in first]
        test("strings", f"{length:,} random characters", "distance", first, other, hint=length)
        test("strings", f"{length:,} characters with typos", "distance", first, close, hint=edits)
        limit = 2 * edits
        mixed = [close[i] if i % 2 else other[i] for i in range(shared.PAIRS)]
        test("limits", f"{length:,} characters, within {limit}", "distance", first, mixed, limit, edits)
        test("edits", f"{length:,} characters with typos", "edits", first, close, hint=edits)
        if length == 100:
            test("edits", f"{length:,} random characters", "edits", first, other, hint=length)
        if length < 1000:
            swapped = []
            for string in close:
                at = rnd.randrange(len(string) - 1)
                swapped.append(string[:at] + string[at + 1] + string[at] + string[at + 2 :])
            test("strings", f"{length:,} characters with typos, a swap as one edit", "osa", first, swapped)

    texts = {kind: text_pairs(kind) for kind in ("words", "names", "sentences", "paragraphs")}
    for kind in (*MEASURES, *RATIOS):
        for title, (one, other) in texts.items():
            if kind in RATIOS and title == "words":
                continue
            # The Hamming distance only compares strings of the same length.
            same = [b[: len(a)].ljust(len(a), "x") for a, b in zip(one, other)]
            test("scores", f"{kind}, two {title}", kind, one, same if kind == "hamming_distance" else other)
    # TheFuzz does not tell capitals from small letters in a ranking.
    names = [name.lower() for name in shared.names(10000)]
    typos = [mistype(name, 2) for name in rnd.sample(names, shared.PAIRS)]
    for size in (1000, 10000):
        some = names[:size]
        queries = [
            mistype(name if i % 2 else " ".join(reversed(name.split())), 1)
            for i, name in enumerate(rnd.choices(some, k=shared.PAIRS))
        ]
        for kind in ("weighted_ratio", "ratio", "similarity"):
            for count in (1, 5):
                test(
                    "scores",
                    f"the {'best' if count == 1 else '5 best'} of {size:,} names, {kind}",
                    f"best {kind}",
                    queries,
                    some,
                    limit=count,
                )
    for kind in ("edits", "blocks"):
        for title in ("words", "names", "sentences"):
            test(
                "edits", f"{'edit operations' if kind == 'edits' else 'edit blocks'}, two {title}", kind, *texts[title]
            )

    test("batches", f"near-duplicates in {len(english):,} English words, within 1", "duplicates", english, limit=1)
    test(
        "batches",
        "near-duplicates in 10,000 names, within 2",
        "duplicates",
        list(dict.fromkeys(names[:9000] + typos)),
        limit=2,
    )
    for length in (10, 100):
        test(
            "batches",
            f"{length} random characters, 100 x 100 table",
            "table",
            shared.strings_of(length, 100),
            shared.strings_of(length, 100),
        )
    test("batches", "names, 100 x 100 table", "table", names[:100], names[100:200])
    test("batches", "names, 100 x 100 table, a swap as one edit", "table_osa", names[:100], names[100:200])
    return lists, tests
