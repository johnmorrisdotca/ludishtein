//! The order of words.

use alloc::string::String;
use alloc::vec::Vec;

/// Sorts the words of a string, to match names and titles in which the order of the words does not matter.
///
/// Words are separated by white space, and the result has one space between them. White space is what Python's
/// `str.isspace` takes as such, in every version of this library. Words are sorted by UTF-16 code unit, so `Z` comes
/// before `a`.
///
/// Pass this function to [`MatchOptions::normalize`](crate::MatchOptions::normalize) to sort the words of every entry
/// and every query.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{sort_words, Matcher, MatchOptions};
///
/// assert_eq!(sort_words("Smith  John"), "John Smith");
///
/// let people = Matcher::with_options(&["Ann Lee", "John Smith"], MatchOptions::new().normalize(sort_words));
/// assert_eq!(people.closest("Smith Jon", 1).unwrap().index, 1);
/// ```
#[must_use]
pub fn sort_words(text: &str) -> String {
    let mut words: Vec<&str> = text
        .split(|letter: char| letter.is_whitespace() || matches!(letter, '\u{1c}'..='\u{1f}'))
        .filter(|word| !word.is_empty())
        .collect();
    words.sort_by(|a, b| a.encode_utf16().cmp(b.encode_utf16()));
    words.join(" ")
}
