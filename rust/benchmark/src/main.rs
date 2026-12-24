//! Benchmarks of ludishtein-match and the other crates that do the same jobs. Everything runs on one thread.
//!
//!   cargo run --release --manifest-path rust/benchmark/Cargo.toml -- pairs limits list duplicates scores ranking edits
//!
//!   scores           every distance, similarity and ratio of two words, names, sentences or paragraphs
//!   ranking          the names of a list with the highest scores
//!   edits            the edit operations that turn one string into another
//!   pairs            the distance between two strings
//!   limits           the same when only distances up to a limit matter
//!   list             the closest word in lists of generated words
//!   words            the same in lists of real words: your own with --words, or the two that `pnpm site` makes
//!   duplicates       every pair of names that are close to each other
//!
//!   --swaps          count a swap of two adjacent characters as one edit
//!   --words <file>   your own list for `words`, one word to a line, or several files with commas between them
//!   --only <crate>   compare with one other crate, or with two and a comma between them
//!   --tests <text>   only the tests of two strings and of names with this text in their names, or with one of several
//!   --json           print the results as JSON
//!
//! How it stays fair:
//!
//! - The crates take turns of a few milliseconds each, so other work on the computer slows down all of them.
//! - Only the processor time of this thread counts, and every result is the median of up to 15 turns.
//! - There are up to 20,000 different queries, from a fixed seed, and at least 1,000 different pairs in every test of
//!   two strings. With only a hundred, the processor learns them. Crates that take more than a millisecond for each
//!   pair get 100 or more, because learning makes no difference there.
//! - Every result of another crate is compared with ours. Before that, ours are compared with those of a simple
//!   reference implementation: all distances, limits and edits of two strings, the first 100 pairs of each score (12
//!   for paragraphs), the first 100 queries of each list of words and the first 10 of each ranking, and every pair of
//!   names in a list of 1,000.
//! - Each crate is used the fastest way its documentation gives. One without a search of its own gets a loop that skips
//!   words of the wrong length and lowers the limit after each match.

mod distances;
mod duplicates;
mod edits;
mod lists;
mod measure;
#[path = "../../tests/reference/plain.rs"]
mod plain;
mod rankings;
mod report;
mod scores;
mod tasks;

use std::ops::Range;

use edits::Edits;
use measure::{differences, measure, PAIRS};
use rankings::Best;
use report::Report;

/// What is asked for on the command line.
struct Asked(Vec<String>);

impl Asked {
    fn has(&self, name: &str) -> bool {
        self.0.iter().any(|arg| arg == name)
    }

    fn value(&self, option: &str) -> Option<&str> {
        let at = self.0.iter().position(|arg| arg == option)?;
        self.0.get(at + 1).map(String::as_str)
    }

    /// Without the name of any group, all are asked for.
    fn group(&self, name: &str) -> bool {
        const GROUPS: [&str; 8] = ["pairs", "limits", "list", "words", "duplicates", "scores", "ranking", "edits"];
        self.has(name) || !GROUPS.iter().any(|group| self.has(group))
    }

    /// What comes after a comma in the name of a package says how it is used.
    fn package(&self, name: &str) -> bool {
        let name = name.split(',').next().unwrap_or(name);
        name == "ludishtein-match" || self.value("--only").is_none_or(|only| only.split(',').any(|one| one == name))
    }

    fn test(&self, name: &str) -> bool {
        self.value("--tests").is_none_or(|tests| tests.split(',').any(|one| name.contains(one)))
    }
}

type Group = (&'static str, fn(&Asked, &mut Report));

fn main() {
    let asked = Asked(std::env::args().skip(1).collect());
    let mut report = Report::new(asked.has("--json"));
    let groups: [Group; 8] = [
        ("pairs", pairs),
        ("limits", limits),
        ("list", generated_lists),
        ("words", real_lists),
        ("duplicates", near_duplicates),
        ("scores", all_scores),
        ("ranking", all_rankings),
        ("edits", all_edits),
    ];
    for (name, run) in groups {
        if asked.group(name) {
            run(&asked, &mut report);
        }
    }
    report.finish();
}

fn kind_of(alike: bool) -> &'static str {
    if alike {
        "typing mistakes"
    } else {
        "random"
    }
}

