// One block for each benchmark.
import { compare, factor, figure, isOurs, languageOf, nameOf, OURS, times } from "../../compare/figures.mjs";
import {
  capital,
  kind as kindOf,
  letters,
  listName,
  matching,
  measure,
  testName,
  within,
} from "../../compare/labels.mjs";
import { comparisonAt, fastestFirst } from "../../compare/results.mjs";
import { LISTS } from "../../compare/words.mjs";
import {
  afterDot,
  block,
  bold,
  busyNote,
  comparisonTable,
  grid,
  heading,
  join2,
  listing,
  mistakes,
  NOT_YET,
  order,
  oursIn,
  sources,
  table,
  thousands,
  unitOf,
} from "./markdown.mjs";

// ---- The blocks ----

export const only = (key, value) => (task) => task[key] === value;
const limitHead = ({ limit }, t) => capital(within(limit, t));
export const measureHead = ({ measure: by }, t) => measure(by, t);
export const lettersHead = ({ length }, t) => letters(length, t);
const byLimit = (head, limits = [1, 2, undefined]) =>
  limits.map((limit) => ({ label: (t) => limitHead({ limit }, t), pick: only("limit", limit), head }));

export const benchmarkBlocks = {
  headline(results, t) {
    const benchmark = results.benchmarks["real-lists"];
    const find = (list) => benchmark?.tasks.findIndex((task) => task.list === list && task.limit === 2) ?? -1;
    const at = find("english");
    if (at < 0) return NOT_YET(t);
    const kana = find("readings");
    const ours = oursIn(benchmark, at);
    const lines = fastestFirst(benchmark, at).map((one) => [
      bold(one.name, nameOf(one.name, t)),
      languageOf(one.name, results),
      `${figure(one.time)} µs${one.wrong ? "\\*" : ""}`,
      isOurs(one.name) ? "" : `**${factor(compare(ours.time, one.time), t)}**`,
    ]);
    const second = kana < 0 ? undefined : comparisonAt(benchmark, kana);
    const { size } = benchmark.tasks[at];
    return join2(
      t(
        `The closest of ${thousands(size)} English words to a misspelled one, within 2 edits. The time is for one lookup.`,
        `英単語${thousands(size)}語から、入力にいちばん近い単語を、2文字違いまでの範囲で探します。時間は入力1語あたりです。`,
      ),
      table(
        [t("Package", "ライブラリ"), t("Written in", "言語"), t("Time", "時間"), t(`${OURS} is`, `${OURS} は`)],
        lines,
        2,
      ),
      second &&
        t(
          `On ${thousands(benchmark.tasks[kana].size)} Japanese words in kana, ${second.kind === "same" ? `${OURS} and ${nameOf(second.other.name, t)} are tied` : second.kind === "faster" ? `${OURS} is again the fastest, ${times(second.by)}× faster than ${nameOf(second.other.name, t)}` : `${nameOf(second.other.name, t)} is the fastest, and ${OURS} is ${times(second.by)}× slower`}.`,
          `かなで書いた日本語${thousands(benchmark.tasks[kana].size)}語では、${second.kind === "same" ? `${OURS} と ${nameOf(second.other.name, t)} がほぼ同じ速さです` : second.kind === "faster" ? `ここでも ${OURS} が最速で、次の ${nameOf(second.other.name, t)} の${times(second.by)}倍の速さです` : `${nameOf(second.other.name, t)} が最速で、${OURS} は${times(second.by)}倍の時間がかかります`}。`,
        ),
      mistakes(benchmark, [at], t),
      sources(["english", "readings"], t),
      busyNote(results, ["real-lists"], t),
    );
  },

  "real-lists": (results, t) => {
    const benchmark = results.benchmarks["real-lists"];
    if (!benchmark) return NOT_YET(t);
    const some = benchmark.tasks.flatMap(({ list, limit }, at) => (limit === 2 ? [[list, at]] : []));
    const head = ({ list, size }) => `${listName(list, t)}${t(` (${thousands(size)})`, `（${thousands(size)}語）`)}`;
    const groups = [2, 1].flatMap((limit) =>
      [false, true].map((japanese) => ({
        label: `${t(japanese ? "Japanese lists" : "Other lists", japanese ? "日本語のリスト" : "日本語以外のリスト")}${t(", ", "、")}${within(limit, t)}`,
        ats: benchmark.tasks.flatMap((task, at) =>
          task.limit === limit && Boolean(LISTS[task.list].japanese) === japanese ? [at] : [],
        ),
      })),
    );
    return join2(
      `${unitOf(benchmark, t)}${t(" ", "")}${afterDot(t)}`,
      comparisonTable(
        benchmark,
        some.map(([, at]) => at),
        t,
        (task) => `${head(task)}${t(", ", "、")}${within(2, t)}`,
      ),
      groups
        .filter(({ ats }) => ats.length)
        .map(({ label, ats }) => heading(label) + grid(results, benchmark, ats, t, head)),
      mistakes(
        benchmark,
        benchmark.tasks.map((_task, at) => at),
        t,
      ),
      sources([...new Set(benchmark.tasks.map(({ list }) => list))], t),
      busyNote(results, ["real-lists"], t),
    );
  },
  japanese: (results, t) => {
    const benchmark = results.benchmarks["real-lists"];
    if (!benchmark) return NOT_YET(t);
    const ats = benchmark.tasks.flatMap(({ list }, at) => (LISTS[list].japanese ? [at] : []));
    const lists = [...new Set(ats.map((at) => benchmark.tasks[at].list))];
    const head = ({ list, size, limit }) =>
      `${listName(list, t)}${t(` (${thousands(size)})`, `（${thousands(size)}語）`)}${t(", ", "、")}${within(limit, t)}`;
    return join2(
      unitOf(benchmark, t),
      comparisonTable(benchmark, ats, t, head),
      mistakes(benchmark, ats, t),
      sources(lists, t),
      busyNote(results, ["real-lists"], t),
    );
  },

  list: block("list", { groups: byLimit(({ size }, t) => t(`${thousands(size)} words`, `${thousands(size)}語`)) }),
  growth: (results, t) => {
    const benchmark = results.benchmarks.list;
    if (!benchmark) return NOT_YET(t);
    const ats = benchmark.tasks.flatMap(({ limit }, at) => (limit === 2 ? [at] : []));
    return join2(
      `${t(`Within 2 edits. ${unitOf(benchmark, t)}`, `2文字違いまで。${unitOf(benchmark, t)}`)}${t(" ", "")}${afterDot(t)}`,
      grid(results, benchmark, ats, t, ({ size }) => t(`${thousands(size)} words`, `${thousands(size)}語`)),
      mistakes(benchmark, ats, t),
      busyNote(results, ["list"], t),
    );
  },
  prepare: (results, t) => {
    const benchmark = results.benchmarks.list;
    if (!benchmark) return NOT_YET(t);
    const ready = {
      ...benchmark,
      packages: Object.fromEntries(
        Object.entries(benchmark.packages).map(([name, all]) => [
          name,
          all.map(({ prepare }) => (prepare === undefined ? {} : { time: prepare, wrong: 0 })),
        ]),
      ),
    };
    const ats = benchmark.tasks.flatMap(({ limit }, at) => (limit === 2 ? [at] : []));
    return join2(
      `${t("Milliseconds to prepare the list for lookups within 2 edits. Lower is better.", "2文字違いまでの検索ができるように、リストを下準備する時間（ミリ秒）。小さいほど速いです。")}${t(" ", "")}${afterDot(t)}${t(" ", "")}${t("RapidFuzz prepares the words, and each lookup still compares all of them. The other packages build an index. Packages that prepare nothing are not shown.", "RapidFuzz は単語を下準備するだけで、検索のたびに全部の単語を比べます。ほかのライブラリは索引を作ります。下準備をしないライブラリは載せていません。")}`,
      grid(results, ready, ats, t, ({ size }) => t(`${thousands(size)} words`, `${thousands(size)}語`)),
      busyNote(results, ["list"], t),
    );
  },
  memory: (results, t) => {
    const benchmark = results.benchmarks.memory;
    if (!benchmark) return NOT_YET(t);
    const ats = benchmark.tasks.map((_task, at) => at);
    const lines = order(benchmark, ats).map((name) => [
      bold(name, nameOf(name, t)),
      ...ats.map((at) => {
        const one = benchmark.packages[name][at];
        if (one.time === undefined) return one.failed ? t("could not", "計算できず") : "–";
        const share = one.time / oursIn(benchmark, at).time;
        return bold(
          name,
          `${figure(one.time)}${isOurs(name) ? "" : ` · ${t(`${share >= 10 ? Math.round(share) : share.toFixed(share < 1 ? 2 : 1)}×`, `${share >= 10 ? Math.round(share) : share.toFixed(share < 1 ? 2 : 1)}倍`)}`}`,
        );
      }),
    ]);
    return join2(
      t(
        'Megabytes that an index takes, for lookups within 2 edits, not counting the words themselves. Lower is better. "×" is compared with ludishtein-match.',
        `2文字違いまでの検索に使う索引のメモリー（メガバイト）。単語そのものは含みません。小さいほどよく、「倍」は ${OURS} との比較です。`,
      ),
      table([t("Package", "ライブラリ"), ...ats.map((at) => testName(benchmark.tasks[at], t))], lines),
      busyNote(results, ["memory"], t),
    );
  },
  "word-length": block("word-length", { groups: [{ head: lettersHead }] }),
  edits: block("edits", { groups: [{ head: limitHead }] }),
  unlucky: block("unlucky", {
    groups: ["near", "far", "over"].map((how) => ({
      label: (t) => matching(how, t, true),
      pick: only("kind", how),
      head: ({ list, size, limit }, t) =>
        `${t(`${thousands(size)} `, "")}${listName(list, t)}${t("", `${thousands(size)}${list === "order numbers" ? "件" : "語"}`)}${t(", ", "、")}${limitHead({ limit }, t)}`,
    })),
    after: (_results, t) => [
      t(
        "The English words are taken at even steps from the list named above. The order numbers are made up: they have a common prefix and the same length.",
        "英単語は上のリストから等間隔に選んだもの、注文番号は架空のもの（先頭と長さがどれも同じ）です。",
      ),
    ],
  }),
  duplicates: block("duplicates"),
  modes: block("modes", {
    after: (_results, t) => [
      t(
        "damerauDistance, and the packages that have only that, count a swap in a slightly different way; their results are checked by their own rule.",
        "入れ替えの数え方が少し違う距離（damerauDistance と同じもの）しかないライブラリは、その決まりで答えを確かめています。",
      ),
    ],
  }),
  short: block("short", {
    groups: ["random", "typing mistakes"].map((how) => ({
      label: (t) => kindOf(how, t).replace(/^./, (letter) => letter.toUpperCase()),
      pick: only("kind", how),
      head: lettersHead,
    })),
  }),
  long: block("long", {
    groups: ["random", "typing mistakes"].map((how) => ({
      label: (t) => kindOf(how, t).replace(/^./, (letter) => letter.toUpperCase()),
      pick: only("kind", how),
      head: lettersHead,
    })),
  }),
  limit: block("limit", { form: (benchmark, ats, t, head) => comparisonTable(benchmark, ats, t, head) }),
  batches: block("batches"),
  "break-even": block("break-even", {
    groups: [
      {
        head: ({ questions }, t) =>
          t(`${thousands(questions)} lookup${questions === 1 ? "" : "s"}`, `${thousands(questions)}回`),
      },
    ],
    says: (_results, t, benchmark) => [
      t(
        `A number of lookups in ${thousands(benchmark.tasks[0].size)} made-up words, within 2 edits.`,
        `架空の単語${thousands(benchmark.tasks[0].size)}語のリストを、2文字違いまでの範囲で何回か検索します。`,
      ),
    ],
  }),
  measures: block("measures", {
    summary: true,
    groups: [
      {
        label: (t) => t("Pairs of names, all packages", "名前どうし、全ライブラリ"),
        pick: only("kind", "names"),
        head: measureHead,
      },
    ],
    wide: 4,
  }),
  ratios: block("ratios", {
    summary: true,
    groups: [
      {
        label: (t) => t("Pairs of names, all packages", "名前どうし、全ライブラリ"),
        pick: only("kind", "names"),
        head: measureHead,
      },
    ],
    wide: 5,
  }),
  extra: block("extra", { form: listing }),
  ranking: (results, t) =>
    join2(
      block("ranking", { form: listing })(results, t),
      results.benchmarks.records
        ? join2(
            heading(t("Records of two fields", "二つの項目があるレコード")).trim(),
            block("records", { form: listing })(results, t),
          )
        : [],
    ),
  records: block("records", { form: listing }),
  "edit-operations": block("edit-operations", { form: listing }),
};
