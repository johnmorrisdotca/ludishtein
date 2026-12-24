//! The entries of a list with the highest scores.

mod best;
mod bounds;
mod choices;
mod lanes;
mod look;
mod options;

pub use options::{RankOptions, Scorer};

use alloc::boxed::Box;
use alloc::string::String;
use alloc::vec::Vec;
use core::fmt;

use best::Best;
use choices::Choices;
use options::{Normalize, Own};

/// An entry that was found, and its score.
///
/// [`Ranker::best`] and [`Ranker::search`] return it. It holds the index and not the word, so you can look up anything
/// that you keep beside the list.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{Ranked, Ranker};
///
/// let provinces = Ranker::new(&["Ontario", "Quebec"]);
/// assert_eq!(provinces.best("Quebec City", None), Some(Ranked { index: 1, score: 90.0 }));
/// ```
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Ranked {
    /// The index of the entry in the list, starting at 0.
    pub index: usize,
    /// The score of the query and the entry.
    ///
    /// With [`RankOptions::normalize`], this is the score of the two strings after the function has changed them.
    pub score: f64,
}

enum List {
    Known(Box<Choices>),
    /// The strings as they are scored, and the caller's function that scores them.
    Own(Vec<String>, Own),
}

/// An index of a list, to find the entries with the highest score for a query.
///
/// Use it when strings are longer than a word, or can have more or other words than the list. For typos in single
/// words, a [`Matcher`](crate::Matcher) is faster.
///
/// The result is the same as from scoring every entry, but the index rules out most of them, which is much faster.
///
/// A `Ranker` keeps its own copy of the strings. The list cannot be changed later: create a new `Ranker` when it
/// changes. Lookups only need `&self`, and the type is `Send` and `Sync`, so several threads can share one.
///
/// # Examples
///
/// ```
/// use ludishtein_match::Ranker;
///
/// let cities = ["Saint John, New Brunswick", "St. John's, Newfoundland", "Victoria, British Columbia"];
/// let ranker = Ranker::new(&cities);
///
/// let found = ranker.best("st johns newfoundland", None).unwrap();
/// assert_eq!((cities[found.index], found.score), ("St. John's, Newfoundland", 80.0));
///
/// // With a minimum score, there may be no match.
/// assert_eq!(ranker.best("Tokyo", 60.0), None);
/// ```
pub struct Ranker {
    list: List,
    normalize: Option<Normalize>,
}

impl fmt::Debug for Ranker {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let mut out = f.debug_struct("Ranker");
        out.field("len", &self.len());
        match &self.list {
            List::Known(choices) => out.field("score", &choices.kind()),
            List::Own(..) => out.field("score", &"your own function"),
        };
        out.field("normalize", &self.normalize.is_some()).finish()
    }
}

impl Ranker {
    /// Creates a ranker for a list of strings, with the default [`RankOptions`].
    ///
    /// The list can be of `&str`, `String` or anything else that is `AsRef<str>`. It can be empty, and the same string
    /// can be in it more than once.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::Ranker;
    ///
    /// let teams = Ranker::new(&["Toronto Maple Leafs", "Montreal Canadiens", "Toronto Raptors"]);
    /// assert_eq!(teams.best("leafs toronto", None).unwrap().index, 0);
    /// ```
    ///
    /// # Panics
    ///
    /// Panics if the list has more than about 4 billion strings, or words in all of them, because the index uses 32-bit
    /// positions.
    #[must_use]
    pub fn new<S: AsRef<str>>(words: &[S]) -> Self {
        Self::with_options(words, RankOptions::new())
    }

