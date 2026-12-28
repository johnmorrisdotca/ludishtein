import { existsSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const headline = JSON.parse(readFileSync("demo/headline.json", "utf8")) as {
  machine: string;
  others: { name: string; factor: number }[];
};

const accessible = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    violations.flatMap(({ id, nodes }) => nodes.map(({ target, failureSummary }) => ({ id, target, failureSummary }))),
  ).toEqual([]);
};
const fits = async (page: Page) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(0);
const tab = (page: Page, id: string) => page.locator(`[data-family-tabs] #tab-${id}`);
const typed = (page: Page) => page.getByRole("textbox", { name: "Type a word" });
const TIME = /^[\d,.]+ µs to find the closest of [\d,]+ words, measured in your browser\.$/;

test("the result is there before the dictionary has loaded, and typing works once it is", async ({ page, context }) => {
  const { promise: held, resolve: release } = Promise.withResolvers<void>();
  await context.route("**/dictionary.txt.gz", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("./");
  await expect(typed(page)).toHaveValue("ludacrous");
  await expect(page.locator("#mean")).toHaveText("Did you mean ludicrous?");
  await expect(page.locator("#suggestions li")).toHaveText([
    "audacious 2 edits",
    "lucrous 2 edits",
    "lutaceous 2 edits",
    "rudaceous 2 edits",
  ]);
  await expect(page.locator("#marks .wrong")).toHaveText("a");
  await expect(page.locator("#mean .right")).toHaveText("i");
  await expect(page.locator("#timing")).toHaveText("Loading the word list…");
  await typed(page).fill("definately");
  release();
  await expect(page.locator("#mean")).toHaveText("Did you mean definitely?");
  await expect(page.locator("#timing")).toHaveText(TIME);
  await expect(page.locator("#timing")).toContainText("527,291 words");
});

test("the typos to press give the right words, in every list", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("./");
  for (const [list, words] of [
    [
      "English words",
      {
        ludacrous: "ludicrous",
        definately: "definitely",
        tyranosaurus: "tyrannosaurus",
        onomatopeia: "onomatopoeia",
        supercalifragalistic: "supercalifragilistic",
        karoke: "karaoke",
        mischevious: "mischievous",
        seperate: "separate",
      },
    ],
    [
      "Japanese words",
      {
        コミニュケーション: "コミュニケーション",
        シュミレーション: "シミュレーション",
        ふいんき: "ふんいき",
        ありがとお: "ありがとう",
      },
    ],
    [
      "Countries",
      {
        Kyrgistan: "Kyrgyzstan",
        Lichtenstien: "Liechtenstein",
        Phillipines: "Philippines",
        Madagasgar: "Madagascar",
        Khazakstan: "Kazakhstan",
      },
    ],
    [
      "CSS colours",
      { rebecapurple: "rebeccapurple", cornflourblue: "cornflowerblue", papayawip: "papayawhip", tomatoe: "tomato" },
    ],
    ["git commands", { chekcout: "checkout", comit: "commit", rebaes: "rebase", blaim: "blame" }],
  ] as const) {
    await page.locator("#lists").getByRole("button", { name: list }).click();
    await expect(page.locator("#typos button")).toHaveText(Object.keys(words));
    for (const [typo, word] of Object.entries(words)) {
      await page.locator("#typos").getByRole("button", { name: typo, exact: true }).click();
      await expect(typed(page)).toHaveValue(typo);
      await expect(page.locator("#mean")).toHaveText(`Did you mean ${word}?`);
      await expect(page.locator("#timing")).toHaveText(TIME);
    }
  }
});

test("typing, the line of code, and the two options", async ({ page }) => {
  await page.goto("./");
  await page.locator("#lists").getByRole("button", { name: "git commands" }).click();
  await typed(page).fill("tga");
  await expect(page.locator("#mean")).toHaveText("Did you mean tag?");
  await expect(page.locator("#code")).toHaveText(
    'const didYouMean = matcher(commands, { swaps: true });\ndidYouMean("tga", 1);\ndidYouMean.search("tga", 5, 1);',
  );
  await page.getByRole("button", { name: "Swaps count as one edit" }).click();
  await expect(page.locator("#mean")).not.toHaveText("Did you mean tag?");
  await typed(page).fill("qqqqqqqqqq");
  await expect(page.locator("#mean")).toHaveText("No close match.");
  await typed(page).fill("");
  await expect(page.locator("#mean")).toHaveText("Type a word to try it.");
  await page.locator("#lists").getByRole("button", { name: "Countries" }).click();
  await typed(page).fill("cote d'ivoire");
  await expect(page.locator("#mean")).toHaveText("No close match.");
  await page.getByRole("button", { name: "Ignore case and accents" }).click();
  await expect(page.locator("#mean")).toHaveText("Côte d'Ivoire is in the list.");
  await expect(page.locator("#code")).toContainText("matcher(countries, { normalize: fold });");
});

