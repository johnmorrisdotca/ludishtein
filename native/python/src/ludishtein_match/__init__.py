"""Ludishtein Match: fuzzy string matching.

The closest word in a list, near-duplicates, and the similarity of two strings.

>>> import ludishtein_match as lm
>>> git = lm.Matcher(["add", "commit", "push", "pull"])
>>> git.closest("comit")
Match(word='commit', index=1, distance=1)

A character is one code point, as `len` counts.
"""

from collections.abc import Sequence as _Sequence

from . import _load as _load  # First, because it picks what the next line loads.
from ._native import (
    EditBlocks,
    EditOperations,
    Matcher,
    Ranker,
    closest,
    damerau_distance,
    distance,
    edit_blocks,
    edit_operations,
    hamming_distance,
    indel_distance,
    jaro,
    jaro_winkler,
    lcs_length,
    near_duplicates,
    osa_distance,
    partial_match,
    partial_ratio,
    partial_token_ratio,
    partial_token_set_ratio,
    partial_token_sort_ratio,
    quick_ratio,
    ratio,
    score_pairs,
    score_table,
    similarity,
    token_ratio,
    token_set_ratio,
    token_sort_ratio,
    weighted_ratio,
)
from ._text import apply_edits, fold, sort_words
from ._types import EditBlock, EditOperation, Match, Pair, PartialMatch, Ranked

__version__ = "1.0.0"

_Sequence.register(EditOperations)
_Sequence.register(EditBlocks)

__all__ = [
    "EditBlock",
    "EditBlocks",
    "EditOperation",
    "EditOperations",
    "Match",
    "Matcher",
    "Pair",
    "PartialMatch",
    "Ranked",
    "Ranker",
    "apply_edits",
    "closest",
    "damerau_distance",
    "distance",
    "edit_blocks",
    "edit_operations",
    "fold",
    "hamming_distance",
    "indel_distance",
    "jaro",
    "jaro_winkler",
    "lcs_length",
    "near_duplicates",
    "osa_distance",
    "partial_match",
    "partial_ratio",
    "partial_token_ratio",
    "partial_token_set_ratio",
    "partial_token_sort_ratio",
    "quick_ratio",
    "ratio",
    "score_pairs",
    "score_table",
    "similarity",
    "sort_words",
    "token_ratio",
    "token_set_ratio",
    "token_sort_ratio",
    "weighted_ratio",
]
