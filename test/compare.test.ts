import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));
// biome-ignore lint/suspicious/noExplicitAny: the benchmarks are written in JavaScript and have no types.
const load = (path: string): Promise<any> => import(join(root, path));
const { demoText, headlineText } = await load("compare/demo.mjs");
const { FILE, FOLDER, read: readAll, systemOf } = await load("compare/results.mjs");
const { compare, factor, OURS } = await load("compare/figures.mjs");
const { BENCHMARKS } = await load("compare/benchmarks.mjs");
const { packagesOf, options } = await load("compare/bench.mjs");
const { follow, run: runTask } = await load("compare/jobs.mjs");
const { differing, slowerText, slower, tested } = await load("compare/slower.mjs");
const { benchmarkName, testName } = await load("compare/labels.mjs");
const { EDGE, SIZE, WIDTH } = await load("scripts/figures/drawing.mjs");
const { widthOf } = await load("scripts/charts/style.mjs");
const { JOBS, overall, overallText, places, rank } = await load("compare/overall.mjs");
const { fill, make, pages } = await load("scripts/tables.mjs");
const { draw, wrap } = await load("scripts/charts.mjs");

const run = (...args: string[]) =>
  new Promise<{ code: number; out: string; errors: string }>((done) => {
    execFile(process.execPath, args, { cwd: root }, (error, out, errors) =>
      done({ code: typeof error?.code === "number" ? error.code : 0, out, errors }),
    );
  });
type Result = { time?: number; wrong?: number; none?: string; failed?: string };
type Benchmark = { unit: string; tasks: { name: string }[]; packages: Record<string, Result[]> };
const read = (file: string) =>
  JSON.parse(readFileSync(file, "utf8")) as {
    cpu: string;
    system: string;
    versions: Record<string, string>;
    benchmarks: Record<string, Benchmark>;
  };
const computers = readdirSync(FOLDER)
  .filter((name) => name.endsWith(".json"))
  .map((name) => ({ name, ...read(join(FOLDER, name)) }))
  .filter(({ versions, benchmarks }) => versions && benchmarks && !Array.isArray(benchmarks));

