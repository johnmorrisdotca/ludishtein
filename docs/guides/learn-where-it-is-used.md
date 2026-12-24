---
title: "Learn 9: Where it is used, and where it is the wrong tool"
section: learn
order: 36
description: "Spelling, search boxes, command lines, customer lists, DNA and speech recognition; what to use for sounds, meaning and Japanese readings; and what a letter is in other scripts."
---

One small table has found its way into a surprising number of places. This page goes through some of them, and then through some where it does not belong.

## Sixty years in one picture

![Figure: a timeline from 1950 to 2012. Hamming 1950, Damerau 1964, Levenshtein 1965, Burkhard and Keller 1973, Wagner and Fischer 1974, Lowrance and Wagner 1975, Mor and Fraenkel 1982, Ukkonen 1985, Jaro 1989, Winkler 1990, Myers 1999, Pass-Join 2011 and SymSpell 2012, each marked as a way to measure, to work it out, or to search a list.](../images/learn/learn-timeline.svg)

Codes, misspelled index words, a census: hardly any of these people were working on the same problem. The table itself was found several times over: for speech (Vintsyuk, 1968), for proteins (Needleman and Wunsch, 1970) and for texts (Wagner and Fischer, 1974).

## Where it is used

**Spelling.** This is where Damerau began. For a word that is not in the dictionary, the checker suggests the closest ones. Good spelling checkers add what a distance cannot know: which word is common, which one fits the sentence, and which mistakes people really make.

**Search boxes.** Elasticsearch and Lucene, which many sites search with, have a fuzzy query. It counts a swap as one edit unless you turn that off.

**Command lines.** Type `git comit`, and git asks whether you meant `commit`. It uses a distance in which the edits have different costs. Seen from what you typed, an added letter costs 1, a replaced one 2, a removed one 3, and a swap nothing at all. That is a judgement about how people mistype commands, written down as four numbers.

**Lists of people.** There are two lists of customers, patients or voters. Who is on both? That is what [Jaro and Winkler](learn-jaro-winkler.md) worked on. Names are only one of the things compared. Birthdays and addresses count as well.

**DNA and proteins.** Needleman and Wunsch lined up proteins in 1970, to see which ones are related. There, edits stand for changes over many generations. Some replacements are likely and some are rare, so they get different costs. In 1981 Temple Smith and Michael Waterman changed the method so that it finds the best matching *part* of two long sequences.