fn pairs(asked: &Asked, report: &mut Report) {
    const TESTS: [(usize, usize); 7] =
        [(4, 20_000), (8, 20_000), (16, 20_000), (31, 20_000), (64, 10_000), (256, 8_000), (1024, 1_100)];
    let swaps = asked.has("--swaps");
    for alike in [false, true] {
        for (length, count) in TESTS {
            let name = format!("{length} letters, {}", kind_of(alike));
            if !asked.test(&name) {
                continue;
            }
            let pairs = tasks::pairs(length, alike, count);
            let right: Vec<usize> = pairs.iter().map(|(a, b)| plain::table(a, b, swaps)).collect();
            let packages = distances::pairs(&pairs, swaps, &|name| asked.package(name));
            let results = measure(&packages, count, PAIRS, |_, some, found| differences(found, &right[some]));
            report.add("pairs", &name, swaps, &results);
        }
    }
}

fn limits(asked: &Asked, report: &mut Report) {
    let swaps = asked.has("--swaps");
    for alike in [false, true] {
        for (length, max, count) in [(8, 2, 20_000), (31, 3, 20_000), (256, 16, 8_000), (1024, 64, 1_100)] {
            let name = format!("{length} letters, {}, no more than {max}", kind_of(alike));
            if !asked.test(&name) {
                continue;
            }
            let pairs = tasks::pairs(length, alike, count);
            let right: Vec<Option<usize>> =
                pairs.iter().map(|(a, b)| distances::if_within(plain::table(a, b, swaps), max)).collect();
            let packages = distances::limits(&pairs, max, swaps, &|name| asked.package(name));
            let results = measure(&packages, count, PAIRS, |_, some, found| differences(found, &right[some]));
            report.add("limits", &name, swaps, &results);
        }
    }
}

fn generated_lists(asked: &Asked, report: &mut Report) {
    for size in [1_000, 10_000, 100_000] {
        list(asked, report, "list", &format!("{size} words"), &tasks::list(size));
    }
}

fn real_lists(asked: &Asked, report: &mut Report) {
    const SITE: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../site/");
    let own = asked.value("--words");
    let files = own.map_or_else(|| format!("{SITE}english.txt,{SITE}japanese.txt"), String::from);
    for path in files.split(',') {
        let words = match tasks::file(path) {
            Ok(words) => words,
            Err(error) if own.is_none() => {
                eprintln!("{path}: {error}. `pnpm site` makes this list, and --words takes one of your own.");
                continue;
            }
            Err(error) => panic!("{path}: {error}"),
        };
        let file = path.rsplit('/').next().unwrap_or(path);
        list(asked, report, "words", &format!("{} words of {file}", words.words.len()), &words);
    }
}

fn list(asked: &Asked, report: &mut Report, group: &str, name: &str, tasks::List { words, typed }: &tasks::List) {
    let swaps = asked.has("--swaps");
    for limit in [1, 2] {
        let packages = lists::list(words, typed, limit, swaps, &|name| asked.package(name));
        let ours = (packages[0].run)(0..typed.len());
        for (typed, ours) in typed.iter().zip(&ours).take(100) {
            // A letter of these words has three bytes at most.
            let near = words.iter().enumerate().filter(|(_, word)| word.len().abs_diff(typed.len()) <= limit * 3);
            let right = near.map(|(index, word)| (plain::table(typed, word, swaps), index)).min();
            let right = right.filter(|one| one.0 <= limit).map(|(edits, index)| (index, edits));
            assert_eq!(*ours, right, "{typed}");
        }
        let results = measure(&packages, typed.len(), 1, |_, some, found| differences(found, &ours[some]));
        report.add(group, &format!("{name}, within {limit}"), swaps, &results);
    }
}

fn near_duplicates(asked: &Asked, report: &mut Report) {
    const LIMIT: usize = 2;
    let swaps = asked.has("--swaps");
    for size in [1_000, 10_000] {
        let names = tasks::names(size);
        let packages = duplicates::duplicates(&names, LIMIT, swaps, &|name| asked.package(name));
        let ours = (packages[0].run)(0..1);
        if size == 1_000 {
            let mut right = Vec::new();
            for (one, first) in names.iter().enumerate() {
                for (two, second) in names.iter().enumerate().skip(one + 1) {
                    if first.len().abs_diff(second.len()) <= LIMIT {
                        let edits = distances::if_within(plain::table(first, second, swaps), LIMIT);
                        right.extend(edits.map(|edits| (one, two, edits)));
                    }
                }
            }
            assert_eq!(ours, right);
        }
        let results = measure(&packages, 1, 1, |_, _, found| differences(found, &ours));
        report.add("duplicates", &format!("{size} names, every pair within {LIMIT}"), swaps, &results);
    }
}

/// Whether two scores are the same. Some crates give a whole number, and some use `f32`.
fn same_score(package: &str, found: f64, right: f64) -> bool {
    let whole = matches!(package, "fuzzywuzzy" | "fuzzy-score") && right > 1.0;
    (found - right).abs() <= if whole { 0.5 + 1e-9 } else { 1e-5 }
}

