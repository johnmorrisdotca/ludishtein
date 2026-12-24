---
title: "Japanese words"
section: how-to
order: 13
description: "Limits for kana and kanji, hiragana and katakana as one, full and half width, long vowels and small っ, readings beside written forms, and romaji."
---

Japanese needs no special option. One kana or one kanji counts as one character.

```ts
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["図書館", "美術館", "博物館", "映画館"]);

console.log(didYouMean("図書間", 1));
// { word: '図書館', index: 0, distance: 1 }
```

The rest of this page is about limits, and about the many ways to write one word.

## The limit

Start with [the same table](choosing-a-limit.md#start-with-this-table) as for English: 0 for one or two characters, 1 for three to five, 2 for six or more. We tried the limits on 23,101 common Japanese words in kana from [Jisho](https://github.com/johnmorrisdotca/jisho). With a limit of 2, the intended word came first for 65% of the queries with one typo and for 48% of those with two. For English words it was 52% and 33%. [What each limit finds](choosing-a-limit.md#what-each-limit-finds) has the whole table.

The difference is the length of the words. *Library* has seven letters. 図書館 has three characters and としょかん has five. So Japanese words mostly get a limit of 1 where English ones get 2.

Most common words are written in two or three characters. A two-character word has dozens of others one character away, so a limit of 1 finds an unrelated word more often than the intended one:

```ts
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["会社", "会議", "会話", "会館", "社会"]);

console.log(didYouMean.search("会員", 9, 1).map(({ word }) => word));
// [ '会社', '会議', '会話', '会館' ]
```

Searching by reading helps, because readings are longer.

## Search by reading and by written form

Put both in one list, and use `index` to get the entry:

```ts
import { matcher } from "@johnmorrisdotca/ludishtein-match";

const entries = [
  { reading: "としょかん", written: "図書館", meaning: "library" },
  { reading: "びょういん", written: "病院", meaning: "hospital" },
  { reading: "しんかんせん", written: "新幹線", meaning: "bullet train" },
];
const find = matcher(entries.flatMap(({ reading, written }) => [reading, written]), { swaps: true });

for (const typed of ["としょうかん", "図書間"]) {
  const found = find(typed, 1);
  if (found) console.log(typed, entries[Math.floor(found.index / 2)].meaning);
}
// としょうかん library
// 図書間 library
```

For a real dictionary, install the words of Jisho:

```sh
npm install @johnmorrisdotca/jisho
```

```ts
import { matcher } from "@johnmorrisdotca/ludishtein-match";
import { COMMON_WORDS } from "@johnmorrisdotca/jisho/words-common";

const entries = COMMON_WORDS.rows.map((row) => row.split("\t"));
const byReading = matcher(entries.map(([reading]) => reading), { swaps: true });

const found = byReading("しんかせん", 1);
console.log(found && entries[found.index].slice(0, 2));
// [ 'しんかんせん', '新幹線' ]
```

Its words come from JMdict, whose licence asks you to say so on the page. [Jisho's notice](https://github.com/johnmorrisdotca/jisho/blob/main/NOTICE.md) has the wording.

## One word, many spellings

Each of these is a function to pass as `normalize`. It is applied to the list and to the query, and the result keeps the spelling of your list.

### Full and half width, voiced marks

ｶﾞｸｾｲ, ガクセイ and a ガ made of カ and a separate mark ゛ look the same but are different characters. Text copied from old systems has the first. File names from a Mac can have the last. One call to `normalize("NFKC")` makes them the same, and `fold` does that and ignores case too.

```ts
import { distance, fold } from "@johnmorrisdotca/ludishtein-match";

const halfWidth = "ｶﾞｸｾｲ";
const separateMark = "カ\u3099クセイ";

console.log(distance("ガクセイ", halfWidth), distance("ガクセイ", separateMark));
// 5 2
console.log(distance("ガクセイ", fold(halfWidth)), distance("ガクセイ", fold(separateMark)));
// 0 0
```

`fold` leaves か and が apart. They are different sounds, and かき (oyster, persimmon) is not かぎ (key).

### Hiragana and katakana as one

```ts
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const kana = (text: string) => fold(text).replace(/[ァ-ヶ]/g, (one) => String.fromCharCode(one.charCodeAt(0) - 0x60));
const didYouMean = matcher(["ラーメン", "うどん", "そば"], { normalize: kana });

console.log(didYouMean("らーめん", 0)?.word, didYouMean("ｳﾄﾞﾝ", 0)?.word);
// ラーメン うどん
```

### Long vowels and small っ

People leave out ー, or write コンピュータ for コンピューター. A limit of 1 already finds these. To ignore the difference completely, remove the marks:

```ts
import { closest } from "@johnmorrisdotca/ludishtein-match";

const loose = (text: string) => text.normalize("NFKC").replace(/[ーっッ]/g, "");

console.log(closest("サーバ", ["ユーザー", "サーバー"], 0, { normalize: loose })?.word);
// サーバー
console.log(closest("ビル", ["ビール", "ビル"], 0, { normalize: loose })?.word);
// ビール
```

The second result shows the disadvantage. ビル is a building and ビール is beer, and now they count as the same word. The same happens to きて (come) and きって (stamp). Use this to search, not to decide that two entries are duplicates.

### Small ゃ, ゅ and ょ

びょういん is a hospital and びよういん is a beauty salon. They are one letter apart, and both are real words. Leave these as they are, and show both when both are close.

## Romaji

To find 東京 from *Tokyo*, turn the reading into romaji and compare that. [Nanori](https://github.com/johnmorrisdotca/nanori) has functions for it. `romajiKey` makes *Tōkyō*, *Toukyou* and *tokyo* the same:

```sh
npm install @johnmorrisdotca/nanori
```

```js no-check
import { matcher } from "@johnmorrisdotca/ludishtein-match";
import { romajiKey, toRomaji } from "@johnmorrisdotca/nanori/romaji";

const cities = [
  { reading: "とうきょう", written: "東京" },
  { reading: "おおさか", written: "大阪" },
  { reading: "さっぽろ", written: "札幌" },
];
const find = matcher(cities.map(({ reading }) => toRomaji(reading)), { swaps: true, normalize: romajiKey });

console.log(cities[find("toukyuo", 1).index].written, cities[find("Saporo", 1).index].written);
// 東京 札幌
```

Romaji is longer than kana, so the English limits fit it.

## Names and places

For lists to search or to test with, Nanori makes Japanese names in kanji, kana and romaji, and [Kuni](https://github.com/johnmorrisdotca/kuni) has cities and countries with their Japanese names. You do not need either: any list of strings works.

Names are difficult. 斉藤, 斎藤, 齊藤 and 齋藤 are four family names, one character apart, and all four are read Saitō. So the reading does not tell them apart either. Before you treat two entries as the same person, compare another field too, such as an address or a date of birth.

## Phrases

Japanese has no spaces between words, so the scores that work on words, such as `tokenSetRatio`, see a whole sentence as one. Use `ratio` or `partialRatio`, or split the text into words first:

```ts
import { partialRatio } from "@johnmorrisdotca/ludishtein-match";

console.log(partialRatio("美術館", "東京国立近代美術館"));
// 100

const words = [...new Intl.Segmenter("ja", { granularity: "word" }).segment("東京の美術館")].map(({ segment }) => segment);
console.log(words.join(" "));
// 東京 の 美術館
```

## Benchmarks

<!-- bench:japanese -->

Microseconds for each lookup. Lower is better.

| Task | ludishtein-match | Fastest of the others | RapidFuzz at its best | ludishtein-match is |
| --- | ---: | ---: | ---: | ---: |
| Japanese words in kana (23,101), within 1 edit | **0.279** | symspell-ts 2.16 | RapidFuzz (all cores) 2.98 · 10× faster | **7.7× faster** |
| Japanese words in kana (23,101), within 2 edits | **0.744** | RapidFuzz (all cores) 3.60 | RapidFuzz (all cores) 3.60 · 4.8× faster | **4.8× faster** |
| Japanese words as written (29,518), within 1 edit | **0.264** | symspell-ts 2.45 | RapidFuzz (all cores) 3.70 · 14× faster | **9.2× faster** |
| Japanese words as written (29,518), within 2 edits | **0.510** | RapidFuzz (all cores) 4.44 | RapidFuzz (all cores) 4.44 · 8.7× faster | **8.7× faster** |
| Japanese names in kanji (10,000), within 1 edit | **0.194** | symspell-ts 1.23 | RapidFuzz (all cores) 1.62 · 8.3× faster | **6.3× faster** |
| Japanese names in kanji (10,000), within 2 edits | **0.492** | RapidFuzz (all cores) 1.90 | RapidFuzz (all cores) 1.90 · 3.8× faster | **3.8× faster** |
| Cities of the world in Japanese (4,341), within 1 edit | **0.191** | RapidFuzz (all cores) 0.581 | RapidFuzz (all cores) 0.581 · 3.0× faster | **3.0× faster** |
| Cities of the world in Japanese (4,341), within 2 edits | **0.440** | RapidFuzz (all cores) 0.692 | RapidFuzz (all cores) 0.692 · 1.5× faster | **1.5× faster** |

\* Some results were different, so it is not counted as the fastest: spellchecker-wasm in 3 of 8.

Could not do some of it: distance-wasm: "unreachable"; spellchecker-wasm: "its list is split at spaces, so it cannot hold these names".

Words: Japanese words in kana: JMdict (CC BY-SA 4.0), from `@johnmorrisdotca/jisho` 2.13.0; Japanese words as written: JMdict (CC BY-SA 4.0), from `@johnmorrisdotca/jisho` 2.13.0; Japanese names in kanji: Wikidata (CC0 1.0), from `@johnmorrisdotca/nanori` 0.4.0; Cities of the world in Japanese: Wikidata (CC0 1.0), from `@johnmorrisdotca/kuni` 1.23.0.

<!-- /bench:japanese -->

![Graph: the time to find the closest word in lists of Japanese words, names and cities, one mark for each package.](../images/japanese.svg)
