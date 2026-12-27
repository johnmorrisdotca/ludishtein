"""How the functions are called: names of arguments, errors, return types, threads and memory."""

import contextlib
import copy
import ctypes
import gc
import inspect
import json
import math
import os
import pickle
import signal
import subprocess
import sys
import threading
import time
import unittest
import warnings
import weakref
from collections.abc import Sequence
from pathlib import Path

import ludishtein as lm

try:
    import _testcapi
except ImportError:
    _testcapi = None


class Calls(unittest.TestCase):
    def test_signatures(self):
        self.assertEqual(str(inspect.signature(lm.ratio)), "(first, second)")
        self.assertEqual(str(inspect.signature(lm.distance)), "(first, second, max_distance=None)")
        self.assertEqual(str(inspect.signature(lm.Matcher)), "(words, *, swaps=False, normalize=None, prepare_for=0)")
        self.assertEqual(str(inspect.signature(lm.Ranker)), "(words, score=None, *, normalize=None)")

    def test_what_comes_back(self):
        found = lm.Matcher(["add", "commit"]).closest("comit")
        self.assertIsInstance(found, lm.Match)
        self.assertEqual((found.word, found.index, found.distance), ("commit", 1, 1))
        self.assertEqual(pickle.loads(pickle.dumps(found)), found)
        self.assertIsInstance(lm.distance("a", "b"), int)
        self.assertIsInstance(lm.ratio("a", "b"), float)
        self.assertEqual(lm.near_duplicates(["ab", "abc"], 1), [lm.Pair(0, 1, 1)])
        self.assertEqual(lm.score_table(lm.distance, ["a", "b"], ["a"]).tolist(), [[0], [1]])

    def test_results_in_sets_and_dicts(self):
        words = ["add", "commit", "comit"]
        matcher, ranker = lm.Matcher(words), lm.Ranker(words, lm.ratio)
        results = [
            matcher.closest("comit"),
            ranker.best("comit"),
            lm.near_duplicates(words, 1)[0],
            lm.partial_match("abc", "xabcx"),
            lm.edit_operations("ab", "b")[0],
            lm.edit_blocks("ab", "b")[0],
        ]
        for result in results:
            same = type(result)(*result)
            self.assertEqual(hash(result), hash(same))
            self.assertIn(result, {same})
            self.assertEqual({result: 1}[tuple(result)], 1)

    def test_functions_by_name(self):
        # On a computer without AVX2, the name of the compiled part is another one.
        for name in lm.__all__:
            self.assertEqual(getattr(lm, name).__module__.partition(".")[2].count("native"), 0, name)
        self.assertEqual(lm.distance.__module__, "ludishtein")
        self.assertIs(pickle.loads(pickle.dumps(lm.distance)), lm.distance)

    def test_the_very_word_comes_back(self):
        words = ["Québec", "東京都" * 3]
        matcher = lm.Matcher(words)
        self.assertIs(matcher.closest("Quebec").word, words[0])
        self.assertEqual(matcher.words, tuple(words))
        self.assertEqual(len(matcher), 2)

    def test_letters_are_code_points(self):
        self.assertEqual(lm.distance("😀", ""), 1)
        self.assertEqual(lm.distance("é", "e\u0301"), 2)
        self.assertEqual(lm.distance("\ud800", "\ud801"), 1)
        self.assertEqual(lm.Matcher(["a\0b", "a"]).closest("a\0c").word, "a\0b")

    def test_any_iterable_will_do(self):
        words = {"add": 1, "commit": 2}
        self.assertEqual(lm.Matcher(word for word in words).closest("comit").index, 1)
        self.assertEqual(lm.Matcher(words).closest("comit").index, 1)
        self.assertEqual(lm.closest("comit", iter(words)).index, 1)

    def test_subclasses_of_str(self):
        class Name(str):
            pass

        self.assertEqual(lm.distance(Name("ab"), "b"), 1)
        self.assertIsInstance(lm.Matcher([Name("ab")]).closest("ab").word, Name)

    @unittest.skipIf(sys.version_info >= (3, 12), "Python no longer has them")
    def test_strings_of_old_extensions(self):
        # Made without characters, which are then written as wchar_t. Python only makes an ordinary string of it when it
        # is asked to.
        api = ctypes.pythonapi
        api.PyUnicode_FromUnicode.restype = ctypes.py_object
        api.PyUnicode_AsUnicode.restype = ctypes.c_void_p

        def old(text):
            made = api.PyUnicode_FromUnicode(None, ctypes.c_ssize_t(len(text)))
            letters = ctypes.create_unicode_buffer(text)
            ctypes.memmove(
                api.PyUnicode_AsUnicode(ctypes.py_object(made)), letters, len(text) * ctypes.sizeof(ctypes.c_wchar)
            )
            return made

        self.assertEqual(lm.distance(old("kitten"), old("sitting")), 3)
        self.assertEqual(lm.closest(old("comit"), [old("add"), old("commit")]), ("commit", 1, 1))
        self.assertEqual(lm.Matcher(["add", "commit"], normalize=old).closest("comit").index, 1)
        # In the longer list they are compared while other Python threads can run.
        for size in (300, 40000):
            words = [old("commit" * 10) for _ in range(size)]
            self.assertEqual(lm.score_table(lm.distance, ["comit"], words, threads=None).tolist(), [[55] * size])

    def test_wrong_arguments(self):
        matcher, ranker = lm.Matcher(["a"]), lm.Ranker(["a"])
        wrong = [
            (TypeError, lambda: lm.distance("a")),
            (TypeError, lambda: lm.distance("a", 1)),
            (TypeError, lambda: lm.distance(b"a", "a")),
            (TypeError, lambda: lm.distance("a", "b", "c")),
            (TypeError, lambda: lm.distance("a", "b", limit=1)),
            (TypeError, lambda: lm.distance("a", "b", 1, max_distance=1)),
            (TypeError, lambda: lm.distance("a", "b", 1, 2)),
            (ValueError, lambda: lm.distance("a", "b", -1)),
            (ValueError, lambda: lm.jaro_winkler("a", "b", 1.5)),
            (ValueError, lambda: lm.jaro_winkler("a", "b", float("nan"))),
            (TypeError, lambda: lm.Matcher("commit")),
            (TypeError, lambda: lm.Matcher(["a", None])),
            (TypeError, lambda: lm.Matcher(5)),
            (TypeError, lambda: lm.Matcher(["a"], True)),
            (TypeError, lambda: lm.Matcher(["a"], normalize=lambda word: 5)),
            (TypeError, lambda: matcher.closest(None)),
            (ValueError, lambda: matcher.closest("a", -1)),
            (ValueError, lambda: matcher.search("a", 0)),
            (TypeError, lambda: matcher.closest_many("ab")),
            (TypeError, lambda: ranker.best(5)),
            (ValueError, lambda: ranker.best("a", float("nan"))),
            (ValueError, lambda: ranker.search("a", 0)),
            (TypeError, lambda: matcher.closest("a", 1.0)),
            (TypeError, lambda: matcher.closest("a", "1")),
            (ValueError, lambda: matcher.closest("a", -(10**30))),
            (TypeError, lambda: matcher.search("a", "1")),
            (TypeError, lambda: matcher.closest_many(["a"], threads="1")),
            (ValueError, lambda: matcher.closest_many(["a"], threads=-1)),
            (TypeError, lambda: lm.near_duplicates(["a"], "1")),
            (TypeError, lambda: ranker.best("a", "1")),
            (ValueError, lambda: ranker.best("a", 10**400)),
            (TypeError, lambda: lm.jaro_winkler("a", "b", "0.1")),
            (ValueError, lambda: lm.apply_edits([("delete", 5, 0)], "abc", "abd")),
            (ValueError, lambda: lm.apply_edits([("insert", 0, -1)], "abc", "abd")),
            (ValueError, lambda: lm.apply_edits([("equal", 0, 0)], "abc", "xyz")),
            (ValueError, lambda: lm.Matcher(["a"], prepare_for=-1)),
            (TypeError, lambda: lm.Matcher(["a"], prepare_for="3")),
            (TypeError, lambda: lm.Ranker(["a"], 5)),
            (ValueError, lambda: lm.score_pairs(lm.ratio, ["a"], [])),
            (TypeError, lambda: lm.score_table(lm.ratio, ["a"], "a")),
        ]
        for number, (error, call) in enumerate(wrong):
            with self.assertRaises(error, msg=f"number {number}"):
                call()

    def test_errors_in_long_lists(self):
        class Text(str):
            pass

        words = [f"word {i}" for i in range(1000)]
        for threads in (1, None):
            for wrong in (5, None, b"word"):
                kind = type(wrong).__name__
                table = [*words[:700], wrong, *words, wrong]
                with self.assertRaisesRegex(TypeError, f"^columns 700 must be a string, not {kind}$"):
                    lm.score_table(lm.distance, ["word"], table, threads=threads)
                with self.assertRaisesRegex(TypeError, f"^rows 700 must be a string, not {kind}$"):
                    lm.score_table(lm.distance, table, ["word"], threads=threads)
                with self.assertRaisesRegex(TypeError, f"^first 700 must be a string, not {kind}$"):
                    lm.score_pairs(lm.distance, table, tuple(table), threads=threads)
                with self.assertRaisesRegex(TypeError, f"^rows 0 must be a string, not {kind}$"):
                    lm.score_table(lm.distance, [wrong], words, threads=threads)
            table = lm.score_table(lm.distance, [Text("word 5")], [Text(word) for word in words], threads=threads)
            self.assertEqual(table.tolist(), [[lm.distance("word 5", word) for word in words]])
            self.assertEqual(lm.score_table(lm.distance, ["word 5"], iter(words), threads=threads), table)

    @unittest.skipUnless(hasattr(os, "fork"), "no forked processes")
    def test_in_a_forked_process(self):
        words = [f"word number {i}" for i in range(20000)]
        want = lm.score_table(lm.distance, words[:1], words, threads=None).tolist()
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", DeprecationWarning)
            child = os.fork()
        if child == 0:
            signal.alarm(60)
            right = lm.score_table(lm.distance, words[:1], words, threads=None).tolist() == want
            # The threads that helped its parent are not there, so it has to start its own. Linux can count them.
            alone = os.path.exists("/proc/self/task") and len(os.listdir("/proc/self/task")) == 1
            os._exit(not right or (alone and len(os.sched_getaffinity(0)) > 1))
        self.assertEqual(os.waitpid(child, 0)[1], 0)

    def test_edits_are_a_sequence(self):
        for edits, kind in (
            (lm.edit_operations("kitten in the sun", "sitting in a sunbeam"), lm.EditOperation),
            (lm.edit_blocks("kitten in the sun", "sitting in a sunbeam"), lm.EditBlock),
        ):
            every = list(edits)
            self.assertIsInstance(edits, Sequence)
            self.assertTrue(all(isinstance(one, kind) for one in every))
            self.assertEqual(
                (len(edits), repr(edits), edits[0], edits[-1]), (len(every), repr(every), every[0], every[-1])
            )
            for part in (slice(None), slice(1, 3), slice(None, None, -1), slice(-2, 100, 2), slice(3, 1)):
                self.assertEqual(edits[part], every[part])
            self.assertTrue(edits == every and every == edits and edits == type(edits).__reduce__(edits)[1][0])
            self.assertFalse(edits != every or edits == every[1:] or edits == tuple(every) or edits == None)  # noqa: E711
            self.assertEqual(
                (edits.index(every[2]), edits.count(every[2]), every[2] in edits, list(reversed(edits))),
                (2, 1, True, every[::-1]),
            )
            self.assertEqual((pickle.loads(pickle.dumps(edits)), copy.copy(edits)), (every, every))
            for error, call in (
                (IndexError, lambda: edits[len(every)]),
                (IndexError, lambda: edits[-len(every) - 1]),
                (TypeError, lambda: edits["a"]),
                (TypeError, lambda: hash(edits)),
                (TypeError, type(edits)),
                (ValueError, lambda: edits.index("a")),
                (ValueError, lambda: edits[::0]),
            ):
                with self.assertRaises(error):
                    call()
        self.assertEqual(lm.edit_operations("a", "a"), [])
        self.assertEqual(lm.edit_operations("ab", "b"), lm.edit_operations("ac", "c"))

    def test_names_of_arguments_and_errors(self):
        matcher, ranker = lm.Matcher(["ab", "abc"]), lm.Ranker(["ab", "abc"])
        self.assertEqual(matcher.search(query="ab", count=1, max_distance=1), [("ab", 0, 0)])
        self.assertEqual(ranker.search(query="ab", count=1, minimum=50), [("ab", 0, 100.0)])
        self.assertEqual(matcher.closest(query="ab"), lm.closest(query="ab", words=["ab"]))
        self.assertEqual(matcher.closest_many(queries=["ab"]), [("ab", 0, 0)])
        self.assertEqual(ranker.best_many(queries=["ab"]), [ranker.best(query="ab")])
        for call in (
            lambda: matcher.closest(5),
            lambda: matcher.search(None, 1),
            lambda: ranker.best(5),
            lambda: ranker.search(5, 1),
            lambda: lm.closest(5, []),
        ):
            with self.assertRaisesRegex(TypeError, "^the query must be a string, not "):
                call()
        with self.assertRaisesRegex(TypeError, "^query 1 must be a string, not int$"):
            matcher.closest_many(["a", 5])
        with self.assertRaisesRegex(TypeError, r"^Matcher\(\) takes at most 1 positional argument \(2 given\)$"):
            lm.Matcher(["a"], True)

    def test_errors_of_a_function_of_your_own_come_through(self):
        def stop(*_):
            raise KeyError("mine")

        for call in (
            lambda: lm.Matcher(["a"], normalize=stop),
            lambda: lm.Ranker(["a"], stop).best("a"),
            lambda: lm.near_duplicates(["a", "b"], 1, normalize=stop),
        ):
            with self.assertRaises(KeyError):
                call()

    def test_numbers_larger_than_any_text(self):
        huge = 10**30
        self.assertEqual(lm.distance("kitten", "sitting", huge), 3)
        self.assertEqual(lm.osa_distance("psuh" * 40, "push" * 40, huge), 40)
        matcher = lm.Matcher(["kitten", "xyz"])
        self.assertEqual(matcher.search("sitting", huge, huge), matcher.search("sitting", None))
        self.assertEqual(matcher.closest("sitting", huge), ("kitten", 0, 3))
        self.assertEqual(lm.closest("sitting", ["kitten"], huge), ("kitten", 0, 3))
        self.assertEqual(lm.near_duplicates(["kitten", "sitting", ""], huge), [(0, 1, 3), (0, 2, 6), (1, 2, 7)])

    def test_the_part_of_one_text_or_the_other(self):
        self.assertEqual(lm.partial_match("aaaa", "abaa")[1:], ("first", 0, 3))
        self.assertEqual(lm.partial_match("", ""), (100.0, "second", 0, 0))
        self.assertEqual(lm.partial_match("ab", "cd"), (0.0, "second", 0, 0))
        self.assertEqual(lm.partial_match("abc", "de"), (0.0, "first", 0, 0))
        self.assertEqual(lm.partial_match("", "a"), (0.0, "second", 0, 0))
        self.assertEqual(lm.partial_match("a", ""), (0.0, "first", 0, 0))

    def test_what_separates_words(self):
        for number in range(sys.maxunicode + 1):
            text = f"b{chr(number)}a"
            if (lm.sort_words(text) == "a b") != text[1].isspace() or (lm.token_sort_ratio(text, "a b") == 100) != text[
                1
            ].isspace():
                self.fail(hex(number))

    def test_scores_of_your_own(self):
        ranker = lm.Ranker(["aaa", "b", "cc"], lambda a, b: -abs(len(a) - len(b)))
        self.assertEqual(ranker.search("xx", 2), [("cc", 2, 0.0), ("aaa", 0, -1.0)])
        endless = {"up": math.inf, "down": -math.inf}
        ranker = lm.Ranker(["down", "up", "a", "up"], lambda _, word: endless.get(word, 0))
        self.assertEqual([found.index for found in ranker.search("x", None)], [1, 3, 2, 0])
        self.assertEqual([found.index for found in ranker.search("x", 2)], [1, 3])
        self.assertEqual([found.index for found in ranker.search("x", 9, math.inf)], [1, 3])
        self.assertEqual(ranker.best("x"), ("up", 1, math.inf))
        with self.assertRaises(ValueError):
            lm.Ranker(["a"], lambda *_: math.nan).best("a")
        for call in (lm.score_table, lm.score_pairs):
            with self.assertRaises(TypeError):
                call(lambda a, b: 1.0, ["a"], ["b"])
        self.assertEqual(lm.Ranker(["ab", "a"], lm.lcs_length).best("ab"), ("ab", 0, 2.0))
        self.assertEqual(lm.Ranker(["ab", "a"], None).best("ab"), lm.Ranker(["ab", "a"]).best("ab"))

    def test_scores_that_are_none(self):
        for score, name in ((None, "NoneType"), ("1", "str")):
            with self.assertRaisesRegex(TypeError, f"^the score must be a number, not {name}$"):
                lm.Ranker(["a"], lambda *_, score=score: score).best("a")
        for measure in (lm.distance, lm.osa_distance, lm.damerau_distance, lm.indel_distance, lm.hamming_distance):
            with self.assertRaisesRegex(ValueError, f"^{measure.__name__} is lower .* similarity or ratio .* Matcher"):
                lm.Ranker(["a"], measure)

    def test_normalize(self):
        matcher = lm.Matcher(["Montréal", "QUÉBEC"], normalize=lm.fold)
        self.assertEqual(matcher.closest("quebec"), ("QUÉBEC", 1, 0))
        self.assertEqual(matcher.closest_many(["MONTREAL"], threads=None), [("Montréal", 0, 0)])
        self.assertEqual(lm.fold("ﾊﾟﾝ"), "パン")
        self.assertEqual(lm.fold("がぎ"), "がぎ")

    def test_fold_letters(self):
        # The cases are shared with the TypeScript tests.
        places = (folder / "test" / "data" / "fold.json" for folder in Path(__file__).resolve().parents)
        cases = next((place for place in places if place.exists()), None)
        if cases is None:
            self.skipTest("the shared cases are only in the repository")
        for text, folded in json.loads(cases.read_text(encoding="utf-8")):
            self.assertEqual(lm.fold(text), folded, text)

    def test_from_many_threads(self):
        words = [f"word number {i}" for i in range(3000)]
        matcher, ranker, wrong = lm.Matcher(words), lm.Ranker(words, lm.ratio), []

        def work(first):
            for i in range(first, 3000, 40):
                if (
                    matcher.closest(f"wrd number {i}", 2).distance != 1
                    or matcher.closest_many([words[i]], threads=None)[0].index != i
                    or ranker.best(words[i]).index != i
                    or lm.score_table(lm.distance, [words[i]], words, threads=None).tolist()[0].index(0) != i
                ):
                    wrong.append(i)

        threads = [threading.Thread(target=work, args=(i,)) for i in range(12)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        self.assertEqual(wrong, [])

    @unittest.skipUnless(hasattr(sys, "getrefcount"), "no reference counts")
    def test_nothing_is_kept(self):
        words = [f"entry {i} of a list" for i in range(200)]

        def everything():
            matcher, ranker = lm.Matcher(words, normalize=str.lower), lm.Ranker(words)
            matcher.closest("entry")
            matcher.search("entry 5", 3)
            matcher.closest_many(words, 1)
            ranker.best("entry")
            ranker.search("entry 5", 3)
            lm.near_duplicates(words, 1)
            lm.score_table(lm.ratio, words[:20], words[:20])
            lm.score_table(lm.ratio, words[:1], words * 2)
            lm.score_table(lm.distance, ["entry" * 2000], words * 2)
            lm.score_pairs(lm.distance, words * 2, words * 2)
            lm.score_pairs(lm.distance, words * 2, ["entry" * 2000] * 400)
            repr(lm.edit_operations(words[0], words[1])[1:])
            for call in (lambda: lm.Matcher([*words, 5]), lambda: lm.distance(words[0], 5)):
                with contextlib.suppress(TypeError):
                    call()

        everything()
        gc.collect()
        before = [sys.getrefcount(word) for word in words]
        for _ in range(20):
            everything()
        gc.collect()
        self.assertEqual([sys.getrefcount(word) for word in words], before)

    @unittest.skipIf(_testcapi is None, "this Python cannot run out of memory on request")
    def test_nothing_is_kept_without_memory(self):
        words = [f"entry number {i} of a list" for i in range(600)]
        matcher, ranker = lm.Matcher(words), lm.Ranker(words, lm.ratio)
        for call in (
            lambda: matcher.search("entry number 77 of a lst", 5),
            lambda: matcher.closest_many(words[:20]),
            lambda: ranker.search("entry number 77 of a lst", 5),
            lambda: lm.near_duplicates(words[500:], 1),
            lambda: lm.edit_blocks(words[0], words[1])[:],
        ):
            call()
            gc.collect()
            before, errors = [sys.getrefcount(word) for word in words], 0
            for allocation in range(1, 120):
                try:
                    _testcapi.set_nomemory(allocation, allocation + 1)
                    call()
                except MemoryError:
                    errors += 1
                finally:
                    _testcapi.remove_mem_hooks()
            gc.collect()
            self.assertGreater(errors, 0)
            self.assertEqual([sys.getrefcount(word) for word in words], before)

    def test_circles_are_collected(self):
        class Folder:
            def __call__(self, word):
                return word

        class Word(str):
            pass

        folder, word, scored = Folder(), Word("a"), Word("b")
        folder.matcher = lm.Matcher(["a"], normalize=folder)
        word.matcher = lm.Matcher([word])
        scored.ranker = lm.Ranker([scored])
        gone = [weakref.ref(folder), weakref.ref(word), weakref.ref(scored)]
        del folder, word, scored
        gc.collect()
        self.assertEqual([one() for one in gone], [None, None, None])

    def test_a_finalizer_that_changes_a_list(self):
        class Circle:
            def __init__(self, words):
                self.words, self.itself = words, self

            def __del__(self):
                del self.words[1000:]

        self.addCleanup(gc.set_threshold, *gc.get_threshold())
        first, second = [[f"word number {i} of a list" for i in range(100000)] for _ in range(2)]
        gc.collect()
        gc.disable()
        Circle(second)
        gc.set_threshold(1)
        gc.enable()  # Up to Python 3.11 the finalizer runs when the first list is copied, and later on after the call.
        try:
            self.assertEqual(len(lm.score_pairs(lm.distance, first, second)), 100000)
        except ValueError as error:
            self.assertEqual(str(error), "first and second must have the same length")
        gc.collect()
        self.assertEqual(len(second), 1000)

    @unittest.skipIf(sys.platform == "win32" and sys.version_info < (3, 11), "time.sleep takes 15 ms or more there")
    def test_other_threads_run_meanwhile(self):
        words = "to be or not to be that is the question "
        first, second = words * 1200, words[7:] * 1200
        # Most are short, and only a few are looked at to find out whether the call takes long.
        many, others = ["a"] * 300, ["b"] * 300
        many[7], others[7] = first, second[::-1]
        for call in (
            lambda: lm.damerau_distance(first, second),
            lambda: lm.ratio(first, second),
            lambda: lm.edit_operations(first[:12000], second[::-1][:12000]),
            lambda: lm.closest(first, [second[::-1]]),
            lambda: lm.score_pairs(lm.distance, many, others),
            lambda: lm.score_table(lm.distance, [first[:20000]], others),
            lambda: lm.score_table(lm.osa_distance, ["x"], [first[:1000]] * 15000),
        ):
            done, turns = threading.Event(), 0
            thread = threading.Thread(target=lambda work=call, flag=done: (work(), flag.set()))
            thread.start()
            while not done.is_set():
                turns += 1
                time.sleep(0.0001)
            thread.join()
            self.assertGreater(turns, 3)

    def test_a_daemon_thread_at_the_end(self):
        script = """
import threading, time
import ludishtein as lm
text, words = "to be or not to be " * 200, [f"word {i}" for i in range(3000)]
def for_ever(call):
    while True:
        call()
class Slow:
    def __del__(self):
        time.sleep(0.05)
ranker = lm.Ranker(words, lambda a, b: a == b)
for call in (
    lambda: lm.damerau_distance(text, text[::-1]),
    lambda: lm.closest("wrd 5", words, normalize=lambda word: word.lower()),
    lambda: lm.closest("wrd 5", (word for word in words)),
    lambda: ranker.best("word 5"),
):
    threading.Thread(target=for_ever, args=(call,), daemon=True).start()
slow = Slow()
time.sleep(0.1)
"""
        ran = subprocess.run([sys.executable, "-c", script], capture_output=True, text=True, check=False)
        self.assertEqual((ran.returncode, ran.stderr), (0, ""))

    def test_imported_again(self):
        script = """
import sys
import ludishtein as first
matcher, ratio = first.Matcher(["add", "commit"]), first.ratio
for name in [name for name in sys.modules if name.startswith("ludishtein")]:
    del sys.modules[name]
import ludishtein as second
assert second is not first
assert second.Matcher is first.Matcher and matcher.closest("comit").index == 1
assert list(second.score_pairs(ratio, ["a"], ["a"])) == list(first.score_pairs(second.ratio, ["a"], ["a"])) == [100]
assert second.Ranker(["a"], ratio).best("a").score == 100
assert isinstance(second.closest("a", ["a"]), second.Match)
"""
        ran = subprocess.run([sys.executable, "-c", script], capture_output=True, text=True, check=False)
        self.assertEqual(ran.returncode, 0, ran.stderr)


if __name__ == "__main__":
    unittest.main()
