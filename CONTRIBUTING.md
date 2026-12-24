# Contributing

Bug reports and ideas go in the [issues](https://github.com/johnmorrisdotca/ludishtein-match/issues). If your package is in the benchmarks and there is a faster way to use it, please say so.

## The rules

- **No runtime dependencies.**
- **Correct results come first.** Every function is tested against a simple reference implementation in `test/slow.ts`. A change for speed must not change any result.
- **Original code only.** The methods come from published papers, which are listed in `docs/guides/references.md`. Do not copy code from another package, whatever its licence.
- **No benchmark figures by hand.** The tables, the graphs and the live graphs of the docs site are generated from `compare/results/`.
- **Every export has TSDoc with an `@example`**, which `pnpm docs:check` runs.
- **One language per guide.** Every guide in `docs/guides/` has a Japanese version in `docs/guides/ja/`. The README has both languages.
- **Ports.** The repository uses 9125 to 9149: 9125 for the demo and 9126 for the tests.

## Commands

```sh
pnpm install
pnpm check         # lint, build, types, tests with coverage thresholds, and the repository standard
pnpm docs:check    # the guides and every example in them
pnpm test:usage    # the package as npm packs it, installed somewhere else
pnpm test:demo     # the demo on phone and desktop screens, with accessibility checks
pnpm dev           # the demo and docs at http://127.0.0.1:9125/
pnpm bench         # the benchmarks; install the other packages first: npm ci --prefix compare --ignore-scripts
pnpm bench:all     # every benchmark, count and browser, and then the tables and graphs: half an hour on an idle computer
pnpm bench:write   # the tables and graphs, from the saved results
pnpm memory:write  # measures the tables of the page Complexity and memory use again
```

Add a line to `CHANGELOG.md` under **Unreleased** for every change.

## Releasing

Before each release, and whenever results or methods change, somebody who did not write the guides reads them the way a scientist would:

- Every term is defined, and means the same on every page.
- Every number is the one in its results file, and no claim goes further than what was measured.
- The method is described well enough for somebody else to repeat it, with its limits.
- Each source says what it is cited for.
- The comparison of the packages is among the first things on the home page, in the README and in the docs.

Bump `package.json` and `CITATION.cff`, move the changelog's Unreleased block under the version, push, and wait for CI. Then run the Release workflow from `main`. It publishes by npm trusted publishing, which names `release.yml`.
