// The overall ranking of the packages of one language, calculated from the results of the benchmarks. Nothing is measured here.
// The kinds of task, their tests and their weights are in weights.json.
//
//   node compare/overall.mjs                    show the ranking of every language there are results of
//   node compare/overall.mjs --add <file> ...   keep the results of the Python, C++ or Rust packages, one file for each language
//
// In each test, a package's time is divided by the time of the fastest package. The score for a kind of task is the geometric
// mean over its tests. The overall score is the weighted geometric mean over the kinds of task that every ranked package can
// do, so that no two packages are averaged over different work. 1.0 is the best possible.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { figure, isOurs, isRapid, languageOf, versionOf } from "./figures.mjs";
import { SEED, seeded } from "./random-texts.mjs";
import { FILE, FOLDER, provisional, read, systemOf } from "./results.mjs";

export const { jobs: JOBS } = JSON.parse(readFileSync(new URL("./weights.json", import.meta.url), "utf8"));
const OURS = "ludishtein-match";
// Only a package that can do all of these has an overall rank.
const MAIN = ["list", "strings", "limits"];
// How many random sets of weights the ranking is tried with.
export const SETS = 10_000;
/** With fewer shared tests than this, a head-to-head percentage says little. */
export const FEW = 10;
const TITLES = { javascript: "JavaScript/TypeScript", python: "Python", cpp: "C++", rust: "Rust" };
const MEMORY = 100000;

const mean = (all) =>
  Math.exp(
    all.reduce((sum, [value, weight]) => sum + weight * Math.log(value), 0) /
      all.reduce((sum, [, weight]) => sum + weight, 0),
  );

/** The packages with a right result in each test, as [name, time]. A test that only one package can do compares nothing. */
const comparable = (tests) =>
  tests
    .map(({ results }) =>
      Object.entries(results).flatMap(([name, { time, wrong }]) => (time > 0 && !wrong ? [[name, time]] : [])),
    )
    .filter((all) => all.length > 1);

/** For each package, its score in a kind of task, and in how many of the tests it took part and was the fastest. */
function scores(tests) {
  const by = new Map();
  const all = comparable(tests);
  for (const one of all) {
    const best = Math.min(...one.map(([, time]) => time));
    for (const [name, time] of one) by.set(name, [...(by.get(name) ?? []), time / best]);
  }
  return new Map(
    [...by].map(([name, times]) => [
      name,
      {
        score: mean(times.map((time) => [time, 1])),
        did: times.length,
        of: all.length,
        fastest: times.filter((time) => time === 1).length,
        counts: times.length * 2 >= all.length,
      },
    ]),
  );
}

/**
 * `tests` has the tests of each kind of task: { list: [{ test, results: { <package>: { time, wrong } } }], ... }.
 * `counted` of the answer has the kinds that make the overall score: those that every ranked package can do.
 */
