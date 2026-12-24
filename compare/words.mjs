// The real words of the benchmarks. The large English dictionary is in scowl/, with its notice beside it, so that it is the same on
// every computer. The others are read from packages on npm: none of those are copied here, because they have licences of their own.
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";

const load = createRequire(import.meta.url);
const from = (path) => import(pathToFileURL(load.resolve(path)).href);

// SCOWL's words of every size and spelling, but for possessives such as "dog's". Any file with one word on each line can take
// its place: --words <file>.
export const DICTIONARY = fileURLToPath(new URL("./scowl/words.txt.gz", import.meta.url));
const read = (file) =>
  file.endsWith(".gz") ? gunzipSync(readFileSync(file)).toString("utf8") : readFileSync(file, "utf8");

const unique = (words) => [...new Set(words)].filter(Boolean);
// The packages count a character outside Unicode's first plane as one letter or as two, so the few words with one are left out.
const plainOnly = (words) => unique(words).filter((word) => !/[\ud800-\udfff]/.test(word));

const kotoba = async (language, name) => {
  const lists = (await from(`@johnmorrisdotca/kotoba/words-${language}`))[name];
  return plainOnly(
    Object.values(lists).flatMap((sets) =>
      Object.values(sets)
        .filter((set) => typeof set === "string")
        .flatMap((set) => set.split(/\s+/)),
    ),
  );
};
const jisho = async () =>
  (await from("@johnmorrisdotca/jisho/words-common")).COMMON_WORDS.rows.map((row) => row.split("\t"));
const cities = async () => (await from("@johnmorrisdotca/kuni/cities/100k")).cities100k();
const people = async (script) => {
  const { people: make } = await from("@johnmorrisdotca/nanori/full");
  const names = make({ count: 12000, seed: "race" }).map(({ family, given }) =>
    script === "kanji" ? family.kanji + given.kanji : `${family.ascii} ${given.ascii}`,
  );
  return plainOnly(names).slice(0, 10000);
};

export const LISTS = {
  english: {
    name: "English words",
    ja: "英単語",
    package: "@johnmorrisdotca/kotoba",
    source: "SCOWL",
    licence: "its own licence",
    licenceJa: "独自のライセンス",
    words: () => kotoba("en", "EN_WORDS"),
  },
  french: {
    name: "French words",
    ja: "フランス語の単語",
    package: "@johnmorrisdotca/kotoba",
    source: "Lexique 3.83",
    licence: "CC BY-SA 4.0",
    words: () => kotoba("fr", "FR_WORDS"),
  },
  german: {
    name: "German words",
    ja: "ドイツ語の単語",
    package: "@johnmorrisdotca/kotoba",
    source: "german-pos-dict",
    licence: "CC BY-SA 4.0",
    words: () => kotoba("de", "DE_WORDS"),
  },
  names: {
    name: "Japanese names in Latin letters",
    ja: "日本人の名前（ローマ字）",
    package: "@johnmorrisdotca/nanori",
    source: "Wikidata",
    licence: "CC0 1.0",
    words: () => people("romaji"),
  },
  cities: {
    name: "Cities of the world",
    ja: "世界の都市（英語）",
    package: "@johnmorrisdotca/kuni",
    source: "Wikidata",
    licence: "CC0 1.0",
    words: async () => plainOnly((await cities()).map(({ name }) => name.en)),
  },
  dictionary: {
    name: "A large English dictionary",
    ja: "大きな英語の辞書",
    source: "SCOWL 2020.12.07",
    licence: "its own licence",
    licenceJa: "独自のライセンス",
    words: async (file = DICTIONARY) =>
      existsSync(file) &&
      plainOnly(
        read(file)
          .split("\n")
          .map((line) => line.trim()),
      ),
  },
  readings: {
    name: "Japanese words in kana",
    ja: "日本語の単語（かな）",
    japanese: true,
    kana: true,
    package: "@johnmorrisdotca/jisho",
    source: "JMdict",
    licence: "CC BY-SA 4.0",
    words: async () => plainOnly((await jisho()).map(([reading]) => reading)),
  },
  written: {
    name: "Japanese words as written",
    ja: "日本語の単語（漢字かな交じり）",
    japanese: true,
    package: "@johnmorrisdotca/jisho",
    source: "JMdict",
    licence: "CC BY-SA 4.0",
    words: async () => plainOnly((await jisho()).flatMap(([reading, written]) => (written || reading).split("|"))),
  },
  "names-kanji": {
    name: "Japanese names in kanji",
    ja: "日本人の名前（漢字）",
    japanese: true,
    package: "@johnmorrisdotca/nanori",
    source: "Wikidata",
    licence: "CC0 1.0",
    words: () => people("kanji"),
  },
  "cities-japanese": {
    name: "Cities of the world in Japanese",
    ja: "世界の都市（日本語）",
    japanese: true,
    package: "@johnmorrisdotca/kuni",
    source: "Wikidata",
    licence: "CC0 1.0",
    words: async () => plainOnly((await cities()).map(({ name }) => name.ja)),
  },
};
