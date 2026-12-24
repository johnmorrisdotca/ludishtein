//! The highest score that two texts can have, from how long they are and how many letters they have in common.

use super::Scorer;
use crate::measures::{winkler, PREFIX_WEIGHT};
use crate::ratios::{is_space, of_a_length, part_scale, percent};
use crate::units::Unit;

/// Bounds are worked out with the same divisions as scores, and this is far more than the rounding of those.
pub(super) const SLACK: f64 = 1e-9;

/// More than any count of letters that lanes give.
pub(super) const NEVER: u8 = u8::MAX;

impl Scorer {
    pub(super) fn by_words(self) -> bool {
        !matches!(
            self,
            Self::Similarity | Self::Jaro | Self::JaroWinkler | Self::Ratio | Self::QuickRatio | Self::PartialRatio
        )
    }

    pub(super) fn by_text(self) -> bool {
        !self.by_words() || self == Self::WeightedRatio
    }

    /// Whether two texts that share a word can score higher than the letters in common say.
    pub(super) fn shares(self) -> bool {
        self.by_words() && !matches!(self, Self::TokenSortRatio | Self::PartialTokenSortRatio)
    }

    pub(super) fn by_pairs(self) -> bool {
        matches!(self, Self::Jaro | Self::JaroWinkler)
    }

    pub(super) fn highest(self) -> f64 {
        match self {
            Self::Similarity | Self::Jaro | Self::JaroWinkler => 1.0,
            _ => 100.0,
        }
    }
}

/// How long two texts are, and their words when each is taken once.
#[derive(Clone, Copy)]
pub(super) struct Sizes {
    pub(super) typed: usize,
    pub(super) typed_words: usize,
    pub(super) length: usize,
    pub(super) length_words: usize,
}

/// The highest score of a part of the longer text, which has at least the letters it has in common with the shorter
/// one.
fn part_most(common: usize, n: usize, m: usize) -> f64 {
    let shorter = n.min(m);
    let shared = common.min(shorter);
    percent(shared, shorter + shared)
}

fn winkler_most(jaro: f64) -> f64 {
    winkler(jaro, 4, PREFIX_WEIGHT).max(jaro)
}

/// The highest score that the letters in common allow two texts that share no word, when neither has a word twice: with
/// `common` of them for the texts as they are, and then for their words in order. Neither falls as `common` rises.
#[derive(Clone, Copy)]
pub(super) struct Bounds {
    pub(super) kind: Scorer,
    pub(super) sizes: Sizes,
}

impl Bounds {
    /// Whether the higher of the two is the score itself, and not only a bound.
    pub(super) fn exact(&self) -> bool {
        match self.kind {
            Scorer::Ratio
            | Scorer::QuickRatio
            | Scorer::TokenSortRatio
            | Scorer::TokenSetRatio
            | Scorer::TokenRatio => true,
            Scorer::WeightedRatio => of_a_length(self.sizes.typed, self.sizes.length),
            _ => false,
        }
    }

    #[inline(always)]
    pub(super) fn by_text(&self, common: usize) -> f64 {
        let (n, m) = (self.sizes.typed, self.sizes.length);
        let longer = n.max(m);
        match self.kind {
            Scorer::Ratio | Scorer::QuickRatio => percent(common, n + m),
            Scorer::Similarity => 1.0 - (longer - common) as f64 / longer as f64,
            Scorer::PartialRatio => part_most(common, n, m),
            Scorer::WeightedRatio if of_a_length(n, m) => percent(common, n + m),
            Scorer::WeightedRatio => percent(common, n + m).max(part_most(common, n, m) * part_scale(n, m)),
            Scorer::Jaro | Scorer::JaroWinkler if common == 0 => 0.0,
            Scorer::Jaro | Scorer::JaroWinkler => {
                let most = (common as f64 / n as f64 + common as f64 / m as f64 + 1.0) / 3.0;
                if self.kind == Scorer::Jaro {
                    most
                } else {
                    winkler_most(most)
                }
            }
            _ => f64::NEG_INFINITY,
        }
    }

    #[inline(always)]
    pub(super) fn by_words(&self, common: usize) -> f64 {
        let (n, m) = (self.sizes.typed_words, self.sizes.length_words);
        match self.kind {
            Scorer::TokenSortRatio | Scorer::TokenSetRatio | Scorer::TokenRatio => percent(common, n + m),
            Scorer::PartialTokenSortRatio | Scorer::PartialTokenSetRatio | Scorer::PartialTokenRatio => {
                part_most(common, n, m)
            }
            Scorer::WeightedRatio if of_a_length(self.sizes.typed, self.sizes.length) => percent(common, n + m) * 0.95,
            Scorer::WeightedRatio => part_most(common, n, m) * 0.95 * part_scale(self.sizes.typed, self.sizes.length),
            _ => f64::NEG_INFINITY,
        }
    }

