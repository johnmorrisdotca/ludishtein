//! A single lookup, without an index.

use alloc::vec::Vec;

use super::typed::Typed;
use super::{Match, MatchOptions};
use crate::units::Unit;

/// Finds the closest word to `query` in a list, within `max` edits, or returns `None` if there is no close match.
///
/// Use this for a single lookup: it scans the list and builds no index. To search the same list many times, create a
/// [`Matcher`](crate::Matcher). The result is the same as that of [`Matcher::closest`](crate::Matcher::closest).
///
/// `max` is a number, or `None` for any distance. If two words are equally close, the result is the one that comes
/// first in the list.
///
/// # Examples
///
/// ```
/// use ludishtein_match::closest;
///
/// let provinces = ["Ontario", "Quebec", "Manitoba"];
///
/// let found = closest("Quebeck", &provinces, None).unwrap();
/// assert_eq!((provinces[found.index], found.distance), ("Quebec", 1));
///
/// // With a limit, there may be no close match.
/// assert_eq!(closest("Paris", &provinces, 2), None);
/// ```
#[must_use]
pub fn closest<S: AsRef<str>>(query: &str, words: &[S], max: impl Into<Option<usize>>) -> Option<Match> {
    closest_with(query, words, max, &MatchOptions::new())
}

/// Finds the closest word to `query` in a list, as [`closest`] does, with your own [`MatchOptions`].
///
/// # Examples
///
/// ```
/// use ludishtein_match::{closest_with, MatchOptions};
///
/// let provinces = ["Ontario", "Quebec", "Manitoba"];
/// let options = MatchOptions::new().swaps(true).normalize(|text| text.to_lowercase());
///
/// let found = closest_with("ONTAROI", &provinces, 1, &options).unwrap();
/// assert_eq!((provinces[found.index], found.distance), ("Ontario", 1));
/// ```
#[must_use]
pub fn closest_with<S: AsRef<str>>(
    query: &str,
    words: &[S],
    max: impl Into<Option<usize>>,
    options: &MatchOptions,
) -> Option<Match> {
    let max = max.into().unwrap_or(usize::MAX);
    let query = options.key(query);
    match (query.is_ascii(), options.swaps) {
        (true, false) => scan::<u8, false, S>(&query, words, max, options),
        (true, true) => scan::<u8, true, S>(&query, words, max, options),
        (false, false) => scan::<u16, false, S>(&query, words, max, options),
        (false, true) => scan::<u16, true, S>(&query, words, max, options),
    }
}

/// The first letter of a text and its last, in the bytes that they have in UTF-8.
struct Ends {
    first: u32,
    first_bytes: u32,
    last: u32,
    last_bytes: u32,
}

impl Ends {
    /// Those of a text that one edit cannot change both of. That takes three letters.
    fn of(text: &str) -> Option<Self> {
        let (first, last) = (text.chars().next()?, text.chars().next_back()?);
        text.chars().nth(2)?;
        let (first_bytes, last_bytes) = (!0 >> (32 - 8 * first.len_utf8()), !0 << (32 - 8 * last.len_utf8()));
        let bytes = text.as_bytes();
        let (mut start, mut end) = ([0; 4], [0; 4]);
        for i in 0..bytes.len().min(4) {
            (start[i], end[3 - i]) = (bytes[i], bytes[bytes.len() - 1 - i]);
        }
        let (first, last) = (u32::from_le_bytes(start) & first_bytes, u32::from_le_bytes(end) & last_bytes);
        Some(Self { first, first_bytes, last, last_bytes })
    }

    /// Whether a word has neither of them. Not known for the shortest words.
    #[inline(always)]
    fn both_differ<U: Unit>(&self, word: &[u8]) -> bool {
        // An ASCII letter is one byte, which is in no other letter.
        if U::ASCII {
            let differ = |first: u8, last: u8| (first != self.first as u8) & (last != (self.last >> 24) as u8);
            return matches!(word, &[first, .., last] if differ(first, last));
        }
        let (Some(start), Some(end)) = (word.first_chunk(), word.last_chunk()) else {
            return false;
        };
        (u32::from_le_bytes(*start) & self.first_bytes != self.first)
            & (u32::from_le_bytes(*end) & self.last_bytes != self.last)
    }
}

fn scan<U: Unit, const SWAPS: bool, S: AsRef<str>>(
    text: &str,
    words: &[S],
    max: usize,
    options: &MatchOptions,
) -> Option<Match> {
    /// How many words are ruled out at a time.
    const SOME: usize = 32;
    let (mut held, mut scratch) = (Vec::new(), Vec::new());
    let typed = Typed::new(U::units_of(text, &mut held));
    let ends = Ends::of(text);
    let n = typed.text.len();
    // Whether a word is worth a look, from how many bytes it has and its first and last letter. An edit adds or takes
    // at most three bytes, and a word has no more letters than bytes.
    let worth = |word: &str, limit: usize| {
        let least = text.len().saturating_sub(3 * limit).max(n.saturating_sub(limit));
        let differs = limit <= 1 && ends.as_ref().is_some_and(|ends| ends.both_differ::<U>(word.as_bytes()));
        (word.len() >= least) & (word.len() <= text.len() + 3 * limit) & !differs
    };
    let mut limit = max.min(usize::MAX / 8);
    let mut best = None;
    let mut seen = 0;
    while limit > 0 && seen < words.len() {
        let some = &words[seen..words.len().min(seen + SOME)];
        // All of them are asked first, because the processor cannot guess the answers.
        let mut near = 0u32;
        for (i, word) in some.iter().enumerate() {
            near |= u32::from(options.with_key(word.as_ref(), |word| worth(word, limit))) << i;
        }
        seen += some.len();
        while near != 0 && limit > 0 {
            let index = seen - some.len() + near.trailing_zeros() as usize;
            near &= near - 1;
            let distance = options.with_key(words[index].as_ref(), |word| {
                let word = U::units_of(word, &mut scratch);
                let near = match limit {
                    _ if n.abs_diff(word.len()) > limit => false,
                    1 => typed.is_near::<SWAPS, 1>(word),
                    2 => typed.is_near::<SWAPS, 2>(word),
                    _ => true,
                };
                if near {
                    typed.edits::<SWAPS>(word, limit)
                } else {
                    limit + 1
                }
            });
            // In list order, so only a closer entry replaces the best.
            if distance <= limit {
                best = Some(Match { index, distance });
                if distance == 0 {
                    return best;
                }
                limit = distance - 1;
                if limit == 0 {
                    seen = index + 1;
                }
            }
        }
    }
    // Only the text itself can still be closer.
    let same = |word: &S| options.with_key(word.as_ref(), |word| worth(word, 0) && word == text);
    words[seen..].iter().position(same).map(|i| Match { index: seen + i, distance: 0 }).or(best)
}
