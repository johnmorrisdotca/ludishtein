// Searching a list: how long it takes as the list, the words and the limit change.
import { figure, nameOf, OURS } from "../../compare/figures.mjs";
import { benchmarkName, letters, listName, matching, within } from "../../compare/labels.mjs";
import { comparisonAt, machineOf, provisional, shortSystemOf, systemOf } from "../../compare/results.mjs";
import { lines, places } from "./lines.mjs";
import { list, tally } from "./marks.mjs";
import { typedWords } from "./real-lists.mjs";
import { indexOf, strips, stripsOf } from "./strips.mjs";
import { thousands } from "./style.mjs";

export const listCharts = {};

// The same lookups on every computer there are results of.
listCharts.machines = (results, t) => {
  const all = results.machines.filter(({ benchmarks }) => benchmarks["real-lists"]);
  if (all.length < 2) return undefined;
  const items = ["english", "readings", "dictionary"].flatMap((name) =>
    all.flatMap((one) => {
      const benchmark = one.benchmarks["real-lists"];
      const at = indexOf(benchmark, { list: name, limit: 2 });
      return at < 0
        ? []
        : [
            {
              benchmark,
              at,
              group: `${listName(name, t)}${t(` (${thousands(benchmark.tasks[at].size)})`, `（${thousands(benchmark.tasks[at].size)}語）`)}`,
              label: [one.cpu, shortSystemOf(one, t)],
            },
          ];
    }),
  );
  const busy = all
    .filter((one) => one !== results.machines[0] && provisional(one, ["real-lists"]))
    .map((one) => `${one.cpu}${t(", ", "、")}${systemOf(one, t)}`);
  return strips(results, t, {
    items,
    benchmarks: ["real-lists"],
    title: `${t(`The same lookups on ${all.length} systems`, `同じ検索を${all.length}種類の環境で`)}${t(":", "：")}\n${tally(t, items.map(({ benchmark, at }) => comparisonAt(benchmark, at)).filter(Boolean))}`,
    says: [
      t(
        `The closest word, within 2 edits. ${typedWords(t)}`,
        `2文字違いまでの範囲で、いちばん近い単語を探す。${typedWords(t)}`,
      ),
    ],
    notes: busy.length
      ? [
          t(
            `Provisional, because it was busy with other work: ${busy.join("; ")}.`,
            `仮の結果（ほかの処理が動く中で測定）：${busy.join("。")}。`,
          ),
        ]
      : [],
    source: `${all.map((one) => machineOf(one, t, one.benchmarks["real-lists"].date)).join(t("; ", "。"))}${t(".", "。")}`,
  });
};
listCharts.growth = (results, t) => {
  const benchmark = results.benchmarks.list;
  if (!benchmark) return undefined;
  const pick = ({ limit }) => limit === 2;
  const sizes = places(benchmark, pick, ({ size }) => size);
  const ends = [sizes[0], sizes.at(-1)].map((size) => comparisonAt(benchmark, indexOf(benchmark, { size, limit: 2 })));
  // Where another one is faster, by who it is.
  const faster = Map.groupBy(
    sizes
      .map((size) => ({ size, ...comparisonAt(benchmark, indexOf(benchmark, { size, limit: 2 })) }))
      .filter(({ kind }) => kind === "slower"),
    ({ other }) => other.name,
  );
  return lines(results, t, {
    benchmark,
    benchmarks: ["list"],
    panels: [{ pick }],
    across: {
      x: ({ size }) => size,
      log: true,
      label: t("words in the list", "リストの単語数"),
      say: (size) => t(`${thousands(size)} words`, `${thousands(size)}語`),
    },
    title: t(
      `From ${thousands(sizes[0])} words to ${thousands(sizes.at(-1))}, ${OURS} goes from ${figure(ends[0].ours.time)} to ${figure(ends[1].ours.time)} µs`,
      `${thousands(sizes[0])}語から${thousands(sizes.at(-1))}語に増えると、${OURS} は ${figure(ends[0].ours.time)} から ${figure(ends[1].ours.time)} µs に`,
    ),
    says: [
      t(
        `The closest word, within 2 edits. ${typedWords(t)}`,
        `2文字違いまでの範囲で、いちばん近い単語を探す。${typedWords(t)}`,
      ),
      ...[...faster].map(([name, at]) =>
        t(
          `${nameOf(name, t)} is faster at ${list(
            at.map(({ size }) => thousands(size)),
            t,
          )} words.`,
          `${at.map(({ size }) => `${thousands(size)}語`).join("、")}では、${nameOf(name, t)}のほうが速い。`,
        ),
      ),
    ],
  });
};

