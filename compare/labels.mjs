// What each task of the benchmarks is called on the graphs and in the tables, in English and in Japanese.
import { LISTS } from "./words.mjs";

const number = (value) => value.toLocaleString("en");
export const capital = (words) => words.replace(/^[a-z]/, (letter) => letter.toUpperCase());
export const within = (limit, t) =>
  limit === undefined
    ? t("no limit", "上限なし")
    : t(`within ${limit} edit${limit === 1 ? "" : "s"}`, `${limit}文字違いまで`);
export const letters = (length, t) =>
  t(`${number(length)} character${length === 1 ? "" : "s"}`, `${number(length)}文字`);

export const MEASURES = {
  levenshtein: ["Levenshtein", "レーベンシュタイン距離"],
  osa: ["OSA (a swap as one edit)", "OSA（入れ替えは1文字違い）"],
  damerau: ["Damerau-Levenshtein", "ダメラウ・レーベンシュタイン距離"],
  indel: ["Indel", "Indel（追加と削除だけ）"],
  lcs: ["LCSseq", "最長共通部分列"],
  hamming: ["Hamming", "ハミング距離"],
  jaro: ["Jaro", "ジャロ"],
  jaroWinkler: ["Jaro-Winkler", "ジャロ・ウィンクラー"],
  similarity: ["Levenshtein similarity", "レーベンシュタインのスコア"],
  commonSubstring: ["Longest common substring", "最長共通部分文字列"],
  ratcliffObershelp: ["Ratcliff-Obershelp", "ラトクリフ・オーバーシェルプ"],
  smithWaterman: ["Smith-Waterman", "スミス・ウォーターマン"],
  needlemanWunsch: ["Needleman-Wunsch", "ニードルマン・ウンシュ"],
  gotoh: ["Gotoh", "Gotoh"],
  dice: ["Dice, single characters", "ダイス係数（1文字）"],
  dicePairs: ["Dice, pairs of characters", "ダイス係数（2文字の組）"],
  jaccard: ["Jaccard, single characters", "ジャカード係数（1文字）"],
  jaccardPairs: ["Jaccard, pairs of characters", "ジャカード係数（2文字の組）"],
  cosine: ["Cosine, single characters", "コサイン類似度（1文字）"],
  cosinePairs: ["Cosine, pairs of characters", "コサイン類似度（2文字の組）"],
  overlap: ["Overlap", "オーバーラップ係数"],
  tversky: ["Tversky", "トベルスキー係数"],
  bagDistance: ["Bag distance", "バッグ距離"],
  mongeElkan: ["Monge-Elkan", "モンジュ・エルカン"],
  matchRating: ["Match Rating Approach", "マッチレーティング法"],
  commonPrefix: ["Common prefix", "共通の先頭"],
  commonSuffix: ["Common suffix", "共通の末尾"],
  lengthSimilarity: ["Length", "長さの近さ"],
  sift4: ["Sift4", "Sift4"],
};
/** The ratios have no other name than that of their function: `partialTokenRatio` is "Partial token ratio", in Japanese too. */
const inWords = (name) => capital(name.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`));
export const measure = (name, t) => (MEASURES[name] ? t(...MEASURES[name]) : inWords(name));

const KINDS = {
  names: ["names", "名前"],
  words: ["words", "単語"],
  sentences: ["sentences", "文"],
  paragraphs: ["paragraphs", "段落"],
  short: ["short strings", "短い文字列"],
  medium: ["medium strings", "中くらいの文字列"],
  long: ["long strings", "長い文字列"],
  random: ["unrelated strings", "共通点のない文字列"],
  "typing mistakes": ["a few typos", "少し打ち間違えた文字列"],
  near: ["a few typos", "少し打ち間違えた文字列"],
  far: ["a different string", "別の文字列"],
  operations: ["one by one", "一つずつ"],
  blocks: ["joined into blocks", "まとまりごと"],
};
export const kind = (name, t) => (KINDS[name] ? t(...KINDS[name]) : name);

// The results have the processor only, and that is in more than one computer.
const COMPUTERS = {
  "Apple M2": ["a Mac mini with an Apple M2 and 8 GB of memory", "Apple M2、メモリー8 GB の Mac mini"],
};
export const computerName = (cpu, t) => (COMPUTERS[cpu] ? t(...COMPUTERS[cpu]) : t(`an ${cpu}`, cpu));

// The names other authors gave the cases of their own tests, a little shortened.
const CASES = {
  "one word": ["one word", "単語一つ"],
  "a short sentence": ["a short sentence", "短い文"],
  "a short sentence that starts and ends the same": [
    "a short sentence, same start and end",
    "短い文（先頭と末尾が同じ）",
  ],
  "a long text, few differences": ["a long text, few differences", "長い文章、違いは少し"],
  "a long text, few differences, a limit of 3": [
    "a long text, few differences, limit 3",
    "長い文章、違いは少し、上限3",
  ],
  "a long text, few differences, a limit of 20": [
    "a long text, few differences, limit 20",
    "長い文章、違いは少し、上限20",
  ],
  "a long text, many differences": ["a long text, many differences", "長い文章、違いが多い"],
  "a long text, many differences, a limit of 40": [
    "a long text, many differences, limit 40",
    "長い文章、違いが多い、上限40",
  ],
  "sentence with small differences": ["a sentence, few differences", "文、違いは少し"],
  "paragraphs with small differences": ["paragraphs, few differences", "段落、違いは少し"],
  "longer texts with small differences": ["longer texts, few differences", "長めの文章、違いは少し"],
  "longer texts with many differences": ["longer texts, many differences", "長めの文章、違いが多い"],
  "longer texts with small differences and a threshold of 20": [
    "longer texts, few differences, limit 20",
    "長めの文章、違いは少し、上限20",
  ],
  "longer texts with many differences and a threshold of 40": [
    "longer texts, many differences, limit 40",
    "長めの文章、違いが多い、上限40",
  ],
};

const REMARKS = {
  "its SIMD code is only for x86, so this is its plain code": [
    "measured with the plain code, because the SIMD code is only for x86",
    "SIMD を使うコードは x86 専用のため、SIMD を使わないコードで測定",
  ],
  "slow, so measured on part of the questions": [
    "slow, so measured on only some of the words or pairs",
    "遅いため、一部の単語や組だけで測定",
  ],
  "scores in whole numbers": [undefined, "スコアは整数"],
};
const oneRemark = (words, t) => {
  const [en = words, ja] = REMARKS[words] ?? [];
  return t(en, ja ?? words.replace(/^measured on the first ([\d,]+) of ([\d,]+)$/, "$2組のうち最初の$1組で測定"));
};
/** What a program in another language says about a package, in English and in Japanese. One test may have more than one remark. */
export const remark = (words, t) =>
  words
    .split("; ")
    .map((one) => oneRemark(one, t))
    .join(t("; ", "。また、"));
/** The notes on the packages of a ranking, a sentence for each remark. Each belongs to some tests of a package, or to all of them. */
export function notesOf(packages, t) {
  const said = new Map();
  for (const { name, tests, notes = [] } of packages)
    for (const { note, tests: some } of notes)
      said.set(note, [
        ...(said.get(note) ?? []),
        some < tests
          ? t(`${name} (in ${some} of ${tests} tests)`, `${name}（${tests}件のテストのうち${some}件）`)
          : name,
      ]);
  return [...said].map(([note, names]) =>
    t(`${capital(remark(note, t))}: ${names.join(", ")}.`, `${remark(note, t)}：${names.join("、")}。`),
  );
}

/** What was measured of a version: the C++ one through Python, as RapidFuzz is. */
export const versionLabel = (language, t) =>
  language === "C++" ? t("C++, called from Python", "C++（Python から呼び出し）") : language;

export const listName = (list, t) =>
  LISTS[list]
    ? t(LISTS[list].name, LISTS[list].ja)
    : list === "order numbers"
      ? t("order numbers", "注文番号")
      : t("English words", "英単語");

const BENCHMARKS = {
  "real-lists": ["The closest word in real lists", "実際のリストから、いちばん近い単語"],
  list: ["The closest word, by the size of the list", "いちばん近い単語（リストの大きさ別）"],
  "word-length": ["The closest word, by the length of the query", "いちばん近い単語（入力の長さ別）"],
  edits: ["The closest word, by the limit", "いちばん近い単語（上限別）"],
  unlucky: ["The closest word, harder cases", "いちばん近い単語（探しにくい場合）"],
  modes: ["More kinds of lookup", "いろいろな探し方"],
  "break-even": ["A few lookups in a new list", "作りたてのリストを数回だけ検索"],
  memory: ["Memory", "メモリー使用量"],
  duplicates: ["Every near-duplicate in a list", "リストの中の、二重に登録されていそうな項目"],
  prepare: ["Preparing the list", "リストの下準備"],
  short: ["Two short strings", "短い文字列どうし"],
  long: ["Two long strings", "長い文字列どうし"],
  limit: ["Are two strings within a limit?", "二つの文字列は、上限以内か"],
  batches: ["Batch distances", "たくさんの距離をまとめて"],
  measures: ["Every measure, on two strings", "計算方法ごとの速さ"],
  ratios: ["Every ratio, on two strings", "スコアの計算方法ごとの速さ"],
  extra: ["The extra measures, on two strings", "追加の計算方法ごとの速さ"],
  ranking: ["The best names by a score", "スコアの高い名前"],
  records: ["The best record by two fields", "二つの項目を合わせて、いちばん近いレコード"],
  "edit-operations": ["The edits that turn one string into another", "片方をもう片方に変える編集"],
  "their-benchmark": ["fastest-levenshtein's own benchmark", "fastest-levenshtein のベンチマーク"],
  "their-benchmark-rapidfuzz": [
    "RapidFuzz's own benchmark, every distance",
    "RapidFuzz のベンチマーク（すべての距離）",
  ],
  "their-benchmark-rapidfuzz-ratios": ["RapidFuzz's own benchmark of its ratios", "RapidFuzz のベンチマーク（スコア）"],
  "their-benchmark-symspell": ["SymSpell's own benchmark", "SymSpell のベンチマーク"],
};
/** A benchmark in a few words. */
export function benchmarkName(name, t) {
  const of = name.replace(/^their-benchmark-/, "");
  if (!BENCHMARKS[name] && of === name) throw new Error(`compare/labels.mjs has no name for the benchmark ${name}`);
  return t(...(BENCHMARKS[name] ?? [`${of}'s own benchmark`, `${of} のベンチマーク`]));
}

