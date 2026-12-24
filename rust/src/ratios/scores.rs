//! Every score of two texts, for the functions and for `Ranker`.

use super::partial::{partial, percent};
use super::phrases::{compare, Compared, Phrase, Rest, Side};
use crate::distance::between;
use crate::measures::{common_of, jaro_of, prefix_of, winkler, PREFIX_WEIGHT};
use crate::ranker::Scorer;
use crate::small::Small;
use crate::units::{Text, Unit};

#[inline(always)]
pub(crate) fn ratio_of<U: Unit>(a: Text<U>, b: Text<U>) -> f64 {
    percent(common_of(a, b), a.len() + b.len())
}

fn no_rest<U: Unit>() -> Rest<U> {
    (Small::new(), Small::new())
}

/// The words of both texts count as one text that each of the two has more to add to.
fn set_score<U: Unit>(compared: &Compared<U>) -> f64 {
    let (both, one, other) = (compared.both, compared.first.len(), compared.second.len());
    if one == 0 || other == 0 {
        return if both == 0 { 0.0 } else { 100.0 };
    }
    let alike = common_of(compared.first, compared.second);
    if both == 0 {
        return percent(alike, one + other);
    }
    f64::max(percent(both + 1 + alike, 2 * (both + 1) + one + other), percent(both, 2 * both + 1 + one.min(other)))
}

fn any_order_score<U: Unit>(first: &Phrase<U>, second: &Phrase<U>) -> f64 {
    let mut rest = no_rest();
    let compared = compare(first, second, &mut rest);
    let in_order = ratio_of(first.text, second.text);
    // With no word in common and none twice, the two are the same comparison.
    if compared.whole {
        return in_order;
    }
    in_order.max(set_score(&compared))
}

// These, and `weighted`, give the score, or any lower one than that when it is not above `above`.
fn part_set_score<U: Unit>(first: &Phrase<U>, second: &Phrase<U>, above: f64) -> f64 {
    let mut rest = no_rest();
    let compared = compare(first, second, &mut rest);
    if compared.both > 0 {
        return 100.0;
    }
    if compared.first.len() == 0 || compared.second.len() == 0 {
        return 0.0;
    }
    partial(compared.first, compared.second, above, false).score
}

fn any_part_score<U: Unit>(first: &Phrase<U>, second: &Phrase<U>, above: f64) -> f64 {
    let mut rest = no_rest();
    let compared = compare(first, second, &mut rest);
    if compared.both > 0 {
        return 100.0;
    }
    let in_order = partial(first.text, second.text, above, false).score;
    if compared.whole {
        return in_order;
    }
    partial(compared.first, compared.second, in_order, false).score
}

/// Whether `weighted` compares two texts as a whole, and not a part of the longer one.
#[inline(always)]
pub(crate) fn of_a_length(n: usize, m: usize) -> bool {
    (n.max(m) as f64) < n.min(m) as f64 * 1.5
}

#[inline(always)]
pub(crate) fn part_scale(n: usize, m: usize) -> f64 {
    if n.max(m) <= n.min(m) * 8 {
        0.9
    } else {
        0.6
    }
}

fn weighted<U: Unit>(first: &Side<U>, second: &Side<U>, above: f64) -> f64 {
    let (n, m) = (first.text.len(), second.text.len());
    if n == 0 || m == 0 {
        return 0.0;
    }
    // Two single words are the same comparison in any order.
    let single = first.is_word() && second.is_word();
    if of_a_length(n, m) {
        let plain = ratio_of(first.text, second.text);
        if plain >= 95.0 || single {
            return plain;
        }
        return plain.max(any_order_score(&first.words(), &second.words()) * 0.95);
    }
    let scale = part_scale(n, m);
    // A little under a score that is already sure of its place, so that rounding never puts a worse one above it.
    let under = |score: f64, weight: f64| score / weight - 1e-9;
    let mut best = above;
    // Texts that share a word have most of their score at once, and the rest is then soon ruled out.
    if !single {
        let (one, other) = (first.words(), second.words());
        if one.marks & other.marks != 0 && compare(&one, &other, &mut no_rest()).both > 0 {
            best = best.max(100.0 * 0.95 * scale);
        }
    }
    best = best.max(partial(first.text, second.text, under(best, scale), false).score * scale);
    if !single && best < 95.0 * scale {
        let part = any_part_score(&first.words(), &second.words(), under(best, 0.95 * scale));
        best = best.max(part * 0.95 * scale);
    }
    // The whole texts differ so much in length that they seldom score higher than a part.
    if percent(n.min(m), n + m) > best {
        return best.max(ratio_of(first.text, second.text));
    }
    best
}

impl Scorer {
    /// The score. When it is not above `above`, some of them give another that is not above it either.
    #[inline(always)]
    pub(crate) fn score<U: Unit>(self, first: &Side<U>, second: &Side<U>, above: f64) -> f64 {
        let (a, b) = (first.text, second.text);
        match self {
            Self::Similarity => {
                let longer = a.len().max(b.len());
                if longer == 0 {
                    return 1.0;
                }
                1.0 - between::<U, false>(a.letters, b.letters) as f64 / longer as f64
            }
            Self::Jaro => jaro_of(a, b),
            Self::JaroWinkler => winkler(jaro_of(a, b), prefix_of(a.letters, b.letters), PREFIX_WEIGHT),
            Self::Ratio => ratio_of(a, b),
            Self::QuickRatio if a.len() == 0 || b.len() == 0 => 0.0,
            Self::QuickRatio => ratio_of(a, b),
            Self::PartialRatio => partial(a, b, above, false).score,
            Self::TokenSortRatio => ratio_of(first.words().text, second.words().text),
            Self::TokenSetRatio => set_score(&compare(&first.words(), &second.words(), &mut no_rest())),
            Self::TokenRatio => any_order_score(&first.words(), &second.words()),
            Self::PartialTokenSortRatio => partial(first.words().text, second.words().text, above, false).score,
            Self::PartialTokenSetRatio => part_set_score(&first.words(), &second.words(), above),
            Self::PartialTokenRatio => any_part_score(&first.words(), &second.words(), above),
            Self::WeightedRatio => weighted(first, second, above),
        }
    }
}