export function rank(tests, weightOf = ({ weight }) => weight) {
  const by = JOBS.map((job) => ({ ...job, scores: scores(tests[job.id] ?? []) }));
  const whole = JOBS.reduce((sum, job) => sum + weightOf(job), 0);
  const of = by.reduce((sum, job) => sum + ([...job.scores.values()][0]?.of ?? 0), 0);
  const all = [...new Set(by.flatMap((job) => [...job.scores.keys()]))].map((name) => {
    const did = by.filter((job) => job.scores.has(name)).map((job) => ({ ...job, ...job.scores.get(name) }));
    const can = did.filter(({ counts }) => counts);
    const sum = (key) => did.reduce((total, one) => total + one[key], 0);
    return {
      name,
      jobs: Object.fromEntries(can.map(({ id, score }) => [id, score])),
      covers: Math.round((can.reduce((total, job) => total + weightOf(job), 0) / whole) * 100),
      tests: sum("did"),
      of,
      fastest: sum("fastest"),
    };
  });
  // A kind that a language has no tests of yet asks nothing of its packages.
  const needed = MAIN.filter((id) => by.some((job) => job.id === id && job.scores.size));
  const main = ({ jobs }) => needed.every((id) => id in jobs);
  const ranked = all.filter(main);
  const counted = ranked.length ? JOBS.filter(({ id }) => ranked.every(({ jobs }) => id in jobs)) : [];
  const scored = ranked.map((one) => ({
    ...one,
    score: mean(counted.map((job) => [one.jobs[job.id], weightOf(job)])),
  }));
  const kinds = ({ jobs }) => Object.keys(jobs).length;
  const firstKind = ({ jobs }) => JOBS.findIndex(({ id }) => id in jobs);
  return {
    counted: counted.map(({ id }) => id),
    packages: scored.sort((one, other) => one.score - other.score).map((one, at) => ({ rank: at + 1, ...one })),
    // No overall score: it would be an average over other work than that of the ranked ones.
    partial: all
      .filter((one) => kinds(one) && !main(one))
      .sort(
        (one, other) =>
          other.covers - one.covers ||
          firstKind(one) - firstKind(other) ||
          one.jobs[JOBS[firstKind(one)].id] - other.jobs[JOBS[firstKind(other)].id] ||
          one.name.localeCompare(other.name),
      ),
    // These can run fewer than half of the tests in every kind of task.
    without: all.filter((one) => !kinds(one)).map(({ name }) => name),
  };
}

/** The best and the worst place of every ranked package over random sets of weights for the kinds that count. */
export function places({ packages, counted }) {
  const { next } = seeded(SEED);
  const logs = packages.map(({ jobs }) => counted.map((id) => Math.log(jobs[id])));
  const found = packages.map(() => [packages.length, 1]);
  for (let set = 0; set < SETS; set++) {
    // Every split of the whole between the kinds is as likely as any other.
    const weights = counted.map(() => -Math.log(1 - next()));
    const scored = logs.map((of) => of.reduce((sum, log, kind) => sum + log * weights[kind], 0));
    for (const [at, mine] of scored.entries()) {
      const place = 1 + scored.filter((other) => other < mine).length;
      found[at] = [Math.min(found[at][0], place), Math.max(found[at][1], place)];
    }
  }
  return found;
}

/**
 * Every package against every other, over the tests in which both have a right result. In each row, for the package of each
 * column: in how many tests the row's package was faster, of how many, and by how much on average (minus: how much slower).
 */
export function headToHead(tests, names) {
  const all = comparable(Object.values(tests).flat()).map((one) => new Map(one));
  return names.map((row) =>
    names.map((column) => {
      const shared =
        row === column
          ? []
          : all.filter((one) => one.has(row) && one.has(column)).map((one) => one.get(column) / one.get(row));
      if (!shared.length) return null;
      const by = mean(shared.map((times) => [times, 1]));
      // Rounded against ludishtein-match, like the scores.
      const average = shown(Math.max(by, 1 / by), isOurs(by > 1 ? column : row));
      return [shared.filter((times) => times > 1).length, shared.length, by > 1 ? average : -average];
    }),
  );
}

/** Whether the ranked packages come in the same order in another ranking, among those that are in both. */
function sameOrder(packages, other) {
  const order = other.filter((name) => packages.some((one) => one.name === name));
  return {
    same: packages.filter(({ name }) => order.includes(name)).every(({ name }, at) => name === order[at]),
    order,
  };
}

/** The tests of some benchmarks of the npm packages. Of the ways to call ludishtein-match, the fastest right one counts. */
const testsOf = (benchmarks, names) =>
  names.flatMap((name) =>
    (benchmarks[name]?.tasks ?? []).map((task, at) => {
      const results = {};
      for (const [who, all] of Object.entries(benchmarks[name].packages)) {
        const { time, wrong } = all[at];
        if (time === undefined || isRapid(who)) continue;
        const key = isOurs(who) ? OURS : who;
        const before = results[key];
        if (!before || (before.wrong && !wrong) || (Boolean(before.wrong) === Boolean(wrong) && time < before.time))
          results[key] = { time, wrong };
      }
      return { test: `${name}, ${task.name}`, results };
    }),
  );

