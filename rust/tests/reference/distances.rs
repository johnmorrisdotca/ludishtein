//! The distances that can have a limit.

use ludishtein_match::*;

use crate::plain;
use crate::random::{Random, ALPHABETS};

#[test]
fn distances() {
    let mut random = Random(1);
    for alphabet in ALPHABETS {
        let alphabet: Vec<char> = alphabet.chars().collect();
        for length in (0..36).chain([47, 48, 62, 63, 64, 65, 66, 100, 126, 127, 128, 129, 130, 191, 192, 193, 256, 400])
        {
            for round in 0..12 {
                let first = random.text(&alphabet, length, length);
                let edits = random.below(1 + (length >> (round % 4)));
                let second = if round % 4 == 0 {
                    random.text(&alphabet, 0, length + 9)
                } else {
                    random.mistype(&first, edits, &alphabet)
                };
                for (a, b) in [(&first, &second), (&second, &first)] {
                    assert_eq!(distance(a, b), plain::table(a, b, false), "{a:?} {b:?}");
                    assert_eq!(osa_distance(a, b), plain::table(a, b, true), "{a:?} {b:?}");
                }
            }
        }
    }
}

#[test]
fn distances_within_a_limit() {
    let mut random = Random(6);
    for round in 0..1500 {
        let alphabet: Vec<char> = ALPHABETS[round % ALPHABETS.len()].chars().collect();
        let first = random.text(&alphabet, 0, [6, 34, 70, 140, 500][round % 5]);
        let edits = random.below(12);
        let second =
            if round % 3 == 0 { random.text(&alphabet, 0, 70) } else { random.mistype(&first, edits, &alphabet) };
        let (plain, swapped) = (plain::table(&first, &second, false), plain::table(&first, &second, true));
        let around = |edits: usize| [edits.saturating_sub(1), edits, edits + 1];
        for max in
            [0, 1, 2, 3, 4, 5, 8, 9, 28, 60, 61, usize::MAX].into_iter().chain(around(plain)).chain(around(swapped))
        {
            assert_eq!(
                distance_within(&first, &second, max),
                Some(plain).filter(|&edits| edits <= max),
                "{first:?} {second:?} {max}"
            );
            assert_eq!(
                osa_distance_within(&first, &second, max),
                Some(swapped).filter(|&edits| edits <= max),
                "{first:?} {second:?} {max}"
            );
        }
    }
}

// Long enough for more blocks than are kept without asking for memory, and for every width of band.
#[test]
fn very_long_texts() {
    let mut random = Random(2);
    for alphabet in ["ab", "abcdefghijklmnopqrstuvwxyz", "東京都大阪府かがきぎ"] {
        let alphabet: Vec<char> = alphabet.chars().collect();
        for length in [1000, 1024, 1025, 1500] {
            let first = random.text(&alphabet, length, length);
            for edits in [0, 1, 2, 3, 20, 60, 70, 130, 300, 700] {
                let second = random.mistype(&first, edits, &alphabet);
                assert_eq!(distance(&first, &second), plain::table(&first, &second, false));
                assert_eq!(osa_distance(&first, &second), plain::table(&first, &second, true));
            }
            let moved = format!("{}{}", second_half(&first), random.text(&alphabet, 90, 200));
            assert_eq!(distance(&first, &moved), plain::table(&first, &moved, false));
            assert_eq!(osa_distance(&moved, &first), plain::table(&first, &moved, true));
        }
    }
}

fn second_half(text: &str) -> String {
    let letters: Vec<char> = text.chars().collect();
    letters[letters.len() / 4..].iter().collect()
}

// Enough letters for the rows of a long word to be counted by the different ones among them.
#[test]
fn a_long_text_with_few_different_letters() {
    let mut random = Random(14);
    let alphabet: Vec<char> = "東京都大阪府かがきぎ".chars().collect();
    let first = random.text(&alphabet, 2_500, 2_500);
    for second in [random.mistype(&first, 200, &alphabet), random.text(&alphabet, 2_300, 2_300)] {
        assert_eq!(distance(&first, &second), plain::table(&first, &second, false));
        assert_eq!(osa_distance(&first, &second), plain::table(&first, &second, true));
    }
}

