//! The other distances, and the similarities from 0 to 1.

mod damerau;
mod hamming;
mod jaro;
mod lcs;

pub(crate) use jaro::{jaro_of, prefix_of, range_of, winkler, PREFIX_WEIGHT};
pub(crate) use lcs::{common_of, grow, grown};

use crate::distance::distance;
use crate::units::{in_units, is_ascii, Text};
use damerau::damerau;
use hamming::hamming;
use lcs::common;

/// Returns the full Damerau-Levenshtein distance between two strings: the edit distance with a swap of two characters
/// as 1 edit, even if other characters were inserted or deleted between them.
///
/// [`osa_distance`](crate::osa_distance) also counts a swap as 1 edit, but only if no other edit falls between the two
/// characters. It is faster, and for typos the two rarely differ.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{damerau_distance, distance, osa_distance};
///
/// // Swap the two letters, then insert one between them.
/// assert_eq!(damerau_distance("ca", "abc"), 2);
/// assert_eq!(osa_distance("ca", "abc"), 3);
/// assert_eq!(distance("ca", "abc"), 3);
/// ```
#[must_use]
pub fn damerau_distance(first: &str, second: &str) -> usize {
    in_units!(first, second, |a, b| damerau(a, b))
}

/// Returns the Indel distance between two strings: the fewest characters to insert or delete to turn one string into
/// the other.
///
/// Nothing can be replaced, so a different character counts as 2 edits. [`ratio`](crate::ratio) is this distance as a
/// score from 0 to 100.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{distance, indel_distance};
///
/// assert_eq!(indel_distance("colour", "color"), 1);
/// assert_eq!(indel_distance("grey", "gray"), 2);
/// assert_eq!(distance("grey", "gray"), 1);
/// ```
#[must_use]
pub fn indel_distance(first: &str, second: &str) -> usize {
    in_units!(first, second, |a, b| a.len() + b.len() - 2 * common(a, b))
}

/// Returns the length of the longest common subsequence of two strings: the most characters that both have in the same
/// order.
///
/// Other characters can stand between them.
///
/// # Examples
///
/// ```
/// use ludishtein_match::lcs_length;
///
/// // S, a, s, k, a, t and n are in both, in this order.
/// assert_eq!(lcs_length("Saskatoon", "Saskatchewan"), 7);
/// assert_eq!(lcs_length("abc", "xyz"), 0);
/// ```
#[must_use]
pub fn lcs_length(first: &str, second: &str) -> usize {
    in_units!(first, second, |a, b| common(a, b))
}

/// Returns the Hamming distance between two strings: the number of positions where they have a different character.
///
/// The strings can have different lengths. Each extra character of the longer one counts as 1.
///
/// # Examples
///
/// ```
/// use ludishtein_match::hamming_distance;
///
/// assert_eq!(hamming_distance("V8W 1P6", "V8V 1P6"), 1);
/// assert_eq!(hamming_distance("10110", "1011"), 1);
/// ```
#[must_use]
pub fn hamming_distance(first: &str, second: &str) -> usize {
    hamming(first, second)
}

/// Returns how similar two strings are, from 0 to 1: 1 minus the Levenshtein distance divided by the length of the
/// longer string.
///
/// Equal strings give 1, and two empty strings are equal. Other libraries call it the normalized Levenshtein
/// similarity.
///
/// # Examples
///
/// ```
/// use ludishtein_match::similarity;
///
/// assert_eq!(similarity("Winnepeg", "Winnipeg"), 0.875);
/// assert_eq!(similarity("same", "same"), 1.0);
/// assert_eq!(similarity("abc", "xyz"), 0.0);
/// ```
#[must_use]
pub fn similarity(first: &str, second: &str) -> f64 {
    let longer = units_in(first).max(units_in(second));
    if longer == 0 {
        return 1.0;
    }
    1.0 - distance(first, second) as f64 / longer as f64
}

fn units_in(text: &str) -> usize {
    if is_ascii(text.as_bytes()) {
        return text.len();
    }
    text.encode_utf16().count()
}

/// Returns the Jaro similarity of two strings, from 0 to 1.
///
/// It was made to compare the names of people. It counts the characters that both strings have at nearly the same
/// position, and lowers the score if they are in a different order. For names, [`jaro_winkler`] is often better.
///
/// # Examples
///
/// ```
/// use ludishtein_match::jaro;
///
/// assert_eq!(format!("{:.3}", jaro("MARTHA", "MARHTA")), "0.944");
/// assert_eq!(jaro("abc", "xyz"), 0.0);
/// ```
#[must_use]
pub fn jaro(first: &str, second: &str) -> f64 {
    in_units!(first, second, |a, b| jaro_of(Text::of(a), Text::of(b)))
}

/// Returns the Jaro-Winkler similarity of two strings, from 0 to 1.
///
/// This is the [`jaro`] similarity, raised for strings that start with the same characters, up to 4 of them. Typos are
/// less common at the start of a name. A Jaro similarity of 0.7 or less is not raised.
///
/// Each character of the common prefix has a weight of 0.1. To use another weight, call [`jaro_winkler_with`].
///
/// # Examples
///
/// ```
/// use ludishtein_match::{jaro, jaro_winkler};
///
/// assert_eq!(format!("{:.3}", jaro_winkler("Gordie Howe", "Gordy Howe")), "0.899");
/// assert_eq!(format!("{:.3}", jaro("Gordie Howe", "Gordy Howe")), "0.832");
/// ```
#[must_use]
pub fn jaro_winkler(first: &str, second: &str) -> f64 {
    jaro_winkler_with(first, second, PREFIX_WEIGHT)
}

/// Returns the Jaro-Winkler similarity of two strings, as [`jaro_winkler`] does, with your own weight for the common
/// prefix.
///
/// `prefix_weight` is how much each character of the common prefix counts, from 0 to 1. With 0, the result is the
/// [`jaro`] similarity. The result is never above 1.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{jaro, jaro_winkler_with};
///
/// assert_eq!(jaro_winkler_with("Gordie Howe", "Gordy Howe", 0.0), jaro("Gordie Howe", "Gordy Howe"));
/// assert_eq!(jaro_winkler_with("Gordie Howe", "Gordy Howe", 0.25), 1.0);
/// ```
///
/// # Panics
///
/// Panics if `prefix_weight` is not a number from 0 to 1.
#[must_use]
pub fn jaro_winkler_with(first: &str, second: &str, prefix_weight: f64) -> f64 {
    assert!((0.0..=1.0).contains(&prefix_weight), "prefix_weight must be a number from 0 to 1");
    in_units!(first, second, |a, b| winkler(jaro_of(Text::of(a), Text::of(b)), prefix_of(a, b), prefix_weight))
}
