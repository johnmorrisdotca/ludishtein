//! Checks that the crate returns the same results as the TypeScript version, which `vectors.mjs` wrote to a file.

use ludishtein_match::*;

fn limit(field: &str) -> Option<usize> {
    (field != "any").then(|| field.parse().unwrap())
}

fn matches(field: &str) -> Vec<Match> {
    field.split(',').filter(|one| !one.is_empty()).map(matched).collect()
}

fn matched(field: &str) -> Match {
    let (index, distance) = field.split_once(' ').unwrap();
    Match { index: index.parse().unwrap(), distance: distance.parse().unwrap() }
}

fn number<T: std::str::FromStr>(field: &str) -> T {
    field.parse().unwrap_or_else(|_| panic!("not a number: {field}"))
}

type Score = fn(&str, &str) -> f64;

const SCORES: [(&str, Scorer, Score); 13] = [
    ("similarity", Scorer::Similarity, similarity),
    ("jaro", Scorer::Jaro, jaro),
    ("jaroWinkler", Scorer::JaroWinkler, jaro_winkler),
    ("ratio", Scorer::Ratio, ratio),
    ("quickRatio", Scorer::QuickRatio, quick_ratio),
    ("partialRatio", Scorer::PartialRatio, partial_ratio),
    ("tokenSortRatio", Scorer::TokenSortRatio, token_sort_ratio),
    ("tokenSetRatio", Scorer::TokenSetRatio, token_set_ratio),
    ("tokenRatio", Scorer::TokenRatio, token_ratio),
    ("partialTokenSortRatio", Scorer::PartialTokenSortRatio, partial_token_sort_ratio),
    ("partialTokenSetRatio", Scorer::PartialTokenSetRatio, partial_token_set_ratio),
    ("partialTokenRatio", Scorer::PartialTokenRatio, partial_token_ratio),
    ("weightedRatio", Scorer::WeightedRatio, weighted_ratio),
];

fn kind(of: Change) -> &'static str {
    match of {
        Change::Equal => "equal",
        Change::Replace => "replace",
        Change::Insert => "insert",
        Change::Delete => "delete",
    }
}

fn joined(all: impl Iterator<Item = String>) -> String {
    all.collect::<Vec<_>>().join(",")
}

