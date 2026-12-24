//! The Levenshtein distance, the same with swaps, and which method finds it soonest.

mod band;
mod column;
mod ends;
mod few;
mod meet;
mod registers;

pub(crate) use band::many_words;
pub(crate) use column::{one_word, one_word_to_four};
pub(crate) use ends::{shared_start, trim};
pub(crate) use few::within_few;
pub(crate) use meet::{meet, room_for, Meeting, NEVER};
pub(crate) use registers::{near_in_one, near_in_two, pack_two};

use crate::blocks::Blocks;
use crate::places::with_places;
use crate::units::{in_units, pack_few, Unit, HIGH};
use band::{band, narrow_ascii, NARROW};
use column::{few_letters, whole_word};
use few::{by_diagonals, MOST_BY_DIAGONALS};
use meet::from_both_ends;

/// Returns the Levenshtein distance between two strings.
///
/// That is the fewest characters to insert, delete or replace to turn one string into the other. Characters are UTF-16
/// code units, as everywhere in this crate, so an emoji counts as 2. The strings can be of any length.
///
/// If you only need to know whether two strings are close, [`distance_within`] is faster. To compare one string with a
/// whole list, use [`closest`](crate::closest) or a [`Matcher`](crate::Matcher).
///
/// # Examples
///
/// ```
/// use ludishtein_match::distance;
///
/// assert_eq!(distance("kitten", "sitting"), 3);
/// assert_eq!(distance("same", "same"), 0);
/// assert_eq!(distance("", "four"), 4);
/// assert_eq!(distance("東京都", "京都"), 1);
/// ```
#[must_use]
pub fn distance(first: &str, second: &str) -> usize {
    measure::<false>(first, second)
}

/// Returns the optimal string alignment (OSA) distance between two strings: the edit distance with a swap of two
/// adjacent characters as 1 edit.
///
/// [`distance`] counts a swap as 2 edits. Swaps are common typos, so this is often the better measure for text that
/// people typed. It is also called the restricted Damerau-Levenshtein distance: no other edit can fall between two
/// characters that were swapped.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{distance, osa_distance};
///
/// assert_eq!(distance("psuh", "push"), 2);
/// assert_eq!(osa_distance("psuh", "push"), 1);
/// ```
#[must_use]
pub fn osa_distance(first: &str, second: &str) -> usize {
    measure::<true>(first, second)
}

/// Returns the Levenshtein distance between two strings, or `None` if it is greater than `max`.
///
/// This is faster than [`distance`] for strings that are far apart, because it stops as soon as the result must be
/// greater than `max`. The longer the strings and the smaller `max`, the more time it saves.
///
/// # Examples
///
/// ```
/// use ludishtein_match::distance_within;
///
/// assert_eq!(distance_within("kitten", "sitting", 3), Some(3));
/// assert_eq!(distance_within("kitten", "sitting", 2), None);
/// ```
#[must_use]
pub fn distance_within(first: &str, second: &str, max: usize) -> Option<usize> {
    measure_within::<false>(first, second, max)
}

/// Returns the optimal string alignment (OSA) distance between two strings, or `None` if it is greater than `max`.
///
/// It counts edits as [`osa_distance`] does, and stops early as [`distance_within`] does.
///
/// # Examples
///
/// ```
/// use ludishtein_match::osa_distance_within;
///
/// assert_eq!(osa_distance_within("psuh", "push", 1), Some(1));
/// assert_eq!(osa_distance_within("psuh", "pull", 1), None);
/// ```
#[must_use]
pub fn osa_distance_within(first: &str, second: &str, max: usize) -> Option<usize> {
    measure_within::<true>(first, second, max)
}

fn measure_within<const SWAPS: bool>(first: &str, second: &str, max: usize) -> Option<usize> {
    let edits = measure_few::<SWAPS>(first, second)
        .unwrap_or_else(|| in_units!(first, second, |a, b| between_within::<_, SWAPS>(a, b, max)));
    Some(edits).filter(|&edits| edits <= max)
}

#[inline]
fn measure<const SWAPS: bool>(first: &str, second: &str) -> usize {
    measure_few::<SWAPS>(first, second).unwrap_or_else(|| measure_more::<SWAPS>(first, second))
}

/// The distance between two texts that are ASCII and have no more than eight letters.
#[inline(always)]
fn measure_few<const SWAPS: bool>(first: &str, second: &str) -> Option<usize> {
    let (a, b) = (first.as_bytes(), second.as_bytes());
    if a.len().max(b.len()) > 8 {
        return None;
    }
    let (few, others) = (pack_few(a), pack_few(b));
    ((few | others) & HIGH == 0).then(|| few_letters::<SWAPS>(few, a.len() as u32, others, b.len() as u32))
}