test("the factors on the page are those of headline.json", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#headline li")).toHaveCount(headline.others.length);
  for (const [at, { name, factor }] of headline.others.entries()) {
    const row = page.locator("#headline li").nth(at);
    await expect(row).toContainText(name);
    await expect(row.locator("b")).toHaveText(
      `${factor.toLocaleString("en", { minimumFractionDigits: factor < 10 ? 1 : 0 })}×`,
    );
  }
  await expect(page.locator("#measured")).toContainText(headline.machine);
});

test("the install commands copy, and each language has its own", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("./");
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  await tab(page, "use").click();
  await page.locator("#use .fam-install").getByRole("button", { name: "Copy" }).click();
  await expect(page.locator("#use .fam-install button")).toHaveText("Copied");
  expect(await clipboard()).toBe("npm install @johnmorrisdotca/ludishtein");
  for (const [way, command] of [
    ["pnpm", "pnpm add @johnmorrisdotca/ludishtein"],
    ["Yarn", "yarn add @johnmorrisdotca/ludishtein"],
    ["Bun", "bun add @johnmorrisdotca/ludishtein"],
    ["Deno", "deno add npm:@johnmorrisdotca/ludishtein"],
    ["Python", "pip install ludishtein"],
    ["Rust", "cargo add ludishtein"],
  ] as const) {
    await page.locator("#managers").getByRole("button", { name: way, exact: true }).click();
    await expect(page.locator("#command")).toHaveText(command);
  }
  await page.locator("#copy-command").click();
  expect(await clipboard()).toBe("cargo add ludishtein");
  await page.locator("#managers").getByRole("button", { name: "C++" }).click();
  await expect(page.locator("#command")).toContainText("git clone https://github.com/johnmorrisdotca/ludishtein");
  await page.locator("#managers").getByRole("button", { name: "Script tag" }).click();
  await expect(page.locator("#command")).toContainText("cdn.jsdelivr.net");
  await expect(page.locator("#example-box")).toBeHidden();
});

test("duplicates are found, and the limit and the entries change them", async ({ page }) => {
  await page.goto("./");
  await page.locator("[data-family-tabs]").getByRole("tab", { name: "Duplicates" }).click();
  const pairs = page.locator("#pairs li");
  await expect(pairs.filter({ hasText: "Jon Smith and John Smith" })).toContainText("1 edit · lines 1 and 3");
  await expect(pairs.filter({ hasText: "Marie Tremblay and Marie Tremblay" })).toContainText("exact match");
  await expect(page.locator("#found")).toHaveText("3 pairs found");
  await page.getByLabel("One entry per line").fill("abcdef\n\nabcxyz");
  await expect(page.locator("#found")).toHaveText("No near-duplicates.");
  await page.locator("#limits").getByRole("button", { name: "3" }).click();
  await expect(pairs).toHaveText(["abcdef and abcxyz3 edits · lines 1 and 3"]);
  await page.goto("./#find");
  await expect(typed(page)).toBeVisible();
  await page.goto("./#duplicates");
  await expect(page.locator("#entries")).toBeVisible();
});

