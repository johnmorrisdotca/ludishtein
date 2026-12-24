"""Compares the speed of the Python version with RapidFuzz, on real and on generated lists, and compares all results.

    python native/benchmark/benchmark.py [part ...] [--only text] [--package folder] [--lists folder] [--out folder]

The parts are lookup, several, duplicates, pairs, tables and ranking. Without any it runs them all, each in a process of
its own, and writes one JSON file for each. RapidFuzz and NumPy have to be installed. `--package` is a folder with a
built `ludishtein_match` in it, for when that is not installed. `--lists` is a folder with english.txt and japanese.txt,
`site` of this repository if it is left out. `run.sh` in this folder sets up all of it.

RapidFuzz is measured in every way that it documents for a job, and the fastest one counts. The packages take turns, and
each time is the median of the rounds. On one core it is the processor time of the thread, which other programs on the
computer affect the least. On all cores it is wall-clock time.
"""

import argparse
import gzip
import json
import os
import platform
import random
import statistics
import subprocess
import sys
import time
from functools import partial
from pathlib import Path

TOP = Path(__file__).resolve().parents[2]
LISTS = Path(os.environ.get("BENCHMARK_LISTS", TOP / "site"))
LETTERS = "abcdefghijklmnopqrstuvwxyz"
ROUNDS, EACH = 5, 0.03
PAIRS = 1000  # Different ones, in every test of two strings. Repeating a few pairs would make some methods look faster.
rnd = random.Random(20261223)


def load():
    """How busy the computer is. Windows does not say."""
    return round(os.getloadavg()[0], 1) if hasattr(os, "getloadavg") else None


def made_up(syllables):
    starts = ["b", "c", "d", "f", "g", "h", "k", "l", "m", "n", "p", "r", "s", "t", "v", "st", "tr", "ch", "sh", "pl"]
    vowels = ["a", "e", "i", "o", "u", "ai", "ou", "ea"]
    word = "".join(rnd.choice(starts) + rnd.choice(vowels) for _ in range(syllables))
    return word + rnd.choice(starts) if rnd.random() < 0.3 else word


def mistype(text, edits, letters=LETTERS):
    for _ in range(edits):
        at, how = rnd.randrange(len(text) + 1), rnd.random()
        if how < 0.3 and len(text) > 2:
            text = text[:at] + text[at + 1 :]
        elif how < 0.6:
            text = text[:at] + rnd.choice(letters) + text[at:]
        else:
            text = text[:at] + rnd.choice(letters) + text[at + 1 :]
    return text


def some_words(size):
    words = set()
    while len(words) < size:
        words.add(made_up(rnd.randint(1, 4)))
    words = sorted(words)
    rnd.shuffle(words)
    return words


def real(name):
    file = TOP / "compare" / "scowl" / "words.txt.gz" if name == "scowl" else LISTS / f"{name}.txt"
    if not file.exists():
        return None
    data = file.read_bytes()
    text = (gzip.decompress(data) if file.suffix == ".gz" else data).decode("utf-8")
    return list(dict.fromkeys(filter(None, text.split("\n"))))


def queries_for(words, count):
    """Queries as somebody might type them, all different: nine in ten are one or two typos from a word in the list."""
    letters = "".join(sorted({letter for word in rnd.sample(words, min(len(words), 2000)) for letter in word}))
    known, queries = set(words), set()
    while len(queries) < count:
        word = rnd.choice(words)
        word = (
            mistype(word, rnd.randint(1, 2), letters)
            if rnd.random() < 0.9
            else "".join(rnd.choice(letters) for _ in word)
        )
        if word and word not in known:
            queries.add(word)
    queries = sorted(queries)
    rnd.shuffle(queries)
    return queries


def lists():
    found = {"English words": real("english"), "Japanese words": real("japanese"), "words from SCOWL": real("scowl")}
    found = {f"{len(words):,} {name}": words for name, words in found.items() if words}
    for size in (1000, 10000, 100000):
        found[f"{size:,} made-up words"] = some_words(size)
    found["10,000 order numbers"] = [f"INV-2026-{number:06}" for number in rnd.sample(range(1000000), 10000)]
    return found


def names(count):
    found = {}
    while len(found) < count:
        found[f"{made_up(rnd.randint(1, 3))} {made_up(rnd.randint(2, 3))}".title()] = None
    return list(found)


def sentences(count):
    words = real("english") or some_words(5000)
    return [" ".join(rnd.choice(words) for _ in range(rnd.randint(8, 16))) for _ in range(count)]