// The score as it is shown everywhere: rounded up for ludishtein-match and down for the others.
const shown = (score, ours) => {
  const scale = score < 10 ? 100 : score < 100 ? 10 : 1;
  return (ours ? Math.ceil : Math.floor)(Number((score * scale).toPrecision(12))) / scale;
};
/** "1st", "2nd", and so on. */
export const place = (at, t) =>
  t(`${at}${at % 100 > 10 && at % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][at % 10] ?? "th")}`, `${at}位`);
export const scoreText = (score) =>
  score < 10 ? score.toFixed(2) : score < 100 ? score.toFixed(1) : score.toLocaleString("en");

const described = (one, about) => {
  const ours = isOurs(one.name);
  return {
    ...(one.rank ? { rank: one.rank } : {}),
    name: ours ? OURS : one.name,
    ...(ours ? { ours } : {}),
    ...about(one.name),
    ...(one.score ? { score: shown(one.score, ours) } : {}),
    jobs: Object.fromEntries(Object.entries(one.jobs).map(([id, score]) => [id, shown(score, ours)])),
    covers: one.covers,
    tests: one.tests,
    of: one.of,
    fastest: one.fastest,
  };
};

function language(id, head, tests, about, own) {
  const ranking = rank(tests);
  const { packages, partial, without, counted } = ranking;
  if (!packages.length) return undefined;
  // The same ranking without ludishtein-match: each package against the fastest of the others.
  const among = rank(
    Object.fromEntries(
      Object.entries(tests).map(([job, all]) => [
        job,
        all.map((one) => ({
          ...one,
          results: Object.fromEntries(Object.entries(one.results).filter(([name]) => !isOurs(name))),
        })),
      ]),
    ),
  );
  const names = (all) => all.map(({ name }) => (isOurs(name) ? OURS : name));
  const check = ({ same, order }) => ({ same, order: names(order.map((name) => ({ name }))) });
  const everyone = [...packages, ...partial].map(({ name }) => name).concat(without);
  const others = own?.length
    ? [...scores(own)]
        .filter(([, { counts }]) => counts)
        .sort(([, one], [, other]) => one.score - other.score)
        .map(([name]) => name)
    : [];
  return {
    id,
    title: TITLES[id],
    ...head,
    counted,
    packages: packages.map((one) => described(one, about)),
    partial: partial.map((one) => described(one, about)),
    ...(without.length ? { without } : {}),
    others: {
      counted: among.counted,
      packages: among.packages.map((one) => described(one, about)),
      partial: among.partial.map((one) => described(one, about)),
    },
    pairs: { names: names(everyone.map((name) => ({ name }))), rows: headToHead(tests, everyone) },
    checks: {
      equal: check(
        sameOrder(
          packages,
          rank(tests, () => 1).packages.map(({ name }) => name),
        ),
      ),
      ...(others.length ? { own: check(sameOrder(packages, others)) } : {}),
      weights: {
        sets: SETS,
        places: places(ranking).map(([best, worst], at) => ({ name: names([packages[at]])[0], best, worst })),
      },
    },
  };
}

// A results file made before the kind "limits" was split off has those tests under "strings".
const withLimits = (tests) => {
  if (tests.limits) return tests;
  const limit = ({ test }) => /\bwithin\b|no more than/i.test(test);
  return { ...tests, strings: tests.strings?.filter((one) => !limit(one)), limits: tests.strings?.filter(limit) };
};

