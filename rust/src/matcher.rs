//! The closest words of a list.

mod closest;
mod duplicates;
#[cfg(feature = "std")]
mod later;
mod letters;
mod lookup;
mod options;
mod pieces;
mod typed;
mod words;

pub use closest::{closest, closest_with};
pub use duplicates::{near_duplicates, near_duplicates_with, Pair};
pub use options::MatchOptions;

use alloc::vec::Vec;
use core::fmt;

use crate::units::{with_ascii, with_wide};
use words::{deepest, Words};

/// A match: which entry of the list it is, and how close it is to the query.
///
/// [`Matcher::closest`], [`Matcher::search`], [`closest`] and [`closest_with`] return it. It holds the index and not
/// the word, so you can look up anything that you keep beside the list.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{closest, Match};
///
/// let provinces = ["Ontario", "Quebec", "Manitoba"];
/// let found = closest("Quebeck", &provinces, None).unwrap();
///
/// assert_eq!(found, Match { index: 1, distance: 1 });
/// assert_eq!(provinces[found.index], "Quebec");
/// ```
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Match {
    /// The index of the entry in the list, starting at 0.
    pub index: usize,
    /// The edit distance between the query and the entry. It is 0 for an exact match.
    ///
    /// With [`MatchOptions::normalize`], this is the distance between the two strings after the function has changed
    /// them.
    pub distance: usize,
}

/// The kinds of index for lookups within 1 edit, 2, and so on: into how many pieces the words are cut for that many
/// edits. A swap over a cut is found apart.
const LOOKUPS: [(usize, usize); 5] = [(1, 2), (2, 3), (3, 4), (4, 5), (5, 6)];

/// A list whose words are all ASCII takes half the room, and none of its text has to be turned into anything.
enum List {
    Ascii(Words<u8>),
    Wide(Words<u16>),
}

/// An index of a list of words, to find the closest one to a query.
///
/// Create it once and use it for every lookup. Creating it takes longer than a single scan of the list, and each lookup
/// is far faster after that. For a single lookup, use [`closest`].
///
/// A `Matcher` keeps its own copy of the words. The list cannot be changed later: create a new `Matcher` when it
/// changes. Lookups only need `&self`, and the type is `Send` and `Sync`, so several threads can share one.
///
/// The results are always exact, the same as from comparing every word.
///
/// There is a separate index for each number of edits, up to 5. Those for 1 and 2 edits are made when the `Matcher` is
/// created. Each of the others is made after 32 lookups that need it, or at once with [`MatchOptions::prepare_for`].
/// Without one, a lookup scans the list. With [`MatchOptions::swaps`] there is one for 3 edits in lists of 16,000 words
/// or more, and none for 4 or 5. For 100,000 words, each of those for 3, 4 and 5 edits takes some milliseconds to make
/// and 50 to 90 bytes a word.
///
/// # Examples
///
/// ```
/// use ludishtein_match::Matcher;
///
/// let words = ["add", "commit", "comment", "push"];
/// let matcher = Matcher::new(&words);
///
/// let found = matcher.closest("comit", 2).unwrap();
/// assert_eq!((words[found.index], found.distance), ("commit", 1));
///
/// assert_eq!(matcher.closest("xyzzy", 2), None);
/// assert_eq!(matcher.closest("xyzzy", None).unwrap().distance, 5);
/// ```
pub struct Matcher {
    list: List,
    options: MatchOptions,
}

impl fmt::Debug for Matcher {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("Matcher").field("len", &self.len()).field("options", &self.options).finish()
    }
}

impl Matcher {
    /// Creates a matcher for a list of words, with the default [`MatchOptions`].
    ///
    /// The list can be of `&str`, `String` or anything else that is `AsRef<str>`. It can be empty, and the same word
    /// can be in it more than once.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::Matcher;
    ///
    /// let matcher = Matcher::new(&["add", "commit", "push"]);
    /// assert_eq!(matcher.closest("pish", 1).unwrap().index, 2);
    /// ```
    ///
    /// # Panics
    ///
    /// Panics if the list has more than about 1.4 billion words, because the index uses 32-bit positions.
    #[must_use]
    pub fn new<S: AsRef<str>>(words: &[S]) -> Self {
        Self::with_options(words, MatchOptions::new())
    }

    /// Creates a matcher for a list of words, with your own [`MatchOptions`].
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::{Matcher, MatchOptions};
    ///
    /// let options = MatchOptions::new().normalize(|text| text.to_lowercase());
    /// let cities = Matcher::with_options(&["Toronto", "Montréal"], options);
    /// assert_eq!(cities.closest("TORONTO", 0).unwrap().index, 0);
    /// ```
    ///
    /// # Panics
    ///
    /// Panics if the list is too long, as [`Matcher::new`] does.
    #[must_use]
    pub fn with_options<S: AsRef<str>>(words: &[S], options: MatchOptions) -> Self {
        let kinds = &LOOKUPS[..options.prepare_for.clamp(2, deepest(words.len(), options.swaps))];
        let list = match gathered(words, &options) {
            Gathered::Ascii(units, offsets) => List::Ascii(Words::new(units, offsets, kinds, true)),
            Gathered::Wide(units, offsets) => List::Wide(Words::new(units, offsets, kinds, true)),
        };
        Self { list, options }
    }