for (const [group, name, rows] of [
  ["lists", "Word lists", 6],
  ["strings", "Two strings", 9],
  ["scores", "Scores", 5],
  ["theirs", "Other packages' tests", 4],
] as const) {
  test(`every test under ${name} runs, and ours gives the results the others give`, async ({ page }, info) => {
    test.skip(info.project.name === "phone", "The same tests as on the desk.");
    test.setTimeout(240_000);
    await page.goto("./#benchmarks");
    const section = page.locator(`#board section[data-group="${group}"]`);
    await expect(section.locator("li")).toHaveCount(rows);
    const count = await section.locator(".cell").count();
    await section.getByRole("button", { name: `Run these: ${name}` }).click();
    await expect(page.locator("#status")).toContainText(`of ${count})`);
    await expect(page.locator("#status")).toHaveText(
      new RegExp(`^On your computer, fastest in \\d+ of ${count} tests\\.$`),
      { timeout: 220_000 },
    );
    for (const cell of await section.locator(".cell").all()) {
      await expect(cell.locator("b")).toHaveText(/^(same speed|[\d,.]+×|\d+(nd|rd|th), [\d,.]+× slower)$/);
      await cell.click();
      await expect(page.locator("#bars li[data-ours]")).toHaveCount(1);
      await expect(page.locator("#chosen-note")).not.toContainText("ludishtein returned other results");
    }
    await page.screenshot({
      fullPage: info.project.name === "desk",
      scale: "css",
      path: info.outputPath("benchmarks.png"),
    });
  });
}

test("the benchmarks arrive with every result on one board, and say where they were recorded", async ({ page }) => {
  await page.goto("./#benchmarks");
  await expect(page.locator("#status")).toHaveText(/^Fastest in \d+ of 72 tests\.$/);
  await expect(page.locator("#board .cell")).toHaveCount(72);
  await expect(page.locator('#board .cell[data-first="true"], #board .cell[data-first="false"]')).toHaveCount(72);
  for (const result of await page.locator("#board .cell b").allTextContents()) expect(result).toMatch(/\d×|same speed/);
  await expect(page.locator("#chosen-note")).toHaveText(/Recorded on an .+ with Chromium \d+, .+ 20\d\d\.$/);
});

test("one test runs on its own, and shows its bars and factors", async ({ page }, info) => {
  await page.goto("./#benchmarks");
  const cell = page.locator(".cell").first();
  await expect(cell).toHaveAccessibleName(/^20,000 English words, 1 edit [\d,.]+×$/);
  await page.locator(".cell").nth(2).click();
  await expect(page.getByRole("heading", { name: "46,000 Japanese words, 1 edit" })).toBeVisible();
  await cell.click();
  await expect(cell).toBeFocused();
  await page.getByRole("button", { name: "Run this test" }).click();
  await expect(page.locator("#status")).toHaveText(/^On your computer, fastest in [01] of 1 tests\.$/, {
    timeout: 60_000,
  });
  await expect(page.getByRole("heading", { name: "20,000 English words, 1 edit" })).toBeVisible();
  await expect(page.locator("#chosen-note")).toHaveText(
    "Lookups a second. All 8 returned the same results. Run on your computer.",
  );
  await expect(page.locator("#bars li")).toHaveCount(8);
  await expect(page.locator("#factors li")).toHaveCount(7);
  await fits(page);
  await accessible(page);
  await page.screenshot({ fullPage: info.project.name === "desk", scale: "css", path: info.outputPath("one.png") });
});

