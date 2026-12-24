//! The crates that find the highest scores in a list, and a loop over the list for those with only a score.

use std::collections::HashMap;
use std::ops::Range;

use ludishtein_match as lm;
use rapidfuzz::distance as rapid;

use crate::measure::{worked, Package};

/// The highest scores of a list, and the index of each.
pub type Best = Vec<(usize, f64)>;

/// The loop a careful person writes around a score with a cutoff: `score` gets the lowest score that is still of use.
fn best_of(list: &[&str], count: usize, score: impl Fn(&str, f64) -> Option<f64>) -> Best {
    let mut best: Best = Vec::with_capacity(count + 1);
    let mut cutoff = 0.0;
    for (index, text) in list.iter().enumerate() {
        let Some(score) = score(text, cutoff) else {
            continue;
        };
        if best.len() == count && score <= cutoff {
            continue;
        }
        best.insert(best.partition_point(|one| one.1 >= score), (index, score));
        best.truncate(count);
        if best.len() == count {
            cutoff = best[count - 1].1;
        }
    }
    best
}

pub fn ranking<'a>(
    kind: &str,
    list: &'a [String],
    typed: &'a [String],
    count: usize,
    wanted: &dyn Fn(&str) -> bool,
) -> Vec<Package<'a, Best>> {
    let views: Vec<&'a str> = list.iter().map(String::as_str).collect();
    // Those that give the string back and not its index.
    let mut places = HashMap::new();
    for (index, text) in views.iter().enumerate() {
        places.entry(*text).or_insert(index);
    }
    let mut all: Vec<Package<'a, Best>> = Vec::new();
    macro_rules! add {
        ($name:literal, $ready:expr, $find:expr) => {{
            let find = $find;
            let run = move |some: Range<usize>| typed[some].iter().map(|typed| find(typed.as_str())).collect();
            all.push(Package { name: $name, run: Box::new(run), ready: $ready });
        }};
    }
    let scorer = match kind {
        "weighted_ratio" => lm::Scorer::WeightedRatio,
        "ratio" => lm::Scorer::Ratio,
        _ => lm::Scorer::Similarity,
    };
    let started = worked();
    let ranker = lm::Ranker::with_options(list, lm::RankOptions::new().score(scorer));
    let ready = Some(worked() - started);
    if count == 1 {
        add!("ludishtein-match", ready, move |typed: &str| {
            ranker.best(typed, None).map(|one| (one.index, one.score)).into_iter().collect::<Best>()
        });
    } else {
        add!("ludishtein-match", ready, move |typed: &str| {
            ranker.search(typed, count, None).iter().map(|one| (one.index, one.score)).collect::<Best>()
        });
    }
    macro_rules! add_loop {
        ($name:literal, |$typed:ident| $score:expr) => {{
            let views = views.clone();
            add!($name, None, move |$typed: &str| best_of(&views, count, $score));
        }};
    }
    macro_rules! add_goldenfuzz {
        ($scorer:expr, $times:expr) => {{
            let views = views.clone();
            add!("goldenfuzz-core", None, move |typed: &str| {
                let found = goldenfuzz_core::extract(typed, &views, $scorer, 0.0, count);
                found.into_iter().map(|(index, score)| (index, score * $times)).collect::<Best>()
            });
        }};
    }
    macro_rules! add_fuzzy {
        ($scorer:expr, $wuzzy:expr) => {{
            let (texts, indexes) = (views.clone(), places.clone());
            add!("fuzzy-score", None, move |typed: &str| {
                let found = fuzzy_score::process::extract(typed, &texts, Some(count), $scorer);
                found.iter().map(|(text, score)| (indexes[text.as_str()], *score as f64)).collect::<Best>()
            });
            if count == 1 {
                let (texts, indexes) = (views.clone(), places.clone());
                add!("fuzzywuzzy", None, move |typed: &str| {
                    let same = |text: &str, _: bool| text.to_string();
                    let found = fuzzywuzzy::process::extract_one(typed, &texts, same, $wuzzy, 0);
                    found.iter().map(|(text, score)| (indexes[text.as_str()], *score as f64)).collect::<Best>()
                });
            }
        }};
    }
    match kind {
        "weighted_ratio" => {
            add_loop!("goldenfuzz-core", |typed| |text, _| Some(goldenfuzz_core::w_ratio(typed, text)));
            add_fuzzy!(fuzzy_score::process::Scorer::WRatio, &fuzzywuzzy::fuzz::wratio);
        }
        "ratio" => {
            add_loop!("rapidfuzz", |typed| {
                // Not fuzz::RatioBatchComparator: in 0.5.0 its scores are not those of fuzz::ratio.
                let held = rapid::indel::BatchComparator::new(typed.bytes());
                move |text: &str, cutoff: f64| {
                    let args = rapid::indel::Args::default().score_cutoff(cutoff / 100.0);
                    held.normalized_similarity_with_args(text.bytes(), &args).map(|score| score * 100.0)
                }
            });
            add_goldenfuzz!(goldenfuzz_core::Scorer::Indel, 100.0);
            add_fuzzy!(fuzzy_score::process::Scorer::Ratio, |a: &str, b: &str, _, _| fuzzywuzzy::fuzz::ratio(a, b));
        }
        _ => {
            add_loop!("rapidfuzz", |typed| {
                let held = rapid::levenshtein::BatchComparator::new(typed.bytes());
                move |text: &str, cutoff: f64| {
                    let args = rapid::levenshtein::Args::default().score_cutoff(cutoff);
                    held.normalized_similarity_with_args(text.bytes(), &args)
                }
            });
            add_goldenfuzz!(goldenfuzz_core::Scorer::Levenshtein, 1.0);
            add_loop!("strsim", |typed| |text, _| Some(strsim::normalized_levenshtein(typed, text)));
            add_loop!("fuzzt", |typed| |text, _| Some(fuzzt::algorithms::normalized_levenshtein(typed, text)));
            add_loop!("eddie", |typed| {
                let measure = eddie::Levenshtein::new();
                move |text: &str, _| Some(measure.similarity(typed, text))
            });
        }
    }
    all.retain(|one| wanted(one.name));
    all
}