describe("the results of the benchmarks", () => {
  const main = existsSync(FILE);

  test.skipIf(!main)("the graphs and the tables show what the results say", { timeout: 60_000 }, async () => {
    for (const script of ["scripts/charts.mjs", "scripts/tables.mjs"]) {
      const { code, errors } = await run(script, "--check");
      assert.equal(code, 0, errors);
    }
    assert.equal(
      readFileSync(join(FOLDER, "demo.json"), "utf8"),
      demoText(readAll()),
      "Write results/demo.json again with node compare/demo.mjs",
    );
    assert.equal(
      readFileSync(join(root, "demo/headline.json"), "utf8"),
      headlineText(readAll()),
      "Write demo/headline.json again with node compare/demo.mjs",
    );
  });

  test.skipIf(!main)("every picture on the pages is there", () => {
    const missing = pages().flatMap(([page]: [string]) =>
      [...readFileSync(join(root, page), "utf8").matchAll(/\]\(([^)\s]*images\/[^)\s]+)/g)]
        .map(([, link]) =>
          link.startsWith("http") ? link.replace(/^.*?\/(?=docs\/images\/)/, "") : join(page, "..", link),
        )
        .filter((file) => !existsSync(join(root, file)))
        .map((file) => `${page}: ${file}`),
    );
    assert.deepEqual(missing, []);
  });

  test("the title of every teaching figure fits in the figure", () => {
    const folder = join(root, "docs/images/learn");
    const cut = readdirSync(folder).filter((file) => {
      const [, title] = /<title id="title">([^<]*)</.exec(readFileSync(join(folder, file), "utf8")) ?? [];
      return !title || widthOf(title, SIZE.title, true) > WIDTH - 2 * EDGE;
    });
    assert.deepEqual(cut, []);
  });

  test.skipIf(!main)("the main results have every benchmark", () => {
    assert.deepEqual(Object.keys(read(FILE).benchmarks), Object.keys(BENCHMARKS));
  });

  test("no two tests of a benchmark have the same name", () => {
    const again = computers.flatMap(({ name, benchmarks }) =>
      Object.entries(benchmarks).flatMap(([benchmark, { tasks }]) =>
        [(en: string) => en, (_en: string, ja: string) => ja].flatMap((t) => {
          const names = tasks.map((task) => testName(task, t, benchmark));
          return names.filter((one, at) => names.indexOf(one) !== at).map((one) => `${name}, ${benchmark}: ${one}`);
        }),
      ),
    );
    assert.deepEqual(again, []);
  });

  for (const { name, benchmarks, cpu, system } of computers) {
    test(`${name}: every package is there, and none of our answers are wrong`, async () => {
      assert.ok(cpu && system);
      const known = Object.entries((await packagesOf()) as Record<string, { benchmarks: string[] }>);
      for (const [benchmark, { tasks, packages }] of Object.entries(benchmarks)) {
        // A package without a function for any of the tests of a benchmark is not in it, on any computer.
        const measured = new Set(
          computers.flatMap((computer) => Object.keys(computer.benchmarks[benchmark]?.packages ?? {})),
        );
        if (benchmark === "list" || benchmark === "short")
          for (const [one, about] of known) if (about.benchmarks.includes(benchmark)) measured.add(one);
        for (const one of measured) assert.ok(packages[one], `${one} is missing from ${benchmark}`);
        assert.ok(
          Object.keys(packages).some((one) => one.startsWith("RapidFuzz")) || !tasks.length,
          `RapidFuzz is missing from ${benchmark}`,
        );
        for (const [one, results] of Object.entries(packages)) {
          assert.equal(results.length, tasks.length, `${one} in ${benchmark}`);
          if (!one.startsWith(OURS)) continue;
          for (const [at, { wrong, failed }] of results.entries())
            assert.ok(
              !wrong && !failed,
              `${one} in ${benchmark}, ${tasks[at].name}: ${failed ?? `${wrong} wrong answers`}`,
            );
        }
      }
    });
  }
});