#[test]
fn the_results_are_those_of_the_typescript_version() {
    // LUDISHTEIN_VECTORS names another file, such as a far larger one.
    let file = std::env::var("LUDISHTEIN_VECTORS")
        .unwrap_or_else(|_| concat!(env!("CARGO_MANIFEST_DIR"), "/tests/vectors.txt").into());
    let text = std::fs::read_to_string(file).unwrap();
    let mut words: Vec<&str> = Vec::new();
    let options = |swaps: usize| MatchOptions::new().swaps(swaps == 1);
    let mut matchers = [0, 1].map(|swaps| Matcher::with_options(&words, options(swaps)));
    let mut rankers: Vec<Ranker> = Vec::new();
    let mut asked = 0;
    for line in text.split_terminator('\n') {
        let fields: Vec<&str> = line.split('\t').collect();
        match fields[..] {
            ["L", ..] => {
                words = fields[1..].to_vec();
                matchers = [0, 1].map(|swaps| Matcher::with_options(&words, options(swaps)));
                rankers.clear();
            }
            ["Q", swaps, max, typed, found] => {
                let swaps: usize = swaps.parse().unwrap();
                let found = (found != "none").then(|| matched(found));
                assert_eq!(matchers[swaps].closest(typed, limit(max)), found, "closest: {line}");
                assert_eq!(closest_with(typed, &words, limit(max), &options(swaps)), found, "closest: {line}");
            }
            ["S", swaps, count, max, typed, found] => {
                let swaps: usize = swaps.parse().unwrap();
                let count = limit(count.replace("all", "any").as_str()).unwrap_or(usize::MAX);
                assert_eq!(matchers[swaps].search(typed, count, limit(max)), matches(found), "search: {line}");
            }
            ["D", swaps, max, found] => {
                let pairs = near_duplicates_with(&words, max.parse().unwrap(), &options(swaps.parse().unwrap()));
                let pairs: Vec<String> =
                    pairs.iter().map(|pair| format!("{} {} {}", pair.first, pair.second, pair.distance)).collect();
                assert_eq!(
                    pairs.join(","),
                    found,
                    "near_duplicates within {max}, swaps {swaps}, {} words",
                    words.len()
                );
            }
            ["P", first, second, plain, swapped] => {
                assert_eq!(distance(first, second).to_string(), plain, "distance: {line}");
                assert_eq!(distance(second, first).to_string(), plain, "distance, the other way round: {line}");
                assert_eq!(osa_distance(first, second).to_string(), swapped, "osa_distance: {line}");
                assert_eq!(
                    osa_distance(second, first).to_string(),
                    swapped,
                    "osa_distance, the other way round: {line}"
                );
            }
            ["M", first, second, damerau, indel, common, hamming, ref scores @ ..] => {
                for (first, second) in [(first, second), (second, first)] {
                    assert_eq!(damerau_distance(first, second), number(damerau), "damerau_distance: {line}");
                    assert_eq!(indel_distance(first, second), number(indel), "indel_distance: {line}");
                    assert_eq!(lcs_length(first, second), number(common), "lcs_length: {line}");
                    assert_eq!(hamming_distance(first, second), number(hamming), "hamming_distance: {line}");
                }
                for ((name, _, score), expected) in SCORES.iter().zip(&scores[..3]) {
                    assert_eq!(score(first, second), number(expected), "{name}: {line}");
                }
                assert_eq!(jaro_winkler_with(first, second, 0.25), number(scores[3]), "jaro_winkler_with: {line}");
            }
            ["R", first, second, ref scores @ .., part] => {
                for ((name, _, score), expected) in SCORES[3..].iter().zip(scores) {
                    assert_eq!(score(first, second), number(expected), "{name}: {line}");
                }
                let PartialMatch { score, within, start, end } = partial_match(first, second);
                assert_eq!(score, partial_ratio(first, second), "partial_match: {line}");
                let within = if within == Which::First { "first" } else { "second" };
                assert_eq!(format!("{within} {start} {end}"), part, "partial_match: {line}");
            }
            ["E", first, second, edits, blocks] => {
                let found = edit_operations(first, second);
                let shown = |edit: &EditOperation| format!("{} {} {}", kind(edit.kind), edit.from_index, edit.to_index);
                assert_eq!(joined(found.iter().map(shown)), edits, "edit_operations: {line}");
                assert_eq!(apply_edits(&found, first, second).as_deref(), Some(second), "apply_edits: {line}");
                let shown = |block: &EditBlock| {
                    let EditBlock { kind: change, from_start, from_end, to_start, to_end } = block;
                    format!("{} {from_start} {from_end} {to_start} {to_end}", kind(*change))
                };
                assert_eq!(joined(edit_blocks(first, second).iter().map(shown)), blocks, "edit_blocks: {line}");
            }
            ["K", name, count, minimum, typed, found] => {
                if rankers.is_empty() {
                    let ranker = |scorer| Ranker::with_options(&words, RankOptions::new().score(scorer));
                    rankers = SCORES.iter().map(|&(_, scorer, _)| ranker(scorer)).collect();
                }
                let place = SCORES.iter().position(|(other, ..)| *other == name).unwrap();
                let minimum = (minimum != "any").then(|| number::<f64>(minimum));
                let got = rankers[place].search(typed, number(count), minimum);
                assert_eq!(
                    joined(got.iter().map(|one| format!("{} {}", one.index, one.score))),
                    found,
                    "search: {line}"
                );
                assert_eq!(rankers[place].best(typed, minimum), got.first().copied(), "best: {line}");
            }
            ["W", messy, sorted] => assert_eq!(sort_words(messy), sorted),
            _ => panic!("not a question: {line}"),
        }
        asked += 1;
    }
    assert!(asked > 1000);
}
