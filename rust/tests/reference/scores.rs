//! Every measure and score of two strings.

use ludishtein_match::*;

use crate::plain;
use crate::random::Random;

fn close(found: f64, expected: f64) -> bool {
    (found - expected).abs() < 1e-9
}

type Measure = fn(&str, &str) -> usize;
type Score = fn(&str, &str) -> f64;

const MEASURES: [(&str, Measure); 6] = [
    ("distance", distance),
    ("osa", osa_distance),
    ("damerau_distance", damerau_distance),
    ("indel_distance", indel_distance),
    ("lcs_length", lcs_length),
    ("hamming_distance", hamming_distance),
];

pub const SCORES: [(Scorer, &str, Score); 13] = [
    (Scorer::Similarity, "similarity", similarity),
    (Scorer::Jaro, "jaro", jaro),
    (Scorer::JaroWinkler, "jaro_winkler", jaro_winkler),
    (Scorer::Ratio, "ratio", ratio),
    (Scorer::QuickRatio, "quick_ratio", quick_ratio),
    (Scorer::PartialRatio, "partial_ratio", partial_ratio),
    (Scorer::TokenSortRatio, "token_sort_ratio", token_sort_ratio),
    (Scorer::TokenSetRatio, "token_set_ratio", token_set_ratio),
    (Scorer::TokenRatio, "token_ratio", token_ratio),
    (Scorer::PartialTokenSortRatio, "partial_token_sort_ratio", partial_token_sort_ratio),
    (Scorer::PartialTokenSetRatio, "partial_token_set_ratio", partial_token_set_ratio),
    (Scorer::PartialTokenRatio, "partial_token_ratio", partial_token_ratio),
    (Scorer::WeightedRatio, "weighted_ratio", weighted_ratio),
];

fn check_scores(first: &str, second: &str) {
    let shown = format!("{first:?} {second:?}");
    for (name, measure) in MEASURES {
        assert_eq!(measure(first, second) as f64, plain::score(name, first, second), "{name} {shown}");
    }
    for (_, name, score) in SCORES {
        assert!(close(score(first, second), plain::score(name, first, second)), "{name} {shown}");
    }
    let (a, b) = (plain::units(first), plain::units(second));
    for weight in [0.0, 0.25, 1.0] {
        assert!(close(jaro_winkler_with(first, second, weight), plain::winkler(&a, &b, weight)), "{shown} {weight}");
    }
    let found = partial_match(first, second);
    let (within, other) = if found.within == Which::First { (&a, &b) } else { (&b, &a) };
    assert_eq!(found.score, partial_ratio(first, second), "{shown}");
    if found.score > 0.0 && !a.is_empty() {
        assert!(close(plain::ratio(&within[found.start..found.end], other), found.score), "{shown} {found:?}");
    }
}

#[test]
fn scores() {
    let mut random = Random(10);
    for alphabet in ["ab", "ab ", "abcdefghijklmnopqrstuvwxyz ", "aeéèbcç\0 ", "東京都大阪府 かがきぎ", "a😀😃🎌漢 "]
    {
        let alphabet: Vec<char> = alphabet.chars().collect();
        for length in (0..34).chain([47, 62, 63, 64, 65, 66, 100, 127, 128, 129, 200]) {
            for round in 0..8 {
                let first = random.text(&alphabet, length, length);
                let edits = random.below(1 + (length >> (round % 4)));
                let second = match round % 4 {
                    0 => random.text(&alphabet, 0, length * 2 + 3),
                    1 => {
                        // The same words in another order, and one more.
                        let extra = random.text(&alphabet, 0, 6);
                        let mut words: Vec<&str> = first.split(' ').rev().collect();
                        words.insert(random.below(words.len() + 1), &extra);
                        words.join(" ")
                    }
                    _ => random.mistype(&first, edits, &alphabet),
                };
                check_scores(&first, &second);
                check_scores(&second, &first);
            }
        }
    }
}

// The Hamming distance looks at up to 16 letters at once, and at some of them twice. Each must count once.
#[test]
fn hamming_distance_with_a_difference_at_any_place() {
    for length in (0..70).chain([95, 239, 240, 241, 255, 256, 257, 271, 480, 511]) {
        let first = "a".repeat(length);
        assert_eq!(hamming_distance(&first, &"b".repeat(length)), length);
        assert_eq!(hamming_distance(&"é".repeat(length), &"Ĩ".repeat(length)), length);
        for at in 0..length {
            let (start, end) = (&first[..at], &first[at + 1..]);
            for letter in ["`", "!", "\0", "\u{7f}"] {
                assert_eq!(hamming_distance(&first, &format!("{start}{letter}{end}")), 1, "{length} {at}");
            }
            // As many bytes, but one letter less. The two that are not ASCII have no byte in common.
            if let Some(end) = end.get(1..) {
                let (one, other) = (format!("{start}é{end}"), format!("{start}Ĩ{end}"));
                assert_eq!(hamming_distance(&first, &one), 2, "{length} {at}");
                assert_eq!(hamming_distance(&one, &other), 1, "{length} {at}");
            }
        }
    }
}
