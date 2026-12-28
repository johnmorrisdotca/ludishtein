// How the packages compare, in the Compare tab: every package against every other, and the overall ranking, for each language. From site/overall.json.
import { $, element, language } from "./dom.js";

type Text = { en: string; ja: string };
type Row = {
  rank?: number;
  name: string;
  ours?: boolean;
  score?: number;
  jobs: Record<string, number>;
  covers: number;
  fastest: number;
  tests: number;
  note?: Text;
};
// In how many tests the package of the row was faster, of how many, and by how much on average (minus: how much slower).
type Pair = [number, number, number];
type Table = {
  id: string;
  title: string;
  machine: string;
  system?: string;
  runtime?: string;
  date: string;
  provisional?: boolean;
  note?: Text;
  packages: Row[];
  counted: string[];
  partial?: Row[];
  others?: { counted: string[]; packages: Row[]; partial?: Row[] };
  pairs?: { names: string[]; rows: (Pair | null)[][] };
};
type Ranking = {
  draft?: boolean;
  jobs?: { id: string; weight: number; name: Text; short: Text }[];
  languages: Table[];
};

const WORDS = {
  en: {
    heading: "How the packages compare",
    language: "Programming language",
    draft: "Draft",
    provisional: "Provisional",
    rank: "Rank",
    package: "Package",
    overall: "Overall",
    score: "Score",
    covered: "Tasks covered",
    fastest: "Fastest tests",
    none: "No results yet.",
    partial: "Not ranked: these cannot do all of the first three tasks, so they have no overall score.",
    uncounted: "not counted",
    close: "Where two scores differ by less than 10%, the two are about the same: {pairs}.",
    and: "{one} and {other}",
    scored:
      "1× is the fastest, and 6× takes six times as long on average (geometric mean). A dash means that the package cannot do that task, or can do less than half of its tests. Weights: {weights}.",
    weight: "{job} {parts}",
    how: "How it is scored",
    measured: "Measured on an {machine}, {date}.",
    named: "Each package has the name its authors publish it under, capitals included.",
    compared: "Kind of table",
    all: "Overall ranking",
    others: "Without ludishtein",
    pairs: "Head to head",
    shares:
      "Each number is a percentage: the share of the tests that both packages can do in which the package of that row was faster than the package of the column. Green means more than half of them, red with a marked corner fewer than half, and a dash that they have no test in common. A grey number in brackets is from fewer than 10 tests. Select a package to see how much faster or slower it was.",
    against: "{name} against each other package",
    choose: "Package",
    other: "Other package",
    fasterIn: "Faster in",
    average: "On average",
    faster: "{n}× faster",
    slower: "{n}× slower",
    same: "Same speed",
    averaged:
      "The average is the geometric mean over the tests that both packages can do, and every test counts the same.",
    among:
      "This table leaves out ludishtein, so each package is compared with the fastest of the others. Only the tests that at least two of them can do are counted, so a kind of task that only one of them can do is not in the table. The packages without a rank cannot be compared with the scores of the ranked ones.",
    searching: "At searching a list, the fastest of the others: {names}.",
  },
  ja: {
    heading: "ライブラリの比較",
    language: "プログラミング言語",
    draft: "下書き",
    provisional: "暫定",
    rank: "順位",
    package: "ライブラリ",
    overall: "総合",
    score: "スコア",
    covered: "対応している処理",
    fastest: "最速だったテスト数",
    none: "まだ結果はありません。",
    partial: "次のライブラリは、最初の三つの処理のすべてには対応していないため、順位も総合スコアもありません。",
    uncounted: "総合に含めない",
    close: "スコアの差が10%未満の次の組は、ほぼ同じ速さです：{pairs}。",
    and: "{one}と{other}",
    scored:
      "1×が最速で、6×は平均（幾何平均）で6倍の時間がかかることを表します。「–」は、その処理に対応していないか、テストの半分も実行できないことを表します。重み：{weights}。",
    weight: "{job} {parts}",
    how: "採点方法",
    measured: "{date}に{machine}で測定しました。",
    named: "ライブラリの名前は、大文字と小文字も含めて、公開元の表記のとおりです。",
    compared: "表の種類",
    all: "総合順位",
    others: "ludishtein を除く",
    pairs: "一対一の比較",
    shares:
      "数字は、両方が対応しているテストのうち、行のライブラリが列のライブラリより速かったものの割合（%）です。緑は半分より多く、角に印のある赤は半分より少ないことを表します。「–」は、共通のテストがないことを表します。かっこ付きの灰色の数字は、10件未満のテストによるものです。ライブラリを選ぶと、何倍速いか、何倍遅いかを表示します。",
    against: "{name} とほかのライブラリの比較",
    choose: "ライブラリ",
    other: "比べた相手",
    fasterIn: "速かったテスト数",
    average: "平均",
    faster: "{n}倍速い",
    slower: "{n}倍遅い",
    same: "同じ速さ",
    averaged: "平均は、両方が対応しているテストの幾何平均で、どのテストも同じ重みにしています。",
    among:
      "ludishtein を除き、残りのうち最速のライブラリを基準にした結果です。二つ以上のライブラリが対応しているテストだけを数えているため、一つのライブラリしかできない種類の処理は、表にありません。順位のないライブラリは、順位のあるライブラリのスコアと比べられません。",
    searching: "リストの検索で、残りのうち最も速いもの：{names}。",
  },
};
type Word = keyof typeof WORDS.en;
/** With fewer shared tests than this, a percentage says little. The same number as in compare/overall.mjs. */
const FEW = 10;
const LANGUAGES: Record<string, string> = {
  javascript: "JavaScript/TypeScript",
  python: "Python",
  cpp: "C++",
  rust: "Rust",
};

