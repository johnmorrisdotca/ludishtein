"""Runs the same tests on many packages, for an overall ranking of the packages for Python or for C++.

    python native/benchmark/overall.py python [--thefuzz python] [--lists folder] [--out folder] [--quick]
    python native/benchmark/overall.py cpp --programs folder [--lists folder] [--out folder] [--quick]

The packages run on one core, each in a process of its own and in turns. A time is the processor time of all threads of
the process, and the median of the turns. Each package is used in the fastest way that its documentation shows. It takes
part in a test only if it has a function for it, or if its documentation shows how to do it.

There is one exception, the same as for npm packages and Rust crates. A package that has a distance and no function for
a list gets the loop that a careful person writes around it, to search a list, to find near-duplicates and to fill a
table. The loop keeps the best word so far, passes its distance on as the limit if the package takes one, and skips the
words whose length alone rules them out. A package with a score gets such a loop for the best of a list.

All results of the calls that are timed are compared with RapidFuzz's, not only a sample, and the number of different
ones is in the file. A slow package answers fewer questions, at least 20 of each test, and `items` in the file says how
many. For near-duplicates and tables these are words that are evenly spread over the list.

`run.sh` in this folder sets up all of it. TheFuzz needs an older RapidFuzz, so `--thefuzz` is the Python of an
environment of its own. `--quick` takes two turns instead of five and marks the results as a draft. `--keep folder`
saves what each package did in each turn, and a second run with the same folder goes on from there. With
`--minutes number` too, no package is started after that time, and the exit code is 3 if there is more to do.
"""

import argparse
import contextlib
import importlib.metadata
import json
import os
import platform
import statistics
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from overall_check import Checker
from overall_packages import CPP, PYTHON, WHOLE, WRITTEN
from overall_tests import make_tests

ROUNDS, EACH, MOST = 5, 0.05, 0.5


def timed(run, items):
    """The results for the first items, the processor time of each in seconds, and how many a slow package has done."""
    if items > 1:
        run(2)
        started, tried = time.process_time(), min(20, items)
        found = run(tried)
        spent = time.process_time() - started
        if spent > MOST:
            return found, spent / tried, tried
        whole = spent / tried * items
        if whole > 2 * MOST:
            items = max(20, int(MOST / whole * items))
    found = run(items)
    started, done, spent = time.process_time(), 0, 0.0
    while spent < EACH:
        run(items)
        done += 1
        spent = time.process_time() - started
    return found, spent / done / items, items


def one_package(name, file, results):
    """All tests with one package, in a process of its own. Prints the time of each way, in ns for each item."""
    data, times, plain = json.loads(Path(file).read_text("utf-8")), {}, {}
    for number, test in enumerate(data["tests"]):
        first, second = data["lists"][test["first"]], data["lists"][test["second"]]
        ways = PYTHON[name](test["kind"], test["limit"], test["hint"], first, second) or []
        for run, convert, *rows in ways:
            whole = test["kind"] in WHOLE
            found, each, items = timed(run, 1 if whole and not rows else len(first))
            times.setdefault(number, []).append(
                [each * (len(first) if rows else 1) * 1e9, items if rows or not whole else len(first)]
            )
            if results:
                plain.setdefault(number, []).append(convert(found))
    if results:
        Path(results).write_text(json.dumps(plain), "utf-8")
    versions = {}
    with contextlib.suppress(importlib.metadata.PackageNotFoundError):
        versions[name] = importlib.metadata.version(name)
    print(json.dumps({"times": times, "versions": versions}))


def computer():
    """The processor and the system, as a person would name them."""
    system, machine = platform.system(), platform.machine()
    if system == "Darwin":
        cpu = subprocess.run(
            ["sysctl", "-n", "machdep.cpu.brand_string"], check=True, stdout=subprocess.PIPE, text=True
        ).stdout.strip()
        return {"cpu": cpu, "system": f"macOS {platform.mac_ver()[0]}, {machine}"}
    if system == "Linux":
        models = [
            line.split(":")[1].strip()
            for line in Path("/proc/cpuinfo").read_text("utf-8").splitlines()
            if line.startswith("model name")
        ]
        return {
            "cpu": models[0] if models else machine,
            "system": f"{platform.freedesktop_os_release()['PRETTY_NAME']}, {machine}",
        }
    return {"cpu": platform.processor(), "system": f"{system} {platform.release()}, {machine}"}


def for_cpp(lists, tests):
    """The tests as lines, for a program without JSON: the lists, each with its length first, and then the tests."""
    lines = [str(len(lists))]
    for strings in lists.values():
        lines += [str(len(strings)), *strings]
    lines.append(str(len(tests)))
    for test in tests:
        wide = any(not string.isascii() for key in ("first", "second") for string in lists[test[key]])
        lines.append(
            " ".join(
                str(-1 if value is None else value)
                for value in (
                    test["kind"].replace(" ", "_"),
                    test["limit"],
                    test["hint"],
                    test["first"],
                    test["second"],
                    int(wide),
                )
            )
        )
    return "\n".join(lines) + "\n"