    /// Returns the number of words in the list.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::Matcher;
    ///
    /// assert_eq!(Matcher::new(&["add", "commit", "push"]).len(), 3);
    /// ```
    #[must_use]
    pub fn len(&self) -> usize {
        match &self.list {
            List::Ascii(words) => words.len(),
            List::Wide(words) => words.len(),
        }
    }

    /// Returns `true` if the list has no words.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::Matcher;
    ///
    /// assert!(Matcher::new::<&str>(&[]).is_empty());
    /// ```
    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.len() == 0
    }

    /// Finds the closest word to `query` within `max` edits, or returns `None` if there is no close match.
    ///
    /// `max` is a number, or `None` for any distance. If two words are equally close, the result is the one that comes
    /// first in the list, so put the more likely words first.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::Matcher;
    ///
    /// let words = ["add", "commit", "push"];
    /// let matcher = Matcher::new(&words);
    ///
    /// let found = matcher.closest("comit", 2).unwrap();
    /// assert_eq!((words[found.index], found.distance), ("commit", 1));
    ///
    /// assert_eq!(matcher.closest("xyzzy", 2), None);
    /// assert_eq!(matcher.closest("xyzzy", None).unwrap().distance, 5);
    /// ```
    #[must_use]
    pub fn closest(&self, query: &str, max: impl Into<Option<usize>>) -> Option<Match> {
        let max = max.into().unwrap_or(usize::MAX);
        let query = self.options.key(query);
        match (&self.list, self.options.swaps) {
            (List::Ascii(words), false) => with_ascii(&query, |text| words.closest::<false>(text, max)),
            (List::Ascii(words), true) => with_ascii(&query, |text| words.closest::<true>(text, max)),
            (List::Wide(words), false) => with_wide(&query, |text| words.closest::<false>(text, max)),
            (List::Wide(words), true) => with_wide(&query, |text| words.closest::<true>(text, max)),
        }
    }

    /// Finds up to `count` of the closest words to `query` within `max` edits, closest first.
    ///
    /// Words that are equally close stay in the order of the list. `max` is a number, or `None` for any distance. For
    /// every word within `max` edits, pass `usize::MAX` as `count`. If there is no close match, the result is empty.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::Matcher;
    ///
    /// let words = ["comment", "commit", "push"];
    /// let matcher = Matcher::new(&words);
    ///
    /// // The 2 closest words.
    /// let found = matcher.search("commt", 2, None);
    /// assert_eq!((words[found[0].index], words[found[1].index]), ("commit", "comment"));
    ///
    /// // Every word within 1 edit.
    /// assert_eq!(matcher.search("commt", usize::MAX, 1).len(), 1);
    /// ```
    #[must_use]
    pub fn search(&self, query: &str, count: usize, max: impl Into<Option<usize>>) -> Vec<Match> {
        let max = max.into().unwrap_or(usize::MAX);
        if count == 0 {
            return Vec::new();
        }
        let query = self.options.key(query);
        match (&self.list, self.options.swaps) {
            (List::Ascii(words), false) => with_ascii(&query, |text| words.search::<false>(text, count, max)),
            (List::Ascii(words), true) => with_ascii(&query, |text| words.search::<true>(text, count, max)),
            (List::Wide(words), false) => with_wide(&query, |text| words.search::<false>(text, count, max)),
            (List::Wide(words), true) => with_wide(&query, |text| words.search::<true>(text, count, max)),
        }
    }
}

/// The letters of every word of a list, one after another, and where each word starts and the last one ends.
enum Gathered {
    Ascii(Vec<u8>, Vec<usize>),
    Wide(Vec<u16>, Vec<usize>),
}

fn gathered<S: AsRef<str>>(words: &[S], options: &MatchOptions) -> Gathered {
    let mut text = Vec::with_capacity(words.iter().map(|word| word.as_ref().len()).sum());
    let mut offsets = Vec::with_capacity(words.len() + 1);
    offsets.push(0);
    for word in words {
        let word = options.key(word.as_ref());
        if !word.is_ascii() {
            break;
        }
        text.extend_from_slice(word.as_bytes());
        offsets.push(text.len());
    }
    let rest = &words[offsets.len() - 1..];
    if rest.is_empty() {
        return Gathered::Ascii(text, offsets);
    }
    let mut wide: Vec<u16> = text.into_iter().map(u16::from).collect();
    for word in rest {
        wide.extend(options.key(word.as_ref()).encode_utf16());
        offsets.push(wide.len());
    }
    Gathered::Wide(wide, offsets)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn prepare_for_makes_the_indexes_at_once() {
        for (swaps, prepared, made) in
            [(false, 0, 2), (false, 2, 2), (false, 3, 3), (false, 5, 5), (false, usize::MAX, 5), (true, 5, 2)]
        {
            let options = MatchOptions::new().swaps(swaps).prepare_for(prepared);
            let pieces = match Matcher::with_options(&["Ottawa", "Montréal"], options).list {
                List::Ascii(words) => words.pieces,
                List::Wide(words) => words.pieces,
            };
            assert!(pieces.iter().map(|pieces| pieces.most).eq(1..=made), "{prepared}");
        }
    }
}
