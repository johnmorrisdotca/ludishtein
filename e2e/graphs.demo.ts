import { readdirSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import type { Cost, Every, Grid, Tests, Work } from "../demo/graphs/types.ts";

const data = <T = Tests>(name: string) => JSON.parse(readFileSync(`site/graphs/en/${name}.json`, "utf8")) as T;
/** A page as the documentation has it: the pictures, and the script that puts a graph in the place of each. */
async function open(
  page: Page,
  names: string[],
  { language = "en", script = "/graphs.js", folder = "/docs/images/", hash = "" } = {},
) {
  const pictures = names.map(
    (name) => `<h2 id="${name}">${name}</h2><p><img src="${folder}${name}.svg" alt="${name}" /></p>`,
  );
  await page.route("**/images/*", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>',
    }),
  );
  await page.route("**/a-page.html", (route) =>
    route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="${language}"><head><title>Graphs</title><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/family.css"></head><body><main style="padding:1rem;max-width:50rem"><h1>Graphs</h1>${pictures.join("")}</main><script type="module" src="${script}"></script></body></html>`,
    }),
  );
  await page.goto(`/a-page.html${hash}`);
}
const graph = (page: Page, name: string) => page.locator(`figure[data-graph="${name}"]`);
const press = (page: Page, name: string, words: string) =>
  graph(page, name).getByRole("button", { name: words, exact: true }).click();
/** Bars and dots can only be compared where every row has the same scale. */
const tracks = async (page: Page, name: string) =>
  new Set(
    await graph(page, name)
      .locator(".lg-track")
      .evaluateAll((all) => all.map((one) => Math.round(one.getBoundingClientRect().width))),
  );

const KINDS = [
  "every-test",
  "wait",
  "cores",
  "cost",
  "index-work",
  "measures",
  "growth",
  "limit",
  "found",
  "features",
  "overall-javascript",
];

