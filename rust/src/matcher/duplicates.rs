//! The entries of a list that are close to each other.

use alloc::vec;
use alloc::vec::Vec;

use super::lookup::Room;
use super::typed::Typed;
use super::words::Words;
use super::{gathered, Gathered, MatchOptions, LOOKUPS};
use crate::units::Unit;

/// Two entries of one list that are close to each other.
///
/// [`near_duplicates`] and [`near_duplicates_with`] return a list of them.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{near_duplicates, Pair};
///
/// let names = ["Jon Smith", "Mary Jones", "John Smith"];
/// assert_eq!(near_duplicates(&names, 1), [Pair { first: 0, second: 2, distance: 1 }]);
/// ```
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Pair {
    /// The index of the entry that comes first in the list, starting at 0.
    pub first: usize,
    /// The index of the other entry. It is always greater than `first`.
    pub second: usize,
    /// The edit distance between the two entries. It is 0 if they are the same.
    pub distance: usize,
}

/// Finds the near-duplicates in a list: every pair of entries within `max` edits of each other.
///
/// The pairs are in the order of the list, by their first entry and then by their second. Two entries that are the same
/// are a pair at distance 0. An index of the list finds the pairs, so it does not compare every entry with every other.
///
/// # Examples
///
/// ```
/// use ludishtein_match::near_duplicates;
///
/// let names = ["Jon Smith", "Mary Jones", "John Smith"];
/// let pairs = near_duplicates(&names, 1);
///
/// assert_eq!(pairs.len(), 1);
/// assert_eq!((names[pairs[0].first], names[pairs[0].second]), ("Jon Smith", "John Smith"));
/// assert_eq!(pairs[0].distance, 1);
/// ```
///
/// # Panics
///
/// Panics if the index would need more than about 4 billion entries. It has up to `max + 1` for each entry of the list,
/// or up to `2 * max + 1` with [`MatchOptions::swaps`].
#[must_use]
pub fn near_duplicates<S: AsRef<str>>(words: &[S], max: usize) -> Vec<Pair> {
    near_duplicates_with(words, max, &MatchOptions::new())
}

/// Finds the near-duplicates in a list, as [`near_duplicates`] does, with your own [`MatchOptions`].
///
/// # Examples
///
/// ```
/// use ludishtein_match::{near_duplicates_with, sort_words, MatchOptions};
///
/// let names = ["Smith John", "Mary Jones", "Jon Smith"];
/// let pairs = near_duplicates_with(&names, 1, &MatchOptions::new().normalize(sort_words));
/// assert_eq!((pairs[0].first, pairs[0].second), (0, 2));
/// ```
///
/// # Panics
///
/// Panics if the index would be too large, as [`near_duplicates`] does.
#[must_use]
pub fn near_duplicates_with<S: AsRef<str>>(words: &[S], max: usize, options: &MatchOptions) -> Vec<Pair> {
    match (gathered(words, options), options.swaps) {
        (Gathered::Ascii(units, offsets), false) => pairs_of::<_, false>(units, offsets, max),
        (Gathered::Ascii(units, offsets), true) => pairs_of::<_, true>(units, offsets, max),
        (Gathered::Wide(units, offsets), false) => pairs_of::<_, false>(units, offsets, max),
        (Gathered::Wide(units, offsets), true) => pairs_of::<_, true>(units, offsets, max),
    }
}

fn pairs_of<U: Unit, const SWAPS: bool>(units: Vec<U>, offsets: Vec<usize>, max: usize) -> Vec<Pair> {
    let most = max.min(offsets.windows(2).map(|ends| ends[1] - ends[0]).max().unwrap_or(0));
    // With swaps, few and large pieces and the way across their cuts are quicker than many small ones, as far as that
    // goes.
    let words = match (SWAPS, most) {
        (true, 2) => Words::new(units, offsets, &LOOKUPS[..2], false),
        (true, 3..) => Words::new(units, offsets, &[(most, most * 2 + 1)], false),
        _ => Words::new(units, offsets, &[(most, most + 1)], false),
    };
    let Some(pieces) = words.pieces.last() else {
        return Vec::new();
    };
    let mut pairs = Vec::new();
    // The last word each word was met by, so that none is compared twice with the same one.
    let mut met = vec![u32::MAX; words.len()];
    let mut room = Room::new();
    for first in 0..words.len() as u32 {
        let text = words.word(first as usize);
        let typed = Typed::new(text);
        let (sums, copy) = room.of(text);
        // Each word against those as long that come after it, and all that are longer.
        for length in text.len()..=(text.len() + most).min(words.longest) {
            words.each_stretch::<SWAPS>(pieces, sums, copy, length, |places, from, to| {
                places.each_alike(from, to, typed.letters, most, u32::MAX, |second| {
                    let met = &mut met[second as usize];
                    if *met == first || length == text.len() && second <= first {
                        return true;
                    }
                    let Some(word) = words.word_of(second, length) else {
                        return true;
                    };
                    *met = first;
                    let near = match most {
                        1 => typed.is_near::<SWAPS, 1>(word),
                        2 => typed.is_near::<SWAPS, 2>(word),
                        _ => true,
                    };
                    if near {
                        let distance = typed.edits::<SWAPS>(word, most);
                        if distance <= most {
                            let (first, second) = (first.min(second) as usize, first.max(second) as usize);
                            pairs.push(Pair { first, second, distance });
                        }
                    }
                    true
                });
            });
        }
    }
    pairs.sort_unstable_by_key(|pair| (pair.first, pair.second));
    pairs
}
