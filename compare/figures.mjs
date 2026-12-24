// What the graphs, the tables and the pages call a package, and how they write a number. Nothing here reads a file, so the site uses it too.
export const OURS = "ludishtein-match";
export const RAPID = "RapidFuzz, many at once";
export const RAPID_ONE = "RapidFuzz, one at a time";
export const RAPID_ALL = "RapidFuzz, all cores";

/** Japanese as the guides write it: a space between it and a digit or a Latin letter, and none after a full-width mark. */
export const spaced = (text) =>
  text
    .replace(/([A-Za-z0-9%])(?=[ぁ-ゟァ-ヺー一-鿿々])/g, "$1 ")
    .replace(/([ぁ-ゟァ-ヺー一-鿿々])(?=[A-Za-z0-9])/g, "$1 ")
    .replace(/([\u3001-\u3011\uff01-\uff5e]) +(?!\|)/g, "$1");

// ---- Names ----

const RAPIDS = {
  [RAPID]: ["many at once", "まとめて計算"],
  [RAPID_ONE]: ["one at a time", "1組ずつ"],
  [RAPID_ALL]: ["all cores", "全コア"],
};
export const isOurs = (name) => name.startsWith(OURS);
export const isRapid = (name) => Object.hasOwn(RAPIDS, name);
/** A package's name as people read it. `t` chooses between English and Japanese. */
export const nameOf = (name, t) =>
  isRapid(name)
    ? t(`RapidFuzz (${RAPIDS[name][0]})`, `RapidFuzz（${RAPIDS[name][1]}）`)
    : name.replace(/, (\w+)$/, " $1");
export const packageOf = (name) => (isRapid(name) ? "RapidFuzz" : isOurs(name) ? OURS : name);
/** What it is written in: "TypeScript", "Rust, WebAssembly" and so on. */
export const languageOf = (name, { facts }) => {
  const { language, form } = facts?.packages[packageOf(name)] ?? {};
  return language ? (form ? `${language}, ${form}` : language) : "";
};
export const versionOf = (name, { facts, versions }) =>
  (isRapid(name) ? versions.rapidfuzz : facts?.packages[packageOf(name)]?.version) ?? "";

// ---- Figures ----

export const UNITS = {
  "microseconds per lookup": {
    symbol: "µs",
    en: "microseconds for each lookup",
    ja: "入力した単語一つにかかる時間（マイクロ秒）",
  },
  "nanoseconds per call": { symbol: "ns", en: "nanoseconds for each pair", ja: "1組にかかる時間（ナノ秒）" },
  "microseconds per call": { symbol: "µs", en: "microseconds for each pair", ja: "1組にかかる時間（マイクロ秒）" },
  "milliseconds for the whole list": {
    symbol: "ms",
    en: "milliseconds for the whole list",
    ja: "リスト全体にかかる時間（ミリ秒）",
  },
  "microseconds per lookup or pair": {
    symbol: "µs",
    en: "microseconds for each lookup or pair",
    ja: "入力した単語一つ、または1組にかかる時間（マイクロ秒）",
  },
  "nanoseconds per distance": {
    symbol: "ns",
    en: "nanoseconds for each distance",
    ja: "距離一つにかかる時間（ナノ秒）",
  },
  "milliseconds for all of them": {
    symbol: "ms",
    en: "milliseconds for all the lookups, building the index included",
    ja: "索引を作る時間を含む合計時間（ミリ秒）",
  },
  "milliseconds for the whole job": {
    symbol: "ms",
    en: "milliseconds for the whole job, building the index included",
    ja: "索引を作る時間を含む、処理全体の時間（ミリ秒）",
  },
  megabytes: { symbol: "MB", en: "megabytes", ja: "メガバイト" },
  "microseconds per name": {
    symbol: "µs",
    en: "microseconds for each name looked up",
    ja: "入力した名前一つにかかる時間（マイクロ秒）",
  },
  "microseconds per word": { symbol: "µs", en: "microseconds for each word", ja: "単語一つにかかる時間（マイクロ秒）" },
  milliseconds: { symbol: "ms", en: "milliseconds", ja: "ミリ秒" },
  kilobytes: { symbol: "kB", en: "kilobytes, minified and gzipped", ja: "キロバイト（圧縮後）" },
  seconds: { symbol: "times a second", ja: "回/秒", en: "times a second" },
};

/** A number as people read it: three figures, or whole from a hundred up. */
export const figure = (value) => {
  if (value === 0) return "0";
  if (value >= 99.95) return Math.round(value).toLocaleString("en");
  return value < 0.001 ? value.toFixed(5) : value.toPrecision(value < 0.1 ? 2 : 3);
};

// Within a tenth of each other, two are called the same: less than that is the computer, and not the code.
export const SAME = 1.1;
/**
 * How `ours` compares to `theirs`, both of them times. How much faster is rounded down, and how much slower is rounded up, so
 * that rounding is never in our favour.
 */
export function compare(ours, theirs) {
  const faster = theirs / ours;
  if (faster < SAME && faster > 1 / SAME) return { kind: "same" };
  const kind = faster > 1 ? "faster" : "slower";
  return { kind, by: kind === "faster" ? rounded(faster, Math.floor) : roundedUp(1 / faster) };
}
function rounded(by, whole) {
  // The last figures of a division are noise: 3 / 0.3 is a little under 10.
  const steady = Number(by.toPrecision(12));
  return steady < 10 ? whole(steady * 10) / 10 : whole(steady);
}
export const roundedUp = (by) => rounded(by, Math.ceil);
export const times = (by) => (by < 10 ? by.toFixed(1) : by.toLocaleString("en"));
/** In which pile of the graph of every test a result goes. The middle one, 0, is what counts as the same. */
export const pileOf = (ratio) => Math.round(Math.log(ratio) / (2 * Math.log(SAME)));
/** "Faster in 12 of 20 tests, about the same in 3, slower in 5", said of us. */
export const counted = ({ faster = 0, same = 0, slower = 0 }, t) => {
  const all = (faster + same + slower).toLocaleString("en");
  return t(
    `Faster in ${faster} of ${all} tests, about the same in ${same}, slower in ${slower}`,
    `${all}件のテストのうち、速いのが${faster}件、ほぼ同じなのが${same}件、遅いのが${slower}件`,
  );
};
/** One result in a sentence: "Two similar strings: 3 characters, 1.4× slower than leven". */
export const said = ({ title, label, kind, by, other }, t) =>
  t(
    `${title}: ${label}, ${factor({ kind, by }, t)}${kind === "same" ? " as" : " than"} ${other}`,
    `${title}：${label}。${other} ${kind === "same" ? "と" : "より"}${factor({ kind, by }, t)}`,
  );
/** "35× faster", "1.4× slower" or "about the same", said of us. */
export const factor = ({ kind, by }, t) => {
  if (kind === "same") return t("about the same", "ほぼ同じ");
  return kind === "faster"
    ? t(`${times(by)}× faster`, `${times(by)}倍速い`)
    : t(`${times(by)}× slower`, `${times(by)}倍遅い`);
};