for (const colorScheme of ["light", "dark"] as const)
  test(`every kind of graph is accessible and fits the page, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await open(page, KINDS);
    await expect(page.locator("figure.lg")).toHaveCount(KINDS.length);
    await expect(page.locator("main img")).toHaveCount(0);
    for (const name of ["wait", "cores", "measures", "limit", "found", "overall-javascript"])
      expect((await tracks(page, name)).size, name).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => ({ id, target })))).toEqual([]);
  });

test("a graph of shares says what they are shares of", async ({ page }) => {
  await open(page, ["found"]);
  await expect(graph(page, "found").locator(".lg-notes p").first()).toHaveText(
    "Share of the queries, higher is better.",
  );
});

test("a test opens with every package, the best first, and the way back", async ({ page }) => {
  const { tests, packages, groups } = data("measures");
  await open(page, ["measures"]);
  const figure = graph(page, "measures");
  await figure.getByRole("button", { name: "Hamming", exact: true }).click();
  const at = tests.findIndex(({ label, group }) => label === "Hamming" && groups[group].name === "Names");
  const best = packages
    .filter(({ values }) => values[at] !== null)
    .sort((a, b) => (a.values[at] as number) - (b.values[at] as number));
  await expect(figure.locator(".lg-bars li b")).toHaveText(best.map(({ name }) => name));
  await expect(figure.locator(".lg-finding")).toHaveText(tests[at].finding);
  await press(page, "measures", "Next test");
  await expect(figure.locator(".lg-finding")).toHaveText(tests[at + 1].finding);
  // The keyboard stays on the button that was pressed.
  await expect(figure.getByRole("button", { name: "Next test" })).toBeFocused();
  await figure.getByRole("button", { name: /^All \d+ tests$/ }).click();
  await expect(figure.locator(".lg-strip")).toHaveCount(tests.filter(({ group }) => group === tests[at].group).length);
});

test("the numbers sort by any column and are there as a file", async ({ page }) => {
  await open(page, ["measures"]);
  await press(page, "measures", "Hamming");
  await press(page, "measures", "Numbers");
  const table = graph(page, "measures").getByRole("table");
  const column = (at: number) => table.locator(`tbody tr > :nth-child(${at})`).allTextContents();
  const shown = async () => (await column(3)).map((words) => Number(words.replace(/[^\d.]/g, "")));
  await expect(table.locator("tbody th").first()).toBeVisible();
  expect(await shown()).toEqual((await shown()).toSorted((a, b) => a - b));
  await table.getByRole("button", { name: "Package" }).click();
  await expect(table.getByRole("columnheader", { name: "Package" })).toHaveAttribute("aria-sort", "ascending");
  const names = await column(1);
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  const time = table.getByRole("button", { name: "Nanoseconds for each pair" });
  await time.click();
  await time.click();
  const times = await shown();
  expect(times).toEqual(times.toSorted((a, b) => b - a));
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    graph(page, "measures").getByRole("link", { name: "Download as CSV" }).click(),
  ]);
  expect(file.suggestedFilename()).toBe("ludishtein-match-measures.csv");
  const lines = readFileSync(await file.path(), "utf8")
    .trim()
    .split("\r\n");
  expect(lines).toHaveLength(names.length + 1);
});

test("a package can be highlighted, and the pointer shows its values", async ({ page, isMobile }) => {
  await open(page, ["growth"]);
  const figure = graph(page, "growth");
  await figure.getByRole("combobox").selectOption("leven");
  await expect(figure.locator(".lg-line[data-lit]")).toHaveCount(1);
  if (isMobile) return;
  const box = await figure.locator("svg").boundingBox();
  if (!box) throw new Error("no graph");
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.6);
  await expect(figure.locator(".lg-tip")).toBeVisible();
  await expect(figure.locator(".lg-tip")).toContainText(/µs/);
});

test("Japanese pages have Japanese graphs", async ({ page }) => {
  await open(page, ["growth", "measures"], { language: "ja" });
  await expect(graph(page, "growth").getByRole("button", { name: "数値" })).toBeVisible();
  for (const row of await graph(page, "measures").locator(".lg-strip").all())
    await expect(row).toContainText(/ludishtein-match は(ほぼ同じ| [\d.,]+ 倍[速遅]い)/);
});

test("the picture stays where there is nothing to draw, and without scripts", async ({ page }) => {
  await open(page, ["growth", "not-a-graph"]);
  await expect(graph(page, "growth")).toBeVisible();
  await expect(page.locator("main img")).toHaveAttribute("alt", "not-a-graph");
  await open(page, ["growth"], { script: "/no-such-file.js" });
  await expect(page.locator("main img")).toHaveCount(1);
});

const drawings = readdirSync("docs/images/learn").filter((file) => file.endsWith(".svg"));
for (const colorScheme of ["light", "dark"] as const)
  for (const language of ["en", "ja"])
    test(`every teaching figure is drawn in the page, ${language}, ${colorScheme}`, async ({ page }) => {
      const files = drawings.filter((file) => file.endsWith(".ja.svg") === (language === "ja"));
      await page.emulateMedia({ colorScheme });
      await open(
        page,
        files.map((file) => file.slice(0, -4)),
        { language, folder: "/docs/images/learn/" },
      );
      const figures = page.locator("figure.lt");
      await expect(figures).toHaveCount(files.length);
      await expect(page.locator("main img")).toHaveCount(0);
      for (const [at, file] of files.entries()) {
        const figure = figures.nth(at);
        await expect(figure.getByRole("img")).toHaveAccessibleName(file.slice(0, -4));
        await expect(figure.locator("figcaption")).toHaveText(/\S/);
        // Every word of the drawing is inside it, also where the page's font is wider than the file's.
        const outside = await figure.locator("svg").evaluate((svg) => {
          const edge = svg.getBoundingClientRect();
          return [...svg.querySelectorAll("text")]
            .filter((text) => {
              const box = text.getBoundingClientRect();
              return (
                box.left < edge.left - 1 ||
                box.right > edge.right + 1 ||
                box.top < edge.top - 1 ||
                box.bottom > edge.bottom + 1
              );
            })
            .map((text) => text.textContent);
        });
        expect(outside, file).toEqual([]);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => ({ id, target })))).toEqual([]);
    });

test("a page beside its pictures has the graphs too", async ({ page }) => {
  await open(page, ["growth"], { folder: "images/" });
  await expect(graph(page, "growth")).toBeVisible();
});

test("a file that does not come, or holds something else, leaves its own picture and no other", async ({ page }) => {
  await page.route("**/graphs/en/growth.json", () => undefined);
  await page.route("**/graphs/en/limit.json", (route) => route.fulfill({ json: { kind: "tests" } }));
  await open(page, ["edits", "growth", "limit", "measures"]);
  await expect(page.locator("figure.lg")).toHaveCount(2);
  await expect(page.locator("main img")).toHaveCount(2);
});

const top = (page: Page, id: string) => page.locator(`#${id}`).evaluate((one) => one.getBoundingClientRect().top);

test("a link to a heading finds it after the graphs are drawn", async ({ page }) => {
  await open(page, ["edits", "measures", "growth", "wait"], { hash: "#growth" });
  await expect(page.locator("figure.lg")).toHaveCount(4);
  await expect.poll(() => top(page, "growth")).toBeCloseTo(0, 0);
});

test("a reader who has moved on is not taken back to the heading", async ({ page }) => {
  let answer: () => void = () => undefined;
  await page.route("**/graphs/en/wait.json", async (route) => {
    await new Promise<void>((done) => {
      answer = done;
    });
    await route.continue();
  });
  await open(page, ["edits", "measures", "growth", "wait"], { hash: "#measures" });
  await expect(page.locator("figure.lg")).toHaveCount(3);
  await expect.poll(() => top(page, "measures")).toBeCloseTo(0, 0);
  await page.mouse.move(200, 200);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => top(page, "measures")).toBeLessThan(-200);
  answer();
  await expect(graph(page, "wait")).toBeVisible();
  expect(await top(page, "measures")).toBeLessThan(-200);
});