    /// The highest of all, for texts of these lengths.
    pub(super) fn most(&self) -> f64 {
        let by_text = self.by_text(self.sizes.typed.min(self.sizes.length));
        by_text.max(self.by_words(self.sizes.typed_words.min(self.sizes.length_words)))
    }

    /// The least letters in common that can still be enough, of those from `from` on.
    #[inline(always)]
    pub(super) fn least(bound: impl Fn(usize) -> f64, from: u8, most: usize, needed: f64) -> u8 {
        (from as usize..=most).find(|&common| bound(common) + SLACK >= needed).map_or(NEVER, |common| common as u8)
    }
}

/// The highest score that is possible with `common` letters in common at the most, whatever their order.
pub(super) fn bound(kind: Scorer, common: usize, sizes: Sizes) -> f64 {
    let Sizes { typed: n, typed_words, length: m, length_words } = sizes;
    let whole = |n: usize, m: usize| percent(common.min(n).min(m), n + m);
    // Of the lengths there can be, the one that scores highest is the closest to what is in common.
    let fit = |least: usize, most: usize| least.max(most.min(common));
    let in_words = whole(fit(typed_words, n), fit(length_words, m));
    match kind {
        Scorer::Similarity | Scorer::Jaro | Scorer::JaroWinkler if n + m == 0 => 1.0,
        Scorer::Jaro | Scorer::JaroWinkler if common == 0 => 0.0,
        Scorer::Jaro | Scorer::JaroWinkler => {
            let shared = common as f64;
            let most = (f64::min(1.0, shared / n as f64) + f64::min(1.0, shared / m as f64) + 1.0) / 3.0;
            if kind == Scorer::Jaro {
                most
            } else {
                winkler_most(most)
            }
        }
        Scorer::Similarity => common.min(n).min(m) as f64 / n.max(m) as f64,
        Scorer::Ratio | Scorer::QuickRatio => whole(n, m),
        Scorer::TokenSortRatio | Scorer::TokenSetRatio | Scorer::TokenRatio => in_words,
        Scorer::PartialRatio => part_most(common, n, m),
        Scorer::WeightedRatio if of_a_length(n, m) => whole(n, m).max(in_words * 0.95),
        Scorer::WeightedRatio => {
            let scale = part_scale(n, m);
            let in_part = part_most(common, typed_words, length_words) * 0.95 * scale;
            whole(n, m).max(part_most(common, n, m) * scale).max(in_part)
        }
        _ => part_most(common, typed_words, length_words),
    }
}

/// The highest score of two texts that share words which are `both` letters long, with the spaces between them.
pub(super) fn sharing_bound(kind: Scorer, both: usize, common: usize, sizes: Sizes) -> f64 {
    if matches!(kind, Scorer::PartialTokenSetRatio | Scorer::PartialTokenRatio) {
        return 100.0;
    }
    let shared = both + 1;
    let (one, other) = (sizes.typed_words.saturating_sub(shared), sizes.length_words.saturating_sub(shared));
    let mut set = 100.0;
    if one > 0 && other > 0 {
        let rest = common.saturating_sub(shared).min(one).min(other);
        set = f64::max(percent(shared + rest, 2 * shared + one + other), percent(both, 2 * both + 1 + one.min(other)));
    }
    if kind == Scorer::TokenSetRatio {
        return set;
    }
    let plain = bound(kind, common, sizes);
    if kind == Scorer::TokenRatio {
        return plain.max(set);
    }
    let (n, m) = (sizes.typed, sizes.length);
    plain.max(if of_a_length(n, m) { set * 0.95 } else { 95.0 * part_scale(n, m) })
}

/// A bit for each kind of letter that a text has, for each it has twice and for each it has three times, and how many
/// more there are. Letters that share a bit only make what two texts seem to have in common larger. All white space is
/// one letter, because sorted words have a space for any of it.
#[derive(Clone, Copy, Default)]
pub(super) struct Levels {
    times: [u64; 3],
    more: u32,
}

impl Levels {
    pub(super) fn of<U: Unit>(text: &[U]) -> Self {
        let mut levels = Self::default();
        for &letter in text {
            let mut bit = if is_space(letter) { 1 } else { 1 << (letter.code() & 63) };
            for level in &mut levels.times {
                let had = *level & bit;
                *level |= bit;
                bit = had;
            }
            levels.more += u32::from(bit != 0);
        }
        levels
    }

    #[inline(always)]
    pub(super) fn common(&self, other: &Self) -> usize {
        let same = self.times.iter().zip(&other.times).map(|(one, other)| (one & other).count_ones()).sum::<u32>();
        (same + self.more.min(other.more)) as usize
    }
}
