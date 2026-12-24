"""Writes answers.json: what RapidFuzz answers for 20,000 made-up pairs, as one hash for each 1,000 pairs of a function,
and in full for the pairs of `ROWS`. The tests make the same pairs again (`madePairs` in ../rapidfuzz.ts) and hold
the package to those answers.

    pip install rapidfuzz==4.0.1 && python test/data/make-answers.py
"""

import json
from math import floor
from pathlib import Path

import rapidfuzz
from rapidfuzz import fuzz
from rapidfuzz.distance import OSA, DamerauLevenshtein, Hamming, Indel, Jaro, JaroWinkler, LCSseq, Levenshtein

SEED, COUNT, BLOCK = 4001, 20_000, 1_000
ALPHABETS = ["ab", "abcd", "abcdefgh", "abcdefghijklmnopqrstuvwxyz", "ab ", "abcde  ", "abcdefghijklmnopqrstuvwxyz    ", "東京都大阪府éèîôαβγ "]
LENGTHS = [12, 12, 12, 40, 40, 70, 140, 300]
KINDS = {"replace": 1, "insert": 2, "delete": 3, "equal": 4}

state = SEED


def below(count):
    global state
    state = (state * 1664525 + 1013904223) % 2**32
    return floor(state / 2**32 * count)


def text(length, letters):
    return "".join(letters[below(len(letters))] for _ in range(length))


def edit(word, edits, letters):
    for _ in range(edits):
        at, kind = below(len(word) + 1), below(4)
        if kind == 0:
            word = word[:at] + word[at + 1 :]
        elif kind == 1:
            word = word[:at] + text(1, letters) + word[at:]
        elif kind == 2:
            word = word[:at] + text(1, letters) + word[at + 1 :]
        else:
            word = word[:at] + word[at + 1 : at + 2] + word[at : at + 1] + word[at + 2 :]
    return word


def pair():
    letters, most, kind = ALPHABETS[below(8)], LENGTHS[below(8)], below(10)
    first = text(below(most), letters)
    if kind < 4:
        second = text(below(most), letters)
    elif kind < 7:
        second = edit(first, below(8), letters)
    elif kind < 8:
        at = below(len(first) + 1)
        second = first[at:] + " " + first[:at]
    elif kind < 9:
        second = text(below(20), letters) + edit(first, below(4), letters) + text(below(most), letters)
    else:
        second = text(below(8 * most), letters)
    return (first, second) if below(2) == 0 else (second, first)


def scored(score):
    # Rounded to the sixth decimal. The shift keeps clear of halves, where the last bit of a score would decide.
    return lambda first, second: [floor(score(first, second) * 1e6 + 0.3217)]


def edits(first, second):
    return [number for tag, start, to in Levenshtein.editops(first, second).as_list() for number in (KINDS[tag], start, to)]


def blocks(first, second):
    return [number for tag, *places in Levenshtein.opcodes(first, second).as_list() for number in (KINDS[tag], *places)]


NUMBERS = {
    "distance": Levenshtein.distance,
    "osaDistance": OSA.distance,
    "damerauDistance": DamerauLevenshtein.distance,
    "indelDistance": Indel.distance,
    "lcsLength": LCSseq.similarity,
    "hammingDistance": Hamming.distance,
    "similarity": Levenshtein.normalized_similarity,
    "jaro": Jaro.similarity,
    "jaroWinkler": JaroWinkler.similarity,
    "ratio": fuzz.ratio,
    "partialRatio": fuzz.partial_ratio,
    "tokenSortRatio": fuzz.token_sort_ratio,
    "tokenSetRatio": fuzz.token_set_ratio,
    "tokenRatio": fuzz.token_ratio,
    "partialTokenSortRatio": fuzz.partial_token_sort_ratio,
    "partialTokenSetRatio": fuzz.partial_token_set_ratio,
    "partialTokenRatio": fuzz.partial_token_ratio,
    "weightedRatio": fuzz.WRatio,
    "quickRatio": fuzz.QRatio,
}
ANSWERS = {name: scored(score) for name, score in NUMBERS.items()} | {"editOperations": edits, "editBlocks": blocks}

ROWS = [
    ("kitten", "sitting"), ("saturday", "sunday"), ("ca", "abc"), ("a cat", "an abct"), ("Saskatoon", "Saskatchewan"),
    ("martha", "marhta"), ("dwayne", "duane"), ("dixon", "dicksonx"), ("jones", "johnson"), ("nichleson", "nichulson"),
    ("Winnipeg", "Winnepeg"), ("Montréal", "Montreal"), ("東京都千代田区", "千代田区"), ("this is a test", "this is a test!"),
    ("fuzzy wuzzy was a bear", "wuzzy fuzzy was a bear"), ("fuzzy was a bear", "fuzzy fuzzy was a bear"),
    ("new york mets vs atlanta braves", "atlanta braves vs new york mets"), ("Toronto Blue Jays", "blue jays"),
    ("Blue Jays", "Toronto Blue Jays"), ("Margaret Atwood", "Atwood, Margaret"), ("St. John's, Newfoundland", "st johns newfoundland"),
    ("The Hockey Sweater, by Roch Carrier", "hockey sweatr"), ("University of Toronto", "Toronto University of of"),
    ("Regina", "Virginia Woolf"), ("Port Moody", "Moody Blues"), ("maple", "a maple leaf fell on the long road north of the lake"),
    ("", ""), ("", "a"), ("  ", ""), (" ", "a b"), ("a", "A"), ("one  two\tthree", "three two one"), ("abcd" * 8, "abcd" * 8 + "e"),
    ("abcdefg " * 9, "gfedcba " * 9), ("on the shore of Lake Superior", "of the shore on Superior Lake"),
]


def mixed(numbers, start=0x811C9DC5):
    out = start
    for number in numbers:
        out = ((out ^ (number & 0xFFFFFFFF)) * 0x01000193) & 0xFFFFFFFF
        out ^= out >> 15
    return out


pairs = [pair() for _ in range(COUNT)]


def hashes(numbers_of):
    out = []
    for start in range(0, COUNT, BLOCK):
        so_far = 0x811C9DC5
        for first, second in pairs[start : start + BLOCK]:
            so_far = mixed(numbers_of(first, second), so_far)
        out.append(so_far)
    return out


units = lambda first, second: [ord(letter) for letter in first] + [0] + [ord(letter) for letter in second]
out = {
    "rapidfuzz": rapidfuzz.__version__,
    "seed": SEED,
    "count": COUNT,
    "block": BLOCK,
    "pairs": hashes(units),
    "hashes": {name: hashes(answer) for name, answer in ANSWERS.items()},
    "rows": [[first, second, {name: score(first, second) for name, score in NUMBERS.items()}] for first, second in ROWS],
}
lines = json.dumps(out, ensure_ascii=False, separators=(", ", ": ")).replace('], "', '],\n"').replace(', ["', ',\n["').replace('"hashes": {', '"hashes": {\n')
Path(__file__).with_name("answers.json").write_text(lines + "\n", encoding="utf-8")