test("the keyboard goes along with a test that is opened, and back to its name", async ({ page }) => {
  await open(page, ["measures"]);
  const name = graph(page, "measures").getByRole("button", { name: "Hamming", exact: true });
  await name.press("Enter");
  const back = graph(page, "measures").getByRole("button", { name: /^All \d+ tests$/ });
  await expect(back).toBeFocused();
  await back.press("Enter");
  await expect(name).toBeFocused();
});

test("those who hear a graph are told in every row who is faster", async ({ page }) => {
  await open(page, ["measures", "wait", "cores"]);
  const words = /ludishtein-match is (about the same|[\d.,]+× (faster|slower))/;
  for (const name of ["measures", "wait", "cores"])
    for (const row of await graph(page, name).locator(".lg-strip").all()) await expect(row).toContainText(words);
  await press(page, "measures", "Hamming");
  const others = graph(page, "measures").locator('.lg-bars li[data-sign]:not([data-sign="ours"])');
  for (const row of await others.all()) await expect(row).toContainText(words);
});

test("the numbers keep their order and their place when a package is highlighted", async ({ page }) => {
  await open(page, ["real-lists"]);
  await press(page, "real-lists", "Numbers");
  await press(page, "real-lists", "Package");
  const figure = graph(page, "real-lists");
  const names = await figure.locator("tbody th").allTextContents();
  await figure.locator(".lg-table").evaluate((one) => one.scrollTo(200, 0));
  await figure.getByRole("combobox").selectOption("leven");
  await expect(figure.locator("tr[data-lit]")).toHaveCount(1);
  expect(await figure.locator("tbody th").allTextContents()).toEqual(names);
  await expect(figure.getByRole("columnheader", { name: "Package" })).toHaveAttribute("aria-sort", "ascending");
  expect(await figure.locator(".lg-table").evaluate((one) => one.scrollLeft)).toBe(200);
});

test("percentages sort as numbers, those in brackets too, and empty cells come last", async ({ page }) => {
  await open(page, ["head-to-head-javascript", "features"]);
  await press(page, "head-to-head-javascript", "Numbers");
  await press(page, "head-to-head-javascript", "rapidfuzz-js");
  const grid = graph(page, "head-to-head-javascript");
  const at = data<Grid>("head-to-head-javascript").columns.findIndex(({ name }) => name === "rapidfuzz-js");
  const cells = await grid.locator(`tbody tr > :nth-child(${at + 2})`).allTextContents();
  const numbers = cells.map((words) => (/\d/.test(words) ? Number(words.replace(/[()]/g, "")) : 101));
  expect(cells.some((words) => words.startsWith("("))).toBe(true);
  expect(numbers).toEqual(numbers.toSorted((a, b) => a - b));
  await press(page, "features", "Numbers");
  await expect(graph(page, "features").locator(".lg-legend")).toContainText("Has it");
  await graph(page, "features").locator("thead button").nth(2).click();
  const marks = await graph(page, "features").locator("tbody tr > :nth-child(3)").allTextContents();
  expect(marks.join(" ").trim().split(" ")).not.toContain("");
});

test("a package that could not do some of the tests is not said to have done none", async ({ page }) => {
  const { failed, tests } = data("edits");
  const [{ name, why, test: at }] = failed;
  const n = failed.filter((one) => one.name === name && one.why === why).length;
  expect(n).toBeLessThan(tests.length);
  await open(page, ["edits"]);
  const notes = graph(page, "edits").locator(".lg-notes");
  await expect(notes).toContainText(`${name} could not do ${n} of ${tests.length}: "${why}".`);
  await press(page, "edits", tests[at].at as string);
  await expect(notes).toContainText(`${name} could not do it: "${why}".`);
});