listCharts["break-even"] = (results, t) => {
  const benchmark = results.benchmarks["break-even"];
  if (!benchmark) return undefined;
  const { size } = benchmark.tasks[0];
  const [once, prepared] = ["closest", "matcher"].map((name) => benchmark.packages[`ludishtein-match, ${name}`]);
  const pays = benchmark.tasks.find((_task, at) => prepared[at].time < once[at].time);
  return lines(results, t, {
    benchmark,
    benchmarks: ["break-even"],
    panels: [{ pick: () => true }],
    across: {
      x: ({ questions }) => questions,
      log: true,
      label: t("lookups", "検索の回数"),
      say: (questions) => t(`${thousands(questions)} lookup${questions === 1 ? "" : "s"}`, `${thousands(questions)}回`),
    },
    title: pays
      ? t(
          `Building an index pays off from ${thousands(pays.questions)} lookup${pays.questions === 1 ? "" : "s"} on`,
          `${thousands(pays.questions)}回以上検索するなら、索引を作ったほうが速い`,
        )
      : t("Building an index never pays off here", "この条件では、索引を作らないほうが速い"),
    few: 5,
    height: 380,
    says: [
      t(
        `The total time for a number of lookups in ${thousands(size)} words, within 2 edits. closest builds no index; matcher does, and that time is included.`,
        `${thousands(size)}語に、2文字違いまでの範囲で何度か検索したときの合計時間。closest は索引を作らず、matcher は作る。索引を作る時間も含む。`,
      ),
    ],
  });
};

listCharts["word-length"] = (results, t) => {
  const benchmark = results.benchmarks["word-length"];
  if (!benchmark) return undefined;
  const comparisons = benchmark.tasks.map((_task, at) => comparisonAt(benchmark, at)).filter(Boolean);
  return lines(results, t, {
    benchmark,
    benchmarks: ["word-length"],
    panels: [{ pick: () => true }],
    across: {
      x: ({ length }) => length,
      log: true,
      ticks: [3, 4, 6, 8, 12, 16, 24, 32, 64],
      label: t("characters in the query", "入力の文字数"),
      say: (length) => letters(length, t),
    },
    title: `${benchmarkName("word-length", t)}${t(":", "：")}\n${tally(t, comparisons)}`,
    says: [
      t(
        `The closest of ${thousands(benchmark.tasks[0].size)} words of every length, within 2 edits. The words are made up, so that there are enough of each length.`,
        `いろいろな長さの単語${thousands(benchmark.tasks[0].size)}語から、2文字違いまでの範囲で探す。どの長さも十分な数になるように、架空の単語を使用。`,
      ),
    ],
  });
};
listCharts.edits = (results, t) => {
  const benchmark = results.benchmarks.edits;
  if (!benchmark) return undefined;
  const comparisons = benchmark.tasks.map((_task, at) => comparisonAt(benchmark, at)).filter(Boolean);
  return lines(results, t, {
    benchmark,
    benchmarks: ["edits"],
    panels: [{ pick: () => true }],
    across: {
      x: ({ limit }) => limit ?? 4,
      ticks: [0, 1, 2, 3, 4],
      names: ["0", "1", "2", "3", t("any", "∞")],
      label: t("edits allowed", "何文字違いまで許すか"),
      say: (limit) => within(limit === 4 ? undefined : limit, t),
    },
    title: `${benchmarkName("edits", t)}${t(":", "：")}\n${tally(t, comparisons)}`,
    says: [
      t(
        `The closest of ${thousands(benchmark.tasks[0].size)} English words. ${typedWords(t)}`,
        `英単語${thousands(benchmark.tasks[0].size)}語から、いちばん近い単語を探す。${typedWords(t)}`,
      ),
    ],
  });
};

listCharts.unlucky = stripsOf("unlucky", {
  group: ({ kind: how }, t) => matching(how, t, true),
  label: ({ list: name, size, limit }, t) =>
    `${t(`${thousands(size)} `, "")}${listName(name, t)}${t("", `${thousands(size)}${name === "order numbers" ? "件" : "語"}`)}${t(", ", "、")}${within(limit, t)}`,
  says: (t) => [
    t(
      "The order numbers all have a common prefix. With no close match and no limit, every word has to be compared.",
      "注文番号はどれも先頭が同じ。近い単語がなく上限もないときは、全部の単語と比べることになる。",
    ),
  ],
});

const MODES = {
  several: ({ count }, t) => t(`The ${count} closest words`, `近い順に${count}語`),
  swaps: (_task, t) => t("A swap as one edit", "入れ替えは1文字違い"),
  folded: (_task, t) => t("Case and accents ignored", "大文字・アクセントを無視"),
};
listCharts.modes = stripsOf("modes", {
  label: (task, t) =>
    MODES[task.does]
      ? [MODES[task.does](task, t), within(task.limit, t)]
      : [t("Two strings, a swap as one edit", "文字列どうし、入れ替えは1文字違い")],
  says: (t, benchmark) => [
    t(
      `In ${thousands(benchmark.tasks[0].size)} English words, except for the pair of strings, of 16 characters each.`,
      `英単語${thousands(benchmark.tasks[0].size)}語から探す（文字列どうしのテストだけは、16文字の文字列二つを比べる）。`,
    ),
  ],
});
listCharts.duplicates = stripsOf("duplicates", {
  label: ({ size, kind: names }, t) =>
    t(
      `${thousands(size)} ${names} names`,
      `${names === "Japanese" ? "日本人の名前" : "架空の名前"}${thousands(size)}件`,
    ),
  says: (t) => [
    t(
      "Every pair within 2 edits. One name in ten is a copy of another with up to three typos. The largest list is of made-up names.",
      "2文字違いまでの組をすべて探す。10件に1件は、ほかの名前を最大3か所間違えたもの。いちばん大きいリストの名前は架空のもの。",
    ),
  ],
});