describe("the table of the tests in which another package is faster", () => {
  /**
   * Counted here once more, in the plainest way: in how many tests of a benchmark another package with only right
   * answers was before ours.
   */
  const count = ({ tasks, packages }: Benchmark) =>
    tasks.filter((_task, at) => {
      const best = (mine: boolean) =>
        Math.min(
          ...Object.entries(packages).flatMap(([name, all]) =>
            name.startsWith(OURS) === mine && all[at].time !== undefined && !all[at].wrong ? [all[at].time] : [],
          ),
        );
      return best(false) < best(true);
    }).length;
  type Slower = { benchmark: string; where: { en: string } };
  const check = (results: { machines: { benchmarks: Record<string, Benchmark> }[] }) => {
    const all = JSON.parse(slowerText(results)).slower as Slower[];
    const pages = ["en", "ja"].map((language) => make("slower", results, language) as string);
    for (const name of Object.keys(BENCHMARKS)) {
      const benchmarks = results.machines
        .map(({ benchmarks }) => benchmarks[name])
        .filter((benchmark) => benchmark && benchmark.unit !== "megabytes");
      const slowerCount = benchmarks.reduce((sum, benchmark) => sum + count(benchmark), 0);
      const tasks = benchmarks.reduce((sum, benchmark) => sum + benchmark.tasks.length, 0);
      assert.equal(all.filter(({ benchmark }) => benchmark === name).length, slowerCount, `${name} in slower.json`);
      if (!slowerCount) continue;
      assert.ok(
        pages[0].includes(`| ${benchmarkName(name, (en: string) => en)} | ${slowerCount} of ${tasks} |`),
        `${name} is missing from the table`,
      );
      assert.ok(
        pages[1].includes(
          `| ${benchmarkName(name, (_en: string, ja: string) => ja)} | ${tasks} 件中 ${slowerCount} 件 |`,
        ),
        `${name} is missing from the Japanese table`,
      );
    }
  };
  const tasks = [8, 16, 32, 64].map((length) => ({ name: `${length} letters`, length, kind: "random" }));
  const at = (...times: (number | undefined)[]) =>
    times.map((time) => (time === undefined ? { failed: "no" } : { time, wrong: 0 }));
  const benchmark = {
    unit: "nanoseconds per call",
    date: "2026-12-23",
    busy: 0,
    tasks,
    packages: {
      [OURS]: at(10, 10, 10, undefined),
      leven: at(20, 9.9, 5.01, 50),
      ukkonen: [{ time: 1, wrong: 3 }, ...at(30, 30, 60)],
    },
  };
  const one = {
    cpu: "Apple M5 Max",
    cores: 18,
    system: "macOS 27.0.1 arm64",
    node: "26.15.1",
    date: "2026-12-23",
    versions: {},
    benchmarks: { short: benchmark },
  };
  const made = { ...one, machines: [one, { ...one, system: "Ubuntu 24.04.5 LTS arm64", virtual: true }] };

  test("has every one of made-up results", () => {
    check(made);
    const all = tested({ ...one, machines: [one] });
    assert.deepEqual(
      slower(all).map(({ by, level, fastest }: { by?: number; level?: boolean; fastest: { en: string } }) => [
        fastest.en,
        by ?? level,
      ]),
      [
        ["leven", undefined],
        ["leven", 2],
        ["leven", true],
      ],
    );
    assert.deepEqual(
      differing(all).map(({ fastest, by }: { by: number; fastest: { en: string } }) => [fastest.en, by]),
      [["ukkonen", 10]],
    );
    assert.match(
      make("score", made, "en"),
      /^On an Apple M5 Max \(macOS 27\.0\), ludishtein-match was fastest in 1 of 4 timed tests against the other npm packages, and in 1 of 4 when/,
    );
    assert.match(
      make("slower", made, "en"),
      /\| Apple M5 Max \(Ubuntu 24\.04, virtual machine\) \| 1 of 4 \| 1 of 4 \| 1 of 4 \|/,
    );
  });
  test("does not count a test as first when ours gave another answer and nobody gave the right one", () => {
    const packages = { [OURS]: [{ time: 1, wrong: 2 }], leven: [{ failed: "no" }] };
    const [only] = tested({
      ...one,
      machines: [{ ...one, benchmarks: { short: { ...benchmark, tasks: [tasks[0]], packages } } }],
    });
    assert.deepEqual(only.among, ["slower", "slower", "slower"]);
  });
  test.skipIf(!existsSync(FILE))("has every one there is", () => check(readAll()));
  test.skipIf(!existsSync(FILE))("every test is named the same way, and no name is cut short in a graph", () => {
    const results = readAll();
    const english = (en: string) => en;
    for (const [name, { tasks }] of Object.entries(results.benchmarks as Record<string, Benchmark>))
      for (const task of tasks) assert.match(testName(task, english, name), /^[A-Z\d]/, `${name}: ${task.name}`);
    for (const [file, svg] of Object.entries(draw(results) as Record<string, string>))
      assert.doesNotMatch(svg, /…|[“”’]/, file);
  });
  test("has a name for every benchmark", () => {
    for (const name of Object.keys(BENCHMARKS))
      for (const language of [0, 1]) assert.ok(benchmarkName(name, (...both: string[]) => both[language]).length > 5);
  });
});

