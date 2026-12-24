"""Compares the speed of the Python version with StringZilla and RapidFuzz on edit distance, and checks every result.

    python native/benchmark/against_stringzilla.py [--only text] [--package folder] [--lists folder] [--out folder]

StringZilla compares every string of one list with every string of another in one call, so that is what is measured. Its
lists and its output array are created before the measurement. It counts bytes, which for these English words is the
same as characters. For the Japanese words it has an engine that counts code points, as this package does. `run.sh` in
this folder sets up all of it.

Its threads wait in a loop, which would take cores from the others. So on all cores each package runs in a process of
its own, in turns, and the time is the median of the turns.
"""

import argparse
import hashlib
import json
import os
import platform
import statistics
import subprocess
import sys
import time
from pathlib import Path

import benchmark as shared

LENGTHS = (5, 10, 20, 31, 64, 100, 256, 1000)
TURNS = 3


class Alone(shared.Benchmark):
    """One package, for the part where each has a process of its own."""

    def run(self, name, unit, per, cores, calls, check=None):
        if self.only not in name:
            return
        call = calls[self.part]
        digest = hashlib.sha256(json.dumps(check(call())).encode()).hexdigest()
        rounds = []
        for _ in range(shared.ROUNDS):
            started, done, spent = time.perf_counter(), 0, 0.0
            while spent < shared.EACH:
                call()
                done += 1
                spent = time.perf_counter() - started
            rounds.append(spent / done * per)
        self.rows.append(
            {"name": name, "unit": unit, "cores": cores, "time": statistics.median(rounds), "digest": digest}
        )


def rows(benchmark, everything, who):
    import ludishtein_match as lm
    import numpy as np
    import stringzilla as sz
    import stringzillas as szs
    from rapidfuzz import process
    from rapidfuzz.distance import Levenshtein

    scope = engine = points = None
    if who in (None, "stringzilla"):
        scope = szs.DeviceScope(cpu_cores=0 if everything else 1)
        engine, points = szs.LevenshteinDistances(capabilities=scope), szs.LevenshteinDistancesUTF8(capabilities=scope)
    cores, threads, workers = shared.cores_and_workers()[everything]
    flat = lambda found: [int(value) for value in np.asarray(found).ravel()]

    def table(title, unit, per, first, second, kind):
        ways = {
            "ours": lambda: lm.score_table(lm.distance, first, second, threads=threads),
            "rapidfuzz": lambda: process.cdist(first, second, scorer=Levenshtein.distance, workers=workers),
        }
        if scope is not None:
            one, other, out = sz.Strs(first), sz.Strs(second), np.zeros((len(first), len(second)), np.uint64)
            ways["stringzilla"] = lambda: kind(one, other, device=scope, out=out)
        benchmark.run(title, unit, per, cores, ways, flat)

    if not everything:
        for length in LENGTHS:
            for kind in ("random characters", "characters with typos"):
                first = shared.strings_of(length, shared.PAIRS)
                second = (
                    shared.strings_of(length, shared.PAIRS)
                    if kind == "random characters"
                    else [shared.mistype(text, max(1, length // 16)) for text in first]
                )
                both, out = list(zip(first, second)), np.zeros((1, 1), np.uint64)
                assert len(set(both)) >= shared.PAIRS
                ready = [(sz.Strs([a]), sz.Strs([b])) for a, b in both]
                benchmark.run(
                    f"{length:,} {kind}, one call for each pair",
                    "ns per pair",
                    1e9 / len(both),
                    1,
                    {
                        "ours": lambda: [lm.distance(a, b) for a, b in both],
                        "rapidfuzz": lambda: [Levenshtein.distance(a, b) for a, b in both],
                        "stringzilla": lambda: [int(engine(a, b, device=scope, out=out)[0, 0]) for a, b in ready],
                    },
                    flat,
                )
    for length in LENGTHS:
        count = 100 if length <= 256 else 32
        table(
            f"{length:,} random characters, {count} x {count} table",
            "ns per pair",
            1e9 / count / count,
            shared.strings_of(length, count),
            shared.strings_of(length, count),
            engine,
        )
    for size in (10000, 100000):
        words = [shared.strings_of(shared.rnd.randint(3, 14), 1)[0] for _ in range(size)]
        table(f"one word against {size:,}", "us", 1e6, [shared.mistype(words[77], 2)], words, engine)
    japanese = shared.real("japanese")
    if japanese:
        table(
            "Japanese words, 100 x 100 table",
            "ns per pair",
            1e9 / 10000,
            shared.rnd.sample(japanese, 100),
            shared.rnd.sample(japanese, 100),
            points,
        )


def main():
    options = argparse.ArgumentParser()
    options.add_argument("--only", default="")
    for name in ("--package", "--lists", "--out", "--alone"):
        options.add_argument(name)
    given = options.parse_args()
    if given.lists:
        shared.LISTS = Path(given.lists).resolve()
    if given.package:
        sys.path.insert(0, str(Path(given.package).resolve()))
    if given.alone:
        alone = Alone(given.alone, given.only)
        rows(alone, True, given.alone)
        print(json.dumps(alone.rows))
        return

    import ludishtein_match as lm
    import rapidfuzz
    import stringzilla

    before = shared.load()
    print(
        f"stringzilla: ludishtein-match, the faster of RapidFuzz {rapidfuzz.__version__} and StringZilla "
        f"{stringzilla.__version__}, and how many times as long that takes. Load {before} on {os.cpu_count()} cores.",
        flush=True,
    )
    benchmark = shared.Benchmark("stringzilla", given.only)
    rows(benchmark, False, None)
    command = [sys.executable, __file__, "--only", given.only]
    for name in ("package", "lists"):
        if getattr(given, name):
            command += [f"--{name}", getattr(given, name)]
    found = {who: [] for who in ("ours", "rapidfuzz", "stringzilla")}
    for _ in range(TURNS):
        for who, turns in found.items():
            turns.append(
                json.loads(
                    subprocess.run([*command, "--alone", who], check=True, stdout=subprocess.PIPE, text=True).stdout
                )
            )
    for i, first in enumerate(found["ours"][0]):
        ours, *others = (statistics.median(turn[i]["time"] for turn in turns) for turns in found.values())
        rest = dict(zip(("rapidfuzz", "stringzilla"), others))
        best = min(rest, key=rest.get)
        same = len({turn[i]["digest"] for turns in found.values() for turn in turns}) == 1
        benchmark.rows.append(
            {
                "name": first["name"],
                "unit": first["unit"],
                "cores": first["cores"],
                "ours": ours,
                "others": rest,
                "fastest": best,
                "times": rest[best] / ours,
                "same": same,
            }
        )
        print(
            f"  {first['name']:62}all    {ours:>12,.1f}{rest[best]:>13,.1f}  {best:10}{rest[best] / ours:>8.2f}x  "
            f"{first['unit']}{'' if same else '   RESULTS DIFFER'}",
            flush=True,
        )
    if given.out:
        made = {
            "part": "stringzilla",
            "made": time.strftime("%Y-%m-%d"),
            "machine": f"{platform.system()} {platform.machine()}",
            "cores": os.cpu_count(),
            "python": platform.python_version(),
            "ours": lm.__version__,
            "rapidfuzz": rapidfuzz.__version__,
            "stringzilla": stringzilla.__version__,
            "load": [before, shared.load()],
            "rows": benchmark.rows,
        }
        Path(given.out).mkdir(parents=True, exist_ok=True)
        (Path(given.out) / "stringzilla.json").write_text(
            json.dumps(made, indent=1, ensure_ascii=False) + "\n", "utf-8"
        )


if __name__ == "__main__":
    main()
