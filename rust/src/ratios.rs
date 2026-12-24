//! The ratios from 0 to 100.

mod partial;
mod phrases;
mod scores;

pub(crate) use partial::percent;
pub(crate) use phrases::{is_space, Phrase, Side, Sorted, Word};
pub(crate) use scores::{of_a_length, part_scale};

use crate::ranker::Scorer;
use crate::units::{in_units, Text};
use partial::partial;

#[inline(always)]
fn score_two(scorer: Scorer, first: &str, second: &str) -> f64 {
    in_units!(first, second, |a, b| scorer.score(&Side::of(a), &Side::of(b), 0.0))
}

/// Returns how similar two strings are, from 0 to 100, by the characters that both have in the same order.
///
/// It is twice the length of the longest common subsequence, divided by the length of both strings together, times 100.
/// Equal strings give 100, and strings with no character in common give 0.
///
/// This is the simplest of the ratios. If one string can be longer than the other, or can have its words in another
/// order, use [`weighted_ratio`].
///
/// # Examples
///
/// ```
/// use ludishtein_match::ratio;
///
/// assert_eq!(format!("{:.1}", ratio("Saskatchewan", "Saskatchewen")), "91.7");
/// assert_eq!(ratio("same", "same"), 100.0);
/// assert_eq!(ratio("abc", "xyz"), 0.0);
/// ```
#[must_use]
pub fn ratio(first: &str, second: &str) -> f64 {
    score_two(Scorer::Ratio, first, second)
}

/// Returns the [`ratio`] of two strings, but 0 if either is empty, even if both are.
///
/// Use it when an empty field should not count as a match for another empty field.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{quick_ratio, ratio};
///
/// assert_eq!(quick_ratio("abcd", "abxd"), 75.0);
/// assert_eq!((ratio("", ""), quick_ratio("", "")), (100.0, 0.0));
/// ```
#[must_use]
pub fn quick_ratio(first: &str, second: &str) -> f64 {
    score_two(Scorer::QuickRatio, first, second)
}

/// Returns the [`ratio`] of the shorter string and the most similar part of the longer one, from 0 to 100.
///
/// It is 100 if one string is inside the other. To know which part it is, call [`partial_match`].
///
/// # Examples
///
/// ```
/// use ludishtein_match::{partial_ratio, ratio};
///
/// assert_eq!(partial_ratio("Blue Jays", "Toronto Blue Jays"), 100.0);
/// assert_eq!(format!("{:.1}", ratio("Blue Jays", "Toronto Blue Jays")), "69.2");
/// ```
#[must_use]
pub fn partial_ratio(first: &str, second: &str) -> f64 {
    score_two(Scorer::PartialRatio, first, second)
}

/// One of the two strings of a comparison.
///
/// [`PartialMatch::within`] says in which of the two the part is.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{partial_match, Which};
///
/// assert_eq!(partial_match("Blue Jays", "Toronto Blue Jays").within, Which::Second);
/// ```
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum Which {
    /// The first string.
    First,
    /// The second string.
    Second,
}

/// The part of a string that [`partial_match`] found.
///
/// Positions count characters as everywhere in this crate: in UTF-16 code units, starting at 0. In an ASCII string they
/// are also byte positions, so you can slice the string with them.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{partial_match, PartialMatch, Which};
///
/// let found = partial_match("Blue Jays", "Toronto Blue Jays");
/// assert_eq!(found, PartialMatch { score: 100.0, within: Which::Second, start: 8, end: 17 });
/// ```
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct PartialMatch {
    /// The [`partial_ratio`] of the two strings, from 0 to 100.
    pub score: f64,
    /// The string that has the part: the longer one, or either if they are equally long.
    pub within: Which,
    /// Where the part starts in that string.
    pub start: usize,
    /// Where the part ends, one past its last character.
    pub end: usize,
}

/// Finds the part of the longer string that is most similar to the shorter one, and its score.
///
/// If several parts have the highest score, the result is the first. If the strings are equally long, a part of the
/// second comes before a part of the first. If they have no character in common, the part is empty.
///
/// # Examples
///
/// ```
/// use ludishtein_match::partial_match;
///
/// let title = "The Hockey Sweater, by Roch Carrier";
/// let found = partial_match("Hockey Swaeter", title);
/// assert_eq!(&title[found.start..found.end], "Hockey Sweater");
/// assert_eq!(format!("{:.1}", found.score), "92.9");
///
/// // In a string that is not ASCII, take the part from its UTF-16 code units.
/// let title = "東京都の地図";
/// let found = partial_match("京都", title);
/// let part: Vec<u16> = title.encode_utf16().skip(found.start).take(found.end - found.start).collect();
/// assert_eq!(String::from_utf16_lossy(&part), "京都");
/// ```
#[must_use]
pub fn partial_match(first: &str, second: &str) -> PartialMatch {
    let found = in_units!(first, second, |a, b| partial(Text::of(a), Text::of(b), 0.0, true));
    let within = if found.of_first { Which::First } else { Which::Second };
    PartialMatch { score: found.score, within, start: found.start, end: found.end }
}