describe("the overall ranking", () => {
  type Ranked = {
    rank?: number;
    name: string;
    score: number;
    covers: number;
    tests: number;
    of: number;
    fastest: number;
    jobs: Record<string, number>;
  };
  const took = (times: Record<string, number>, ...wrong: string[]) => ({
    test: "",
    results: Object.fromEntries(
      Object.entries(times).map(([name, time]) => [name, { time, wrong: wrong.includes(name) ? 1 : 0 }]),
    ),
  });
  // Weights: list 30, two strings 15, with a limit 15. a: 2, 8 and 1, so 2 raised to 75 by 60. b: 2, 1 and 1, so 2
  // raised to 30 by 60. Only b can do the edits, so they do not count.
  const tests = {
    list: [
      took({ a: 10, b: 40 }),
      took({ a: 40, b: 10, c: 90 }),
      took({ a: 7 }),
      took({ a: 1, b: 1, d: 0.1 }, "a", "b", "d"),
    ],
    strings: [took({ a: 80, b: 10, e: 20 })],
    limits: [took({ a: 10, b: 10 })],
    edits: [took({ a: 5, f: 10 }), took({ b: 5, f: 5 }), took({ b: 1, f: 2 })],
  };

  test("gives the scores that can be worked out by hand", () => {
    const { packages, partial, without, counted } = rank(tests) as {
      packages: Ranked[];
      partial: Ranked[];
      without: string[];
      counted: string[];
    };
    const near = (score: number, by: number) => assert.ok(Math.abs(score - by) < 1e-9, `${score} and not ${by}`);
    assert.deepEqual(
      packages.map(({ rank: at, name }) => [at, name]),
      [
        [1, "b"],
        [2, "a"],
      ],
    );
    assert.deepEqual(counted, ["list", "strings", "limits"]);
    const [b, a] = packages;
    near(a.jobs.list, 2);
    near(a.jobs.strings, 8);
    near(a.jobs.limits, 1);
    near(a.score, 2 ** 1.25);
    // One of the three tests of the edits is fewer than half, so they do not count for a.
    assert.equal(a.jobs.edits, undefined);
    assert.equal(a.covers, 60);
    near(b.jobs.edits, 1);
    near(b.score, 2 ** 0.5);
    assert.equal(b.covers, 70);
    // The test that only a could do, and the one in which every result was wrong, are not counted.
    assert.deepEqual([a.tests, a.of, a.fastest], [5, 7, 3]);
    assert.deepEqual([b.tests, b.of, b.fastest], [6, 7, 5]);
    // c took part in one of the two tests of the list, 9 times as slow. e has only the strings, and f only the edits.
    // None of them has a rank, so none has an overall score.
    assert.deepEqual(
      partial.map(({ name, covers, score }) => [name, covers, score]),
      [
        ["c", 30, undefined],
        ["e", 15, undefined],
        ["f", 10, undefined],
      ],
    );
    near(partial[0].jobs.list, 9);
    near(partial[2].jobs.edits, 2 ** (2 / 3));
    assert.deepEqual(without, []);
  });

  test("finds the best and the worst place over random weights", () => {
    // p is faster in the list and q in the rest, so the weights decide between them. r is slowest in everything.
    const found = rank({
      list: [took({ p: 1, q: 4, r: 8 })],
      strings: [took({ p: 4, q: 1, r: 8 })],
      limits: [took({ p: 4, q: 1, r: 8 })],
    });
    assert.deepEqual(places(found), [
      [1, 2],
      [1, 2],
      [3, 3],
    ]);
    assert.deepEqual(places(found), places(found));
  });

  test("has weights that come to 100, for benchmarks there are", () => {
    assert.equal(
      JOBS.reduce((sum: number, { weight }: { weight: number }) => sum + weight, 0),
      100,
    );
    for (const { tests: names } of JOBS) for (const name of names) assert.ok(BENCHMARKS[name], name);
  });

  test("leaves RapidFuzz out of the npm packages, and takes the fastest way to call ours", () => {
    const benchmark = (packages: Record<string, number>) => ({
      unit: "nanoseconds per call",
      date: "2026-12-23",
      busy: 0,
      tasks: [{ name: "one" }],
      packages: Object.fromEntries(Object.entries(packages).map(([name, time]) => [name, [{ time, wrong: 0 }]])),
    });
    const results = {
      cpu: "Apple M5 Max",
      cores: 18,
      system: "macOS 27.0.1 arm64",
      node: "26.15.1",
      date: "2026-12-23",
      versions: {},
      benchmarks: {
        "break-even": benchmark({
          [`${OURS}, matcher`]: 9,
          [`${OURS}, closest`]: 3,
          leven: 6,
          "RapidFuzz, many at once": 1,
        }),
        short: benchmark({ [OURS]: 4, leven: 2, "RapidFuzz, many at once": 1 }),
      },
    };
    const [{ title, packages, partial }] = overall(results).languages;
    assert.equal(title, "JavaScript/TypeScript");
    assert.deepEqual(
      packages.map(({ name, jobs }: Ranked) => [name, jobs]),
      [
        ["ludishtein-match", { list: 1, strings: 2 }],
        ["leven", { list: 2, strings: 1 }],
      ],
    );
    assert.deepEqual(partial, []);
  });

  test("ranks the other packages against each other as well", () => {
    const benchmark = (packages: Record<string, number>) => ({
      unit: "nanoseconds per call",
      date: "2026-12-23",
      busy: 0,
      tasks: [{ name: "one" }],
      packages: Object.fromEntries(Object.entries(packages).map(([name, time]) => [name, [{ time, wrong: 0 }]])),
    });
    const benchmarks = {
      "break-even": benchmark({ [OURS]: 1, leven: 6, ukkonen: 3 }),
      short: benchmark({ [OURS]: 1, leven: 5, ukkonen: 40 }),
      "edit-operations": benchmark({ [OURS]: 1, leven: 2 }),
    };
    const [{ others, pairs }] = overall({
      cpu: "Apple M5 Max",
      cores: 18,
      system: "macOS 27.0.1 arm64",
      node: "26.15.1",
      date: "2026-12-23",
      versions: {},
      benchmarks,
    }).languages;
    // Only leven is left in the third test, so it compares nothing there.
    assert.deepEqual(
      others.packages.map(({ rank: at, name, jobs, fastest, tests: did }: Ranked) => [at, name, jobs, fastest, did]),
      [
        [1, "leven", { list: 2, strings: 1 }, 1, 2],
        [2, "ukkonen", { list: 1, strings: 8 }, 1, 2],
      ],
    );
    // leven against ukkonen: 3 / 6 and 40 / 5, so on average twice. Against ours: the third root of 60 and the root of
    // 120, rounded up.
    assert.deepEqual(pairs.names, ["ludishtein-match", "leven", "ukkonen"]);
    assert.deepEqual(pairs.rows[1], [[0, 3, -3.91], null, [1, 2, 2]]);
    assert.deepEqual(pairs.rows[2], [[0, 2, -10.9], [1, 2, -2], null]);
    assert.deepEqual(pairs.rows[0], [null, [3, 3, 3.91], [2, 2, 10.9]]);
  });

  test.skipIf(!existsSync(FILE))("is what the results give", () => {
    assert.equal(
      readFileSync(join(FOLDER, "overall.json"), "utf8"),
      overallText(readAll()),
      "Write results/overall.json again with node scripts/tables.mjs",
    );
  });
});