test("the benchmarks stop when asked", async ({ page }) => {
  await page.goto("./#benchmarks");
  await page.getByRole("button", { name: "Run every test" }).click();
  await expect(page.locator("#status")).toContainText("(1 of 72)");
  await expect(page.getByRole("button", { name: "Run these: Scores" })).toBeDisabled();
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("button", { name: "Run every test" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Run these: Scores" })).toBeEnabled();
});

test("the links at the top lead where they say", async ({ page }, info) => {
  await page.goto("./");
  const top = page.getByRole("navigation", { name: "Site" });
  const phone = info.project.name === "phone";
  const menu = page.locator("kazoku-menu.fam-menu");
  const links = phone ? menu.locator(".fam-menu-pages > a") : page.locator("header nav > a");
  const open = () => top.getByRole("button", { name: "Menu" }).click();
  await expect(page.locator("header h1")).toHaveText("Ludishtein ルーディシュタイン");
  await expect(page.locator("header .slogan")).toHaveText("Fuzzy matching in microseconds, even in a long list.");
  await expect(page.locator('header [data-say="pitch"]')).toContainText("Finds the closest word");
  await expect(tab(page, "try")).toHaveText("Did you mean?");
  // The theme and the links to GitHub and npm are in the one Menu, as on every site of the family.
  await expect(page.getByRole("radio", { name: "Dark" }).or(page.getByRole("button", { name: "Dark" }))).toBeHidden();
  await open();
  await expect(links).toHaveText(["Compare", "Docs", "Benchmarks", "Learn"]);
  await expect(page.locator("kazoku-theme-switch")).toBeVisible();
  await expect(menu.locator(".fam-menu-links > a")).toHaveText(["GitHub", "npm"]);
  await page.keyboard.press("Escape");
  await expect(page.locator("kazoku-theme-switch")).toBeHidden();
  if (phone) await open();
  await links.filter({ hasText: "Benchmarks" }).click();
  await expect(tab(page, "compare")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#benchmarks")).toBeInViewport();
  await expect(page.locator("#board .cell")).toHaveCount(72);
});

test("the page shows what the package does, and its links lead to pages in the same language", async ({ page }) => {
  for (const [lang, folder] of [
    ["en", "docs"],
    ["ja", "docs/ja"],
  ] as const) {
    await page.goto(`./?lang=${lang}`);
    await expect(tab(page, "try")).toHaveText(lang === "ja" ? "もしかして" : "Did you mean?");
    await expect(tab(page, "duplicates")).toHaveText(lang === "ja" ? "重複を探す" : "Duplicates");
    await tab(page, "works").click();
    await expect(page.locator(".jobs > li")).toHaveCount(6);
    await expect(page.locator("#card-twice li[data-twice]")).toHaveCount(2);
    await expect(page.locator("#card-score b")).toHaveText("100");
    await expect(page.locator("#card-measures dd")).toHaveText(["3", "3", "5", "0.746", "0.746", "62"]);
    await expect(page.locator("#card-diff ins")).toHaveText(["u", "a"]);
    await expect(page.locator("#card-fold b")).toHaveText("Québec");
    await expect(page.locator("#card-japanese b")).toHaveText("こんにちは");
    for (const figure of await page.locator(".figures img").all()) {
      await figure.scrollIntoViewIfNeeded();
      await expect.poll(() => figure.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
      await expect(figure).toHaveAttribute("src", lang === "ja" ? /\.ja\.svg$/ : /[^a]\.svg$/);
    }
    await tab(page, "use").click();
    await expect(page.locator("#use .reading")).toBeVisible();
    for (const link of await page.locator("[data-guide]").all()) {
      const slug = await link.getAttribute("data-guide");
      expect(await link.getAttribute("href")).toMatch(new RegExp(`^${folder}/guides/${slug}\\.html(#.+)?$`));
      expect(existsSync(`docs/guides/${slug}.md`), `docs/guides/${slug}.md`).toBe(true);
    }
    for (const link of await page.locator("[data-anchor]").all()) {
      const slug = await link.getAttribute("data-guide");
      const headings = readFileSync(`docs/guides/${lang === "ja" ? "ja/" : ""}${slug}.md`, "utf8")
        .split("\n")
        .filter((line) => line.startsWith("## "))
        .map((line) => line.slice(3).toLowerCase().replaceAll(" ", "-"));
      expect(headings).toContain((await link.getAttribute("href"))?.split("#")[1]);
    }
    expect(await page.locator("body").textContent()).not.toMatch(/\braces?\b|レース|速さ比べ/i);
  }
});

test("nothing leaves the page", async ({ page, context, baseURL }) => {
  const away: string[] = [];
  context.on("request", (request) => {
    if (!request.url().startsWith(baseURL ?? "") && !request.url().startsWith("data:")) away.push(request.url());
  });
  await page.goto("./");
  await typed(page).fill("definately");
  await expect(page.locator("#mean")).toHaveText("Did you mean definitely?");
  await expect(page.locator("#timing")).toHaveText(TIME);
  expect(away).toEqual([]);
});

test("the licences of the other packages are in one file, linked from the credits", async ({ page, request }) => {
  await page.goto("./");
  await expect(page.locator(".fam-foot .fam-notes")).toContainText("SCOWL");
  await expect(page.locator(".fam-foot").getByRole("link", { name: "Data and credits" })).toHaveAttribute(
    "href",
    /licences\.txt$/,
  );
  const text = await (await request.get("licences.txt")).text();
  for (const name of [
    "@3leaps/string-metrics-wasm",
    "fastest-levenshtein",
    "js-levenshtein",
    "leven",
    "levenjs",
    "mnemonist",
    "rapidfuzz-js",
    "ukkonen",
  ])
    expect(text).toContain(`${name} `);
});

test("fits at 360 pixels, on every tab", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const lang of ["en", "ja"]) {
    await page.goto(`./?lang=${lang}`);
    await expect(page.locator("#timing b")).toBeVisible();
    for (const id of ["try", "works", "compare", "duplicates", "more", "use"]) {
      await tab(page, id).click();
      await fits(page);
    }
  }
});

for (const scheme of ["light", "dark"] as const) {
  for (const lang of ["en", "ja"] as const) {
    test(`the page in ${lang}, ${scheme}, fits and passes axe`, async ({ page }, info) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(`./?lang=${lang}`);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator("#timing b")).toBeVisible();
      for (const id of ["try", "works", "compare", "duplicates", "more", "use"]) {
        await tab(page, id).click();
        await page.screenshot({
          fullPage: info.project.name === "desk",
          scale: "css",
          path: info.outputPath(`${id}.png`),
        });
        await fits(page);
        await accessible(page);
      }
    });
  }
}