class Benchmark:
    def __init__(self, part, only):
        self.part, self.only, self.rows = part, only, []

    def run(self, name, unit, per, cores, calls, check=None):
        """`calls` has a call for each package, ours first. `check` turns what each returns into plain results."""
        if self.only not in name:
            return
        clock = time.thread_time if cores == 1 else time.perf_counter
        results = [(check or list)(call()) for call in calls.values()]
        same = all(alike(results[0], other) for other in results[1:])
        times = {who: [] for who in calls}
        for _ in range(ROUNDS):
            for who, call in calls.items():
                started, done, spent = clock(), 0, 0.0
                while spent < EACH:
                    call()
                    done += 1
                    spent = clock() - started
                times[who].append(spent / done * per)
        ours, *others = (statistics.median(rounds) for rounds in times.values())
        rest = dict(zip(list(calls)[1:], others))
        best = min(rest, key=rest.get)
        row = {
            "name": name,
            "unit": unit,
            "cores": cores,
            "ours": ours,
            "others": rest,
            "fastest": best,
            "times": rest[best] / ours,
            "same": same,
        }
        row["spread"] = max((max(rounds) - min(rounds)) / statistics.median(rounds) for rounds in times.values())
        self.rows.append(row)
        wrong = "" if same else "   RESULTS DIFFER"
        where = "1 core " if cores == 1 else "all    "
        print(
            f"  {name:62}{where}{ours:>12,.1f}{rest[best]:>13,.1f}  {best:10}{row['times']:>8.2f}x  {unit}{wrong}",
            flush=True,
        )


def alike(one, other):
    """RapidFuzz returns scores in single precision by default, and is slower in double precision."""
    if len(one) != len(other):
        return False
    return all(a == b or (isinstance(a, float) and abs(a - b) <= 1e-6 * max(1, abs(a))) for a, b in zip(one, other))


def cores_and_workers():
    return ((1, 1, 1), (os.cpu_count(), None, -1))


def from_topk(found):
    return [
        None if index < 0 else (int(index), float(score))
        for row, scores in zip(found.indices, found.scores)
        for index, score in zip(row, scores)
    ]


def lookup(benchmark, lm, process, distance):
    for title, words in lists().items():
        queries = queries_for(words, 4000 if len(words) < 50000 else 2000 if len(words) < 200000 else 400)
        ours, theirs = lm.Matcher(words), process.Matcher(words, distance)
        check = lambda found: (
            [None if m is None else (m[1], float(m[2])) for m in found] if isinstance(found, list) else from_topk(found)
        )
        for limit in (1, 2, None):
            name = f"{title}, {'no limit' if limit is None else f'within {limit}'}"
            some = queries if limit is not None else queries[:200]
            few = some[: 1000 if len(words) < 20000 else 100]
            one = lambda found: [
                None if m is None else (m[2], float(m[1])) if m.__class__ is tuple else (m.index, float(m.distance))
                for m in found
            ]
            benchmark.run(
                f"{name}, one call for each word",
                "us per word",
                1e6 / len(few),
                1,
                {
                    "ours": lambda: [ours.closest(word, limit) for word in few],
                    "extractOne": lambda: [
                        process.extractOne(word, words, scorer=distance, score_cutoff=limit) for word in few
                    ],
                    "Matcher": lambda: [theirs.topk([word], score_cutoff=limit) for word in few],
                },
                lambda found: [from_topk(m)[0] for m in found] if hasattr(found[0], "scores") else one(found),
            )
            for cores, threads, workers in cores_and_workers():
                ways = {"Matcher": None, "hint 2": 2} if limit is None else {"Matcher": None}
                benchmark.run(
                    f"{name}, all in one call",
                    "us per word",
                    1e6 / len(some),
                    cores,
                    {
                        "ours": lambda: ours.closest_many(some, limit, threads=threads),
                        **{
                            way: partial(theirs.topk, some, k=1, score_cutoff=limit, score_hint=hint, workers=workers)
                            for way, hint in ways.items()
                        },
                    },
                    check,
                )
        benchmark.run(
            f"{title}, building the index",
            "ms",
            1e3,
            1,
            {"ours": lambda: lm.Matcher(words), "Matcher": lambda: process.Matcher(words, distance)},
            lambda made: [],
        )
        if "English" in title:
            for count in (1, 2, 5, 10, 20, 50):
                few = queries[:count]
                benchmark.run(
                    f"{title}, creating the matcher and {count} lookup{'s' if count > 1 else ''} within 2",
                    "ms",
                    1e3,
                    1,
                    {
                        "ours": lambda: [made.closest(word, 2) for made in [lm.Matcher(words)] for word in few],
                        "extractOne": lambda: [
                            process.extractOne(word, words, scorer=distance, score_cutoff=2) for word in few
                        ],
                        "Matcher": lambda: from_topk(process.Matcher(words, distance).topk(few, score_cutoff=2)),
                    },
                    lambda found: [
                        None
                        if m is None
                        else (m[2], float(m[1]))
                        if len(m) == 3 and m.__class__ is tuple
                        else (m.index, float(m.distance))
                        if hasattr(m, "distance")
                        else m
                        for m in found
                    ],
                )
        few = queries[:20]
        benchmark.run(
            f"{title}, one word within 2, without an index",
            "us",
            1e6 / len(few),
            1,
            {
                "ours": lambda: [lm.closest(word, words, 2) for word in few],
                "extractOne": lambda: [
                    process.extractOne(word, words, scorer=distance, score_cutoff=2) for word in few
                ],
            },
            lambda found: [
                None if m is None else (m[2], float(m[1])) if m.__class__ is tuple else (m.index, float(m.distance))
                for m in found
            ],
        )