// English, Japanese, and Japanese as a heading.
const MATCHES = {
  near: ["with a close match", "近い単語あり", "近い単語があるとき"],
  far: ["no close match", "近い単語なし", "近い単語がないとき"],
  over: ["three edits from the nearest word", "いちばん近い単語が3文字違い", "いちばん近い単語が3文字違いのとき"],
};
/** How close the nearest word of the list is, in the harder cases: in a line, or as a heading. */
export function matching(how, t, heading = false) {
  const [en, ja, headed] = MATCHES[how];
  return heading ? t(capital(en), headed) : t(en, ja);
}

/** The kind of query of which was counted how many words it looks at. */
export const queryName = ({ about, list, length, kind: how }, t) =>
  ({
    size: () => t("Made-up words", "架空の単語"),
    list: () => listName(list, t),
    length: () => `${listName(list, t)}${t(", a query of ", "、入力は")}${letters(length, t)}`,
    unlucky: () => `${capital(listName(list, t))}${t(", ", "、")}${matching(how, t)}`,
  })[about]();

const PARTS = {
  closest: ({ list, size, length, limit, kind: how }, t) => {
    if (how) {
      const words = `${t(`${number(size)} `, "")}${listName(list, t)}${t("", `${number(size)}${list === "order numbers" ? "件" : "語"}`)}`;
      return [words, matching(how, t), within(limit, t)].join(t(", ", "、"));
    }
    const what = length
      ? t(`a query of ${length} characters`, `入力は${length}文字`)
      : list
        ? `${listName(list, t)}${t(` (${number(size)})`, `（${number(size)}語）`)}`
        : t(`${number(size)} words`, `${number(size)}語`);
    return `${what}${t(", ", "、")}${within(limit, t)}`;
  },
  several: ({ count, limit }, t) =>
    t(`the ${count} closest words, ${within(limit, t)}`, `近い順に${count}語、${within(limit, t)}`),
  swaps: ({ size, limit }, t) =>
    t(
      `${number(size)} words, ${within(limit, t)}, a swap as one edit`,
      `${number(size)}語、${within(limit, t)}、入れ替えは1文字違い`,
    ),
  folded: ({ limit }, t) =>
    t(`case and accents ignored, ${within(limit, t)}`, `大文字小文字とアクセント記号を区別しない、${within(limit, t)}`),
  duplicates: ({ size, kind: names }, t) =>
    t(
      `${number(size)} ${names} names, every pair within 2 edits`,
      `${names === "Japanese" ? "日本人の名前" : "架空の名前"}${number(size)}件、2文字違いまでの組すべて`,
    ),
  atMost: ({ length, limit, kind: how }, t) =>
    `${letters(length, t)}${t(", ", "、")}${kind(how, t)}${t(", limit ", "、上限")}${limit}`,
  batch: ({ calls }, t) => t(`a batch of ${number(calls)} pairs of names`, `名前${number(calls)}組をまとめて`),
  everyPair: ({ size, name }, t) =>
    name.startsWith("1,000 words")
      ? t("1,000 words against 100,000", "1,000語と100,000語の総当たり")
      : t(`one word against ${number(size)}`, `1語を${number(size)}語すべてと比較`),
  questions: ({ questions, size }, t) =>
    t(
      `${number(questions)} lookup${questions === 1 ? "" : "s"} in ${number(size)} words`,
      `${number(size)}語のリストを${number(questions)}回検索`,
    ),
  memory: ({ size }, t) => t(`${number(size)} words`, `${number(size)}語`),
  ranking: (task, t) => `${bestOf(task, t)}${t(", ", "、")}${measure(task.measure, t)}`,
  records: ({ size }, t) =>
    t(`the best of ${number(size)} names in two fields`, `二つの項目に分けた名前${number(size)}件から1件`),
  editSteps: ({ form, kind: texts }, t) =>
    t(`${kind(form, t)}, ${kind(texts, t)}`, `${kind(form, t)}、${kind(texts, t)}`),
  within: ({ size, limit }, t) =>
    t(`${number(size)} words, every one ${within(limit, t)}`, `${number(size)}語、${within(limit, t)}の単語すべて`),
  limited: ({ name }, t) => (CASES[name] ? t(...CASES[name]) : name),
};