#[inline(never)]
fn measure_more<const SWAPS: bool>(first: &str, second: &str) -> usize {
    in_units!(first, second, |a, b| between::<_, SWAPS>(a, b))
}

/// Long texts that share fewer letters than this at their ends seldom differ in only a few places.
const WORTH_TRYING: usize = 4;

pub(crate) fn between<U: Unit, const SWAPS: bool>(first: &[U], second: &[U]) -> usize {
    let (a, b) = if first.len() <= second.len() { (first, second) } else { (second, first) };
    let (a, b) = trim(a, b);
    let (n, m) = (a.len(), b.len());
    if n == 0 {
        return m;
    }
    // Longer texts are often a slip or two apart, which the walk finds far sooner than the table. It gives up early,
    // but is not worth trying on texts that share neither their first letter nor their last.
    if n >= 16 && m - n <= 2 && n < first.len().min(second.len()) {
        let found = within_few::<U, SWAPS>(a, b, 2);
        if found <= 2 {
            return found;
        }
    }
    if n <= 64 {
        // The table has a column for each letter of the shorter, if the longer fits in a word.
        let (word, text) = if m <= 64 { (b, a) } else { (a, b) };
        return with_places!(U, word, |places| whole_word::<U, SWAPS>(places, word.len(), text));
    }
    // How many letters the two share at their ends.
    let shared = first.len().min(second.len()) - n;
    if shared >= WORTH_TRYING {
        if let Some(found) = from_both_ends::<U, SWAPS>(a, b, usize::MAX) {
            return found;
        }
    }
    // Long texts that are alike are settled in a narrow band. When it is too narrow, how far off it was says how wide
    // the next should be.
    let mut limit = NARROW;
    if m - n > limit {
        limit = m - n + m / 16;
    } else if U::ASCII && shared > 0 {
        let (below, above) = band(n, m, limit, SWAPS);
        let found = narrow_ascii::<U, SWAPS>(a, b, limit, below, above);
        if found <= limit {
            return found;
        }
        limit = (limit * 2).max(found + found / 4);
    }
    let places = Blocks::of(a);
    while limit < m / 2 {
        let found = many_words::<U, SWAPS>(&places, n, b, limit);
        if found <= limit {
            return found;
        }
        limit = (limit * 2).max(found + found / 4);
    }
    many_words::<U, SWAPS>(&places, n, b, m)
}

/// The distance when it is at most `limit`, otherwise anything above `limit`.
fn between_within<U: Unit, const SWAPS: bool>(first: &[U], second: &[U], limit: usize) -> usize {
    if first.len().abs_diff(second.len()) > limit {
        return usize::MAX;
    }
    if limit <= 2 {
        return within_few::<U, SWAPS>(first, second, limit);
    }
    let longer = first.len().max(second.len());
    if limit >= longer / 2 {
        return between::<U, SWAPS>(first, second);
    }
    let (a, b) = trim(first, second);
    let (n, m) = (a.len(), b.len());
    // The band has no rows for a text with no letters.
    if n == 0 || m == 0 {
        return n + m;
    }
    if n.max(m) < 16 {
        return between::<U, SWAPS>(a, b);
    }
    if limit <= MOST_BY_DIAGONALS {
        return by_diagonals::<U, SWAPS>(a, b, limit);
    }
    if n.max(m) < longer {
        if n.abs_diff(m) <= 2 {
            let found = within_few::<U, SWAPS>(a, b, 2);
            if found <= 2 {
                return found;
            }
        }
        if n.min(m) > 64 && longer - n.max(m) >= WORTH_TRYING {
            let (a, b) = if n <= m { (a, b) } else { (b, a) };
            if let Some(found) = from_both_ends::<U, SWAPS>(a, b, limit) {
                return found;
            }
        }
    }
    let (below, above) = band(n, m, limit, SWAPS);
    if U::ASCII && below + above < 64 && below <= n {
        return narrow_ascii::<U, SWAPS>(a, b, limit, below, above);
    }
    if longer <= 64 {
        return between::<U, SWAPS>(a, b);
    }
    let (a, b) = if n <= m { (a, b) } else { (b, a) };
    many_words::<U, SWAPS>(&Blocks::of(a), a.len(), b, limit)
}
