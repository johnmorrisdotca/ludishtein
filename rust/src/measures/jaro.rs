//! The Jaro similarity, and what Winkler adds to it.

use alloc::vec;

use crate::blocks::{high_letters, Rows};
use crate::places::{low_bits, with_places, Places};
use crate::units::{Text, Unit};

/// Half of the letters that are out of order is rounded down, as in Winkler's own program.
#[inline(always)]
pub(crate) fn jaro_score(pairs: usize, moved: usize, n: usize, m: usize) -> f64 {
    if pairs == 0 {
        return 0.0;
    }
    let shared = pairs as f64;
    (shared / n as f64 + shared / m as f64 + (pairs - moved / 2) as f64 / shared) / 3.0
}

/// How far apart two letters can be to count as a pair.
#[inline(always)]
pub(crate) fn range_of(longer: usize) -> usize {
    if longer > 3 {
        longer / 2 - 1
    } else {
        0
    }
}

/// Bit i of `open` is 1 while place i of the shorter text, of up to 64 letters, has no partner, and `reach` has the
/// places close enough to the letter at hand. Each letter takes the first open place that holds the same letter.
#[inline(always)]
fn one_word<U: Unit>(places: impl Fn(U) -> u64, a: &[U], b: &[U]) -> f64 {
    let (n, m) = (a.len(), b.len());
    let range = range_of(m);
    let mut partners = [U::default(); 65];
    let mut open = low_bits(n);
    let mut reach = low_bits(range + 1);
    let mut pairs = 0;
    for (j, &letter) in b[..m.min(n + range)].iter().enumerate() {
        let can = places(letter) & open & reach;
        open ^= can & can.wrapping_neg();
        partners[pairs] = letter;
        pairs += usize::from(can != 0);
        reach = reach << 1 | u64::from(j < range);
    }
    let mut taken = !open & low_bits(n);
    let mut moved = 0;
    for &partner in &partners[..pairs] {
        moved += usize::from(a[taken.trailing_zeros() as usize] != partner);
        taken &= taken - 1;
    }
    jaro_score(pairs, moved, n, m)
}

/// For longer texts, the places of each letter in the shorter one are a list from first to last. What is too far back
/// for one letter of the longer text is too far back for all that follow, so no list is gone through twice, and the
/// time grows with the length and not with its square.
fn by_lists<U: Unit>(a: &[U], b: &[U]) -> f64 {
    const TAKEN: usize = usize::MAX;
    let (n, m) = (a.len(), b.len());
    let range = range_of(m);
    let rows = Rows::with_room_for(high_letters(a));
    // Places count from 1, and 0 is the end of a list.
    let mut heads = vec![0usize; rows.count::<U>()];
    let mut next = vec![0usize; n + 1];
    for (i, &letter) in a.iter().enumerate().rev() {
        let head = &mut heads[rows.add(letter)];
        next[i + 1] = *head;
        *head = i + 1;
    }
    let mut partners = vec![U::default(); n];
    let mut pairs = 0;
    for (j, &letter) in b[..m.min(n + range)].iter().enumerate() {
        let head = &mut heads[rows.find(letter)];
        while *head != 0 && *head + range < j + 1 {
            *head = next[*head];
        }
        if *head != 0 && *head <= j + 1 + range {
            partners[pairs] = letter;
            pairs += 1;
            *head = core::mem::replace(&mut next[*head], TAKEN);
        }
    }
    let taken = a.iter().zip(&next[1..]).filter(|(_, &next)| next == TAKEN);
    let moved = taken.zip(&partners).filter(|((letter, _), partner)| letter != partner).count();
    jaro_score(pairs, moved, n, m)
}

/// The Jaro similarity of two texts, 0 to 1.
pub(crate) fn jaro_of<U: Unit>(first: Text<U>, second: Text<U>) -> f64 {
    let (short, long) = if first.len() <= second.len() { (first, second) } else { (second, first) };
    let (a, b) = (short.letters, long.letters);
    if a == b {
        return 1.0;
    }
    if a.is_empty() {
        return 0.0;
    }
    if let Some(places) = short.places {
        return one_word(|letter| places.at(letter), a, b);
    }
    if a.len() > 64 {
        return by_lists(a, b);
    }
    with_places!(U, a, |places| one_word(places, a, b))
}

/// How many of the first four letters two texts share, from their start.
#[inline(always)]
pub(crate) fn prefix_of<U: Unit>(first: &[U], second: &[U]) -> usize {
    first.iter().zip(second).take(4).take_while(|(one, other)| one == other).count()
}

/// The Jaro-Winkler similarity from the Jaro similarity and the length of the shared prefix.
#[inline(always)]
pub(crate) fn winkler(alike: f64, prefix: usize, prefix_weight: f64) -> f64 {
    if alike <= 0.7 {
        return alike;
    }
    f64::min(1.0, alike + prefix as f64 * prefix_weight * (1.0 - alike))
}

pub(crate) const PREFIX_WEIGHT: f64 = 0.1;