    /// Creates a ranker for a list of strings, with your own [`RankOptions`].
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::{RankOptions, Ranker, Scorer};
    ///
    /// let options = RankOptions::new().score(Scorer::Ratio);
    /// let provinces = Ranker::with_options(&["Ontario", "Quebec"], options);
    /// assert_eq!(provinces.best("Ontaro", None).unwrap().index, 0);
    /// ```
    ///
    /// # Panics
    ///
    /// Panics if the list is too long, as [`Ranker::new`] does.
    #[must_use]
    pub fn with_options<S: AsRef<str>>(words: &[S], options: RankOptions) -> Self {
        let RankOptions { score, own, normalize } = options;
        let changed = normalize.as_ref().map(|normalize| words.iter().map(|word| normalize(word.as_ref())).collect());
        let list = match (own, changed) {
            (Some(own), Some(changed)) => List::Own(changed, own),
            (Some(own), None) => List::Own(words.iter().map(|word| word.as_ref().into()).collect(), own),
            (None, Some(changed)) => List::Known(Box::new(Choices::of::<String>(&changed, score))),
            (None, None) => List::Known(Box::new(Choices::of(words, score))),
        };
        Self { list, normalize }
    }

    /// Returns the number of strings in the list.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::Ranker;
    ///
    /// assert_eq!(Ranker::new(&["Ontario", "Quebec"]).len(), 2);
    /// ```
    #[must_use]
    pub fn len(&self) -> usize {
        match &self.list {
            List::Known(choices) => choices.len(),
            List::Own(texts, _) => texts.len(),
        }
    }

    /// Returns `true` if the list has no strings.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::Ranker;
    ///
    /// assert!(Ranker::new::<&str>(&[]).is_empty());
    /// ```
    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.len() == 0
    }

    /// Finds the entry with the highest score for `query`, or returns `None` if no score is at least `minimum`.
    ///
    /// `minimum` is a number, or `None` for any score. If two entries have the same score, the result is the one that
    /// comes first in the list.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::Ranker;
    ///
    /// let provinces = Ranker::new(&["Ontario", "Quebec", "Manitoba"]);
    /// assert_eq!(provinces.best("manitoba canada", 50.0).unwrap().index, 2);
    /// assert_eq!(provinces.best("Tokyo", 60.0), None);
    /// ```
    ///
    /// # Panics
    ///
    /// Panics if `minimum` is NaN, or if `query` has more than about 4 billion characters.
    #[must_use]
    pub fn best(&self, query: &str, minimum: impl Into<Option<f64>>) -> Option<Ranked> {
        self.top(query, 1, minimum.into()).into_iter().next()
    }

    /// Finds the `count` entries with the highest scores for `query`, highest first.
    ///
    /// Entries with the same score stay in the order of the list. `minimum` is a number, or `None` for any score. For
    /// every entry with a score of at least `minimum`, pass `usize::MAX` as `count`.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::Ranker;
    ///
    /// let teams = ["Toronto Maple Leafs", "Montreal Canadiens", "Toronto Raptors"];
    /// let ranker = Ranker::new(&teams);
    ///
    /// let found: Vec<&str> = ranker.search("toronto", 2, None).iter().map(|one| teams[one.index]).collect();
    /// assert_eq!(found, ["Toronto Maple Leafs", "Toronto Raptors"]);
    /// ```
    ///
    /// # Panics
    ///
    /// Panics if `minimum` is NaN, or if `query` has more than about 4 billion characters.
    #[must_use]
    pub fn search(&self, query: &str, count: usize, minimum: impl Into<Option<f64>>) -> Vec<Ranked> {
        self.top(query, count, minimum.into())
    }

    fn top(&self, query: &str, count: usize, minimum: Option<f64>) -> Vec<Ranked> {
        let minimum = minimum.unwrap_or(f64::NEG_INFINITY);
        assert!(!minimum.is_nan(), "minimum must be a number");
        if count == 0 {
            return Vec::new();
        }
        let changed = self.normalize.as_ref().map(|normalize| normalize(query));
        let query = changed.as_deref().unwrap_or(query);
        let mut best = Best::new(count, minimum);
        match &self.list {
            List::Known(choices) => choices.search(query, &mut best),
            List::Own(texts, score) => {
                for (index, text) in texts.iter().enumerate() {
                    best.take(index, score(query, text));
                }
            }
        }
        best.done()
    }
}
