//! The crates with a similarity score of two strings.

use std::ops::Range;

use ludishtein_match as lm;
use rapidfuzz::distance as rapid;
use rapidfuzz::fuzz;

use crate::measure::Package;

type Pairs = [(String, String)];

pub const KINDS: [&str; 18] = [
    "distance",
    "osa",
    "damerau_distance",
    "indel_distance",
    "lcs_length",
    "hamming_distance",
    "jaro",
    "jaro_winkler",
    "ratio",
    "partial_ratio",
    "token_sort_ratio",
    "token_set_ratio",
    "token_ratio",
    "partial_token_sort_ratio",
    "partial_token_set_ratio",
    "partial_token_ratio",
    "weighted_ratio",
    "quick_ratio",
];

pub fn is_ratio(kind: &str) -> bool {
    kind.ends_with("ratio")
}

/// One score for each pair, with the function of every crate that has it.
pub fn pairs<'a>(kind: &str, pairs: &'a Pairs, wanted: &dyn Fn(&str) -> bool) -> Vec<Package<'a, f64>> {
    let mut all: Vec<Package<'a, f64>> = Vec::new();
    macro_rules! add {
        ($($name:literal: |$a:ident, $b:ident| $score:expr;)*) => {{
            $(
                let score = move |($a, $b): &(String, String)| $score as f64;
                let run = move |some: Range<usize>| pairs[some].iter().map(&score).collect();
                all.push(Package { name: $name, run: Box::new(run), ready: None });
            )*
        }};
    }
    let chars = |text: &str| text.chars().collect::<Vec<char>>();
    // Without a change of case or punctuation beforehand.
    let plainly = fuzzy_score::fuzz::Options { full_process: false, force_ascii: false };
    match kind {
        "distance" => add! {
            "ludishtein-match": |a, b| lm::distance(a, b);
            "rapidfuzz": |a, b| rapid::levenshtein::distance(a.bytes(), b.bytes());
            "strsim": |a, b| strsim::levenshtein(a, b);
            "triple_accel": |a, b| triple_accel::levenshtein_exp(a.as_bytes(), b.as_bytes());
            "rust-edlib": |a, b| rust_edlib::distance(a.as_bytes(), b.as_bytes()).unwrap();
            "stringmetrics": |a, b| stringmetrics::levenshtein(a, b);
            "fuzzt": |a, b| fuzzt::algorithms::levenshtein(a, b);
            "textdistance": |a, b| textdistance::str::levenshtein(a, b);
            "goldenfuzz-core": |a, b| goldenfuzz_core::levenshtein_distance(&chars(a), &chars(b));
            "ferrisfuzz-core": |a, b| ferrisfuzz_core::levenshtein_bp::levenshtein_bp(a, b, None, None, None).unwrap();
            "verbora-distance": |a, b| verbora_distance::levenshtein(a, b);
            "natural": |a, b| natural::distance::levenshtein_distance(a, b);
            "nltk-metrics": |a, b| nltk_metrics::distance::edit_distance(a, b, 1, false);
            "fuzzy-score": |a, b| fuzzy_score::distance::levenshtein(a, b);
        },
        "osa" => add! {
            "ludishtein-match": |a, b| lm::osa_distance(a, b);
            "rapidfuzz": |a, b| rapid::osa::distance(a.bytes(), b.bytes());
            "strsim": |a, b| strsim::osa_distance(a, b);
            "triple_accel": |a, b| triple_accel::levenshtein::rdamerau_exp(a.as_bytes(), b.as_bytes());
            "fuzzt": |a, b| fuzzt::algorithms::osa_distance(a, b);
            "textdistance": |a, b| textdistance::str::damerau_levenshtein_restricted(a, b);
            "ferrisfuzz-core": |a, b| ferrisfuzz_core::damerau_bp::damerau_bp(a, b, None, None, None).unwrap();
            "verbora-distance": |a, b| verbora_distance::osa(a, b);
            "nltk-metrics": |a, b| nltk_metrics::distance::edit_distance(a, b, 1, true);
            "fuzzy-score": |a, b| fuzzy_score::distance::osa(a, b);
        },
        "damerau_distance" => add! {
            "ludishtein-match": |a, b| lm::damerau_distance(a, b);
            "rapidfuzz": |a, b| rapid::damerau_levenshtein::distance(a.bytes(), b.bytes());
            "strsim": |a, b| strsim::generic_damerau_levenshtein(a.as_bytes(), b.as_bytes());
            "fuzzt": |a, b| fuzzt::algorithms::damerau_levenshtein(a, b);
            "textdistance": |a, b| textdistance::str::damerau_levenshtein(a, b);
            "goldenfuzz-core": |a, b| goldenfuzz_core::damerau_levenshtein_distance(a.as_bytes(), b.as_bytes());
            "verbora-distance": |a, b| verbora_distance::damerau_levenshtein(a, b);
            "eddie": |a, b| eddie::DamerauLevenshtein::new().distance(a, b);
            "fuzzy-score": |a, b| fuzzy_score::distance::damerau_levenshtein(a, b);
        },
        "indel_distance" => add! {
            "ludishtein-match": |a, b| lm::indel_distance(a, b);
            "rapidfuzz": |a, b| rapid::indel::distance(a.bytes(), b.bytes());
        },
        "lcs_length" => add! {
            "ludishtein-match": |a, b| lm::lcs_length(a, b);
            "rapidfuzz": |a, b| rapid::lcs_seq::similarity(a.bytes(), b.bytes());
            "textdistance": |a, b| textdistance::str::lcsseq(a, b);
        },
        "hamming_distance" => add! {
            "ludishtein-match": |a, b| lm::hamming_distance(a, b);
            "rapidfuzz": |a, b| rapid::hamming::distance(a.bytes(), b.bytes()).unwrap();
            "strsim": |a, b| strsim::generic_hamming(a.as_bytes(), b.as_bytes()).unwrap();
            "triple_accel": |a, b| triple_accel::hamming(a.as_bytes(), b.as_bytes());
            "distance": |a, b| distance::hamming(a, b).unwrap();
            "stringmetrics": |a, b| stringmetrics::hamming(a, b).unwrap();
            "fuzzt": |a, b| fuzzt::algorithms::hamming(a, b).unwrap();
            "textdistance": |a, b| textdistance::str::hamming(a, b);
            "verbora-distance": |a, b| verbora_distance::hamming(a, b).unwrap();
            "eddie": |a, b| eddie::Hamming::new().distance(a, b).unwrap();
            "fuzzy-score": |a, b| fuzzy_score::distance::hamming(a, b);
        },
        "jaro" => add! {
            "ludishtein-match": |a, b| lm::jaro(a, b);
            "rapidfuzz": |a, b| rapid::jaro::similarity(a.bytes(), b.bytes());
            "strsim": |a, b| strsim::jaro(a, b);
            "fuzzt": |a, b| fuzzt::algorithms::jaro(a, b);
            "textdistance": |a, b| textdistance::str::jaro(a, b);
            "verbora-distance": |a, b| verbora_distance::jaro(a, b);
            "eddie": |a, b| eddie::Jaro::new().similarity(a, b);
            "nltk-metrics": |a, b| nltk_metrics::distance::jaro_similarity(a, b);
            "str-distance": |a, b| 1.0 - str_distance::str_distance_normalized(a, b, str_distance::jaro::Jaro);
            "fuzzy-score": |a, b| fuzzy_score::distance::jaro(a, b);
        },
        "jaro_winkler" => add! {
            "ludishtein-match": |a, b| lm::jaro_winkler(a, b);
            "rapidfuzz": |a, b| rapid::jaro_winkler::similarity(a.bytes(), b.bytes());
            "strsim": |a, b| strsim::jaro_winkler(a, b);
            "fuzzt": |a, b| fuzzt::algorithms::jaro_winkler(a, b);
            "textdistance": |a, b| textdistance::str::jaro_winkler(a, b);
            "goldenfuzz-core": |a, b| goldenfuzz_core::jaro_winkler(a, b);
            "ferrisfuzz-core": |a, b| ferrisfuzz_core::jaro_winkler::jaro_winkler(a, b, None, None, None, None).unwrap();
            "verbora-distance": |a, b| verbora_distance::jaro_winkler(a, b);
            "jaro_winkler": |a, b| jaro_winkler::jaro_winkler(a, b);
            "eddie": |a, b| eddie::JaroWinkler::new().similarity(a, b);
            "nltk-metrics": |a, b| nltk_metrics::distance::jaro_winkler_similarity(a, b, 0.1, 4);
            "fuzzy-score": |a, b| fuzzy_score::distance::jaro_winkler(a, b);
        },
        "ratio" => add! {
            "ludishtein-match": |a, b| lm::ratio(a, b);
            "rapidfuzz": |a, b| fuzz::ratio(a.bytes(), b.bytes()) * 100.0;
            "goldenfuzz-core": |a, b| goldenfuzz_core::ratio(a, b);
            "fuzzywuzzy": |a, b| fuzzywuzzy::fuzz::ratio(a, b);
            "fuzzy-score": |a, b| fuzzy_score::fuzz::ratio(a, b);
        },
        "quick_ratio" => add! {
            "ludishtein-match": |a, b| lm::quick_ratio(a, b);
            "goldenfuzz-core": |a, b| goldenfuzz_core::q_ratio(a, b);
            "fuzzywuzzy": |a, b| fuzzywuzzy::fuzz::qratio(a, b, false);
            "fuzzy-score": |a, b| fuzzy_score::fuzz::q_ratio_with_options(a, b, plainly);
        },
        "partial_ratio" => add! {
            "ludishtein-match": |a, b| lm::partial_ratio(a, b);
            "goldenfuzz-core": |a, b| goldenfuzz_core::partial_ratio(a, b);
            "fuzzywuzzy": |a, b| fuzzywuzzy::fuzz::partial_ratio(a, b);
            "fuzzy-score": |a, b| fuzzy_score::fuzz::partial_ratio(a, b);
        },
        "token_sort_ratio" => add! {
            "ludishtein-match": |a, b| lm::token_sort_ratio(a, b);
            "goldenfuzz-core": |a, b| goldenfuzz_core::token_sort_ratio(a, b);
            "fuzzywuzzy": |a, b| fuzzywuzzy::fuzz::token_sort_ratio(a, b, false, false);
            "fuzzy-score": |a, b| fuzzy_score::fuzz::token_sort_ratio_with_options(a, b, plainly);
        },
        "token_set_ratio" => add! {
            "ludishtein-match": |a, b| lm::token_set_ratio(a, b);
            "goldenfuzz-core": |a, b| goldenfuzz_core::token_set_ratio(a, b);
            "fuzzywuzzy": |a, b| fuzzywuzzy::fuzz::token_set_ratio(a, b, false, false);
            "fuzzy-score": |a, b| fuzzy_score::fuzz::token_set_ratio_with_options(a, b, plainly);
        },
        "token_ratio" => add! {
            "ludishtein-match": |a, b| lm::token_ratio(a, b);
            "goldenfuzz-core": |a, b| goldenfuzz_core::token_ratio(a, b);
        },
        "partial_token_sort_ratio" => add! {
            "ludishtein-match": |a, b| lm::partial_token_sort_ratio(a, b);
            "goldenfuzz-core": |a, b| goldenfuzz_core::partial_token_sort_ratio(a, b);
            "fuzzywuzzy": |a, b| fuzzywuzzy::fuzz::partial_token_sort_ratio(a, b, false, false);
            "fuzzy-score": |a, b| fuzzy_score::fuzz::partial_token_sort_ratio_with_options(a, b, plainly);
        },
        "partial_token_set_ratio" => add! {
            "ludishtein-match": |a, b| lm::partial_token_set_ratio(a, b);
            "goldenfuzz-core": |a, b| goldenfuzz_core::partial_token_set_ratio(a, b);
            "fuzzywuzzy": |a, b| fuzzywuzzy::fuzz::partial_token_set_ratio(a, b, false, false);
            "fuzzy-score": |a, b| fuzzy_score::fuzz::partial_token_set_ratio_with_options(a, b, plainly);
        },
        "partial_token_ratio" => add! {
            "ludishtein-match": |a, b| lm::partial_token_ratio(a, b);
            "goldenfuzz-core": |a, b| goldenfuzz_core::partial_token_ratio(a, b);
        },
        "weighted_ratio" => add! {
            "ludishtein-match": |a, b| lm::weighted_ratio(a, b);
            "goldenfuzz-core": |a, b| goldenfuzz_core::w_ratio(a, b);
            "fuzzywuzzy": |a, b| fuzzywuzzy::fuzz::wratio(a, b, false, false);
            "fuzzy-score": |a, b| fuzzy_score::fuzz::w_ratio(a, b);
        },
        _ => panic!("no such score: {kind}"),
    }
    all.retain(|one| wanted(one.name));
    all
}
