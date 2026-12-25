// What was run and what was not: size, features, tests, skipped tests, platforms and languages.
import { compare, factor, figure, isOurs, languageOf, nameOf, OURS, RAPID } from "../../compare/figures.mjs";
import { letters, listName, measure, queryName, remark, testName, versionLabel } from "../../compare/labels.mjs";
import { dateIn, differs } from "../../compare/results.mjs";
import {
  bold,
  busyNote,
  cell,
  heading,
  join2,
  mistakes,
  NOT_YET,
  order,
  oursIn,
  sources,
  table,
  thousands,
  unitOf,
} from "./markdown.mjs";

// The computer of a benchmark that has its own results file, and whether it was busy.
const machineOf = ({ busy, cpu, cores, system, node, date, versions }, t) => {
  const listed = Object.entries(versions).map(([name, version]) => `${name} ${version}`);
  return [
    busy > 0.15
      ? t(
          "Provisional: the computer was busy with other work.",
          "仮の結果です。測定中、パソコンではほかの処理も動いていました。",
        )
      : [],
    t(
      `${cpu} with ${cores} cores, ${system}, Node ${node}, ${dateIn(date, t)}. ${listed.join(", ")}. Each uses one core.`,
      `${cpu}（${cores} コア）、${system}、Node ${node}、${dateIn(date, t)}。${listed.join("、")}。どれも 1 コアで動きます。`,
    ),
  ];
};