/// Returns the [`ratio`] of two strings with the words of each sorted first, so the order of the words does not matter.
///
/// Words are separated by white space, as in [`sort_words`](crate::sort_words).
///
/// # Examples
///
/// ```
/// use ludishtein_match::{ratio, token_sort_ratio};
///
/// assert_eq!(token_sort_ratio("Margaret Atwood", "Atwood Margaret"), 100.0);
/// assert_eq!(format!("{:.1}", ratio("Margaret Atwood", "Atwood Margaret")), "53.3");
/// ```
///
/// # Panics
///
/// Panics if a string has more than about 4 billion characters.
#[must_use]
pub fn token_sort_ratio(first: &str, second: &str) -> f64 {
    score_two(Scorer::TokenSortRatio, first, second)
}

/// Returns a score from 0 to 100 for the words that two strings have in common, in any order.
///
/// It is 100 if every word of one string is in the other. A word that comes twice counts once. A string without words
/// gives 0.
///
/// It compares the common words with those words and the rest of each string, and takes the highest [`ratio`].
///
/// # Examples
///
/// ```
/// use ludishtein_match::token_set_ratio;
///
/// assert_eq!(token_set_ratio("University of Toronto", "Toronto University of of"), 100.0);
/// assert_eq!(token_set_ratio("Montreal Canadiens", "Canadiens de Montreal"), 100.0);
/// ```
///
/// # Panics
///
/// Panics if a string has more than about 4 billion characters.
#[must_use]
pub fn token_set_ratio(first: &str, second: &str) -> f64 {
    score_two(Scorer::TokenSetRatio, first, second)
}

/// Returns the higher of [`token_sort_ratio`] and [`token_set_ratio`]. It is faster than calling both.
///
/// # Examples
///
/// ```
/// use ludishtein_match::token_ratio;
///
/// assert_eq!(token_ratio("Banff National Park", "National Park Banff Alberta"), 100.0);
/// ```
///
/// # Panics
///
/// Panics if a string has more than about 4 billion characters.
#[must_use]
pub fn token_ratio(first: &str, second: &str) -> f64 {
    score_two(Scorer::TokenRatio, first, second)
}

/// Returns the [`partial_ratio`] of two strings with the words of each sorted first.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{partial_ratio, partial_token_sort_ratio};
///
/// let (name, title) = ("Ontario Lake", "map of Lake Ontario");
/// assert_eq!(partial_token_sort_ratio(name, title), 100.0);
/// assert_eq!(format!("{:.1}", partial_ratio(name, title)), "73.7");
/// ```
///
/// # Panics
///
/// Panics if a string has more than about 4 billion characters.
#[must_use]
pub fn partial_token_sort_ratio(first: &str, second: &str) -> f64 {
    score_two(Scorer::PartialTokenSortRatio, first, second)
}

/// Returns 100 if two strings have a word in common, and otherwise the [`partial_ratio`] of their sorted words, each
/// taken once.
///
/// A string without words gives 0.
///
/// # Examples
///
/// ```
/// use ludishtein_match::partial_token_set_ratio;
///
/// assert_eq!(partial_token_set_ratio("Port Moody", "Moody Blues"), 100.0);
/// assert_eq!(format!("{:.1}", partial_token_set_ratio("Regina", "Virginia Woolf")), "66.7");
/// ```
///
/// # Panics
///
/// Panics if a string has more than about 4 billion characters.
#[must_use]
pub fn partial_token_set_ratio(first: &str, second: &str) -> f64 {
    score_two(Scorer::PartialTokenSetRatio, first, second)
}

/// Returns the higher of [`partial_token_sort_ratio`] and [`partial_token_set_ratio`]. It is faster than calling both.
///
/// # Examples
///
/// ```
/// use ludishtein_match::partial_token_ratio;
///
/// assert_eq!(partial_token_ratio("Port Moody", "Moody Blues"), 100.0);
/// ```
///
/// # Panics
///
/// Panics if a string has more than about 4 billion characters.
#[must_use]
pub fn partial_token_ratio(first: &str, second: &str) -> f64 {
    score_two(Scorer::PartialTokenRatio, first, second)
}

/// Returns a good general-purpose score for two strings, from 0 to 100.
///
/// It is the highest of several ratios, and the less strict ones are multiplied by a weight below 1:
///
/// | Strings | Ratios and weights |
/// | --- | --- |
/// | Of similar length | [`ratio`], and [`token_ratio`] × 0.95 |
/// | One at least 1.5 times as long as the other | [`ratio`], [`partial_ratio`] × 0.9, and [`partial_token_ratio`] × 0.855 |
/// | One more than 8 times as long as the other | [`ratio`], [`partial_ratio`] × 0.6, and [`partial_token_ratio`] × 0.57 |
///
/// An empty string gives 0. A [`Ranker`](crate::Ranker) uses this score unless you choose another.
///
/// # Examples
///
/// ```
/// use ludishtein_match::weighted_ratio;
///
/// assert_eq!(weighted_ratio("Atwood Margaret", "Margaret Atwood"), 95.0);
/// assert_eq!(weighted_ratio("Blue Jays", "Toronto Blue Jays"), 90.0);
/// ```
///
/// # Panics
///
/// Panics if a string has more than about 4 billion characters.
#[must_use]
pub fn weighted_ratio(first: &str, second: &str) -> f64 {
    score_two(Scorer::WeightedRatio, first, second)
}