def several(benchmark, lm, process, distance):
    for title, words in lists().items():
        queries = queries_for(words, 200)
        ours, theirs = lm.Matcher(words), process.Matcher(words, distance)
        for limit in (2, None):

            def check(found):
                if isinstance(found, list):
                    return [
                        pair
                        for matches in found
                        for pair in ([(m.index, float(m.distance)) for m in matches] + [None] * 5)[:5]
                    ]
                return from_topk(found)

            benchmark.run(
                f"{title}, the five closest, {'no limit' if limit is None else f'within {limit}'}",
                "us per word",
                1e6 / len(queries),
                1,
                {
                    "ours": lambda: [ours.search(word, 5, limit) for word in queries],
                    "Matcher": partial(theirs.topk, queries, k=5, score_cutoff=limit),
                },
                check,
            )


def duplicates(benchmark, lm, process, distance):
    found = {name: words for name, words in lists().items() if len(words) < 30000}
    entries = names(9000)
    found["10,000 names"] = entries + [mistype(rnd.choice(entries), rnd.randint(1, 3)) for _ in range(1000)]
    for title, words in found.items():
        for limit in (1, 2):
            for cores, threads, workers in cores_and_workers():
                benchmark.run(
                    f"{title}, pairs within {limit}",
                    "ms",
                    1e3,
                    cores,
                    {
                        "ours": lambda: lm.near_duplicates(words, limit, threads=threads),
                        "Matcher": lambda: process.Matcher(words, distance).within(
                            score_cutoff=limit, exclude_self=True, workers=workers
                        ),
                    },
                    lambda pairs: (
                        [tuple(pair) for pair in pairs]
                        if isinstance(pairs, list)
                        else sorted(
                            (int(a), int(b), int(s))
                            for a, b, s in zip(pairs.query_indices, pairs.indices, pairs.scores)
                            if a < b
                        )
                    ),
                )


def measures(lm):
    from rapidfuzz import distance as d
    from rapidfuzz import fuzz

    return {
        "distance": (lm.distance, d.Levenshtein.distance),
        "osa_distance": (lm.osa_distance, d.OSA.distance),
        "damerau_distance": (lm.damerau_distance, d.DamerauLevenshtein.distance),
        "indel_distance": (lm.indel_distance, d.Indel.distance),
        "lcs_length": (lm.lcs_length, d.LCSseq.similarity),
        "hamming_distance": (lm.hamming_distance, d.Hamming.distance),
        "similarity": (lm.similarity, d.Levenshtein.normalized_similarity),
        "jaro": (lm.jaro, d.Jaro.similarity),
        "jaro_winkler": (lm.jaro_winkler, d.JaroWinkler.similarity),
        "ratio": (lm.ratio, fuzz.ratio),
        "quick_ratio": (lm.quick_ratio, fuzz.QRatio),
        "partial_ratio": (lm.partial_ratio, fuzz.partial_ratio),
        "token_sort_ratio": (lm.token_sort_ratio, fuzz.token_sort_ratio),
        "token_set_ratio": (lm.token_set_ratio, fuzz.token_set_ratio),
        "token_ratio": (lm.token_ratio, fuzz.token_ratio),
        "partial_token_sort_ratio": (lm.partial_token_sort_ratio, fuzz.partial_token_sort_ratio),
        "partial_token_set_ratio": (lm.partial_token_set_ratio, fuzz.partial_token_set_ratio),
        "partial_token_ratio": (lm.partial_token_ratio, fuzz.partial_token_ratio),
        "weighted_ratio": (lm.weighted_ratio, fuzz.WRatio),
    }