/** How many of the best are wanted, and out of how many. */
export const bestOf = ({ size, count }, t) =>
  t(
    `the ${count === 1 ? "best" : `${count} best`} of ${number(size)}`,
    `${number(size)}件から${count === 1 ? "1位" : `上位${count}件`}`,
  );

/** A task in a few words. `benchmark` is the name of its benchmark. */
export function labelOf(task, t, benchmark = "") {
  if (PARTS[task.does]) return PARTS[task.does](task, t);
  const { name, length, kind: texts, measure: by } = task;
  if (benchmark === "modes") return t("two strings, a swap as one edit", "文字列どうし、入れ替えは1文字違い");
  if (length && benchmark.startsWith("their-benchmark-rapidfuzz-ratios"))
    return `${measure(by, t)}${t(", ", "、")}${letters(length, t)}`;
  if (length) return texts ? `${letters(length, t)}${t(", ", "、")}${kind(texts, t)}` : letters(length, t);
  if (benchmark === "their-benchmark-js-levenshtein") {
    const [many, what] = name.split(" ");
    return t(`${number(Number(many))} ${what}`, `${kind(texts, t)}（${number(Number(many))}件）`);
  }
  if (benchmark === "their-benchmark-leven") return t(name, "1文字から1段落までの15組");
  if (benchmark === "their-benchmark-string-metrics-wasm") return measure(by, t);
  return texts ? `${measure(by, t)}${t(", ", "、")}${kind(texts, t)}` : measure(by, t);
}
/** The same where it stands alone, as in a table or beside a line of a graph. */
export const testName = (task, t, benchmark) => capital(labelOf(task, t, benchmark));