const say = (key: Word, values: Record<string, string> = {}) =>
  WORDS[language()][key].replace(/\{(\w+)\}/g, (_, name: string) => values[name] as string);
// The file is already rounded to these digits, up for ludishtein and down for the others.
const times = (value: number | undefined) => {
  const digits = value === undefined || value >= 100 ? 0 : value < 10 ? 2 : 1;
  return value === undefined
    ? "–"
    : `${value.toLocaleString(language(), { minimumFractionDigits: digits, maximumFractionDigits: digits })}×`;
};

let ranking: Ranking = { languages: [] };
// #compare, #compare/cpp or #compare/cpp/all. Addresses that begin with #benchmarks/ still work.
const fromAddress = () => location.hash.match(/^#(?:compare|benchmarks(?=\/))(?:\/(\w+))?(?:\/(\w+))?$/);
let chosen = "javascript";
const VIEWS = ["pairs", "all", "others"] as const;
let view: (typeof VIEWS)[number] = "pairs";
let picked: number | undefined;

function drawTable(title: string, rows: Row[], among: Row[], counted: string[]) {
  // Without ludishtein, only one package may be left that can do a job, and then there is nothing to compare.
  const jobs = (ranking.jobs ?? []).filter(({ id }) => view === "all" || among.some((row) => id in row.jobs));
  // Packages without a rank have no overall score. On a narrow screen their column shows their first kind of task instead.
  const unranked = rows.every((row) => row.score === undefined);
  const firstKind = (row: Row) => (ranking.jobs ?? []).find(({ id }) => id in row.jobs);
  const kinds = [...new Set(rows.map(firstKind))];
  const oneKind = kinds.length === 1 ? kinds[0] : undefined;
  const head = (text: string, wide = false) => {
    const cell = element("th", text);
    cell.scope = "col";
    if (wide) cell.className = "wide";
    return cell;
  };
  const wide = (text: string) => {
    const cell = element("td", text);
    cell.className = "wide";
    return cell;
  };
  const overallHead = head(unranked ? (oneKind?.short[language()] ?? say("score")) : say("overall"));
  if (unranked) overallHead.className = "narrow-only";
  const columns = [
    head(say("rank")),
    head(say("package")),
    overallHead,
    ...jobs.map(({ id, name }) => {
      const cell = head(name[language()], true);
      if (!counted.includes(id)) cell.append(element("small", say("uncounted")));
      return cell;
    }),
    head(say("covered"), true),
    head(say("fastest"), true),
  ];
  const body = rows.flatMap((row) => {
    const name = element("span", row.name);
    name.className = "wide-only";
    const open = element("button", row.name);
    open.type = "button";
    open.className = "narrow-only fam-button";
    open.setAttribute("aria-expanded", "false");
    const header = element("th", name, open);
    header.scope = "row";
    const note = row.note?.[language()];
    if (note) header.append(element("small", note));
    const covered = `${row.covers.toLocaleString(language())}%`;
    const fastestIn = `${row.fastest.toLocaleString(language())}/${row.tests.toLocaleString(language())}`;
    const overall = element("td", times(row.score));
    const kind = firstKind(row);
    if (unranked && kind) {
      overall.className = "narrow-only";
      overall.textContent = times(row.jobs[kind.id]);
      if (!oneKind) overall.append(element("small", kind.short[language()]));
    }
    const line = element(
      "tr",
      element("td", row.rank === undefined ? "–" : String(row.rank)),
      header,
      overall,
      ...jobs.map(({ id }) => wide(times(row.jobs[id]))),
      wide(covered),
      wide(fastestIn),
    );
    const facts: [string, string][] = [
      ...jobs.map(({ id, name }): [string, string] => [name[language()], times(row.jobs[id])]),
      [say("covered"), covered],
      [say("fastest"), fastestIn],
    ];
    const all = element(
      "td",
      element("dl", ...facts.map(([term, value]) => element("div", element("dt", term), element("dd", value)))),
    );
    all.colSpan = 3;
    const detail = element("tr", all);
    detail.className = "detail";
    detail.hidden = true;
    line.addEventListener("click", () => {
      detail.hidden = !detail.hidden;
      open.setAttribute("aria-expanded", String(!detail.hidden));
    });
    if (row.ours) {
      line.dataset.ours = "";
      detail.dataset.ours = "";
    }
    return [line, detail];
  });
  return element(
    "table",
    element("caption", title),
    element("thead", element("tr", ...columns)),
    element("tbody", ...body),
  );
}

const count = (value: number) => value.toLocaleString(language());

/** Every package against every other. The grid is for wide screens; the table of one package is for all of them. */
function drawPairs(title: string, { names, rows }: { names: string[]; rows: (Pair | null)[][] }) {
  if (picked !== undefined && picked >= names.length) picked = undefined;
  const chosenAt = picked ?? 0;
  const pick = (at: number) => {
    picked = at;
    drawRanking();
  };
  const head = (text: string, scope: "col" | "row") => {
    const cell = element("th", text);
    cell.scope = scope;
    return cell;
  };
  const grid = element(
    "table",
    element("caption", title),
    element(
      "thead",
      element(
        "tr",
        element("td"),
        head(say("package"), "col"),
        ...names.map((name, at) => {
          const cell = head(String(at + 1), "col");
          cell.title = name;
          cell.setAttribute("aria-label", name);
          return cell;
        }),
      ),
    ),
    element(
      "tbody",
      ...rows.map((row, at) => {
        const open = element("button", names[at] as string);
        open.type = "button";
        open.className = "fam-chip";
        open.setAttribute("aria-pressed", String(at === picked));
        open.addEventListener("click", () => {
          pick(at);
          $("ranking").querySelectorAll<HTMLButtonElement>(".grid button")[at]?.focus();
        });
        const header = head("", "row");
        header.append(open);
        const line = element(
          "tr",
          element("td", String(at + 1)),
          header,
          ...row.map((pair, column) => {
            if (pair === null) return element("td", at === column ? "" : "–");
            const share = pair[0] / pair[1];
            // 0% and 100% are only for none and all of the tests.
            const percent = count(
              share === 0 || share === 1 ? share * 100 : Math.min(99, Math.max(1, Math.round(share * 100))),
            );
            const few = pair[1] < FEW;
            const cell = element("td", few ? `(${percent})` : percent);
            if (few) {
              cell.dataset.few = "";
              return cell;
            }
            cell.style.setProperty("--share", `${Math.round(Math.abs(share - 0.5) * 60)}%`);
            cell.dataset.more = share > 0.5 ? "faster" : share < 0.5 ? "slower" : "even";
            return cell;
          }),
        );
        if (names[at] === "ludishtein") line.dataset.ours = "";
        return line;
      }),
    ),
  );
  grid.className = "grid";
  const choose = element(
    "select",
    ...names.map((name, at) => {
      const option = element("option", name);
      option.value = String(at);
      option.selected = at === chosenAt;
      return option;
    }),
  );
  choose.setAttribute("aria-label", say("choose"));
  choose.addEventListener("change", () => {
    pick(Number(choose.value));
    $("ranking").querySelector("select")?.focus();
  });
  const label = element("label", element("span", say("choose")), choose);
  const one = element(
    "table",
    element("caption", say("against", { name: names[chosenAt] as string })),
    element("thead", element("tr", ...(["other", "fasterIn", "average"] as const).map((key) => head(say(key), "col")))),
    element(
      "tbody",
      ...(rows[chosenAt] as (Pair | null)[]).flatMap((pair, at) => {
        if (pair === null) return [];
        const [faster, shared, by] = pair;
        const size = Math.abs(by);
        const digits = size < 10 ? 2 : size < 100 ? 1 : 0;
        const n = size.toLocaleString(language(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
        const average = element("td", size === 1 ? say("same") : say(by > 0 ? "faster" : "slower", { n }));
        if (by < -1) average.className = "slower";
        return [
          element("tr", head(names[at] as string, "row"), element("td", `${count(faster)}/${count(shared)}`), average),
        ];
      }),
    ),
  );
  one.className = "one";
  const [shares, averaged] = [element("p", say("shares")), element("p", say("averaged"))];
  shares.className = "fam-fine wide-note";
  averaged.className = "fam-fine";
  // On a wide screen, the grid is enough until a package is chosen.
  if (picked === undefined) for (const later of [label, one, averaged]) later.classList.add("later");
  return [shares, grid, label, one, averaged];
}

/** Which neighbours in the ranking are too close to tell apart. */
function close(rows: Row[]) {
  const pairs = rows.flatMap((row, at) => {
    const before = rows[at - 1];
    return before?.score && row.score && row.score < before.score * 1.1
      ? [say("and", { one: before.name, other: row.name })]
      : [];
  });
  return pairs.length ? say("close", { pairs: pairs.join(language() === "ja" ? "、" : "; ") }) : undefined;
}

/** The packages without a rank that search a list faster than any with one: two names at the most. */
function searching(packages: Row[], partial: Row[]) {
  const best = Math.min(...packages.map((row) => row.jobs.list as number));
  const faster = partial
    .filter((row) => (row.jobs.list as number) < best)
    .sort((one, other) => (one.jobs.list as number) - (other.jobs.list as number));
  const names = [...new Set(faster.map(({ name }) => name.replace(/ \(.*\)$/, "")))].slice(0, 2);
  return names.length ? say("searching", { names: names.join(language() === "ja" ? "、" : ", ") }) : undefined;
}

export function drawRanking() {
  const table = ranking.languages.find(({ id }) => id === chosen);
  $("comparison").hidden = ranking.languages.length === 0;
  $("compare-heading").textContent = say("heading");
  $("draft").textContent = say(ranking.draft ? "draft" : "provisional");
  $("draft").hidden = !(ranking.draft || table?.provisional);
  $("languages").setAttribute("aria-label", say("language"));
  for (const button of $("languages").querySelectorAll("button"))
    button.setAttribute("aria-pressed", String(button.dataset.language === chosen));
  $("compared").setAttribute("aria-label", say("compared"));
  $("compared").hidden = table?.others === undefined;
  for (const button of $("compared").querySelectorAll("button")) {
    button.textContent = say(button.dataset.compared as Word);
    button.setAttribute("aria-pressed", String(button.dataset.compared === view));
  }
  const title = LANGUAGES[chosen] as string;
  if (table === undefined) $("ranking").replaceChildren(element("h3", title), element("p", say("none")));
  else {
    const others = view === "others" ? table.others : undefined;
    const { packages, partial, counted } = others ?? table;
    const all = [...packages, ...(partial ?? [])];
    const pairs = view === "pairs" ? table.pairs : undefined;
    const made: HTMLElement[] = pairs ? drawPairs(title, pairs) : [drawTable(title, packages, all, counted)];
    if (!pairs && partial?.length) made.push(drawTable(say("partial"), partial, all, counted));
    const date = new Date(table.date).toLocaleDateString(language(), { dateStyle: "long", timeZone: "UTC" });
    const machine = [table.machine, table.system, table.runtime].filter(Boolean).join(", ");
    const notes = [
      others && !pairs ? say("among") : undefined,
      others && !pairs ? searching(packages, partial ?? []) : undefined,
      pairs ? undefined : close(packages),
      say("measured", { machine, date }),
      say("named"),
    ];
    for (const text of [...notes, table.note?.[language()]]) {
      if (text === undefined) continue;
      const line = element("p", text);
      line.className = "fam-fine";
      made.push(line);
    }
    $("ranking").replaceChildren(...made);
  }
  const counted = (view === "others" ? table?.others?.counted : table?.counted) ?? [];
  const jobs = (ranking.jobs ?? []).filter(({ id }) => counted.includes(id));
  // The weights as the smallest whole parts.
  const by = jobs.reduce((found, { weight }) => {
    let [one, other] = [found, weight];
    while (other) [one, other] = [other, one % other];
    return one;
  }, 0);
  const weights = jobs
    .map(({ name, weight }) =>
      say("weight", { job: name[language()], parts: (weight / by).toLocaleString(language()) }),
    )
    .join(language() === "ja" ? "、" : ", ");
  $("scored").hidden = table === undefined || view === "pairs";
  $("scored-text").textContent = say("scored", { weights });
  $("scored-how").textContent = say("how");
}

export async function setUpRanking() {
  const follow = () => {
    const found = fromAddress();
    if (found?.[1] !== undefined && found[1] in LANGUAGES) chosen = found[1];
    view = VIEWS.find((one) => one === found?.[2]) ?? view;
    drawRanking();
    if (!found) return;
    // A ranking address includes the language and view after the tab name.
    if ($("compare").hidden) {
      const address = location.hash;
      $("tab-compare").click();
      history.replaceState(history.state, "", address);
    }
    $("comparison").scrollIntoView();
  };
  const keep = () => {
    history.replaceState(history.state, "", `#compare/${chosen}/${view}`);
    drawRanking();
  };
  addEventListener("hashchange", follow);
  addEventListener("popstate", follow);
  for (const button of $("languages").querySelectorAll("button")) {
    button.addEventListener("click", () => {
      chosen = button.dataset.language as string;
      picked = undefined;
      keep();
    });
  }
  for (const button of $("compared").querySelectorAll("button")) {
    button.addEventListener("click", () => {
      view = button.dataset.compared as typeof view;
      keep();
    });
  }
  ranking = (await (await fetch("overall.json")).json()) as Ranking;
  follow();
  if (location.hash === "#benchmarks") $("benchmarks").scrollIntoView();
}