def strings_of(length, count):
    return ["".join(rnd.choice(LETTERS) for _ in range(length)) for _ in range(count)]


def pairs(benchmark, lm, process, distance):
    kinds = {}
    for length in (5, 10, 31, 64, 100, 256, 1000, 4000):
        first = strings_of(length, PAIRS)
        kinds[f"{length:,} random characters"] = first, strings_of(length, PAIRS)
        if length > 5:
            kinds[f"{length:,} characters with typos"] = first, [mistype(text, max(1, length // 16)) for text in first]
    for title, (first, second) in kinds.items():
        both = list(zip(first, second))
        assert len(set(both)) >= PAIRS
        typos = len(first[0]) // 16 + 1
        for name, (mine, theirs) in list(measures(lm).items())[:2]:
            hinted = name == "distance"  # Of the two, RapidFuzz takes a score_hint for this one only.
            benchmark.run(
                f"{name}, {title}, one call for each pair",
                "ns per pair",
                1e9 / len(both),
                1,
                {
                    "ours": lambda: [mine(a, b) for a, b in both],
                    "one call": lambda: [theirs(a, b) for a, b in both],
                    **({"hint": lambda: [theirs(a, b, score_hint=typos) for a, b in both]} if hinted else {}),
                },
            )
            for cores, threads, workers in cores_and_workers():
                benchmark.run(
                    f"{name}, {title}, a list of pairs",
                    "ns per pair",
                    1e9 / len(both),
                    cores,
                    {
                        "ours": lambda: lm.score_pairs(mine, first, second, threads=threads),
                        "cpdist": partial(process.cpdist, first, second, scorer=theirs, workers=workers),
                        **(
                            {
                                "hint": partial(
                                    process.cpdist, first, second, scorer=theirs, workers=workers, score_hint=typos
                                )
                            }
                            if hinted
                            else {}
                        ),
                    },
                )


def tables(benchmark, lm, process, distance):
    # Every measure on words, names and sentences, in all three ways to call it.
    words = real("english") or some_words(5000)
    kinds = {"words": rnd.sample(words, PAIRS), "names": names(PAIRS), "sentences": sentences(PAIRS)}
    for title, first in kinds.items():
        second = [
            mistype(text, max(1, len(text) // 10)) if i % 2 else rnd.choice(first) for i, text in enumerate(first)
        ]
        both = list(zip(first, second))
        assert len(set(both)) >= PAIRS
        rows, columns = first[:100], second[:100]
        for name, (mine, theirs) in measures(lm).items():
            benchmark.run(
                f"{name}, two {title}, one call for each pair",
                "ns per pair",
                1e9 / len(both),
                1,
                {"ours": lambda: [mine(a, b) for a, b in both], "one call": lambda: [theirs(a, b) for a, b in both]},
            )
            exact = lambda found: list(found) if isinstance(found, memoryview) else found.ravel().tolist()
            benchmark.run(
                f"{name}, two {title}, a list of pairs",
                "ns per pair",
                1e9 / len(both),
                1,
                {
                    "ours": lambda: lm.score_pairs(mine, first, second),
                    "cpdist": partial(process.cpdist, first, second, scorer=theirs),
                },
                exact,
            )
            for cores, threads, workers in cores_and_workers():
                benchmark.run(
                    f"{name}, two {title}, 100 x 100 table",
                    "ns per pair",
                    1e9 / len(rows) / len(columns),
                    cores,
                    {
                        "ours": lambda: lm.score_table(mine, rows, columns, threads=threads),
                        "cdist": partial(process.cdist, rows, columns, scorer=theirs, workers=workers),
                    },
                    lambda found: [value for row in found.tolist() for value in row],
                )
    for length, count in ((5, 1000), (10, 1000), (31, 500), (64, 300), (100, 200), (256, 100), (1000, 32), (3000, 32)):
        rows, columns = strings_of(length, count), strings_of(length, count)
        for cores, threads, workers in cores_and_workers():
            benchmark.run(
                f"distance, {length:,} random characters, {count:,} x {count:,} table",
                "ns per pair",
                1e9 / count / count,
                cores,
                {
                    "ours": lambda: lm.score_table(lm.distance, rows, columns, threads=threads),
                    "cdist": partial(process.cdist, rows, columns, scorer=distance, workers=workers),
                },
                lambda found: [value for row in found.tolist() for value in row],
            )


def ranking(benchmark, lm, process, distance):
    entries = names(10000)
    words = real("english") or some_words(10000)
    titles = sentences(2000)
    jobs = {
        "10,000 names": (entries, [mistype(name, 2) for name in rnd.sample(entries, 40)]),
        f"{len(words):,} English words": (words, queries_for(words, 40)),
        "2,000 sentences": (titles, [" ".join(rnd.sample(title.split(), 4)) for title in rnd.sample(titles, 20)]),
    }
    for title, (choices, queries) in jobs.items():
        for name in (
            "weighted_ratio",
            "ratio",
            "token_ratio",
            "token_sort_ratio",
            "token_set_ratio",
            "partial_ratio",
            "jaro_winkler",
            "similarity",
        ):
            mine, theirs = measures(lm)[name]
            ours, made = lm.Ranker(choices, mine), process.Matcher(choices, theirs)
            for count in (1, 5):
                # RapidFuzz rounds the last digit of some equal scores differently, which changes the order of those
                # entries. So each entry that was found is scored again, and its index is not compared.
                def check(found):
                    if isinstance(found, list):
                        found = [
                            (m.index, m.score) if hasattr(m, "score") else (m[2], m[1])
                            for matches in found
                            for m in (matches if isinstance(matches, list) else [matches])
                        ]
                    else:
                        found = from_topk(found)
                    each = len(found) // len(queries)
                    return [
                        value
                        for i, (index, score) in enumerate(found)
                        for value in (score, float(mine(queries[i // each], choices[index])))
                    ]

                ways = {
                    "Matcher": partial(made.topk, queries, k=count),
                    "extract": (lambda: [process.extractOne(text, choices, scorer=theirs) for text in queries])
                    if count == 1
                    else (lambda: [process.extract(text, choices, scorer=theirs, limit=5) for text in queries]),
                }
                benchmark.run(
                    f"{name}, {title}, best {'one' if count == 1 else 'five'}",
                    "us per query",
                    1e6 / len(queries),
                    1,
                    {
                        "ours": (lambda: [ours.best(text) for text in queries])
                        if count == 1
                        else (lambda: [ours.search(text, 5) for text in queries]),
                        **ways,
                    },
                    check,
                )
            benchmark.run(
                f"{name}, {title}, best one",
                "us per query",
                1e6 / len(queries),
                os.cpu_count(),
                {
                    "ours": lambda: ours.best_many(queries, threads=None),
                    "Matcher": partial(made.topk, queries, k=1, workers=-1),
                },
                check,
            )


PARTS = {part.__name__: part for part in (lookup, several, duplicates, pairs, tables, ranking)}


def main():
    options = argparse.ArgumentParser()
    options.add_argument("parts", nargs="*", help=", ".join(PARTS))
    options.add_argument("--only", default="")
    options.add_argument("--package")
    options.add_argument("--lists")
    options.add_argument("--out")
    given = options.parse_args()
    if unknown := [part for part in given.parts if part not in PARTS]:
        options.error(f"no such part: {', '.join(unknown)}")
    if given.lists:
        os.environ["BENCHMARK_LISTS"] = str(Path(given.lists).resolve())  # The processes started below read it.
        globals()["LISTS"] = Path(given.lists).resolve()
    if len(given.parts) != 1:
        for part in given.parts or PARTS:
            command = [sys.executable, __file__, part, "--only", given.only]
            for name in ("package", "out"):
                if getattr(given, name):
                    command += [f"--{name}", getattr(given, name)]
            subprocess.run(command, check=True)
        return
    if given.package:
        sys.path.insert(0, given.package)
    import ludishtein_match as lm
    import rapidfuzz
    from rapidfuzz import process
    from rapidfuzz.distance import Levenshtein

    part = given.parts[0]
    benchmark = Benchmark(part, given.only)
    before = load()
    print(
        f"{part}: ludishtein-match, the fastest call of RapidFuzz {rapidfuzz.__version__}, and how many times as long "
        f"that takes. Load {before} on {os.cpu_count()} cores."
    )
    PARTS[part](benchmark, lm, process, Levenshtein.distance)
    if given.out:
        made = {
            "part": part,
            "made": time.strftime("%Y-%m-%d"),
            "machine": f"{platform.system()} {platform.machine()}",
            "cores": os.cpu_count(),
            "python": platform.python_version(),
            "ours": lm.__version__,
            "rapidfuzz": rapidfuzz.__version__,
            "load": [before, load()],
            "rows": benchmark.rows,
        }
        Path(given.out).mkdir(parents=True, exist_ok=True)
        (Path(given.out) / f"{part}.json").write_text(json.dumps(made, indent=1, ensure_ascii=False) + "\n", "utf-8")


if __name__ == "__main__":
    main()