fn all_scores(asked: &Asked, report: &mut Report) {
    for kind in scores::KINDS {
        for text in tasks::TEXTS {
            // A single word has nothing that is particular to a ratio.
            let name = format!("{kind}, two {text}");
            if text == "words" && scores::is_ratio(kind) || !asked.test(&name) {
                continue;
            }
            let mut pairs = tasks::texts(text);
            if kind == "hamming_distance" {
                // Most crates only compare strings of one length.
                for (one, other) in &mut pairs {
                    *other = format!("{:x<width$.width$}", other, width = one.len());
                }
            }
            let packages = scores::pairs(kind, &pairs, &|name| asked.package(name));
            let ours = (packages[0].run)(0..pairs.len());
            for ((one, other), ours) in pairs.iter().zip(&ours).take(if text == "paragraphs" { 12 } else { 100 }) {
                assert!(same_score("", *ours, plain::score(kind, one, other)), "{kind}: {one:?} {other:?}");
            }
            let wrong = |package: &str, some: Range<usize>, found: &[f64]| {
                found.iter().zip(&ours[some]).filter(|(found, ours)| !same_score(package, **found, **ours)).count()
            };
            let results = measure(&packages, pairs.len(), PAIRS, wrong);
            report.add("scores", &name, false, &results);
        }
    }
}

fn all_rankings(asked: &Asked, report: &mut Report) {
    for (size, written) in [(1_000, "1,000"), (10_000, "10,000")] {
        let names = tasks::names(size);
        let typed = tasks::typed_names(&names);
        for kind in ["weighted_ratio", "ratio", "similarity"] {
            for (count, which) in [(1, "best"), (5, "5 best")] {
                let name = format!("the {which} of {written} names, {kind}");
                if asked.test(&name) {
                    ranking(asked, report, &name, kind, &names, &typed, count);
                }
            }
        }
    }
}

fn ranking(
    asked: &Asked,
    report: &mut Report,
    test: &str,
    kind: &str,
    names: &[String],
    typed: &[String],
    count: usize,
) {
    let packages = rankings::ranking(kind, names, typed, count, &|name| asked.package(name));
    let ours = (packages[0].run)(0..typed.len());
    for (typed, ours) in typed.iter().zip(&ours).take(10) {
        let mut right: Vec<f64> = names.iter().map(|name| plain::score(kind, typed, name)).collect();
        right.sort_by(|one, other| other.total_cmp(one));
        let same = |(ours, right): (&(usize, f64), &f64)| (ours.1 - right).abs() < 1e-9;
        assert!(ours.len() == count && ours.iter().zip(&right).all(same), "{kind}: {typed}");
    }
    let differs = |package: &str, found: &Best, ours: &Best| {
        let same =
            |(found, ours): (&(usize, f64), &(usize, f64))| found.0 == ours.0 && same_score(package, found.1, ours.1);
        found.len() != ours.len() || !found.iter().zip(ours).all(same)
    };
    let wrong = |package: &str, some: Range<usize>, found: &[Best]| {
        found.iter().zip(&ours[some]).filter(|(found, ours)| differs(package, found, ours)).count()
    };
    let results = measure(&packages, typed.len(), 1, wrong);
    report.add("ranking", test, false, &results);
}

fn all_edits(asked: &Asked, report: &mut Report) {
    let mut tests = Vec::new();
    for (length, alike) in [(10, true), (100, true), (100, false), (1_000, true)] {
        let name = format!("{length} characters, {}", kind_of(alike));
        tests.push((name, "edit operations", tasks::pairs(length, alike, 1_100)));
    }
    for form in ["edit operations", "edit blocks"] {
        for text in &tasks::TEXTS[..3] {
            tests.push((format!("{form}, two {text}"), form, tasks::texts(text)));
        }
    }
    for (name, form, pairs) in tests.iter().filter(|(name, ..)| asked.test(name)) {
        let packages = edits::edits(form, pairs, &|name| asked.package(name));
        // There can be several shortest lists of edits, so each must turn one string into the other and be as short.
        let right: Vec<usize> = pairs.iter().map(|(one, other)| plain::table(one, other, false)).collect();
        let wrong = |_: &str, some: Range<usize>, found: &[Edits]| {
            let each = found.iter().zip(some).filter(|(found, at)| {
                let (one, other) = &pairs[*at];
                found.changes(one.as_bytes(), other.as_bytes()) != Some(right[*at])
            });
            each.count()
        };
        let results = measure(&packages, pairs.len(), PAIRS, wrong);
        report.add("edits", name, false, &results);
    }
}
