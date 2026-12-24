"""The functions that are written in Python."""

import unicodedata
from collections.abc import Iterable

from ._types import EditOperation


def fold(text: str) -> str:
    """Removes differences of case and accents from a string, for matching that ignores both.

    Full-width letters become ordinary ones, and half-width kana become full-width. The marks of Japanese kana stay,
    because か and が are different characters.

    >>> from ludishtein_match import Matcher, fold
    >>> fold("Québec"), fold("ＴＯＫＹＯ")
    ('quebec', 'tokyo')
    >>> Matcher(["Montréal", "Québec"], normalize=fold).closest("QUEBEC")
    Match(word='Québec', index=1, distance=0)
    """
    if text.isascii():
        return text.lower()
    letters = (letter for letter in unicodedata.normalize("NFKD", text) if not "\u0300" <= letter <= "\u036f")
    return unicodedata.normalize("NFC", "".join(letters)).lower()


def sort_words(text: str) -> str:
    """Sorts the words of a string, for matching that ignores their order.

    >>> from ludishtein_match import Matcher, sort_words
    >>> Matcher(["Ann Lee", "John Smith"], normalize=sort_words).closest("Smith Jon", 1)
    Match(word='John Smith', index=1, distance=1)
    """
    return " ".join(sorted(text.split()))


def apply_edits(operations: Iterable[EditOperation], source: str, target: str) -> str:
    """Applies the edits of `edit_operations`, in the same order.

    With all of them the result is `target`. With only the first few, it is a string in between.

    >>> from ludishtein_match import apply_edits, edit_operations
    >>> edits = edit_operations("kitten", "sitting")
    >>> apply_edits(edits, "kitten", "sitting"), apply_edits(edits[:1], "kitten", "sitting")
    ('sitting', 'sitten')
    """
    out = []
    done = 0
    for kind, at, place in operations:
        if (
            kind not in ("replace", "insert", "delete")
            or not done <= at <= len(source)
            or (kind != "insert" and at == len(source))
            or (kind != "delete" and not 0 <= place < len(target))
        ):
            raise ValueError("an edit does not fit these strings")
        out.append(source[done:at])
        done = at if kind == "insert" else at + 1
        if kind != "delete":
            out.append(target[place])
    out.append(source[done:])
    return "".join(out)
