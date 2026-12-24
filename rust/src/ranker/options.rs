//! How strings are scored.

use alloc::boxed::Box;
use alloc::string::String;
use core::fmt;

/// The score that a [`Ranker`](crate::Ranker) ranks by. Each is a function of this crate with the same name.
///
/// The first three give a score from 0 to 1, and the ratios one from 0 to 100. For names and titles, start with
/// [`WeightedRatio`](Scorer::WeightedRatio), which is the default.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{RankOptions, Ranker, Scorer};
///
/// let names = ["Alice Munro", "Margaret Atwood", "Gabrielle Roy"];
/// let ranker = Ranker::with_options(&names, RankOptions::new().score(Scorer::TokenSortRatio));
/// let found = ranker.best("Atwood Margaret", None).unwrap();
/// assert_eq!((names[found.index], found.score), ("Margaret Atwood", 100.0));
/// ```
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum Scorer {
    /// [`similarity`](crate::similarity), from 0 to 1.
    Similarity,
    /// [`jaro`](crate::jaro), from 0 to 1.
    Jaro,
    /// [`jaro_winkler`](crate::jaro_winkler), from 0 to 1.
    JaroWinkler,
    /// [`ratio`](crate::ratio), from 0 to 100.
    Ratio,
    /// [`quick_ratio`](crate::quick_ratio), from 0 to 100.
    QuickRatio,
    /// [`partial_ratio`](crate::partial_ratio), from 0 to 100.
    PartialRatio,
    /// [`token_sort_ratio`](crate::token_sort_ratio), from 0 to 100.
    TokenSortRatio,
    /// [`token_set_ratio`](crate::token_set_ratio), from 0 to 100.
    TokenSetRatio,
    /// [`token_ratio`](crate::token_ratio), from 0 to 100.
    TokenRatio,
    /// [`partial_token_sort_ratio`](crate::partial_token_sort_ratio), from 0 to 100.
    PartialTokenSortRatio,
    /// [`partial_token_set_ratio`](crate::partial_token_set_ratio), from 0 to 100.
    PartialTokenSetRatio,
    /// [`partial_token_ratio`](crate::partial_token_ratio), from 0 to 100.
    PartialTokenRatio,
    /// [`weighted_ratio`](crate::weighted_ratio), from 0 to 100. This is the default.
    #[default]
    WeightedRatio,
}

pub(super) type Own = Box<dyn Fn(&str, &str) -> f64 + Send + Sync>;
pub(super) type Normalize = Box<dyn Fn(&str) -> String + Send + Sync>;

/// Options for how a [`Ranker`](crate::Ranker) scores strings.
///
/// | Option | Default | What it does |
/// | --- | --- | --- |
/// | [`score`](RankOptions::score) | [`Scorer::WeightedRatio`] | The score to rank by |
/// | [`score_with`](RankOptions::score_with) | none | The same, with a function of your own |
/// | [`normalize`](RankOptions::normalize) | none | A function that changes every string before it is scored |
///
/// # Examples
///
/// ```
/// use ludishtein_match::{RankOptions, Ranker, Scorer};
///
/// let options = RankOptions::new().score(Scorer::TokenSortRatio).normalize(|text| text.to_lowercase());
/// let writers = Ranker::with_options(&["Gabrielle Roy", "Réjean Ducharme"], options);
/// assert_eq!(writers.best("DUCHARME RÉJEAN", None).unwrap().score, 100.0);
/// ```
#[derive(Default)]
pub struct RankOptions {
    pub(super) score: Scorer,
    pub(super) own: Option<Own>,
    pub(super) normalize: Option<Normalize>,
}

impl RankOptions {
    /// Creates the default options: [`Scorer::WeightedRatio`], and strings are scored as they are.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::{RankOptions, Ranker};
    ///
    /// let teams = Ranker::with_options(&["Toronto Blue Jays", "Montreal Expos"], RankOptions::new());
    /// assert_eq!(teams.best("Blue Jays", None).unwrap().score, 90.0);
    /// ```
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Sets the score to rank by.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::{RankOptions, Ranker, Scorer};
    ///
    /// let options = RankOptions::new().score(Scorer::JaroWinkler);
    /// let players = Ranker::with_options(&["Gordie Howe", "Bobby Orr"], options);
    /// assert_eq!(players.best("Gordy Howe", 0.8).unwrap().index, 0);
    /// ```
    #[must_use]
    pub fn score(mut self, score: Scorer) -> Self {
        (self.score, self.own) = (score, None);
        self
    }

    /// Sets a function of your own as the score to rank by.
    ///
    /// It gets the query and an entry, and returns a number that is higher for more similar strings. It is called for
    /// every entry, so a lookup takes longer than with a [`Scorer`]. An entry whose score is not a number is left out.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::{hamming_distance, RankOptions, Ranker};
    ///
    /// // The postal code with the fewest different characters.
    /// let options = RankOptions::new().score_with(|query, code| -(hamming_distance(query, code) as f64));
    /// let codes = Ranker::with_options(&["V8W 1P6", "V5K 0A1"], options);
    /// let found = codes.best("V8V 1P6", None).unwrap();
    /// assert_eq!((found.index, found.score), (0, -1.0));
    /// ```
    #[must_use]
    pub fn score_with(mut self, score: impl Fn(&str, &str) -> f64 + Send + Sync + 'static) -> Self {
        self.own = Some(Box::new(score));
        self
    }

    /// Sets a function that changes every string before it is scored: the entries of the list and the query.
    ///
    /// Use it to ignore case, accents or punctuation.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::{RankOptions, Ranker};
    ///
    /// let options = RankOptions::new().normalize(|text| text.to_lowercase());
    /// let cities = Ranker::with_options(&["Toronto", "Montréal"], options);
    /// assert_eq!(cities.best("MONTRÉAL", None).unwrap().score, 100.0);
    /// ```
    #[must_use]
    pub fn normalize(mut self, normalize: impl Fn(&str) -> String + Send + Sync + 'static) -> Self {
        self.normalize = Some(Box::new(normalize));
        self
    }
}

impl fmt::Debug for RankOptions {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let mut out = f.debug_struct("RankOptions");
        match self.own {
            Some(_) => out.field("score", &"your own function"),
            None => out.field("score", &self.score),
        };
        out.field("normalize", &self.normalize.is_some()).finish()
    }
}
