//! One word against another, up to a limit.

use core::cell::OnceCell;

use super::letters::letters_of;
use crate::blocks::Blocks;
use crate::distance::{many_words, near_in_one, near_in_two, one_word, one_word_to_four, pack_two, within_few};
use crate::places::Places;
use crate::units::{pack_few, Unit};

/// A typed word, ready to be compared with many.
pub(super) struct Typed<'a, U: Unit> {
    pub(super) text: &'a [U],
    pub(super) letters: u32,
    /// All its letters, when they fit.
    one: u64,
    two: u128,
    /// Made the first time a limit comes up that is too high for `within_few`.
    places: OnceCell<U::Places>,
    blocks: OnceCell<Blocks<'a, U>>,
}

impl<'a, U: Unit> Typed<'a, U> {
    #[inline(always)]
    pub(super) fn new(text: &'a [U]) -> Self {
        let two = if text.len() <= 2 * U::LANES { pack_two(text) } else { 0 };
        Typed {
            text,
            letters: letters_of(text),
            one: two as u64,
            two,
            places: OnceCell::new(),
            blocks: OnceCell::new(),
        }
    }

    /// The distance to `word`, or something above `limit` when it is above it.
    #[inline]
    pub(super) fn edits<const SWAPS: bool>(&self, word: &[U], limit: usize) -> usize {
        let n = self.text.len();
        if n.abs_diff(word.len()) > limit {
            return limit + 1;
        }
        if limit <= 2 {
            return within_few::<U, SWAPS>(self.text, word, limit);
        }
        if n == 0 {
            return word.len();
        }
        if n <= 64 {
            let places = self.places.get_or_init(|| U::Places::of(self.text));
            return one_word::<U, SWAPS>(|letter| places.at(letter), n, word, limit);
        }
        many_words::<U, SWAPS>(self.blocks.get_or_init(|| Blocks::of(self.text)), n, word, limit)
    }

    /// The distances to four words of one length, or something above `limit` for those that are above it.
    #[inline]
    pub(super) fn edits_of_four<const SWAPS: bool>(&self, words: [&[U]; 4], limit: usize) -> [usize; 4] {
        let n = self.text.len();
        if n == 0 || n > 64 {
            return words.map(|word| self.edits::<SWAPS>(word, limit));
        }
        let places = self.places.get_or_init(|| U::Places::of(self.text));
        one_word_to_four::<U, SWAPS>(|letter| places.at(letter), n, words, limit)
    }

    /// Whether `word` is within `LIMIT` edits, 1 or 2. The two lengths are no further apart than that.
    #[inline(always)]
    pub(super) fn is_near<const SWAPS: bool, const LIMIT: usize>(&self, word: &[U]) -> bool {
        let (n, length) = (self.text.len(), word.len());
        let longer = n.max(length);
        if n.min(length) == 0 {
            return true;
        }
        if longer <= U::LANES {
            near_in_one::<U, SWAPS, LIMIT>(self.one, n as i32, pack_few(word), length as i32)
        } else if longer <= 2 * U::LANES {
            near_in_two::<U, SWAPS, LIMIT>(self.two, n as i32, pack_two(word), length as i32)
        } else {
            within_few::<U, SWAPS>(self.text, word, LIMIT) <= LIMIT
        }
    }
}