describe("the benchmark script itself", () => {
  test("counts an answer that names a word twice, or a word that is not in the list, as wrong", async () => {
    const words = ["ab", "cd"];
    const task = { words, typed: Array.from({ length: 40 }, () => "ab"), limit: 1 };
    const ranked = await runTask(
      { ...task, does: "ranking", measure: "levenshtein", count: 2, wants: [[0, 0]] },
      { ranking: () => () => ["ab", "ab"] },
      { scale: 1, quick: true },
    );
    assert.equal(ranked.wrong, 1);
    const within = await runTask(
      { ...task, does: "within", wants: [1] },
      { several: () => () => ["zb"], pairs: {} },
      { scale: 1, quick: true },
    );
    assert.equal(within.wrong, 1);
  });

  test("catches a wrong answer, keeps what a package says when it fails, and goes on", {
    timeout: 60_000,
  }, async () => {
    const folder = mkdtempSync(join(tmpdir(), "bench-test-"));
    try {
      const [mine, save] = [join(folder, "mine.mjs"), join(folder, "results.json")];
      writeFileSync(
        mine,
        `const right = (a, b) => { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))); row = next; } return row[b.length]; };
        const one = (levenshtein) => ({ benchmarks: ["short"], load: async () => ({ pairs: { levenshtein } }) });
        export default { right: one(right), wrong: one((a, b) => right(a, b) + (a < b ? 1 : 0)), broken: one(() => { throw new Error("not today"); }), dead: one(() => process.exit(3)) };`,
      );
      const { code, errors } = await run(
        "compare/bench.mjs",
        "short",
        "--quick",
        "--packages",
        mine,
        "--only",
        "right,wrong,broken,dead",
        "--save",
        save,
      );
      assert.equal(code, 0, errors);
      const { packages, tasks } = read(save).benchmarks.short;
      assert.ok(tasks.length > 0);
      for (const at of tasks.keys()) {
        assert.equal(packages.right[at].wrong, 0);
        assert.ok((packages.wrong[at].wrong ?? 0) > 0);
        assert.equal(packages.broken[at].failed, "not today");
        assert.ok(packages.dead[at].failed);
      }
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  test("counts the memory of a list as it is, for every size", { timeout: 60_000 }, async () => {
    const folder = mkdtempSync(join(tmpdir(), "bench-test-"));
    try {
      const [mine, save] = [join(folder, "mine.mjs"), join(folder, "results.json")];
      writeFileSync(
        mine,
        `export default { hundred: { benchmarks: ["memory"], load: async () => ({ within: (words) => { const held = new Uint8Array(words.length * 100); return () => (held[0] ? [""] : []); } }) } };`,
      );
      const { code, errors } = await run(
        "compare/bench.mjs",
        "memory",
        "--packages",
        mine,
        "--only",
        "hundred",
        "--save",
        save,
      );
      assert.equal(code, 0, errors);
      const { packages, tasks } = read(save).benchmarks.memory;
      for (const [at, { size }] of (tasks as { name: string; size: number }[]).entries()) {
        const { time = 0 } = packages.hundred[at];
        assert.ok(Math.abs((time * 1e6) / size - 100) < 1, `${time} MB for ${size} words`);
      }
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  test("adds the tests that are not in the file yet, and leaves the others as they are", {
    timeout: 60_000,
  }, async () => {
    const folder = mkdtempSync(join(tmpdir(), "bench-test-"));
    try {
      const [mine, save] = [join(folder, "mine.mjs"), join(folder, "results.json")];
      writeFileSync(
        mine,
        `export default { mine: { benchmarks: ["measures"], load: async () => ({ pairs: { levenshtein: () => 0, indel: () => 0 } }) } };`,
      );
      const bench = (...more: string[]) =>
        run("compare/bench.mjs", "measures", "--quick", "--packages", mine, "--only", "mine", "--save", save, ...more);
      const first = await bench();
      assert.equal(first.code, 0, first.errors);
      const whole = read(save).benchmarks.measures;
      const kept = { ...whole, tasks: whole.tasks.slice(1), packages: { mine: whole.packages.mine.slice(1) } };
      writeFileSync(save, JSON.stringify({ ...read(save), benchmarks: { measures: kept } }));
      const second = await bench("--add");
      assert.equal(second.code, 0, second.errors);
      const { tasks, packages } = read(save).benchmarks.measures;
      assert.deepEqual(tasks, whole.tasks);
      assert.deepEqual(packages.mine.slice(1), kept.packages.mine);
      assert.ok(packages.mine[0].time);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  test("refuses what it does not know, in one line", async () => {
    assert.match(options(["nonsense"]).problem, /no benchmark called nonsense/);
    assert.match(options(["--fast"]).problem, /no option --fast/);
    assert.match(options(["--python"]).problem, /--python needs something/);
    assert.match(options(["--words", "/there/is/none"]).problem, /no file/);
    assert.match(options(["--resume"]).problem, /--save/);
    assert.match(options(["--add", "ratios"]).problem, /--add needs/);
    const { code, errors } = await run("compare/bench.mjs", "nonsense");
    assert.equal(code, 1);
    assert.equal(errors.trim().split("\n").length, 1);
  });

  test("follows the edits a package gives", () => {
    assert.deepEqual(follow("cat", "cart", [{ tag: "insert", from: 2, to: 2 }]), { text: "cart", edits: 1 });
    assert.deepEqual(follow("cart", "cat", [{ tag: "delete", from: 2, to: 2 }]), { text: "cat", edits: 1 });
    assert.notEqual(follow("cat", "dog", [{ tag: "replace", from: 0, to: 0 }]).text, "dog");
  });
});

describe("the figures on the graphs and in the tables", () => {
  test("are never rounded in our favour", () => {
    assert.deepEqual(compare(1, 9.99), { kind: "faster", by: 9.9 });
    assert.deepEqual(compare(1, 35.9), { kind: "faster", by: 35 });
    assert.deepEqual(compare(1.31, 1), { kind: "slower", by: 1.4 });
    assert.deepEqual(compare(12.1, 1), { kind: "slower", by: 13 });
    assert.deepEqual(compare(0.3, 3), { kind: "faster", by: 10 });
    assert.equal(compare(1, 1.05).kind, "same");
    assert.equal(
      factor(compare(1, 35.9), (en: string) => en),
      "35× faster",
    );
  });

  test("say it when a computer is a virtual one", () => {
    assert.equal(
      systemOf({ system: "Ubuntu 24.04.5 LTS arm64", virtual: true }, (en: string) => en),
      "Ubuntu 24.04.5 LTS in a virtual machine",
    );
    assert.equal(
      systemOf({ system: "macOS 27.0.1 arm64" }, (en: string) => en),
      "macOS 27.0.1",
    );
  });

  test("say it on the graph of several computers too", () => {
    const benchmark = {
      title: "",
      unit: "microseconds per lookup",
      date: "2026-12-23",
      busy: 0,
      tasks: [{ does: "closest", list: "english", size: 1000, limit: 2 }],
      packages: { [OURS]: [{ time: 1, wrong: 0 }], leven: [{ time: 30, wrong: 0 }] },
    };
    const one = {
      cpu: "Apple M5 Max",
      cores: 18,
      system: "macOS 27.0.1 arm64",
      node: "26.15.1",
      date: "2026-12-23",
      versions: {},
      benchmarks: { "real-lists": benchmark },
    };
    const machines = [one, { ...one, system: "Ubuntu 24.04.5 LTS arm64", virtual: true }];
    const files = draw({ ...one, machines });
    assert.match(files["machines.svg"], />Ubuntu 24\.04, virtual</);
    assert.match(files["machines.svg"], /2 systems/);
    assert.match(files["machines.ja.svg"], />Ubuntu 24\.04（仮想）</);
  });

  test("stop at a block that nothing fills", () => {
    assert.throws(
      () => fill("<!-- bench:nonsense -->\n<!-- /bench:nonsense -->", { benchmarks: {}, machines: [] }, "en"),
      /no block called nonsense/,
    );
    assert.match(
      fill("<!-- bench:limit -->\n<!-- /bench:limit -->", { benchmarks: {}, machines: [] }, "en"),
      /Not measured yet/,
    );
  });

  test("break Japanese lines anywhere but before a mark that closes", () => {
    for (const line of wrap("英単語20,377語から、入力にいちばん近い単語を探す（2編集以内）。", 90, 16))
      assert.doesNotMatch(line, /^[、。）」]/);
  });
});