def main():
    options = argparse.ArgumentParser()
    options.add_argument("language", choices=("python", "cpp"))
    for name in ("--thefuzz", "--programs", "--lists", "--out", "--one", "--tests", "--results"):
        options.add_argument(name)
    options.add_argument("--quick", action="store_true")
    options.add_argument("--keep")
    options.add_argument("--minutes", type=float)
    given = options.parse_args()
    if given.one:
        one_package(given.one, given.tests, given.results)
        return

    import benchmark as shared

    if given.lists:
        shared.LISTS = Path(given.lists).resolve()
    lists, tests = make_tests(shared)
    for test in tests:
        if test["kind"] not in WHOLE and not test["kind"].startswith(("closest", "best ")):
            assert len(set(zip(lists[test["first"]], lists[test["second"]]))) >= shared.PAIRS, test["name"]
    before, checker, begun = shared.load(), Checker(lists), time.monotonic()
    with tempfile.TemporaryDirectory() as folder:
        file, results = Path(folder) / "tests", Path(folder) / "results"
        if given.language == "python":
            file.write_text(json.dumps({"lists": lists, "tests": tests}), "utf-8")
            commands = {
                name: [
                    given.thefuzz if name == "thefuzz" else sys.executable,
                    __file__,
                    "python",
                    "--one",
                    name,
                    "--tests",
                    str(file),
                ]
                for name in PYTHON
                if name != "thefuzz" or given.thefuzz
            }
        else:
            file.write_text(for_cpp(lists, tests), "utf-8")
            commands = {name: [str(Path(given.programs) / f"overall-{name.lower()}"), str(file)] for name in CPP}
        kept = Path(given.keep) if given.keep else Path(folder)
        kept.mkdir(parents=True, exist_ok=True)
        # Some packages use every core unless they are told not to.
        environment = {**os.environ, "RAYON_NUM_THREADS": "1"}
        times, wrong, versions = {}, {}, {}
        rounds = 2 if given.quick else ROUNDS
        for turn in range(rounds):
            for name, command in commands.items():
                saved = kept / f"{given.language}-{name.lower()}-{turn + 1}.json"
                if not saved.exists():
                    if given.minutes and time.monotonic() - begun > 60 * given.minutes:
                        sys.exit(3)
                    extra = [str(results)] if given.language == "cpp" else ["--results", str(results)]
                    made = json.loads(
                        subprocess.run(
                            command if turn else [*command, *extra],
                            check=True,
                            stdout=subprocess.PIPE,
                            text=True,
                            env=environment,
                        ).stdout.splitlines()[-1]
                    )
                    if not turn:
                        made["wrong"] = {
                            number: max(
                                checker.wrong(int(number), tests[int(number)], found, name == "thefuzz", items)
                                for found, (_, items) in zip(ways, made["times"][number])
                            )
                            for number, ways in json.loads(results.read_text("utf-8")).items()
                        }
                    saved.write_text(json.dumps(made), "utf-8")
                    print(f"turn {turn + 1} of {rounds}: {name}", file=sys.stderr, flush=True)
                made = json.loads(saved.read_text("utf-8"))
                versions.update(made["versions"])
                for number, ways in made["times"].items():
                    times.setdefault((int(number), name), []).append(ways)
                for number, count in made.get("wrong", {}).items():
                    wrong[int(number), name] = count
    jobs = {job: [] for job in ("list", "strings", "limits", "scores", "batches", "edits")}
    for number, test in enumerate(tests):
        found = {}
        for name in commands:
            turns = times.get((number, name))
            if not turns:
                continue
            ways = [
                (statistics.median(turn[way][0] for turn in turns), min(turn[way][1] for turn in turns))
                for way in range(len(turns[0]))
            ]
            best, items = min(ways)
            notes = ["scores in whole numbers"] if name == "thefuzz" else []
            part = items < len(lists[test["first"]])
            if part:
                notes.append("slow, so measured on part of the questions")
            found[name] = {
                "time": round(best, 2),
                "wrong": wrong[number, name],
                **({"items": items} if part else {}),
                **({"note": "; ".join(notes)} if notes else {}),
            }
        jobs[test["job"]].append({"test": test["name"], "results": found})
        fastest = min(one["time"] for one in found.values() if not one["wrong"])
        print(f"{test['job']:8}{test['name']}")
        for name, one in sorted(found.items(), key=lambda item: item[1]["time"]):
            wrong_ones = f"   WRONG: {one['wrong']}" if one["wrong"] else ""
            note = f"   {one['note']}" if "note" in one else ""
            print(f"        {name:24}{one['time']:>16,.1f} ns{one['time'] / fastest:>10.2f}{wrong_ones}{note}")
    if given.out:
        made = {
            "language": "Python" if given.language == "python" else "C++",
            "made": time.strftime("%Y-%m-%d"),
            "load": [before, shared.load()],
            **({"quick": True} if given.quick else {}),
            **computer(),
            "cores": os.cpu_count(),
            "versions": versions,
            "written": {name: WRITTEN[name] for name in commands},
            "jobs": jobs,
        }
        Path(given.out).mkdir(parents=True, exist_ok=True)
        (Path(given.out) / f"overall-{given.language}.json").write_text(
            json.dumps(made, indent=1, ensure_ascii=False) + "\n", "utf-8"
        )


if __name__ == "__main__":
    main()
