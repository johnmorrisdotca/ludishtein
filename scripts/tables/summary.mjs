// The blocks that sum up: in how many tests each was fastest, where others were, and the computers.
import { compare, factor, figure, isOurs, nameOf, OURS, RAPID_ALL, times, UNITS } from "../../compare/figures.mjs";
import { listName, testName, within } from "../../compare/labels.mjs";
import { JOBS } from "../../compare/overall.mjs";
import {
  comparisonAt,
  dateIn,
  fastestFirst,
  machineOf,
  provisional,
  smallest,
  systemOf,
} from "../../compare/results.mjs";
import { differing, slower, tested, worse } from "../../compare/slower.mjs";
import { busyNote, join2, NOT_YET, SLOWER, table, thousands } from "./markdown.mjs";
import { both } from "./ranking.mjs";

/** In how many tests ours was first, among: the packages of npm, those and RapidFuzz on one core, and RapidFuzz on every core as well. */
const fastestCounts = (all) => [0, 1, 2].map((at) => all.filter(({ among }) => among[at] !== "slower").length);
const byPlace = (all) =>
  [...new Set(all.map(({ group }) => group.en))].map((en) => all.filter(({ group }) => group.en === en));

export const summaryBlocks = {
  score(results, t) {
    const [main] = byPlace(tested(results));
    const [npm, , every] = fastestCounts(main).map(thousands);
    const { en, ja } = main[0].group;
    return t(
      `On an ${en}, ${OURS} was fastest in ${npm} of ${thousands(main.length)} timed tests against the other npm packages, and in ${every} of ${thousands(main.length)} when RapidFuzz's C++ on all ${results.cores} cores is included.`,
      `${ja}で測った${thousands(main.length)}件のテストのうち、${OURS} が最速だったのは、ほかの npm のライブラリとの比較では${npm}件、全${results.cores}コアを使う C++ の RapidFuzz も加えると${every}件です。`,
    );
  },

  // Simple jobs on the computer with the fewest cores, beside a well-known package that compares two strings at a time.
  everyday(results, t) {
    const small = smallest(results);
    const beside = "fastest-levenshtein";
    const jobs = [
      ["short", { length: 8, kind: "typing mistakes" }, 1e-6, () => t("Compare two words", "二つの単語を比べる")],
      [
        "real-lists",
        { list: "english", limit: 2 },
        1e-3,
        ({ size }) =>
          t(
            `Find the closest of ${thousands(size)} English words`,
            `英単語${thousands(size)}語から、いちばん近い単語を探す`,
          ),
      ],
      [
        "break-even",
        { questions: 1000 },
        1,
        ({ size, questions }) =>
          t(
            `Correct ${thousands(questions)} words with a list of ${thousands(size)}`,
            `${thousands(size)}語のリストを使って、${thousands(questions)}語を直す`,
          ),
      ],
      ...[1000, 10000].map((size) => [
        "duplicates",
        { size },
        1,
        () => t(`Find near-duplicates in ${thousands(size)} names`, `${thousands(size)}件の名前から、よく似た組を探す`),
      ]),
    ];
    const time = (milliseconds) =>
      milliseconds < 0.01
        ? t("under 0.01 ms", "0.01ミリ秒未満")
        : milliseconds < 1000
          ? `${figure(milliseconds)} ${t("ms", "ミリ秒")}`
          : `${figure(milliseconds / 1000)} ${t("seconds", "秒")}`;
    const rows = jobs.flatMap(([name, want, unit, say]) => {
      const benchmark = small.benchmarks[name];
      const at =
        benchmark?.tasks.findIndex((task) => Object.entries(want).every(([key, is]) => task[key] === is)) ?? -1;
      const right = at < 0 ? [] : fastestFirst(benchmark, at).filter(({ wrong }) => !wrong);
      const [ours, theirs] = [right.find((one) => isOurs(one.name)), right.find((one) => one.name === beside)];
      if (!ours || !theirs) return [];
      const instant = Math.max(ours.time, theirs.time) * unit < 100;
      return [
        [
          say(benchmark.tasks[at]),
          `**${time(ours.time * unit)}**`,
          time(theirs.time * unit),
          factor(compare(ours.time, theirs.time), t),
          instant ? t("No, both feel instant", "いいえ。どちらも一瞬です") : t("Yes", "はい"),
        ],
      ];
    });
    if (!rows.length) return NOT_YET(t);
    const { memory, "real-lists": lists } = small.benchmarks;
    const own = ({ packages }, at) => Object.entries(packages).find(([name]) => isOurs(name))[1][at];
    const indexed = memory?.tasks.findIndex(({ size }) => size === 10000) ?? -1;
    const prepared = lists?.tasks.findIndex(({ list, limit }) => list === "english" && limit === 2) ?? -1;
    const part = results.facts?.packages[OURS].parts.matcher.gzipped;
    const costs = { en: "", ja: "" };
    if (indexed >= 0 && prepared >= 0 && part) {
      const [ready, held, sent] = [own(lists, prepared).prepare, own(memory, indexed).time, part / 1000].map(figure);
      costs.en = ` The English words are indexed once, in ${ready} ms. An index of 10,000 words takes ${held} MB of memory, and the search adds ${sent} kB to a web page (gzipped).`;
      costs.ja = `英単語の索引を作るのは最初の1回だけで、${ready}ミリ秒かかります。10,000語の索引が使うメモリーは${held} MBです。検索機能を入れると、Webページは圧縮後で${sent} kB 大きくなります。`;
    }
    return join2(
      table(
        [
          t("Job", "処理"),
          OURS,
          beside,
          t("ludishtein-match is", "ludishtein-match は"),
          t("Would you notice?", "違いを感じるか"),
        ],
        rows,
        1,
      ),
      t(
        `Measured on one core of an ${machineOf(small, t)}. A wait of less than a tenth of a second counts as instant.${costs.en}`,
        `測定環境：${machineOf(small, t)}。使ったのは CPU の1コアだけです。待ち時間が0.1秒未満なら「一瞬」としています。${costs.ja}`,
      ),
    );
  },

  // One row for each kind of task: in how many tests it was the fastest.
  summary(results, t) {
    const [main] = byPlace(tested(results));
    const rows = [
      ...JOBS.map(({ name, tests }) => [both(name, t), main.filter(({ benchmark }) => tests.includes(benchmark))]),
      [
        t("The benchmarks that other packages publish", "ほかのライブラリが公開しているベンチマーク"),
        main.filter(({ benchmark }) => benchmark.startsWith("their-benchmark")),
      ],
      [
        t(
          "**All tests**, with the extra measures and preparing the list",
          "**すべてのテスト**（追加の計算方法とリストの下準備も含む）",
        ),
        main,
      ],
    ].filter(([, of]) => of.length);
    return join2(
      table(
        [
          t("Task", "処理"),
          t("The other npm packages", "npm のライブラリ"),
          t("And RapidFuzz on 1 core", "1コアの RapidFuzz も入れて"),
          t("And RapidFuzz on all cores", "全コアの RapidFuzz も入れて"),
        ],
        rows.map(([name, of]) => [
          name,
          ...fastestCounts(of).map((count) =>
            t(`${thousands(count)} of ${thousands(of.length)}`, `${thousands(of.length)}件中${thousands(count)}件`),
          ),
        ]),
      ),
      provisional(results) ? busyNote({ quick: true }, [], t) : [],
    );
  },

  // How far apart the rounds of a measurement are, and the two runs of ludishtein-match.
  exact(results, t) {
    const spread = [];
    const runs = [];
    for (const benchmark of Object.values(results.benchmarks)) {
      for (const all of Object.values(benchmark.packages)) {
        for (const { time, low, high, rounds, runs: both } of all) {
          if (time > 0 && rounds > 1) spread.push((high - low) / time);
          if (both) runs.push(Math.abs(both[0] - both[1]) / Math.min(...both));
        }
      }
    }
    if (!spread.length || !runs.length) return NOT_YET(t);
    spread.sort((one, other) => one - other);
    runs.sort((one, other) => one - other);
    const at = (sorted, share) => Math.round(sorted[Math.floor(sorted.length * share)] * 100);
    // "one test of seven"
    const oneOf = (limit) => Math.round(runs.length / runs.filter((apart) => apart > limit).length);
    const word = (count) =>
      ["two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][count - 2] ?? thousands(count);
    const [often, seldom] = [oneOf(0.05), oneOf(0.1)];
    return t(
      `No time here is exact. Between the fastest and the slowest round of a test, the difference is typically ${at(spread, 0.5)}% of the median, and in one test of ten it is more than ${at(spread, 0.9)}%. Each test measured ${OURS} twice, at the start and at the end. The two times typically differ by ${at(runs, 0.5)}%, but in one test of ${word(often)} by more than 5%, and in one of ${word(seldom)} by more than 10%. So a difference of less than 10% is called "about the same": it does not show which package is faster. The result files have the median, the fastest and the slowest round of every time.`,
      `ここにある時間は、どれも正確な値ではありません。一つのテストの中で、いちばん速い回といちばん遅い回の差は、ふつう中央値の${at(spread, 0.5)}%で、10件に1件は${at(spread, 0.9)}%を超えます。${OURS} は、各テストの最初と最後の2回測定しました。2回の時間の差はふつう${at(runs, 0.5)}%ですが、${often}件に1件は5%を超え、${seldom}件に1件は10%を超えます。そのため、差が10%未満なら「ほぼ同じ」としています。どちらが速いかは分からないからです。結果のファイルには、すべての時間の中央値と、いちばん速い回、いちばん遅い回を記録しています。`,
    );
  },

  // Who was faster, in how many tests and by how much at the most. Under five per cent is one number for all.
  "not-fastest"(results, t) {
    const [main] = byPlace(tested(results));
    const say = ({ en, ja }) => t(en, ja);
    const each = [0, 1, 2].map((at) =>
      main
        .flatMap((one) => (one.faster[at] ? [{ ...one, ...one.faster[at] }] : []))
        .sort(worse)
        .filter(({ level }) => !level),
    );
    const row = (name, of) => [
      name,
      of[0].writtenIn,
      t(
        `${thousands(of.length)} of ${thousands(main.length)} tests`,
        `${thousands(main.length)}件中${thousands(of.length)}件`,
      ),
      `${say(of[0].title)}${t(/\?$/.test(say(of[0].title)) ? " " : ": ", "：")}${say(of[0].test)}`,
      of[0].ours === undefined ? t(`not possible with ${OURS}`, "計算できず") : `**${times(of[0].by)}${t("×", "倍")}**`,
    ];
    const packages = [...Map.groupBy(each[0], ({ fastest }) => say(fastest))];
    const near = main.filter(({ faster }) => faster.some(Boolean) && faster.every((one) => !one || one.level)).length;
    const { memory } = results.benchmarks;
    const at = (memory?.tasks.length ?? 0) - 1;
    const [light, ours] =
      at < 0 ? [] : [fastestFirst(memory, at)[0], fastestFirst(memory, at).find(({ name }) => isOurs(name))];
    return join2(
      table(
        [
          t("Faster package", "速かったライブラリ"),
          t("Written in", "言語"),
          t("Faster in", "速かったテスト"),
          t("Widest gap", "差が最大のテスト"),
          t("How much faster", "何倍速いか"),
        ],
        [
          ...(each[2].length
            ? [row(t(`RapidFuzz on all ${results.cores} cores`, `RapidFuzz（全${results.cores}コア）`), each[2])]
            : []),
          ...(each[1].length ? [row(t("RapidFuzz on 1 core", "RapidFuzz（1コア）"), each[1])] : []),
          ...packages.map(([name, of]) => row(name, of)),
        ],
        4,
      ),
      near
        ? t(
            `In ${thousands(near)} more tests, another package was faster by less than 5%. Two runs of the same code can differ by as much.`,
            `このほか${thousands(near)}件のテストでもほかのライブラリのほうが速く、その差は5%未満でした。同じコードを2回測っても、それくらいの差は出ます。`,
          )
        : [],
      light && ours && !isOurs(light.name)
        ? t(
            `An index of ${thousands(memory.tasks[at].size)} words takes ${figure(ours.time)} MB of memory, and ${figure(light.time)} MB with ${nameOf(light.name, t)}.`,
            `${thousands(memory.tasks[at].size)}語の索引が使うメモリーは、このライブラリが${figure(ours.time)} MB、${nameOf(light.name, t)} が${figure(light.time)} MB です。`,
          )
        : [],
      provisional(results) ? busyNote({ quick: true }, [], t) : [],
    );
  },

  slower(results, t) {
    const all = tested(results);
    const say = ({ en, ja }) => t(en, ja);
    const [main, ...rest] = byPlace(all.filter(({ version }) => !version));
    const versions = byPlace(all.filter(({ version }) => version));
    const slowerTests = slower(all);
    const by = (one) =>
      one.ours === undefined
        ? t(`not possible with ${OURS}`, "計算できず")
        : one.level
          ? t("tied", "ほぼ同じ")
          : `${times(one.by)}${t("×", "倍")}`;
    const count = (of, benchmark) => of.filter((one) => one.benchmark === benchmark).length;
    // The list is sorted, so the first of each benchmark is its widest gap.
    const benchmarks = [...new Set(slowerTests.map(({ benchmark }) => benchmark))].map((benchmark) =>
      slowerTests.find((one) => one.benchmark === benchmark),
    );
    const cores = slowerTests.filter(
      ({ fastest, version }) => !version && fastest.en === nameOf(RAPID_ALL, (en) => en),
    ).length;
    const level = slowerTests.filter((one) => one.level).length;
    const alone = main.filter(({ among: [npm] }) => npm === "alone").length;
    const different = new Map(
      differing(all)
        .reverse()
        .map((one) => [
          `${one.fastest.en} ${one.benchmark} ${one.test.en}`,
          `${say(one.fastest)}${t(" (", "（")}${say(one.title)}${t(", ", "、")}${say(one.test)}${t(", ", "、")}${by(one)}${t(")", "）")}`,
        ]),
    );
    const { memory } = results.benchmarks;
    const lighter = Map.groupBy(
      (memory?.tasks ?? [])
        .map(({ size }, at) => ({ size, lightest: fastestFirst(memory, at)[0].name }))
        .filter(({ lightest }) => !isOurs(lightest)),
      ({ lightest }) => nameOf(lightest, t),
    );
    const sizes = (of) =>
      of.length === memory.tasks.length
        ? t(" at every size", "（どの大きさでも）")
        : t(
            ` for ${of.map(({ size }) => thousands(size)).join(" and ")} words`,
            `（${of.map(({ size }) => thousands(size)).join("・")}語）`,
          );
    return join2(
      t(
        `The number of timed tests in which ${OURS} was fastest. The first column compares like with like: JavaScript packages, each on 1 core, as ${OURS} is. The other two compare the JavaScript version of ${OURS} with C++. Its C++ and Rust versions are compared with C++ and Rust packages: see [Languages](languages.md).`,
        `${OURS} が最速だったテストの数です。左の列は、条件をそろえた比較です。どれも JavaScript 用のライブラリで、使うコアは、このライブラリと同じく一つだけです。あとの二つの列では、このライブラリの JavaScript 版を C++ と比べています。C++ 版と Rust 版は、同じ言語のライブラリと比べています。[C++、Python、Rust 版](languages.md)をご覧ください。`,
      ),
      table(
        [
          t("Where", "測定した環境"),
          t("The other npm packages", "npm のライブラリ"),
          t("And RapidFuzz on 1 core", "1コアの RapidFuzz も入れて"),
          t("And RapidFuzz on all cores", "全コアの RapidFuzz も入れて"),
        ],
        [main, ...rest].map((here) => [
          say(here[0].group),
          ...fastestCounts(here).map((count) =>
            t(`${thousands(count)} of ${thousands(here.length)}`, `${thousands(here.length)}件中${thousands(count)}件`),
          ),
        ]),
      ),
      alone
        ? t(
            `In ${thousands(alone)} of the ${thousands(main.length)} tests on the ${say(main[0].group)}, no other npm package returns only correct results, and ${OURS} counts as the fastest.`,
            `${say(main[0].group)}の${thousands(main.length)}件のテストのうち${thousands(alone)}件は、すべて正しく答えた npm のライブラリがほかになく、このライブラリを最速に数えています。`,
          )
        : [],
      versions.length
        ? t(
            `Counted separately, each against packages of its own language on the same number of cores: ${versions.map((here) => `the ${here[0].version} version was fastest in ${thousands(fastestCounts(here)[2])} of ${thousands(here.length)} tests`).join(", and ")}. The C++ version is called from Python, as RapidFuzz is. [The Python README](https://github.com/johnmorrisdotca/ludishtein-match/blob/main/native/python/README.md#benchmarks--ベンチマーク) covers many more tests, and lists every one in which another package is faster.`,
            `ほかの言語の版は、別に数えています。同じ言語のライブラリと、同じコア数で比べた結果、最速だったのは、${versions.map((here) => `${here[0].version} 版が${thousands(here.length)}件中${thousands(fastestCounts(here)[2])}件`).join("、")}です。C++ 版は、RapidFuzz と同じく Python から呼び出しています。[Python 版の README](https://github.com/johnmorrisdotca/ludishtein-match/blob/main/native/python/README.md#benchmarks--ベンチマーク)には、さらに多くのテストの結果と、ほかのライブラリのほうが速かったすべてのテストが載っています。`,
          )
        : [],
      slowerTests.length
        ? [
            t(
              `One row for each benchmark with a test in which another package was faster, showing the widest gap. "Slower in" counts all such tests${rest.length ? ", on every computer" : ""}.`,
              `ほかのライブラリが最速だったテストがあるベンチマークを1行ずつ載せ、差がいちばん大きかったテストを示します。「遅かったテスト」は、ほかのライブラリが最速だったテストの数${rest.length ? "（すべてのパソコンの合計）" : ""}です。`,
            ),
            table(
              [
                t("Benchmark", "ベンチマーク"),
                t("Slower in", "遅かったテスト"),
                t("Widest gap", "差が最大のテスト"),
                t("Fastest", "最速"),
                t("Written in", "言語"),
                t("Computer", "パソコン"),
                t("Cores", "コア数"),
                t("How much faster", "何倍速いか"),
              ],
              benchmarks.map((one) => [
                say(one.title),
                t(
                  `${count(slowerTests, one.benchmark)} of ${count(all, one.benchmark)}`,
                  `${count(all, one.benchmark)}件中${count(slowerTests, one.benchmark)}件`,
                ),
                say(one.test),
                say(one.fastest),
                one.writtenIn,
                say(one.where),
                one.cores,
                `**${by(one)}**`,
              ]),
              6,
            ),
            cores
              ? t(
                  `${rest.length ? `Each test counts once for each of the ${1 + rest.length} set-ups, so these are ${thousands(slowerTests.length)} results. In ${thousands(cores)} of them` : `In ${thousands(cores)} of these ${thousands(slowerTests.length)} tests`}, the fastest was RapidFuzz on all cores. It takes many lookups at once and shares them among the cores; ${OURS} does them one after another, on one core.`,
                  `${rest.length ? `一つのテストは、${1 + rest.length}種類の環境それぞれで1回ずつ数えるので、これは${thousands(slowerTests.length)}件の結果です。そのうち${thousands(cores)}件では` : `これらの${thousands(slowerTests.length)}件のテストのうち${thousands(cores)}件では`}、最速は全コアを使う RapidFuzz でした。RapidFuzz は、たくさんの検索をまとめて受け取り、全コアで分担します。このライブラリは、1コアで順番に処理します。`,
                )
              : [],
            level
              ? t(
                  `In ${thousands(level)} of the ${thousands(slowerTests.length)}, the difference was under 5%. They are still counted as slower.`,
                  `${thousands(slowerTests.length)}件のうち${thousands(level)}件は差が5%未満でした。それでも、遅かったテストに数えています。`,
                )
              : [],
          ]
        : [],
      different.size
        ? t(
            `Faster, but with some different results, and so not counted: ${[...different.values()].join("; ")}.`,
            `速くても答えの一部が違うため、数えていないもの：${[...different.values()].join("、")}。`,
          )
        : [],
      lighter.size
        ? t(
            `Memory is not in these counts. An index takes the least memory with ${[...lighter].map(([name, of]) => name + sizes(of)).join(", ")}.`,
            `メモリーは、この数に入れていません。索引のメモリーがいちばん少なかったのは、${[...lighter].map(([name, of]) => name + sizes(of)).join("、")}でした。`,
          )
        : [],
      t(
        `Every one of them, test by test: [slower.json](${SLOWER}).`,
        `該当するテストすべての一覧は [slower.json](${SLOWER}) にあります。`,
      ),
      results.machines.some((one) => provisional(one))
        ? t(
            `Provisional: the ${results.machines
              .filter((one) => provisional(one))
              .map((one) => one.cpu)
              .join(
                " and the ",
              )} ${results.machines.filter((one) => provisional(one)).length > 1 ? "were" : "was"} busy with other work during the tests.`,
            `仮の結果です。測定中、${results.machines
              .filter((one) => provisional(one))
              .map((one) => one.cpu)
              .join("と")}ではほかの処理も動いていました。`,
          )
        : [],
    );
  },

  machine(results, t) {
    const { cpu, cores, node, date, versions } = results;
    const packages = Object.entries({
      ...Object.fromEntries(
        Object.values(results.facts?.packages ?? {})
          .filter(({ package: from }) => versions[from])
          .map(({ package: from }) => [from, versions[from]]),
      ),
      ...versions,
    }).filter(([name]) => !["rapidfuzz", "python"].includes(name) && !name.startsWith("@johnmorrisdotca/"));
    const own = results.facts?.packages["ludishtein-match"].version;
    const all = [
      own && `ludishtein-match ${own}`,
      versions.rapidfuzz &&
        t(
          `RapidFuzz ${versions.rapidfuzz} on Python ${versions.python}`,
          `RapidFuzz ${versions.rapidfuzz}（Python ${versions.python}）`,
        ),
      ...packages.map(([name, version]) => `${name} ${version}`),
    ].filter(Boolean);
    return `${t(`${cpu} with ${cores} cores, ${systemOf(results, t)}, Node ${node}, ${dateIn(date, t)}.`, `${cpu}（${cores}コア）、${systemOf(results, t)}、Node ${node}、${dateIn(date, t)}。`)}${t(" ", "")}${all.join(t(", ", "、"))}${t(".", "。")}${provisional(results) ? t(" Provisional: the computer was busy with other work.", "仮の結果です。測定中、パソコンではほかの処理も動いていました。") : ""}`;
  },

  machines(results, t) {
    const all = results.machines.filter(({ benchmarks }) => benchmarks["real-lists"]);
    if (all.length < 2) return NOT_YET(t);
    const same = (task, want) => Object.entries(want).every(([key, value]) => task[key] === value);
    const tests = [
      ...["english", "readings", "dictionary"].map((list) => ["real-lists", { list, limit: 2 }]),
      ["unlucky", { list: "order numbers", kind: "near", limit: 2 }],
      ["duplicates", { size: 10000 }],
      ["ranking", { size: 10000, measure: "weightedRatio", count: 1 }],
      ["short", { length: 8, kind: "typing mistakes" }],
      ["long", { length: 256, kind: "typing mistakes" }],
    ];
    const lines = tests.flatMap(([name, want]) => {
      const places = all.map((one) => ({
        benchmark: one.benchmarks[name],
        at: one.benchmarks[name]?.tasks.findIndex((task) => same(task, want)) ?? -1,
      }));
      const { benchmark, at } = places.find((one) => one.at >= 0) ?? {};
      if (!benchmark) return [];
      const { size, list } = benchmark.tasks[at];
      const label =
        name === "unlucky"
          ? `${t(`${thousands(size)} `, "")}${listName(list, t)}${t("", `${thousands(size)}件`)}${t(" with a common prefix, ", "（先頭がどれも同じ）、")}${within(2, t)}`
          : testName(benchmark.tasks[at], t, name);
      return [
        [
          label,
          ...places.map((one) => {
            const who = one.at < 0 ? undefined : comparisonAt(one.benchmark, one.at);
            if (!who) return "–";
            const { symbol } = UNITS[one.benchmark.unit];
            return `**${figure(who.ours.time)} ${symbol}**${who.alone ? "" : ` · ${nameOf(who.other.name, t)} ${figure(who.other.time)} ${symbol} · **${factor(who, t)}**`}`;
          }),
        ],
      ];
    });
    return join2(
      t(
        `The same tests on each of them. In a cell: ${OURS}, the fastest of the others there, and how ${OURS} compares.`,
        `同じテストをそれぞれで実行しました。各欄は、${OURS} の時間、そこで最も速かったほかのライブラリ、${OURS} と比べた速さです。`,
      ),
      table([t("Task", "内容"), ...all.map((one) => `${one.cpu}${t(", ", "、")}${systemOf(one, t)}`)], lines),
      `${all.map((one) => `${machineOf(one, t)}${t(`, ${one.cores} cores`, `、${one.cores}コア`)}${provisional(one) ? t(" (provisional: it was busy with other work)", "（仮の結果：ほかの処理が動く中で測定）") : ""}`).join(t("; ", "。"))}${t(".", "。")}`,
    );
  },
};
