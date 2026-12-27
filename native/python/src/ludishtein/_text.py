"""The functions that are written in Python."""

import unicodedata
from collections.abc import Iterable

from ._types import EditOperation


# Letters that Unicode does not take apart into a plain letter and a mark, so NFKD leaves them as they are.
_PLAIN = str.maketrans(
    {"ß": "ss", "æ": "ae", "œ": "oe", "ø": "o", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ħ": "h", "ŧ": "t", "ı": "i"}
)


def fold(text: str) -> str:
    """Removes differences of case and accents from a string, for matching that ignores both.

    Full-width letters become ordinary ones, and half-width kana become full-width. The marks of Japanese kana stay,
    because か and が are different characters. ß becomes ss, æ ae, œ oe and þ th; ø, ł, đ, ð, ħ, ŧ and ı become o, l,
    d, d, h, t and i. So the result can be longer than the string.

    >>> from ludishtein import Matcher, fold
    >>> fold("Québec"), fold("ＴＯＫＹＯ")
    ('quebec', 'tokyo')
    >>> Matcher(["Montréal", "Québec"], normalize=fold).closest("QUEBEC")
    Match(word='Québec', index=1, distance=0)
    """
    if text.isascii():
        return text.lower()
    letters = (letter for letter in unicodedata.normalize("NFKD", text) if not "\u0300" <= letter <= "\u036f")
    return unicodedata.normalize("NFC", "".join(letters)).lower().translate(_PLAIN)


def sort_words(text: str) -> str:
    """Sorts the words of a string, for matching that ignores their order.

    >>> from ludishtein import Matcher, sort_words
    >>> Matcher(["Ann Lee", "John Smith"], normalize=sort_words).closest("Smith Jon", 1)
    Match(word='John Smith', index=1, distance=1)
    """
    return " ".join(sorted(text.split()))


def apply_edits(operations: Iterable[EditOperation], source: str, target: str) -> str:
    """Applies the edits of `edit_operations`, in the same order.

    With all of them the result is `target`. With only the first few, it is a string in between.

    >>> from ludishtein import apply_edits, edit_operations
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
