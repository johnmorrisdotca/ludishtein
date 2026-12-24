"""Picks the compiled part for this processor.

A package for x86-64 has two: one that needs AVX2, and one that runs on all.
With LUDISHTEIN_MATCH_BASELINE=1 in the environment it is always the second.
"""

import importlib
import os
import sys

try:
    from ._cpu import has_avx2  # type: ignore[import-not-found,unused-ignore]
except ImportError:  # Other processors have one, and need no choice.
    pass
else:
    if has_avx2() and os.environ.get("LUDISHTEIN_MATCH_BASELINE") != "1":
        sys.modules["ludishtein_match._native"] = importlib.import_module("ludishtein_match._native_avx2")