export const factBlocks = {
  size(results, t) {
    const { packages, date } = results.facts ?? {};
    if (!packages) return NOT_YET(t);
    const { parts, gzipped, ...own } = packages["ludishtein"];
    const kb = (bytes) => figure(bytes / 1000);
    const share = (bytes) => {
      const times = bytes / parts.matcher.gzipped;
      return `${times >= 10 ? Math.round(times).toLocaleString("en") : times.toFixed(times < 1 ? 2 : 1)}×`;
    };
    const lines = [
      ...Object.entries({
        distance: parts.distance,
        closest: parts.closest,
        matcher: parts.matcher,
        splitter: parts.splitter,
      }).map(([name, one]) => ({
        bytes: one.gzipped,
        cells: [
          `**${OURS}**${t(`, \`${name}\` only`, `（\`${name}\` だけ）`)}`,
          (name === "splitter" && results.split?.versions.ludishtein) || own.version,
          languageOf("ludishtein", results),
          kb(one.gzipped),
          share(one.gzipped),
          own.dependencies,
          own.licence,
        ],
      })),
      ...[
        [parts["small distance"], t("`/small`, `distance` only", "`/small` の `distance` だけ")],
        [parts.small, t("`/small`", "`/small`")],
      ].map(([one, which]) => ({
        bytes: one.gzipped,
        cells: [
          `**${OURS}**${t(`, ${which}`, `（${which}）`)}`,
          results.small?.versions.ludishtein ?? own.version,
          "TypeScript",
          kb(one.gzipped),
          share(one.gzipped),
          own.dependencies,
          own.licence,
        ],
      })),
      {
        bytes: gzipped,
        cells: [
          `**${OURS}**${t(", everything", "（全部）")}`,
          own.version,
          languageOf("ludishtein", results),
          kb(gzipped),
          share(gzipped),
          own.dependencies,
          own.licence,
        ],
      },
      ...Object.entries(packages)
        .filter(([name, one]) => !isOurs(name) && one.gzipped)
        .map(([name, one]) => ({
          bytes: one.gzipped,
          cells: [
            name === "RapidFuzz" ? "RapidFuzz" : nameOf(name, t),
            one.version,
            one.form ? `${one.language}, ${one.form}` : one.language,
            kb(one.gzipped),
            share(one.gzipped),
            one.dependencies,
            one.licence ?? "MIT",
          ],
        })),
    ].sort((one, other) => one.bytes - other.bytes);
    return join2(
      t(
        'Kilobytes, minified and gzipped, of what the benchmarks use of each package, with its WebAssembly or native code. "Compared with" is the size next to the `matcher` of ludishtein.',
        "測定で使った部分を圧縮したときの大きさ（キロバイト）。WebAssembly やネイティブのコードも含みます。「比較」は、このライブラリの `matcher` との比較です。",
      ),
      table(
        [
          t("Package", "ライブラリ"),
          t("Version", "バージョン"),
          t("Written in", "言語"),
          "kB",
          t("Compared with `matcher`", "比較"),
          t("Dependencies", "依存パッケージ"),
          t("Licence", "ライセンス"),
        ],
        lines.map(({ cells }) => cells),
        3,
      ),
      t(
        `RapidFuzz is the whole package for one system. Counted on ${dateIn(date, t)}.`,
        `RapidFuzz は一つの環境向けのパッケージ全体です。${dateIn(date, t)}に調べました。`,
      ),
    );
  },

  small(results, t) {
    const { small } = results;
    if (!small) return NOT_YET(t);
    const names = Object.keys(small.packages);
    const length = ({ length, kind }) =>
      kind === "closest"
        ? t("Closest of 10,000 words, within 2 (µs)", "いちばん近い単語：10,000 語、2 文字違いまで（µs）")
        : kind === "random"
          ? t(`Unrelated, ${length} letters (ns)`, `共通点のない ${length} 文字（ns）`)
          : t(`Typing mistakes, ${length} letters (ns)`, `打ち間違いのある ${length} 文字（ns）`);
    const rows = small.tasks.map((task, at) => [
      length(task),
      ...names.map((name) => {
        const one = small.packages[name][at];
        if (one.time === undefined) return "–";
        const words = `${figure(one.time)}${one.wrong ? "\\*" : ""}`;
        return name === "ludishtein/small" ? `**${words}**` : words;
      }),
    ]);
    return join2(
      t("Time for one call. Lower is better.", "1 回の呼び出しにかかる時間です。小さいほど速いです。"),
      table([t("Test", "テスト"), ...names], rows),
      small.busy > 0.15
        ? t(
            "Provisional: the computer was busy with other work.",
            "仮の結果です。測定中、パソコンではほかの処理も動いていました。",
          )
        : [],
      t(
        `${small.cpu} with ${small.cores} cores, ${small.system}, Node ${small.node}, ${dateIn(small.date, t)}. ${names.map((name) => `${name} ${small.versions[name]}`).join(", ")}. Each uses one core.`,
        `${small.cpu}（${small.cores} コア）、${small.system}、Node ${small.node}、${dateIn(small.date, t)}。${names.map((name) => `${name} ${small.versions[name]}`).join("、")}。どれも 1 コアで動きます。`,
      ),
    );
  },

  split(results, t) {
    const { split } = results;
    if (!split) return NOT_YET(t);
    const percent = (share) => `${(share * 100).toFixed(1)}%`;
    const rows = split.split.map((one) => {
      const name = `${one.name === "ludishtein" ? "**ludishtein**" : one.name}${t(", ", "、")}${t(`${one.limit} edit${one.limit === 1 ? "" : "s"}`, `${one.limit} 文字違いまで`)}${one.name !== "ludishtein" && one.limit ? t(`, counts × ${split.factor}`, `、使用回数 × ${split.factor}`) : ""}`;
      return [
        name,
        ...one.texts.map(({ whole }) => percent(whole)),
        ...one.texts.map(({ words }) => percent(words)),
        figure(one.texts[0].time),
        figure(one.texts[1].time),
        figure(one.ready),
      ];
    });
    const noisy = t(["none", "1 in 20", "1 in 8"], ["間違いなし", "間違い 20 文字に 1 つ", "間違い 8 文字に 1 つ"]);
    return join2(
      t(
        `${thousands(split.sentences)} sentences from the documents of this repository, typed without spaces, with a dictionary of ${thousands(split.dictionary)} words and their counts. "Edits" is the most in one word. Mistakes are one in that many letters.`,
        `このリポジトリの文書から取った ${thousands(split.sentences)} の英文を、空白を抜いて入力しました。辞書は ${thousands(split.dictionary)} 語で、使用回数が付いています。「文字違いまで」は 1 語あたりの上限です。「20 文字に 1 つ」は、20 文字につき 1 つの割合で打ち間違いを入れたことを示します。`,
      ),
      table(
        [
          t("Package and edits", "ライブラリと違いの上限"),
          ...noisy.map((level) => t(`Sentences right, mistakes ${level}`, `文の正解率（${level}）`)),
          ...noisy.map((level) => t(`Words right, mistakes ${level}`, `単語の正解率（${level}）`)),
          t("ms a sentence, mistakes none", "1 文の時間（ms、間違いなし）"),
          t("ms a sentence, mistakes 1 in 20", "1 文の時間（ms、間違い 20 文字に 1 つ）"),
          t("ms to get ready", "準備の時間（ms）"),
        ],
        rows,
      ),
      ...machineOf(split, t),
    );
  },

  common(results, t) {
    const { split } = results;
    if (!split) return NOT_YET(t);
    const percent = (share) => `${(share * 100).toFixed(1)}%`;
    const rows = split.word.map(({ name, typed, ready }) => [
      name.startsWith("ludishtein")
        ? `**ludishtein**${name.endsWith("counts") ? t(", without counts", "（使用回数なし）") : t(", with counts", "（使用回数あり）")}`
        : name,
      ...typed.map(({ right }) => percent(right)),
      ...typed.map(({ time }) => figure(time * 1000)),
      figure(ready),
    ]);
    return join2(
      t(
        `${thousands(split.typed)} words of four letters or more, each drawn as often as it is used and typed with one mistake, then ${thousands(split.typed)} with two. Each is asked for the closest word of ${thousands(split.dictionary)}, within 2 edits, with a swap of two letters as one. A higher share and a lower time are better.`,
        `よく使う単語ほど選ばれやすいようにして、4 文字以上の単語を ${thousands(split.typed)} 語選び、打ち間違いを 1 つ入れました。さらに ${thousands(split.typed)} 語を選び、打ち間違いを 2 つ入れました。${thousands(split.dictionary)} 語の中から、2 文字違いまでで、いちばん近い単語を探します。隣り合う文字の入れ替えは 1 文字違いと数えます。割合は高いほど、時間は短いほど良い結果です。`,
      ),
      table(
        [
          t("Package", "ライブラリ"),
          t("Right, one mistake", "正解率（間違い 1 つ）"),
          t("Right, two", "正解率（間違い 2 つ）"),
          t("µs, one mistake", "時間（µs、間違い 1 つ）"),
          t("µs, two", "時間（µs、間違い 2 つ）"),
          t("ms to get ready", "準備の時間（ms）"),
        ],
        rows,
      ),
      ...machineOf(split, t),
    );
  },

  many(results, t) {
    const { parallel } = results;
    if (!parallel) return NOT_YET(t);
    const words = thousands(parallel.words);
    const taskName = (task) => {
      const [kind, count] = task.split(" ");
      if (kind === "pairs") return t(`${thousands(parallel.pairs)} pairs`, `${thousands(parallel.pairs)} 組`);
      const many = thousands(Number(count));
      return kind === "table"
        ? `${many} × ${words}`
        : t(`closest of ${words} for each of ${many}`, `${many} 語それぞれに、${words} 語の中でいちばん近い単語`);
    };
    const threads = [...new Set(parallel.results.map((one) => one.threads))];
    const rows = new Map();
    for (const { language, task, name, threads: count, time } of parallel.results) {
      const key = `${language} ${task} ${name}`;
      const own = name === "ludishtein";
      const label = own ? "**ludishtein**" : language === "Rust" ? "rapidfuzz" : "RapidFuzz";
      if (!rows.has(key)) rows.set(key, [language, taskName(task), label]);
      rows.get(key)[3 + threads.indexOf(count)] = figure(time);
    }
    const first = parallel.cold.map(({ task, time, alone }) => [taskName(task), figure(alone), figure(time)]);
    const listed = Object.entries(parallel.versions).map(([name, version]) => `${name} ${version}`);
    return join2(
      t(
        "Time for the whole batch, in ms. Lower is better. The columns are the most threads that may be used: in TypeScript, workers. Compare within one language. Closest words are within 2 edits.",
        "処理全体にかかった時間（ミリ秒）です。小さいほど速いです。列の見出しは、使ってよいスレッドの最大数です。TypeScript ではワーカーの数です。同じ言語の中で比べてください。いちばん近い単語は、2 文字違いまでで探します。",
      ),
      table(
        [
          t("Language", "言語"),
          t("Batch", "処理の内容"),
          t("Package", "ライブラリ"),
          ...threads.map((count) => t(`${count} thread${count === 1 ? "" : "s"}`, `${count} スレッド`)),
        ],
        rows.values().toArray(),
      ),
      t(
        "The first call in TypeScript, which has its workers to start:",
        "次の表は、TypeScript で最初に呼び出したときの時間です。ワーカーを起動する時間も含まれます。",
      ),
      table(
        [
          t("Batch", "処理の内容"),
          t("1 thread", "1 スレッド"),
          t("First call, workers as needed", "最初の呼び出し（ワーカーは必要な数だけ）"),
        ],
        first,
      ),
      parallel.busy > 0.15
        ? t(
            "Provisional: the computer was busy with other work.",
            "仮の結果です。測定中、パソコンではほかの処理も動いていました。",
          )
        : [],
      t(
        `${parallel.cpu} with ${parallel.cores} cores, ${parallel.system}, Node ${parallel.node}, ${dateIn(parallel.date, t)}. ${listed.join(", ")}. rapidfuzz's Rust crate has no threads of its own, so its rows are shared over the same number of threads by the benchmark.`,
        `${parallel.cpu}（${parallel.cores} コア）、${parallel.system}、Node ${parallel.node}、${dateIn(parallel.date, t)}。${listed.join("、")}。Rust の rapidfuzz には自分でスレッドに分ける機能がないので、測定プログラムの側で同じ数のスレッドに分けています。`,
      ),
    );
  },

  features(results, t) {
    const { features, absent, packages } = results.facts ?? {};
    if (!features) return NOT_YET(t);
    const names = Object.keys(features)
      .filter((name) => features[name].measures.length > 3)
      .sort((one, other) => features[other].measures.length - features[one].measures.length);
    const few = Object.keys(features).filter((name) => features[name].measures.length && !names.includes(name));
    const [own] = names.filter(isOurs);
    const called = (name) => (isOurs(name) ? `**${OURS}**` : nameOf(name, t));
    const mark = (name, by) =>
      features[name].own?.includes(by) || (features[name].measures.includes(by) && differs(results, by, name))
        ? "○"
        : features[name].measures.includes(by)
          ? "●"
          : "";
    const rows = features[own].measures.map((by) => [measure(by, t), ...names.map((name) => mark(name, by))]);
    const DOES = {
      closest: ["Closest word in a list", "リストからいちばん近い単語"],
      prepared: ["Builds an index of the list", "リストの索引を作る"],
      several: ["Several words, closest first", "近い順に何語でも"],
      swaps: ["Looks up with a swap as one edit", "入れ替えを1文字違いとして検索"],
      folded: ["Ignores case and accents", "大文字小文字とアクセント記号を区別しない"],
      duplicates: ["All near-duplicates in one call", "二重に登録されていそうな項目を一度に全部"],
      ranking: ["Best of a list by a score", "スコアの高い順"],
      records: ["Records of several fields", "項目が複数あるレコード"],
      operations: ["The edits themselves", "編集の内容"],
      limited: ["Takes a limit", "上限を渡せる"],
      told: ['Tells "over the limit" from "at the limit"', "上限ちょうどと上限超えを区別できる"],
      many: ["Many distances in one call", "たくさんの距離を一度に"],
      cores: ["Uses all cores", "全コアを使える"],
      byName: ["Any measure by its name", "計算方法を名前で選べる"],
      share: ["From 0 to 1 as well", "0〜1の値でも返せる"],
      types: ["Types for TypeScript", "TypeScript の型"],
      page: ["Runs in a web page", "Webページで動く"],
    };
    const doers = Object.keys(features).filter((name) => features[name].does.length);
    const does = doers.map((name) => [
      called(name),
      packages[name].version,
      languageOf(name === "RapidFuzz" ? RAPID : name, results),
      ...Object.keys(DOES).map((key) => (features[name].does.includes(key) ? "●" : "")),
    ]);
    return join2(
      heading(t("Measures of two strings", "二つの文字列を比べる計算方法")).trim(),
      table([t("Measure", "計算方法"), ...names.map(called)], rows).replaceAll("---:", ":---:"),
      t(
        "● has it. ○ has it by a definition of its own, so its results are different.",
        "●はあるもの、○はあるが定義が少し違い、答えも違うものです。",
      ),
      t(
        `With one or two measures: ${few.map((name) => `${nameOf(name, t)} (${features[name].measures.map((by) => measure(by, t)).join(", ")})`).join(", ")}.`,
        `計算方法が一つか二つのもの：${few.map((name) => `${nameOf(name, t)}（${features[name].measures.map((by) => measure(by, t)).join("、")}）`).join("、")}。`,
      ),
      heading(t("What else each one does", "そのほかにできること")).trim(),
      table(
        [
          t("Package", "ライブラリ"),
          t("Version", "バージョン"),
          t("Written in", "言語"),
          ...Object.values(DOES).map((words) => t(...words)),
        ],
        does,
        3,
      ).replaceAll("---:", ":---:"),
      t(
        "A mark means that the package has a function or an option for it at this version. leven, levenjs and ukkonen take a limit and return the limit itself for anything over it.",
        "印は、このバージョンにそのための関数か設定があることを示します。leven、levenjs、ukkonen は上限を渡せますが、上限を超えると上限の値を返します。",
      ),
      ...absent.map((one) =>
        t(
          `Not included: ${one.name} ${one.version}, ${one.why[0]} (checked on ${dateIn(one.date, t)}).`,
          `載せていないもの：${one.name} ${one.version}。${one.why[1]}ためです（${dateIn(one.date, t)}に確認）。`,
        ),
      ),
    );
  },

  tests(results, t) {
    const { tests, date } = results.facts ?? {};
    if (!tests) return NOT_YET(t);
    // Some packages are in the benchmarks more than once.
    const seen = new Map();
    for (const [name, one] of Object.entries(tests)) {
      const from = isOurs(name) ? OURS : results.facts.packages[name].package;
      if (!seen.has(from)) seen.set(from, { name, ...one });
    }
    const all = [...seen].sort(([, one], [, other]) => other.tests - one.tests);
    const counted = all.filter(([, { tests: found }]) => found);
    const rest = all.filter(([, { tests: found }]) => !found).map(([from]) => from);
    return join2(
      table(
        [t("Package", "ライブラリ"), t("Test functions", "テスト関数の数"), t("Version", "バージョン")],
        counted.map(([from, { name, tests: found, at, repository }]) => [
          repository ? `[${from}](https://github.com/${repository})` : bold(name, from),
          thousands(found),
          at === "HEAD" ? t("the newest source", "最新のソース") : at,
        ]),
      ),
      t(
        `Counted on ${dateIn(date, t)} in the source of each package, in the same way for all: every \`test(…)\` and \`it(…)\`, and \`def test_…\` in Python. One of them can check a single pair or thousands. mnemonist and RapidFuzz have more in them than what is benchmarked here.`,
        `${dateIn(date, t)}に、どれも同じ方法でソースから数えました（\`test(…)\` と \`it(…)\`、Python では \`def test_…\`）。一つの関数で確かめるのは、1組だけのことも何千組のこともあります。mnemonist と RapidFuzz には、ここで比べていない機能のテストも入っています。`,
      ),
      rest.length
        ? t(
            `Not counted, because their tests are written in a form of their own: ${rest.join(", ")}.`,
            `テストの書き方が独自のため、数えられなかったもの：${rest.join("、")}。`,
          )
        : [],
    );
  },

  skipped(results, t) {
    const { work, date } = results.facts ?? {};
    if (!work) return NOT_YET(t);
    const exact = (value) =>
      value < 100 ? Number(value.toPrecision(2)).toLocaleString("en") : Math.round(value).toLocaleString("en");
    return join2(
      t(
        "The average for one query: how many words of the list have their characters checked, and how many are compared in full.",
        "入力1語あたりの平均です。文字を調べた単語の数と、実際に距離を計算した単語の数を示します。",
      ),
      table(
        [
          t("Queries", "入力の種類"),
          t("Limit", "上限"),
          t("Words in the list", "リストの単語数"),
          t("Characters checked", "文字を調べた"),
          t("Compared in full", "距離を計算した"),
          t("Share compared", "計算した割合"),
        ],
        work.map((one) => [
          queryName(one, t),
          one.limit ?? t("none", "なし"),
          thousands(one.size),
          exact(one.looked),
          exact(one.compared),
          `${one.share >= 1 ? Math.round(one.share * 100) : Number((one.share * 100).toPrecision(2))}%`,
        ]),
      ),
      work.some((one) => one.share > 1)
        ? t(
            "A word can be counted more than once: when it shares several pieces with the query, and again when the list is scanned after the index has found nothing. So a share can be over 100%.",
            "一つの単語を2回以上数えることがあります。入力と共通する部分がいくつもある場合や、索引で何も見つからず、リストを調べ直した場合です。そのため、割合が100%を超えることがあります。",
          )
        : [],
      t(
        `Counted in the running code on ${dateIn(date, t)}, so it is the same on every computer.`,
        `${dateIn(date, t)}に、実際にコードを動かして数えました。どのパソコンでも同じ数になります。`,
      ),
    );
  },

  found(results, t) {
    if (!results.found) return NOT_YET(t);
    const { rows, typed } = results.found;
    const percent = (value) => `${Math.round(value * 100)}%`;
    const lines = [];
    for (const list of new Set(rows.map((row) => row.list)))
      for (const mistakes of [1, 2, 3])
        lines.push([
          `${listName(list, t)}${t(` (${thousands(rows.find((row) => row.list === list).size)})`, `（${thousands(rows.find((row) => row.list === list).size)}語）`)}`,
          mistakes,
          ...[1, 2, 3]
            .map((limit) => rows.find((row) => row.list === list && row.mistakes === mistakes && row.limit === limit))
            .map(({ plain, swaps }) => `${percent(plain)} · ${percent(swaps)}`),
        ]);
    return join2(
      t(
        "How often the intended word ranks first: with a swap as two edits · with `swaps`, as one.",
        "入力したかった単語が1位になる割合です。左は入れ替えを2文字違い、右は `swaps` で1文字違いと数えたとき。",
      ),
      table(
        [
          t("List", "リスト"),
          t("Typos", "間違いの数"),
          ...[1, 2, 3].map((limit) => t(`Limit ${limit}`, `上限${limit}`)),
        ],
        lines,
      ),
      t(
        `${thousands(typed)} misspelled words for each line, the same for every limit. When another word is just as close, the intended word may not rank first.`,
        `各行とも入力は${thousands(typed)}語で、どの上限でも同じ入力です。同じくらい近い単語がほかにあると、1位にならないことがあります。`,
      ),
      sources([...new Set(rows.map(({ list }) => list))], t),
    );
  },

  platforms(results, t) {
    if (!results.platforms) return NOT_YET(t);
    const { tasks, platforms, cpu, date, busy } = results.platforms;
    const here = platforms.filter((one) => one.results);
    const missing = platforms
      .filter((one) => !one.results)
      .map(({ name, major }) => (major ? `${name} ${major}` : name));
    const [ours, other] = Object.keys(here[0].results);
    const lines = here.map(({ name, version, engine, results: found }) => [
      `${name} ${version}`,
      engine,
      ...tasks.flatMap((_task, at) => [
        `**${figure(found[ours][at].time)}**`,
        `${figure(found[other][at].time)}`,
        factor(compare(found[ours][at].time, found[other][at].time), t),
      ]),
    ]);
    const wrong = here.some(({ results: found }) => found[ours].some((one) => one.wrong));
    return join2(
      t(
        `${testName(tasks[0], t)}, in µs, and the distance of two strings of ${letters(tasks[1].length, t)}, in ns. ${OURS} against ${other}.`,
        `${testName(tasks[0], t)}の検索（µs）と、${letters(tasks[1].length, t)}どうしの距離（ns）。${OURS} と ${other} の比較です。`,
      ),
      table(
        [
          t("Platform", "環境"),
          t("Engine", "エンジン"),
          t("Lookup", "検索"),
          other,
          t(`${OURS} is`, `${OURS} は`),
          t("Two strings", "二つの文字列"),
          other,
          t(`${OURS} is`, `${OURS} は`),
        ],
        lines,
        2,
      ),
      wrong
        ? t("Some results of ludishtein were different.", "このライブラリの答えに、違うものがありました。")
        : t("Every checked result was correct on all of them.", "確かめた答えは、どの環境でもすべて正しいものでした。"),
      t(
        `${cpu}, ${dateIn(date, t)}.${missing.length ? ` Not measured, because it could not be started here: ${missing.join(", ")}.` : ""}`,
        `${cpu}、${dateIn(date, t)}。${missing.length ? `ここで起動できず、測定していないもの：${missing.join("、")}。` : ""}`,
      ),
      busy <= 0.15 ? [] : busyNote({ quick: true }, [], t),
    );
  },

  languages(results, t) {
    const { benchmarks, versions, date, cpu, busy } = results.languages ?? {};
    if (!benchmarks) return NOT_YET(t);
    return join2(
      ...benchmarks.map((benchmark) => {
        const { language, title } = benchmark;
        const ats = benchmark.tasks.map((_task, at) => at);
        const parts = [];
        for (let from = 0, some; from < ats.length; from += some.length) {
          some = ats.slice(from, from + 5).filter((at) => benchmark.tasks[at].cores === benchmark.tasks[from].cores);
          parts.push(
            table(
              [
                t("Package", "ライブラリ"),
                t("Version", "バージョン"),
                ...some.map((at) => t(...benchmark.tasks[at].label)),
              ],
              order(benchmark, some).map((name) => [
                bold(name, nameOf(name, t)),
                versions[language]?.[name] ?? "",
                ...some.map((at) => cell(benchmark, at, name, oursIn(benchmark, at), t)),
              ]),
              2,
            ),
          );
        }
        const notes = Object.entries(benchmark.packages).flatMap(([name, all]) => {
          const { note } = all.find((one) => one.note) ?? {};
          return note ? [`${nameOf(name, t)}${t(": ", "：")}${remark(note, t)}${t(".", "。")}`] : [];
        });
        return join2(
          heading(`${versionLabel(language, t)}${t(": ", "：")}${t(...title)}`).trim(),
          unitOf(benchmark, t),
          parts,
          mistakes(benchmark, ats, t),
          notes,
        );
      }),
      t(
        '![Graph: two panels, "C++, called from Python" and "Rust", with the time of the same lookup and one mark for each package.](../images/languages.svg)',
        "![グラフ：「C++（Python から呼び出し）」と「Rust」の二つに分けて、同じ検索にかかる時間を、ライブラリごとに示したもの。](../../images/languages.ja.svg)",
      ),
      `${cpu}${t(", ", "、")}${dateIn(date, t)}${t(".", "。")}`,
      busy <= 0.15 ? [] : busyNote({ quick: true }, [], t),
    );
  },
};
