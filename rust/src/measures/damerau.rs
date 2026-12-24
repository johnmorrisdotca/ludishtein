//! The full Damerau-Levenshtein distance.

use alloc::vec;

use crate::blocks::Blocks;
use crate::distance::trim;
use crate::places::{low_bits, with_places};
use crate::units::Unit;

// The true Damerau-Levenshtein distance in bit vectors. It is Hyyrö's method (2003), which has room for a swap of two
// neighbours only, with the wider swaps added.
//
// A swap that has letters put in or taken out between its two is worth its cost only when they all are in one of the
// texts (Zhao and Sahni, 2019). It then ends one edit above the cell two up and two back, and only if the table rises
// by one with every one of those letters. So one bit for each place, carried along while the table keeps rising, says
// that a swap can still end there: `open` along the text, and `within` along the word.
#[inline(always)]
fn one_word<U: Unit>(places: impl Fn(U) -> u64, n: usize, text: &[U]) -> usize {
    let (mut rises, mut falls, mut across, mut before, mut open) = (!0u64, 0u64, !0u64, 0u64, 0u64);
    let mut rises_before = !0u64;
    let (mut plus_before, mut plus_two_before) = (!0u64, !0u64);
    for &letter in text {
        let same = places(letter);
        open = before | (open & ((plus_two_before << 1) | 1));
        let within = ((same & rises_before).wrapping_add(rises_before) ^ rises_before) | same;
        let swapped = (((!across & within) << 1) & before) | (((!across & same) << 1) & open);
        across = ((same & rises).wrapping_add(rises) ^ rises) | same | falls | swapped;
        let plus = ((falls | !(across | rises)) << 1) | 1;
        let minus = (across & rises) << 1;
        rises_before = rises;
        rises = minus | !(across | plus);
        falls = plus & across;
        before = same;
        plus_two_before = plus_before;
        plus_before = plus;
    }
    let rows = low_bits(n);
    text.len() + (rises & rows).count_ones() as usize - (falls & rows).count_ones() as usize
}

// What a column hands to the block below it, one bit each: a rise at the bottom, a rise one place above it, a fall at
// the bottom, a wide swap still open along the word, and the two kinds of swap that end just below.
const RISE: u32 = 0;
const RISE_ABOVE: u32 = 1;
const FALL: u32 = 2;
const WITHIN: u32 = 3;
const ENDS_WITHIN: u32 = 4;
const ENDS_OPEN: u32 = 5;
/// The top row of the table rises everywhere.
const TOP: u8 = 1 << RISE | 1 << RISE_ABOVE;

/// The same for a longer word, a block of 64 rows at a time, each once along the whole text.
fn many_words<U: Unit>(places: &Blocks<U>, n: usize, text: &[U]) -> usize {
    let mut handed = vec![TOP; text.len()];
    let mut score = text.len();
    places.reach(places.size - 1);
    for block in 0..places.size {
        let (mut rises, mut falls, mut across, mut before, mut open) = (!0u64, 0u64, !0u64, 0u64, 0u64);
        let mut rises_before = !0u64;
        let (mut plus_before, mut plus_two_before) = (!0u64, !0u64);
        let (mut enters_before, mut enters_two_before) = (TOP, TOP);
        for (&letter, handed) in text.iter().zip(&mut handed) {
            let same = places.at(letter)[block].get();
            let enters = *handed;
            let bit = |which: u32| u64::from((enters >> which) & 1);
            open = before | (open & ((plus_two_before << 1) | u64::from((enters_two_before >> RISE_ABOVE) & 1)));
            let within =
                ((same & rises_before).wrapping_add(rises_before).wrapping_add(bit(WITHIN)) ^ rises_before) | same;
            let ends_within = !across & within;
            let ends_open = !across & same;
            let swapped =
                (((ends_within << 1) | bit(ENDS_WITHIN)) & before) | (((ends_open << 1) | bit(ENDS_OPEN)) & open);
            let seen = same | bit(FALL);
            across = ((seen & rises).wrapping_add(rises) ^ rises) | seen | falls | swapped;
            let plus = falls | !(across | rises);
            let minus = across & rises;
            *handed = ((plus >> 63) << RISE
                | ((plus >> 62) & 1) << RISE_ABOVE
                | (minus >> 63) << FALL
                | ((within & rises_before) >> 63) << WITHIN
                | (ends_within >> 63) << ENDS_WITHIN
                | (ends_open >> 63) << ENDS_OPEN) as u8;
            let plus = (plus << 1) | bit(RISE);
            let minus = (minus << 1) | bit(FALL);
            rises_before = rises;
            rises = minus | !(across | plus);
            falls = plus & across;
            before = same;
            plus_two_before = plus_before;
            plus_before = plus;
            enters_two_before = enters_before;
            enters_before = enters;
        }
        let rows = low_bits(n - block * 64);
        score += (rises & rows).count_ones() as usize;
        score -= (falls & rows).count_ones() as usize;
    }
    score
}

/// The distance in which two letters that changed places are one edit, whatever was put in or taken out between them.
pub(crate) fn damerau<U: Unit>(first: &[U], second: &[U]) -> usize {
    let (a, b) = if first.len() <= second.len() { (first, second) } else { (second, first) };
    let (a, b) = trim(a, b);
    if a.is_empty() {
        return b.len();
    }
    if a.len() > 64 {
        return many_words(&Blocks::of(a), a.len(), b);
    }
    let (word, text) = if b.len() <= 64 { (b, a) } else { (a, b) };
    with_places!(U, word, |places| one_word(places, word.len(), text))
}
