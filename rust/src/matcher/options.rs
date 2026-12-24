//! How strings are compared.

use alloc::borrow::Cow;
use alloc::boxed::Box;
use alloc::string::String;
use core::fmt;

type Normalize = Box<dyn Fn(&str) -> String + Send + Sync>;

/// Options for how strings are compared.
///
/// There are three:
///
/// | Option | Default | What it does |
/// | --- | --- | --- |
/// | [`swaps`](MatchOptions::swaps) | `false` | With `true`, a swap of two adjacent characters counts as 1 edit, not 2 |
/// | [`normalize`](MatchOptions::normalize) | none | A function that changes every string before it is compared |
/// | [`prepare_for`](MatchOptions::prepare_for) | `0` | Up to how many edits a `Matcher` makes its indexes for at once |
///
/// Pass them to [`Matcher::with_options`](crate::Matcher::with_options), [`closest_with`](crate::closest_with) or
/// [`near_duplicates_with`](crate::near_duplicates_with).
///
/// # Examples
///
/// ```
/// use ludishtein_match::{Matcher, MatchOptions};
///
/// // Ignore case, and count a swap as 1 edit.
/// let options = MatchOptions::new().swaps(true).normalize(|text| text.to_lowercase());
/// let places = Matcher::with_options(&["Toronto", "Québec"], options);
/// let found = places.closest("QUÉBCE", 1).unwrap();
/// assert_eq!((found.index, found.distance), (1, 1));
/// ```
#[derive(Default)]
pub struct MatchOptions {
    pub(super) swaps: bool,
    normalize: Option<Normalize>,
    pub(super) prepare_for: usize,
}

impl MatchOptions {
    /// Creates the default options: a swap counts as 2 edits, and strings are compared as they are.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::{closest_with, MatchOptions};
    ///
    /// let words = ["push", "pull"];
    /// assert_eq!(closest_with("psuh", &words, None, &MatchOptions::new()).unwrap().distance, 2);
    /// ```
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Sets whether a swap of two adjacent characters counts as 1 edit. By default it counts as 2.
    ///
    /// With `true`, distances are those of [`osa_distance`](crate::osa_distance).
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::{closest_with, MatchOptions};
    ///
    /// let words = ["push", "pull"];
    /// let options = MatchOptions::new().swaps(true);
    /// assert_eq!(closest_with("psuh", &words, None, &options).unwrap().distance, 1);
    /// ```
    #[must_use]
    pub fn swaps(mut self, swaps: bool) -> Self {
        self.swaps = swaps;
        self
    }

    /// Sets a function that changes every string before it is compared: the entries of the list and the query.
    ///
    /// Use it to ignore case, accents, spaces or the order of words. For the order of words, pass
    /// [`sort_words`](crate::sort_words). The function should return the same result each time for the same string,
    /// because it can be called more than once for an entry.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::{Matcher, MatchOptions};
    ///
    /// // Ignore case, spaces and hyphens.
    /// let options = MatchOptions::new().normalize(|text| text.to_lowercase().replace([' ', '-'], ""));
    /// let codes = Matcher::with_options(&["AB-1234", "CD-5678"], options);
    ///
    /// assert_eq!(codes.closest("cd 5678", 0).unwrap().index, 1);
    /// ```
    #[must_use]
    pub fn normalize(mut self, normalize: impl Fn(&str) -> String + Send + Sync + 'static) -> Self {
        self.normalize = Some(Box::new(normalize));
        self
    }

    /// Sets up to how many edits a [`Matcher`](crate::Matcher) makes its indexes for when it is created.
    ///
    /// The index for 1 and 2 edits is always made then. Those for 3, 4 and 5 edits are otherwise made after 32 lookups
    /// that need them, and the lookup that makes one takes longer. Use this to have them from the start. The results
    /// are the same.
    ///
    /// Each index takes time and memory, so ask for no more than you need. A number that is more than there are indexes
    /// for makes all of them. With [`swaps`](MatchOptions::swaps) there is one for 3 edits in lists of 16,000 words or
    /// more, and none for 4 or 5. Without the crate feature `std`, this is the only way to have an index for more than
    /// 2 edits.
    ///
    /// [`closest_with`](crate::closest_with) and [`near_duplicates_with`](crate::near_duplicates_with) ignore it.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein_match::{Matcher, MatchOptions};
    ///
    /// let provinces = ["Newfoundland and Labrador", "Prince Edward Island", "Saskatchewan"];
    /// let matcher = Matcher::with_options(&provinces, MatchOptions::new().prepare_for(3));
    ///
    /// assert_eq!(matcher.closest("Saskachewin", 3).unwrap().index, 2);
    /// ```
    #[must_use]
    pub fn prepare_for(mut self, edits: usize) -> Self {
        self.prepare_for = edits;
        self
    }

    /// The text that is compared in place of this one.
    #[inline(always)]
    pub(super) fn key<'a>(&self, text: &'a str) -> Cow<'a, str> {
        match &self.normalize {
            Some(normalize) => Cow::Owned(normalize(text)),
            None => Cow::Borrowed(text),
        }
    }

    /// `read` of that text. In a loop over many texts this is quicker than `key`, which may leave memory to give back.
    #[inline(always)]
    pub(super) fn with_key<R>(&self, text: &str, read: impl FnOnce(&str) -> R) -> R {
        match &self.normalize {
            Some(normalize) => read(&normalize(text)),
            None => read(text),
        }
    }
}

impl fmt::Debug for MatchOptions {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("MatchOptions")
            .field("swaps", &self.swaps)
            .field("normalize", &self.normalize.is_some())
            .field("prepare_for", &self.prepare_for)
            .finish()
    }
}
