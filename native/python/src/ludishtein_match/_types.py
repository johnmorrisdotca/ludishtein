"""The results of the functions of this package. Each is a named tuple."""

from typing import Literal, NamedTuple

Change = Literal["equal", "replace", "insert", "delete"]


class Match(NamedTuple):
    """A word that was found."""

    word: str
    """The word as it is in the list."""
    index: int  # type: ignore[assignment]  # Hides the method of tuple, on purpose.
    """Its index in the list."""
    distance: int
    """Its edit distance to the query. 0 is an exact match."""


class Ranked(NamedTuple):
    """A word that was found, and its score."""

    word: str
    """The word as it is in the list."""
    index: int  # type: ignore[assignment]  # Hides the method of tuple, on purpose.
    """Its index in the list."""
    score: float
    """Its score."""


class Pair(NamedTuple):
    """Two entries of one list that are close to each other."""

    first: int
    """The index of the earlier entry in the list."""
    second: int
    """The index of the later entry."""
    distance: int
    """Their edit distance. 0 is an exact duplicate."""


class PartialMatch(NamedTuple):
    """The part of a string that `partial_match` found."""

    score: float
    """The `partial_ratio` of the two strings, 0 to 100."""
    within: Literal["first", "second"]
    """The string that has the part: the longer one, or either if they are equally long."""
    start: int
    """Where the part starts in that string."""
    end: int
    """Where it ends, as in a slice."""


class EditOperation(NamedTuple):
    """One edit in turning one string into another."""

    kind: Change
    """`"replace"`, `"insert"` or `"delete"`."""
    source_index: int
    """The index in the first string of the character that is replaced or deleted, or that the new one goes before."""
    target_index: int
    """The index in the second string of the new character or, for a deletion, of the character that follows."""


class EditBlock(NamedTuple):
    """A block of two strings that is equal, or that one kind of edit changes."""

    kind: Change
    """`"equal"`, `"replace"`, `"insert"` or `"delete"`."""
    source_start: int
    """Where the block starts in the first string."""
    source_end: int
    """Where it ends there. For an insertion, the same as the start."""
    target_start: int
    """Where the block starts in the second string."""
    target_end: int
    """Where it ends there. For a deletion, the same as the start."""
