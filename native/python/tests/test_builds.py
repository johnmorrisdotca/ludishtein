"""The compiled part. A package for x86-64 has two, and the tests run a second time on the one for all processors."""

import importlib.metadata
import os
import subprocess
import sys
import unittest
from pathlib import Path

import ludishtein_match as lm

try:
    from ludishtein_match._cpu import has_avx2
except ImportError:
    has_avx2 = None

BASELINE = os.environ.get("LUDISHTEIN_MATCH_BASELINE") == "1"


class Builds(unittest.TestCase):
    def test_version(self):
        self.assertEqual(lm.__version__, importlib.metadata.version("ludishtein-match"))

    def test_which_is_loaded(self):
        name = sys.modules["ludishtein_match._native"].__name__.rpartition(".")[2]
        self.assertEqual(name, "_native_avx2" if has_avx2 and has_avx2() and not BASELINE else "_native")

    @unittest.skipIf(BASELINE or has_avx2 is None or not has_avx2(), "there is no other to test here")
    def test_the_one_for_all_processors(self):
        command = [sys.executable, "-m", "unittest", "discover", "-s", str(Path(__file__).parent)]
        baseline = {**os.environ, "LUDISHTEIN_MATCH_BASELINE": "1"}
        ran = subprocess.run(command, env=baseline, capture_output=True, text=True, check=False)
        self.assertEqual(ran.returncode, 0, ran.stderr)


if __name__ == "__main__":
    unittest.main()
