//! The crates with a distance between two strings.

use ferrisfuzz_core::damerau_bp::damerau_bp;
use ferrisfuzz_core::levenshtein_bp::levenshtein_bp;
use rapidfuzz::distance::{levenshtein as rapid, osa as rapid_osa};
use triple_accel::levenshtein::{levenshtein_simd_k, levenshtein_simd_k_with_opts, RDAMERAU_COSTS};

use crate::measure::Package;

type Pairs = [(String, String)];

/// The limit for the crates that have none of their own.
pub fn if_within(edits: usize, max: usize) -> Option<usize> {
    Some(edits).filter(|&edits| edits <= max)
}

/// `triple_accel` within a limit, on bytes.
pub fn triple(a: &str, b: &str, max: usize, swaps: bool) -> Option<usize> {
    let (a, b, max) = (a.as_bytes(), b.as_bytes(), max as u32);
    let edits = match swaps {
        true => levenshtein_simd_k_with_opts(a, b, max, false, RDAMERAU_COSTS).map(|(edits, _)| edits),
        false => levenshtein_simd_k(a, b, max),
    };
    edits.map(|edits| edits as usize)
}

/// Over every pair, with the crate's function put in place, so that no call goes through a pointer.
fn over<'a>(name: &'static str, pairs: &'a Pairs, distance: impl Fn(&str, &str) -> usize + 'a) -> Package<'a, usize> {
    Package { name, run: Box::new(move |some| pairs[some].iter().map(|(a, b)| distance(a, b)).collect()), ready: None }
}

/// The distance of each pair. With a swap as one edit, `distance` and `distance-wasm` measure another distance, in
/// which a swapped pair can be edited again, so they are only in the benchmarks without it.
pub fn pairs<'a>(pairs: &'a Pairs, swaps: bool, wanted: &dyn Fn(&str) -> bool) -> Vec<Package<'a, usize>> {
    // The hint RapidFuzz asks for is how far apart the texts are likely to be.
    let hint = (pairs[0].0.len() / 8).max(2);
    let mut all = if swaps {
        vec![
            over("ludishtein-match", pairs, ludishtein_match::osa_distance),
            over("rapidfuzz", pairs, |a, b| rapid_osa::distance(a.bytes(), b.bytes())),
            over("strsim", pairs, strsim::osa_distance),
            over("triple_accel", pairs, |a, b| {
                triple_accel::levenshtein::rdamerau_exp(a.as_bytes(), b.as_bytes()) as usize
            }),
            over("symspell_rs", pairs, |a, b| {
                symspell_rs::damerau_levenshtein_osa(a, b, a.len().max(b.len())).unwrap()
            }),
            over("ferrisfuzz-core", pairs, |a, b| damerau_bp(a, b, None, None, None).unwrap()),
            over("verbora-distance", pairs, verbora_distance::osa),
            over("fuzzt", pairs, fuzzt::algorithms::osa_distance),
            over("textdistance", pairs, textdistance::str::damerau_levenshtein_restricted),
            over("fuzzy-score", pairs, fuzzy_score::distance::osa),
            over("nltk-metrics", pairs, |a, b| nltk_metrics::distance::edit_distance(a, b, 1, true)),
        ]
    } else {
        vec![
            over("ludishtein-match", pairs, ludishtein_match::distance),
            over("rapidfuzz", pairs, |a, b| rapid::distance(a.bytes(), b.bytes())),
            over("rapidfuzz, with a hint", pairs, move |a, b| {
                rapid::distance_with_args(a.bytes(), b.bytes(), &rapid::Args::default().score_hint(hint))
            }),
            over("strsim", pairs, strsim::levenshtein),
            over("rust-edlib", pairs, |a, b| rust_edlib::distance(a.as_bytes(), b.as_bytes()).unwrap()),
            over("ferrisfuzz-core", pairs, |a, b| levenshtein_bp(a, b, None, None, None).unwrap()),
            over("verbora-distance", pairs, verbora_distance::levenshtein),
            over("stringmetrics", pairs, |a, b| stringmetrics::levenshtein(a, b) as usize),
            over("triple_accel", pairs, |a, b| triple_accel::levenshtein_exp(a.as_bytes(), b.as_bytes()) as usize),
            over("levenshtein", pairs, levenshtein::levenshtein),
            over("edit-distance", pairs, |a, b| edit_distance::edit_distance(a, b)),
            over("editdistancek", pairs, |a, b| editdistancek::edit_distance(a.as_bytes(), b.as_bytes())),
            over("distance", pairs, distance::levenshtein),
            over("distance-wasm", pairs, |a, b| distance_wasm::levenshtein(a, b) as usize),
            over("fuzzt", pairs, fuzzt::algorithms::levenshtein),
            over("textdistance", pairs, textdistance::str::levenshtein),
            over("natural", pairs, natural::distance::levenshtein_distance),
            over("fuzzy-score", pairs, fuzzy_score::distance::levenshtein),
            over("nltk-metrics", pairs, |a, b| nltk_metrics::distance::edit_distance(a, b, 1, false)),
        ]
    };
    all.retain(|one| wanted(one.name));
    all
}