// Lengths further apart than the edits that are tried first, and limits that are only just enough.
#[test]
fn uneven_texts() {
    let mut random = Random(4);
    for alphabet in ["ab", "abcdefghijklmnopqrstuvwxyz", "東京都大阪府かがきぎ"] {
        let alphabet: Vec<char> = alphabet.chars().collect();
        for (n, m) in [(286, 415), (70, 400), (65, 129), (300, 361), (300, 360), (1, 200)] {
            let (first, second) = (random.text(&alphabet, n, n), random.text(&alphabet, m, m));
            assert_eq!(distance(&first, &second), plain::table(&first, &second, false));
            assert_eq!(osa_distance(&first, &second), plain::table(&first, &second, true));
        }
        for edits in 45..80 {
            let first = random.text(&alphabet, 300, 303);
            let second = random.mistype(&first, edits, &alphabet);
            assert_eq!(distance(&first, &second), plain::table(&first, &second, false));
            assert_eq!(osa_distance(&first, &second), plain::table(&first, &second, true));
        }
    }
}

// Long texts that begin and end alike are compared from both ends at once, up to a number of edits and a difference in
// length that these go past.
#[test]
fn long_texts_that_share_their_ends() {
    let mut random = Random(15);
    for alphabet in ["ab", "abcdefghijklmnopqrstuvwxyz", "東京都大阪府かがきぎ"] {
        let alphabet: Vec<char> = alphabet.chars().collect();
        for round in 0..160 {
            // Only in the longest is it worth going as far as either of them.
            let length = if round < 150 { [66, 90, 200, 700][round % 4] } else { 3000 };
            let middle = random.text(&alphabet, length, length);
            let edits = 1 + random.below([10, 40, 250][round % 3]);
            let mut other = random.mistype(&middle, edits, &alphabet);
            if round % 5 == 0 {
                other += &random.text(&alphabet, 60, 100);
            }
            let (start, end) = (random.text(&alphabet, 0, 6), random.text(&alphabet, 3, 6));
            let (first, second) = (format!("{start}{middle}{end}"), format!("{start}{other}{end}"));
            for (swaps, all, within) in [
                (false, distance as fn(&str, &str) -> usize, distance_within as fn(&str, &str, usize) -> Option<usize>),
                (true, osa_distance, osa_distance_within),
            ] {
                let right = plain::table(&first, &second, swaps);
                assert_eq!(all(&first, &second), right, "{first:?} {second:?}");
                assert_eq!(all(&second, &first), right, "{first:?} {second:?}");
                for max in [9, 40, right.saturating_sub(1), right, right + 1, 2 * right] {
                    let found = Some(right).filter(|&edits| edits <= max);
                    assert_eq!(within(&first, &second, max), found, "{first:?} {second:?} {max}");
                }
            }
        }
    }
}

// With the shared start and end off, nothing is left of the shorter text.
#[test]
fn a_long_run_put_in_or_taken_out_within_a_limit() {
    for alphabet in ["abcdefghij", "東京都大阪府かがきぎ"] {
        let alphabet: Vec<char> = alphabet.chars().collect();
        let mut random = Random(21);
        for (length, more) in [(16, 16), (50, 20), (80, 16), (80, 20), (80, 70), (300, 100)] {
            let short = random.text(&alphabet, length, length);
            let run = random.text(&alphabet, more, more);
            for long in [format!("{short}{run}"), format!("{run}{short}")] {
                for max in [more - 1, more, more + 1, more + 2, more + 40] {
                    for (a, b) in [(&short, &long), (&long, &short)] {
                        let (plain, swapped) = (plain::table(a, b, false), plain::table(a, b, true));
                        assert_eq!(distance_within(a, b, max), Some(plain).filter(|&edits| edits <= max), "{a} {b}");
                        let found = osa_distance_within(a, b, max);
                        assert_eq!(found, Some(swapped).filter(|&edits| edits <= max), "{a} {b}");
                    }
                }
            }
        }
    }
}