test("lines have the signs of the legend and the number of the last test", async ({ page }) => {
  const [damerau, ratios] = ["their-benchmark-fastest-damerau-levenshtein", "their-benchmark-rapidfuzz-ratios"];
  await open(page, ["edits", damerau, ratios]);
  const line = (name: string, sign: string) => graph(page, name).locator(`.lg-line[data-sign="${sign}"]`);
  await expect(line("edits", "all-cores").locator("path")).toHaveCount(1);
  await expect(line("edits", "one-at-a-time").locator(".lg-hollow")).toHaveCount(1);
  const wrong = data(damerau).packages.flatMap((one) => one.wrong ?? []);
  expect(wrong.length).toBeGreaterThan(0);
  await expect(line(damerau, "other").locator(".lg-hollow")).toHaveCount(wrong.length);
  const last = data(ratios)
    .tests.filter(({ group }) => group === 0)
    .at(-1)?.x;
  await expect(graph(page, ratios).locator("svg").getByText(String(last), { exact: true })).toHaveCount(1);
});

test("results that differ are marked in the file and at the pointer", async ({ page, isMobile }) => {
  const name = "their-benchmark-fastest-damerau-levenshtein";
  const { packages, tests } = data(name);
  const one = packages.find(({ wrong }) => wrong) as (typeof packages)[number];
  await open(page, [name]);
  await press(page, name, "Numbers");
  const file = await graph(page, name).getByRole("link", { name: "Download as CSV" }).getAttribute("href");
  const [head, ...lines] = decodeURIComponent(file ?? "").split("\r\n");
  expect(head).toMatch(/"Some results differ"$/);
  const labels = one.wrong?.map((at) => tests[at].label).join("; ");
  expect(lines.find((words) => words.startsWith(`"${one.name}"`))).toMatch(new RegExp(`"${labels}"$`));
  if (isMobile) return;
  await press(page, name, "Graph");
  await press(page, name, "4");
  await graph(page, name).locator(".lg-bars li", { hasText: one.name }).hover();
  await expect(graph(page, name).locator(".lg-tip")).toContainText("Some of its results were different.");
});

test("every test is a dot, and the numbers have the slowest first", async ({ page }) => {
  const { tests, rivals } = data<Every>("every-test");
  await open(page, ["every-test"]);
  const figure = graph(page, "every-test");
  const testsWith = (of: number[]) => tests.filter(({ others }) => others.some(([name]) => of.includes(name)));
  const dots = figure.locator("svg :is(.lg-faster, .lg-same, .lg-slower)");
  await expect(dots).toHaveCount(testsWith(rivals[0].of).length);
  await figure.getByRole("combobox").first().selectOption(rivals[1].name);
  await expect(dots).toHaveCount(testsWith(rivals[1].of).length);
  const slider = figure.getByRole("slider");
  await slider.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", /slower$/);
  await expect(figure.locator(".lg-tip")).toBeVisible();
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", /faster$/);
  await press(page, "every-test", "Numbers");
  await expect(figure.locator("tbody tr").first().locator("[data-slower]")).toContainText("slower");
});

test("each cost has its own finding, scale and numbers", async ({ page }) => {
  const { views } = data<Cost>("cost");
  await open(page, ["cost", "cost-download"]);
  const finding = graph(page, "cost").locator(".lg-finding");
  await expect(finding).toHaveText(views[0].finding);
  await expect(graph(page, "cost-download").locator(".lg-finding")).toHaveText(views[1].finding);
  for (const { name, finding: words, columns } of views) {
    await press(page, "cost", name);
    await expect(finding).toHaveText(words);
    await press(page, "cost", "Numbers");
    await expect(graph(page, "cost").getByRole("columnheader")).toHaveCount(columns.length + 3);
    await press(page, "cost", "Graph");
  }
  const slider = graph(page, "cost").getByRole("slider");
  await slider.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", /^ludishtein-match, /);
});

test("the worst case of the index has a button of its own", async ({ page }) => {
  const { views, rows } = data<Work>("index-work");
  await open(page, ["index-work"]);
  const figure = graph(page, "index-work");
  await expect(figure.locator(".lg-notes")).toContainText("their places are random. Only their number is real");
  await press(page, "index-work", "The worst case");
  await expect(figure.locator(".lg-finding")).toHaveText(views.at(-1)?.finding ?? "");
  await expect(figure.locator(".lg-every")).toHaveCount(1);
  await press(page, "index-work", "Numbers");
  await expect(figure.locator("tbody tr")).toHaveCount(rows.length);
  await expect(figure.locator("tr[data-lit]")).toHaveCount(1);
});