test("the packages are compared in the Compare tab, in three kinds of table for each language", async ({
  page,
}, info) => {
  type Ranked = { packages: unknown[]; partial?: unknown[] };
  const { languages } = (await (await page.request.get("overall.json")).json()) as {
    languages: (Ranked & { id: string; others: Ranked; pairs: { names: string[]; rows: unknown[][] } })[];
  };
  test.skip(languages.length === 0, "There are no rankings in this build.");
  await page.goto("./");
  await tab(page, "compare").click();
  await expect(page.getByRole("heading", { name: "How the packages compare" })).toBeInViewport();
  const rows = page.locator("#ranking tbody tr:not(.detail)");
  for (const [id, title] of [
    ["javascript", "JavaScript/TypeScript"],
    ["python", "Python"],
    ["cpp", "C++"],
    ["rust", "Rust"],
  ] as const) {
    await page.locator("#languages").getByRole("button", { name: title }).click();
    const table = languages.find((one) => one.id === id);
    if (table === undefined) {
      await expect(page.locator("#ranking")).toHaveText(`${title}No results yet.`);
      continue;
    }
    for (const [view, name] of [
      ["others", "Without ludishtein"],
      ["all", "Overall ranking"],
      ["pairs", "Head to head"],
    ] as const) {
      await page.locator("#compared").getByRole("button", { name }).click();
      expect(page.url()).toContain(`#compare/${id}/${view}`);
      if (view === "pairs") {
        const { names, rows: found } = table.pairs;
        if (info.project.name === "phone") await page.getByLabel("Package", { exact: true }).selectOption("1");
        else await page.locator("#ranking .grid").getByRole("button", { name: names[1], exact: true }).click();
        await expect(page.locator("#ranking .one caption")).toHaveText(`${names[1]} against each other package`);
        await expect(page.locator("#ranking .one tbody tr")).toHaveCount(
          (found[1] as unknown[]).filter(Boolean).length,
        );
      } else {
        const { packages, partial = [] } = view === "others" ? table.others : table;
        await expect(rows).toHaveCount(packages.length + partial.length);
        await expect(page.locator("#ranking tr[data-ours]:not(.detail)")).toHaveCount(view === "others" ? 0 : 1);
      }
      await fits(page);
    }
  }
  await accessible(page);
  await page.goto("./#compare/rust/all");
  await expect(page.locator("#languages").getByRole("button", { name: "Rust" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  if (info.project.name === "phone" && languages.some((one) => one.id === "rust")) {
    const open = page.locator("#ranking").getByRole("button", { name: "ludishtein" });
    await open.click();
    await expect(open).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#ranking tr.detail").first()).toContainText("Closest word in a list");
  }
  await accessible(page);
  await tab(page, "try").click();
  await page.goto("./#benchmarks/python/pairs");
  await expect(tab(page, "compare")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator('#languages [data-language="python"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('#compared [data-compared="pairs"]')).toHaveAttribute("aria-pressed", "true");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the page says what needs it, and links to the documentation", async ({ page }) => {
    await page.goto("/");
    // Playwright's text locators skip what is inside noscript.
    await expect(page.locator("noscript p")).toContainText("need JavaScript");
    await expect(page.locator("noscript p")).toBeVisible();
    await expect(page.locator('noscript a[href="docs/"]')).toBeVisible();
    await expect(page.locator('noscript a[href="docs/ja/"]')).toBeVisible();
  });
});
