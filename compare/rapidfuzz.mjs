// RapidFuzz (https://github.com/rapidfuzz/RapidFuzz): C++ called from Python. This is the Python that benchmarks it, three ways:
//
//   many   As its guide to Matcher says is fastest: the list indexed once and a thousand search words given in one call, or
//          thousands of pairs in one call of process.cpdist. What is timed is the C++ and next to no Python.
//   all    The same on every core of the computer.
//   one    One call for each pair or search word, as a program that answers one person at a time uses it. The loop and the
//          call are Python's, so they are part of the time.
//
// Where its documentation has two functions for a job, both are timed and the faster one counts.
export const RAPIDFUZZ = `
import ctypes, json, math, platform, statistics, sys, time, unicodedata
import numpy, rapidfuzz
from rapidfuzz import fuzz, process
from rapidfuzz.distance import OSA, DamerauLevenshtein, Hamming, Indel, Jaro, JaroWinkler, LCSseq, Levenshtein, Postfix, Prefix, SmithWaterman

given = json.load(open(sys.argv[1])); way = sys.argv[2]; start = int(sys.argv[3])
scale, quick = given["scale"], given["quick"]
cores = -1 if way == "all" else 1
print(json.dumps({"version": rapidfuzz.__version__, "python": platform.python_version()}), flush=True)
SCORERS = {
    "levenshtein": Levenshtein.distance, "osa": OSA.distance, "damerau": DamerauLevenshtein.distance, "indel": Indel.distance,
    "lcs": LCSseq.similarity, "hamming": Hamming.distance, "jaro": Jaro.similarity, "jaroWinkler": JaroWinkler.similarity,
    "ratio": fuzz.ratio, "partialRatio": fuzz.partial_ratio, "tokenSortRatio": fuzz.token_sort_ratio, "tokenSetRatio": fuzz.token_set_ratio,
    "tokenRatio": fuzz.token_ratio, "partialTokenSortRatio": fuzz.partial_token_sort_ratio, "partialTokenSetRatio": fuzz.partial_token_set_ratio,
    "partialTokenRatio": fuzz.partial_token_ratio, "weightedRatio": fuzz.WRatio, "quickRatio": fuzz.QRatio, "similarity": Levenshtein.normalized_similarity,
    "smithWaterman": SmithWaterman.similarity, "commonPrefix": Prefix.similarity, "commonSuffix": Postfix.similarity,
}
# A mismatch costs nothing in the Smith-Waterman of the others, and one by default here.
OPTIONS = {"smithWaterman": {"weights": (1, 0, -1)}}
WHOLE = ("levenshtein", "osa", "damerau", "indel", "lcs", "hamming", "smithWaterman", "commonPrefix", "commonSuffix")

def clock(run, scale):
    warm = time.perf_counter(); runs = 0
    while True:
        run(); runs += 1
        spent = (time.perf_counter() - warm) * 1000
        if spent >= (5 if quick else 40): break
    each = spent / runs
    # Of a run shorter than a tenth of a millisecond, several are made before the clock is looked at.
    many = range(math.ceil(0.1 / each))
    rounds = [each]
    if each <= 3000:
        rounds = []
        for _ in range(1 if each > 1000 else 3 if each > 150 else 5):
            started = time.perf_counter(); done = 0
            while True:
                for _ in many: run()
                done += len(many)
                spent = (time.perf_counter() - started) * 1000
                if spent >= (3 if quick else 25): break
            rounds.append(spent / done)
    return {"time": statistics.median(rounds) * scale, "low": min(rounds) * scale, "high": max(rounds) * scale, "rounds": len(rounds)}

def fastest(ways, scale):
    return min((dict(clock(run, scale), way=name) for name, run in ways.items()), key=lambda one: one["time"])

def fold(text):
    return "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c)).lower()

class Zone(ctypes.Structure):
    _fields_ = [("blocks", ctypes.c_uint), ("used", ctypes.c_size_t), ("most", ctypes.c_size_t), ("reserved", ctypes.c_size_t)]

class Info(ctypes.Structure):
    _fields_ = [(name, ctypes.c_size_t) for name in ("arena", "ordblks", "smblks", "hblks", "hblkhd", "usmblks", "fsmblks", "uordblks", "fordblks", "keepcost")]

def allocated():
    # What the C library has given out, the same on every run. The size of the process also has what was given back.
    c = ctypes.CDLL(None)
    if sys.platform == "darwin":
        zone = Zone()
        c.malloc_zone_statistics(None, ctypes.byref(zone))
        return zone.used
    c.mallinfo2.restype = Info
    info = c.mallinfo2()
    return info.uordblks + info.hblkhd

def near(got, want):
    return abs(got - want) < 1e-6

def once(run, typed, some):
    # Every search word is asked for once: up to 2,000 to warm up, and then each round has words of its own.
    warm = 2000 if len(typed) > 4000 else 0
    started = time.perf_counter()
    run(typed[:max(some, 1)] if not warm else typed[:min(warm, some)])
    each = (time.perf_counter() - started) * 1000 / min(len(typed), some if not warm else min(warm, some))
    size = min((len(typed) - warm) // 5, max(some, int((3 if quick else 40) / each) + 1))
    rounds = []
    for turn in range(1 if size * each > 600 else 3 if size * each > 200 else 5):
        part = typed[warm + turn * size:warm + (turn + 1) * size]
        started = time.perf_counter(); run(part)
        rounds.append((time.perf_counter() - started) * 1000 / len(part) * scale)
    return {"time": statistics.median(rounds), "low": min(rounds), "high": max(rounds), "rounds": len(rounds), "typed": size * len(rounds)}

def pick(ways, typed, some):
    return min((dict(once(run, typed, some), way=name) for name, run in ways.items()), key=lambda one: one["time"])

def pairs(task):
    if task["measure"] not in SCORERS: return {"none": "it does not have this measure"}
    scorer, options = SCORERS[task["measure"]], OPTIONS.get(task["measure"], {})
    wrong = sum(not near(scorer(one, other, **options), want) for (one, other), want in zip(task["pairs"], task["wants"]))
    if way == "one":
        texts = [tuple(pair) for pair in task["pairs"]]
        def run():
            for one, other in texts: scorer(one, other)
        def with_options():
            for one, other in texts: scorer(one, other, **options)
        return {**clock(with_options if options else run, scale / len(texts)), "wrong": wrong}
    # Thousands of short pairs, or fewer long ones: enough to keep every core at work, and not so many that a run takes minutes.
    letters = sum(len(one) for one, _ in task["pairs"]) * (50 if task["measure"] == "damerau" or "artial" in task["measure"] else 1)
    batch = max(1, min(50000 // len(task["pairs"]), 4000000 // letters) // (1 if way == "all" else 10))
    ones, others = ([pair[side] for pair in task["pairs"]] * batch for side in (0, 1))
    # Whole numbers are kept as such. Scores are asked for in full, since the default array would round them.
    exact = {} if isinstance(task["wants"][0], int) and task["measure"] in WHOLE else {"dtype": numpy.float64}
    run = lambda: process.cpdist(ones, others, scorer=scorer, scorer_kwargs=options, workers=cores, **exact)
    wrong += sum(not near(float(got), want) for got, want in zip(run(), task["wants"]))
    return {**clock(run, scale / len(ones)), "wrong": wrong}

def closest(task):
    words, typed, limit = task["words"], task["typed"], task.get("limit")
    scorer = OSA.distance if task["does"] == "swaps" else Levenshtein.distance
    options = {"processor": fold} if task["does"] == "folded" else {}
    checked = task["plain"] if options else {"words": words, "typed": typed}
    prepare = lambda: process.Matcher(words, scorer, **options)
    made = prepare()
    def far(i, index): return -1 if index < 0 else scorer(checked["typed"][i], checked["words"][index])
    if way == "one":
        some = typed[:100]
        def one_by_one(part):
            for one in part: made.topk([one], k=1, score_cutoff=limit)
        def extract(part):
            for one in part: process.extractOne(one, words, scorer=scorer, score_cutoff=limit, **options)
        got = [process.extractOne(one, words, scorer=scorer, score_cutoff=limit, **options) for one in some]
        wrong = sum(far(i, -1 if got[i] is None else got[i][2]) != want for i, want in enumerate(task["wants"]))
        wrong += sum(far(i, int(made.topk([some[i]], k=1, score_cutoff=limit).indices[0][0])) != want for i, want in enumerate(task["wants"]))
        ways = {"Matcher.topk": one_by_one, "process.extractOne": extract}
        return {**pick(ways, typed, 20), "wrong": wrong, "prepare": clock(prepare, 1)["time"]}
    topk = lambda part: made.topk(part, k=1, score_cutoff=limit, workers=cores)
    best = lambda part: made.best(part, score_cutoff=limit, workers=cores)
    found = numpy.asarray(topk(typed[:1000]).indices)[:, 0]
    every = best(typed[:1000]); first = {}
    for query, index in zip(every.query_indices, every.indices): first.setdefault(int(query), int(index))
    wrong = sum((far(i, int(found[i])) != want) + (far(i, first.get(i, -1)) != want) for i, want in enumerate(task["wants"]))
    return {**pick({"Matcher.topk": topk, "Matcher.best": best}, typed, 1000), "wrong": wrong, "prepare": clock(prepare, 1)["time"]}

def several(task):
    words, typed, count, limit = task["words"], task["typed"], task["count"], task.get("limit")
    ranking = task["does"] == "ranking"
    scorer = SCORERS[task["measure"]] if ranking else Levenshtein.distance
    made = process.Matcher(words, scorer)
    if way == "one":
        def one_by_one(part):
            for one in part: made.topk([one], k=count, score_cutoff=limit)
        def extract(part):
            for one in part: process.extract(one, words, scorer=scorer, limit=count, score_cutoff=limit)
        def extract_one(part):
            for one in part: process.extractOne(one, words, scorer=scorer, score_cutoff=limit)
        got = [[score for _, score, _ in process.extract(one, words, scorer=scorer, limit=count, score_cutoff=limit)] for one in typed[:len(task["wants"])]]
        ways = {"Matcher.topk": one_by_one, **({"process.extractOne": extract_one} if count == 1 else {"process.extract": extract})}
        answers = pick(ways, typed, 20)
    else:
        run = lambda part: made.topk(part, k=count, score_cutoff=limit, workers=cores)
        indices, _ = run(typed[:1000])
        got = [[scorer(typed[i], words[index]) for index in indices[i] if index >= 0] for i in range(len(task["wants"]))]
        answers = pick({"Matcher.topk": run}, typed, 1000)
    wrong = sum(len(have) != len(want) or not all(near(a, b) for a, b in zip(have, want)) for have, want in zip(got, task["wants"]))
    return {**answers, "wrong": wrong}

def records(task):
    columns, weights, typed = list(zip(*task["rows"])), numpy.array(task["weights"]), task["typed"]
    def scores(part): return sum(weight * process.cdist(part, column, scorer=Levenshtein.normalized_similarity, dtype=numpy.float64, workers=cores) for weight, column in zip(weights, columns)) / weights.sum()
    if way == "one":
        def run(part):
            for one in part: scores([one]).argmax()
        answers = pick({"process.cdist": run}, typed, 20)
    else: answers = pick({"process.cdist": lambda part: scores(part).argmax(axis=1)}, typed, 500)
    got = scores(typed[:len(task["wants"])]).max(axis=1)
    return {**answers, "wrong": sum(not near(float(a), b) for a, b in zip(got, task["wants"]))}

def duplicates(task):
    if way == "one": return {"none": "it is one call for the whole list"}
    words = task["words"]
    # With no queries it compares the choices with themselves.
    run = lambda: process.Matcher(words, Levenshtein.distance).within(score_cutoff=task["limit"], exclude_self=True, workers=cores)
    found = run()
    got = sorted(int(i) * len(words) + int(j) for i, j in zip(found.query_indices, found.indices) if j > i)
    return {**clock(run, scale), "wrong": 0 if got == task["wants"] else 1, "found": len(got)}

def memory(task):
    if way != "many": return {"none": "the same as many at once"}
    before = allocated(); held = [process.Matcher(task["words"], Levenshtein.distance) for _ in range(3)]
    return {"time": (allocated() - before) / len(held) / 1e6, "wrong": 0}

def questions(task):
    words, typed, limit = task["words"], task["typed"][:task["questions"]], task["limit"]
    if way == "one":
        def run():
            made = process.Matcher(words, Levenshtein.distance)
            for one in typed: made.topk([one], k=1, score_cutoff=limit)
        def extract():
            for one in typed: process.extractOne(one, words, scorer=Levenshtein.distance, score_cutoff=limit)
        got = [(process.extractOne(one, words, scorer=Levenshtein.distance, score_cutoff=limit) or (None, -1))[1] for one in typed[:len(task["wants"])]]
        answers = fastest({"Matcher.topk": run, "process.extractOne": extract}, scale)
    else:
        run = lambda: process.Matcher(words, Levenshtein.distance).topk(typed, k=1, score_cutoff=limit, workers=cores)
        found = run()
        got = [-1 if index[0] < 0 else int(score[0]) for index, score in zip(found.indices, found.scores)][:len(task["wants"])]
        answers = clock(run, scale)
    return {**answers, "wrong": sum(a != b for a, b in zip(got, task["wants"]))}

def edit_steps(task):
    if way != "one": return {"none": "it has no call for many pairs"}
    make = Levenshtein.editops if task["form"] == "operations" else Levenshtein.opcodes
    texts = [tuple(pair) for pair in task["pairs"]]
    def run():
        for one, other in texts: make(one, other)
    wrong = sum(make(one, other).apply(one, other) != other or len(Levenshtein.editops(one, other)) != want for (one, other), want in zip(texts, task["wants"]))
    return {**clock(run, scale / len(texts)), "wrong": wrong}

def every_pair(task):
    words, typed = task["words"], task["typed"]
    wrong = sum(Levenshtein.distance(typed[0], word) != want for word, want in zip(words, task["wants"]))
    if way == "one":
        some = typed[:1 if quick else 10]
        def run():
            for one in some:
                for word in words: Levenshtein.distance(one, word)
        return {**clock(run, scale / (len(some) * len(words))), "wrong": wrong}
    run = lambda: process.Matcher(words, Levenshtein.distance).all(typed, workers=cores)
    wrong += sum(int(got) != want for got, want in zip(run()[0], task["wants"]))
    return {**clock(run, scale / (len(typed) * len(words))), "wrong": wrong}

def batch(task):
    if way == "one": return {"none": "it is one call for them all"}
    ones, others = ([pair[side] for pair in task["pairs"]] for side in (0, 1))
    run = lambda: process.cpdist(ones, others, scorer=Levenshtein.distance, workers=cores)
    return {**clock(run, scale / len(ones)), "wrong": sum(int(a) != b for a, b in zip(run(), task["wants"]))}

def at_most(task):
    # With the limit and without it: it does not pay at every length.
    texts, limit = [tuple(pair) for pair in task["pairs"]], task["limit"]
    if way == "one":
        def with_limit():
            for one, other in texts: Levenshtein.distance(one, other, score_cutoff=limit)
        def without():
            for one, other in texts: Levenshtein.distance(one, other)
        got = [Levenshtein.distance(one, other, score_cutoff=limit) for one, other in texts]
        timed = fastest({"limit": with_limit, "without a limit": without}, scale / len(texts))
    else:
        times = max(1, 5000 // len(texts) if len(texts[0][0]) < 1000 else 1)
        ones, others = ([pair[side] for pair in texts] * times for side in (0, 1))
        with_limit = lambda: process.cpdist(ones, others, scorer=Levenshtein.distance, score_cutoff=limit, workers=cores)
        without = lambda: process.cpdist(ones, others, scorer=Levenshtein.distance, workers=cores)
        got = [int(one) for one in with_limit()[:len(texts)]]
        timed = fastest({"limit": with_limit, "without a limit": without}, scale / len(ones))
    return {**timed, "wrong": sum((a <= limit) != b for a, b in zip(got, task["wants"]))}

def limited(task):
    asked = [(one, other, limit) for (one, other), limit in zip(task["pairs"], task["limits"])]
    def with_limit():
        for one, other, limit in asked: Levenshtein.distance(one, other, score_cutoff=limit)
    def without():
        for one, other, _ in asked: Levenshtein.distance(one, other)
    got = [Levenshtein.distance(one, other, score_cutoff=limit) for one, other, limit in asked]
    wrong = sum(have < limit if limit and want > limit else have != want for have, want, (_, _, limit) in zip(got, task["wants"], asked))
    return {**fastest({"limit": with_limit, "without a limit": without}, scale / len(asked)), "wrong": wrong}

def within(task):
    words, typed, limit = task["words"], task["typed"], task["limit"]
    made = process.Matcher(words, Levenshtein.distance)
    run = lambda: made.within(typed, score_cutoff=limit, workers=cores)
    found = run(); counts = [0] * len(typed)
    for query in found.query_indices: counts[int(query)] += 1
    return {**clock(run, scale / len(typed)), "wrong": sum(a != b for a, b in zip(counts, task["wants"])), "typed": len(typed)}

does = {"batch": batch, "atMost": at_most, "limited": limited, "everyPair": every_pair, "within": within, "pairs": pairs, "closest": closest, "swaps": closest, "folded": closest, "several": several, "ranking": several, "records": records, "duplicates": duplicates, "memory": memory, "questions": questions, "editSteps": edit_steps}
for task in given["tasks"][start:]:
    try: print(json.dumps(does[task["does"]](task)), flush=True)
    except Exception as error: print(json.dumps({"failed": f"{type(error).__name__}: {error}"}), flush=True)
`;