**Changes between two files.** `git diff` treats a line as a letter, and looks for a short list of changes from one version to the other by [adding and removing](learn-within-k-edits.md#you-have-used-this-already).

**Copied homework.** Here the distance alone does badly. Someone who moves a paragraph has made hundreds of edits, and still copied everything. Moss, a service that looks for copied programs, cuts each text into short overlapping sections and compares a selection of them. An edit distance is useful afterwards, to look closely at two passages.

**Speech and text recognition.** How good is a program that writes down what it hears? Compare its text with the correct one, word by word instead of letter by letter. The number of edits divided by the number of words in the *correct* text is the **word error rate**.

- Correct: `the ferry to Victoria leaves at nine`
- Heard: `the fairy to Victoria leaves nine`

One word is replaced and one is missing. That is 2 edits for 7 words, or 28.6%. The rate can go above 100%, if the program adds enough words that nobody said.

**Databases.** PostgreSQL has an extension, `fuzzystrmatch`, with a `levenshtein` function in it, and a second one with a limit.

## Where it is the wrong tool

An edit distance sees letters. It does not hear them, and it does not know what they mean.

| Question | What goes wrong | Use instead |
|---|---|---|
| Do they **sound** alike? | `Smith` and `Schmidt` are 4 edits apart. | Soundex, Metaphone, or a comparison of the pronunciation |
| Do they **mean** the same? | `car` is 10 edits from `automobile`, and 1 from `cat`. | A list of synonyms, or a language model that compares meanings |
| Is it a **slip of the finger**? | `r` for `e` costs as much as `p` for `e`, though `r` is the next key. | Costs that depend on the letters, learned from real mistakes |
| Is it **about the same number**? | `100` and `900` are 1 edit apart. | Subtraction |
| Is one phrase **inside** the other? | `ice cream` is 10 edits from `green tea ice cream`. | A search for a part, or a [comparison by words](learn-other-measures.md#phrases-word-by-word) |

**Sounds** were turned into codes long before there were computers. Robert Russell got a patent for an index of names by sound in 1918. Its descendant Soundex keeps the first letter and turns the rest into three digits, by groups of similar sounds, with zeros where there is nothing left. `Smith`, `Smyth` and `Schmidt` all become S530. It was made for names in English, and does poorly elsewhere.

**Costs learned from mistakes** were tried by Eric Brill and Robert Moore in 2000. They let a program learn from pairs of mistakes and corrections how likely it is that people write one group of letters for another, such as `ph` and `f`. The program then corrected spelling clearly better than earlier methods did.

### Japanese readings

Japanese is typed by sound and then turned into kanji. So a typical mistake is not a wrong letter. It is the wrong word for the right sound.

`以外` (except) and `意外` (unexpected) are both read いがい. By their characters they are 1 edit apart, which is half of a two-character word. By their reading they are the same. `田中` and `山中` are also 1 edit apart, and they are two different names, Tanaka and Yamanaka.

So store the reading next to the word, and compare the readings as well. [Japanese words](japanese-words.md#search-by-reading-and-by-written-form) shows how.

## What is a letter?

Every page so far has said "letter" as if that were clear. For English it is. For other scripts, it has to be decided.

**Accents.** `é` can be stored in two ways: as one character, or as an `e` followed by a separate accent that is drawn on top of it. They look the same, and are 2 edits apart. Unicode has a rule for bringing both to one form, called **normalization**. Do it before you compare. Whether `resume` should also match `résumé` is another question. In French, `ou` (or) and `où` (where) are two different words. In a search box, an accent is easily left out. Of the mistakes counted in Brazilian Portuguese texts, about half had to do with accents and similar marks.

**Korean.** A block of hangul is made of two or more letters. `한국` (Korea) and `미국` (the United States) differ in one block of two: distance 1. Taken apart into their letters, they are 3 edits apart. To find typing mistakes, take the blocks apart, because people type the letters one by one.

**Japanese.** A kanji carries as much information as several letters, so one edit means far more. Kana are closer to English letters. Three things are worth settling beforehand:

- Is `カレー` the same as `かれー`? The two syllabaries write the same sounds. Without a rule, these are 2 edits apart.
- Are `か` and `が` one letter with a mark, or two letters? As they are usually stored, that is 1 edit.
- Long vowels come and go. `サーバー` and `サーバ` are both common, and 1 edit apart.

Typing leaves its own traces too. A study of keystrokes found that swapping whole kana is common in Japanese typing, as in `kotoro` for `tokoro`. In kana, `ことろ` for `ところ`, that is one swap. In Latin letters it is 2 edits, and no swap of neighbours at all.

**Emoji.** 🍣 looks like one character. JavaScript stores it as two units. A family of three, 👩‍👩‍👧, is 8 units. This library counts units, as JavaScript's own `length` does, so replacing one emoji with another can count as 1 edit or as more. [Notes and limitations](notes-and-limits.md#what-counts-as-a-character) says what that means.

```ts
import { distance, fold, osaDistance } from "@johnmorrisdotca/ludishtein-match";

console.log(distance("résumé", "resume"), distance(fold("résumé"), fold("resume")));
// 2 0
console.log(distance("한국", "미국"), distance("한국".normalize("NFD"), "미국".normalize("NFD")));
// 1 3
console.log(osaDistance("ことろ", "ところ"), osaDistance("kotoro", "tokoro"));
// 1 2
```

## Sources

- Elasticsearch, [Fuzzy query](https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-fuzzy-query), and Apache Lucene, [FuzzyQuery](https://lucene.apache.org/core/10_0_0/core/org/apache/lucene/search/FuzzyQuery.html).
- git's source code: [help.c](https://github.com/git/git/blob/master/help.c) has the four costs, and [levenshtein.c](https://github.com/git/git/blob/master/levenshtein.c) the method.
- Saul B. Needleman and Christian D. Wunsch, *Journal of Molecular Biology* 48(3), 1970, pages 443–453. [doi:10.1016/0022-2836(70)90057-4](https://doi.org/10.1016/0022-2836%2870%2990057-4)
- Temple F. Smith and Michael S. Waterman, "Identification of common molecular subsequences", *Journal of Molecular Biology* 147(1), 1981, pages 195–197. [doi:10.1016/0022-2836(81)90087-5](https://doi.org/10.1016/0022-2836%2881%2990087-5)
- Saul Schleimer, Daniel S. Wilkerson and Alex Aiken, "Winnowing: Local Algorithms for Document Fingerprinting", *SIGMOD 2003*. [Author's copy](https://theory.stanford.edu/~aiken/publications/papers/sigmod03.pdf). How Moss works.
- Daniel Jurafsky and James H. Martin, [*Speech and Language Processing*](https://web.stanford.edu/~jurafsky/slp3/), third edition, draft. The word error rate is in the chapter on speech recognition.
- PostgreSQL, [fuzzystrmatch](https://www.postgresql.org/docs/current/fuzzystrmatch.html).
- Esko Ukkonen, "Algorithms for Approximate String Matching", *Information and Control* 64, 1985. [Author's copy](https://www.cs.helsinki.fi/u/ukkonen/InfCont85.PDF). Page 102 names those who found the table.
- git's manual on [`git diff`](https://git-scm.com/docs/git-diff). Its option `--minimal` makes sure that the list of changes is the shortest possible.
- The rules of Soundex: National Archives of the United States, [Soundex System](https://www.archives.gov/research/census/soundex).
- Robert C. Russell, "Index", US patent 1,261,167, 1918. [patents.google.com](https://patents.google.com/patent/US1261167A/en)
- Eric Brill and Robert C. Moore, "An Improved Error Model for Noisy Channel Spelling Correction", *ACL 2000*. [aclanthology.org](https://aclanthology.org/P00-1037.pdf)
- Priscila A. Gimenes, Norton T. Roman and Ariadne M. B. R. Carvalho, "Spelling Error Patterns in Brazilian Portuguese", *Computational Linguistics* 41(1), 2015, pages 175–183. [aclanthology.org](https://aclanthology.org/J15-1011.pdf)
- Yukino Baba and Hisami Suzuki, "How Are Spelling Errors Generated and Corrected?", *ACL 2012*. [aclanthology.org](https://aclanthology.org/P12-2073.pdf)
- [Unicode Normalization Forms](https://www.unicode.org/reports/tr15/), Unicode Standard Annex 15.
- The dates in the picture are those of the papers named on the other pages, and in [the glossary](learn-glossary.md#further-reading).