/// Whether each pair is at most `max` apart, and by how much.
pub fn limits<'a>(
    pairs: &'a Pairs,
    max: usize,
    swaps: bool,
    wanted: &dyn Fn(&str) -> bool,
) -> Vec<Package<'a, Option<usize>>> {
    macro_rules! over {
        ($name:literal, $distance:expr) => {
            Package {
                name: $name,
                run: Box::new(move |some| pairs[some].iter().map(|(a, b)| $distance(a, b)).collect()),
                ready: None,
            }
        };
    }
    let mut all: Vec<Package<'a, Option<usize>>> = if swaps {
        vec![
            over!("ludishtein-match", |a, b| ludishtein_match::osa_distance_within(a, b, max)),
            over!("rapidfuzz", |a: &String, b: &String| {
                rapid_osa::distance_with_args(a.bytes(), b.bytes(), &rapid_osa::Args::default().score_cutoff(max))
            }),
            over!("symspell_rs", |a: &String, b: &String| {
                symspell_rs::damerau_levenshtein_osa(a, b, max).filter(|&edits| edits <= max)
            }),
            over!("triple_accel", |a, b| triple(a, b, max, true)),
            over!("strsim", |a, b| if_within(strsim::osa_distance(a, b), max)),
            over!("ferrisfuzz-core", |a: &String, b: &String| if_within(
                damerau_bp(a, b, None, None, Some(max)).unwrap(),
                max
            )),
        ]
    } else {
        vec![
            over!("ludishtein-match", |a, b| ludishtein_match::distance_within(a, b, max)),
            over!("rapidfuzz", |a: &String, b: &String| {
                rapid::distance_with_args(a.bytes(), b.bytes(), &rapid::Args::default().score_cutoff(max))
            }),
            over!("triple_accel", |a, b| triple(a, b, max, false)),
            over!("editdistancek", |a: &String, b: &String| {
                editdistancek::edit_distance_bounded(a.as_bytes(), b.as_bytes(), max)
            }),
            over!("rust-edlib", |a: &String, b: &String| {
                rust_edlib::distance_at_most(a.as_bytes(), b.as_bytes(), max).unwrap()
            }),
            // It gives the limit itself for everything above it.
            over!("stringmetrics", |a, b| if_within(
                stringmetrics::levenshtein_limit(a, b, max as u32 + 1) as usize,
                max
            )),
            over!("ferrisfuzz-core", |a: &String, b: &String| {
                if_within(levenshtein_bp(a, b, None, None, Some(max)).unwrap(), max)
            }),
            over!("strsim", |a, b| if_within(strsim::levenshtein(a, b), max)),
            over!("levenshtein", |a, b| if_within(levenshtein::levenshtein(a, b), max)),
            over!("edit-distance", |a, b| if_within(edit_distance::edit_distance(a, b), max)),
            over!("distance", |a, b| if_within(distance::levenshtein(a, b), max)),
            over!("distance-wasm", |a, b| if_within(distance_wasm::levenshtein(a, b) as usize, max)),
        ]
    };
    all.retain(|one| wanted(one.name));
    all
}