export function overall(results) {
  const { benchmarks, facts, rankings = {}, cpu, date } = results;
  const system = results.system && systemOf(results, (en) => en);
  const memory = (name) => {
    const at = benchmarks.memory?.tasks.findIndex(({ size }) => size === MEMORY) ?? -1;
    return at < 0 ? undefined : benchmarks.memory.packages[name]?.[at].time;
  };
  const npm = (name) => {
    const [used, size] = [memory(name), facts?.packages[name]?.gzipped];
    return {
      version: versionOf(name, results),
      written: languageOf(name, results),
      ...(used === undefined ? {} : { memory: Number(figure(used).replace(",", "")) }),
      ...(size ? { size: Number(figure(size / 1000).replace(",", "")) } : {}),
    };
  };
  const used = JOBS.flatMap(({ tests }) => tests).filter((name) => benchmarks[name]);
  const own = Object.keys(benchmarks).filter((name) => name.startsWith("their-benchmark"));
  const others = ["python", "cpp", "rust"].flatMap((id) => {
    const found = rankings[id];
    if (!found) return [];
    // A note belongs to a test: which ones a package has, and in how many tests.
    const notes = {};
    for (const { results: all } of Object.values(found.jobs).flat()) {
      for (const [name, { note }] of Object.entries(all))
        if (note) notes[name] = { ...notes[name], [note]: (notes[name]?.[note] ?? 0) + 1 };
    }
    const about = (name) => ({
      version: found.versions?.[name] ?? "",
      written: found.written?.[name] ?? (id === "python" ? "" : TITLES[id]),
      ...found.about?.[name],
      ...(notes[name] ? { notes: Object.entries(notes[name]).map(([note, count]) => ({ note, tests: count })) } : {}),
    });
    const head = {
      machine: found.cpu ?? cpu,
      system: found.system?.replace(/,? (arm64|x64|x86_64)$/, "") ?? system,
      date: found.made,
      provisional: Boolean(found.quick) || !(found.load[0] / found.cores <= 0.15),
    };
    return [language(id, head, withLimits(found.jobs), about)];
  });
  return {
    jobs: JOBS.map(({ id, weight, name, short }) => ({ id, weight, name, short })),
    languages: [
      language(
        "javascript",
        {
          machine: cpu,
          system,
          runtime: `Node ${results.node}`,
          date,
          provisional: Boolean(provisional(results, used)),
        },
        Object.fromEntries(JOBS.map(({ id, tests }) => [id, testsOf(benchmarks, tests)])),
        npm,
        testsOf(benchmarks, own),
      ),
      ...others,
    ].filter(Boolean),
  };
}
/** The whole of it, for results/overall.json. */
export const overallText = (results) =>
  `${JSON.stringify(overall(results), null, 1).replace(/\[\s+(\d+),\s+(\d+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2, $3]")}\n`;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  if (args[0] === "--add") {
    const { cpu, cores, system } = read(FILE);
    for (const file of args.slice(1)) {
      const one = JSON.parse(readFileSync(file, "utf8"));
      const id = Object.keys(TITLES).find(
        (key) => TITLES[key].toLowerCase() === one.language.toLowerCase() || key === one.language.toLowerCase(),
      );
      if (!id || id === "javascript" || !one.jobs)
        throw new Error(`${file} does not have the results of the Python, C++ or Rust packages`);
      writeFileSync(`${FOLDER}ranking-${id}.json`, `${JSON.stringify({ cpu, cores, system, ...one }, null, 1)}\n`);
    }
  } else {
    for (const { title, packages, partial, checks } of overall(read(args[args.indexOf("--from") + 1] ?? FILE))
      .languages) {
      console.log(`\n${title}`);
      for (const one of [...packages, ...partial])
        console.log(
          `${String(one.rank ?? "-").padStart(3)} ${one.name.padEnd(34)}${(one.score ? scoreText(one.score) : "-").padStart(8)}  ${JSON.stringify(one.jobs)}  ${one.covers}%, fastest in ${one.fastest} of ${one.tests}`,
        );
      const { weights, ...orders } = checks;
      console.log(
        `    weights: ${weights.places.map(({ name, best, worst }) => `${name} ${best}-${worst}`).join(", ")}`,
      );
      for (const [name, { same, order }] of Object.entries(orders))
        console.log(`    ${name}: ${same ? "the same order" : order.join(", ")}`);
    }
  }
}
