//! The longest common subsequence.

use alloc::vec;

use crate::blocks::Blocks;
use crate::distance::trim;
use crate::places::{low_bits, with_places, Places};
use crate::small::Small;
use crate::units::{Text, Unit};

/// The longest common subsequence in bit vectors (Hyyrö, 2004), of a word of `n` letters, 1 to 64, and a text: bit i is
/// 0 once the subsequence of the text so far and the first i + 1 letters of the word is longer than that of the first
/// i.
#[inline(always)]
fn common_word<U: Unit>(places: impl Fn(U) -> u64, n: usize, text: &[U]) -> usize {
    let mut rest = !0u64;
    for &letter in text {
        let same = places(letter) & rest;
        rest = rest.wrapping_add(same) | (rest & !same);
    }
    (!rest & low_bits(n)).count_ones() as usize
}

/// Takes `W` words of the column, from word `at` on, through a stretch of the text. `carries` has a number for each
/// letter of that: 1 where the word above grew by one, if `IN`, and afterwards 1 where the last of these words did, if
/// `OUT`.
#[inline(always)]
fn grow_words<U: Unit, const W: usize, const IN: bool, const OUT: bool>(
    places: &Blocks<U>,
    column: &mut [u64],
    at: usize,
    text: &[U],
    carries: &mut [u8],
) {
    let mut rest = [0; W];
    rest.copy_from_slice(&column[at..at + W]);
    for (j, &letter) in text.iter().enumerate() {
        let row = &places.at(letter)[at..at + W];
        let mut carry = IN && carries[j] != 0;
        for (rest, places) in rest.iter_mut().zip(row) {
            let same = places.get() & *rest;
            let (sum, over) = rest.overflowing_add(same);
            let (sum, more) = sum.overflowing_add(u64::from(carry));
            carry = over | more;
            *rest = sum | (*rest & !same);
        }
        if OUT {
            carries[j] = u8::from(carry);
        }
    }
    column[at..at + W].copy_from_slice(&rest);
}

#[inline(never)]
fn grow_some<U: Unit, const W: usize>(
    places: &Blocks<U>,
    column: &mut [u64],
    at: usize,
    text: &[U],
    carries: &mut [u8],
    out: bool,
) {
    match (at > 0, out) {
        (false, false) => grow_words::<U, W, false, false>(places, column, at, text, carries),
        (false, true) => grow_words::<U, W, false, true>(places, column, at, text, carries),
        (true, false) => grow_words::<U, W, true, false>(places, column, at, text, carries),
        (true, true) => grow_words::<U, W, true, true>(places, column, at, text, carries),
    }
}

/// The most words that are gone through together.
const TOGETHER: usize = 8;

/// The whole column, through a stretch of the text. If there are any `gains`, they say for each letter whether the
/// subsequence grew.
pub(crate) fn grow<U: Unit>(places: &Blocks<U>, column: &mut [u64], text: &[U], gains: &mut [u8]) {
    let words = column.len();
    places.reach(words - 1);
    let told = !gains.is_empty();
    let mut own = Small::<u8, 256>::of(if told || words <= TOGETHER { 0 } else { text.len() });
    let carries = if told { gains } else { &mut own[..] };
    let mut at = 0;
    while at < words {
        let left = words - at;
        let some = match left {
            8.. => 8,
            4..=7 => 4,
            2 | 3 => left,
            _ => 1,
        };
        let out = told || left > some;
        // Nothing is handed on between words that are gone through together, so without carries that is all there may
        // be.
        if carries.is_empty() {
            match left {
                5 => return grow_some::<U, 5>(places, column, 0, text, carries, false),
                6 => return grow_some::<U, 6>(places, column, 0, text, carries, false),
                7 => return grow_some::<U, 7>(places, column, 0, text, carries, false),
                _ => {}
            }
        }
        match some {
            8 => grow_some::<U, 8>(places, column, at, text, carries, out),
            4 => grow_some::<U, 4>(places, column, at, text, carries, out),
            3 => grow_some::<U, 3>(places, column, at, text, carries, out),
            2 => grow_some::<U, 2>(places, column, at, text, carries, out),
            _ => grow_some::<U, 1>(places, column, at, text, carries, out),
        }
        at += some;
    }
}

/// How long the subsequence is that a column stands for.
#[inline(always)]
pub(crate) fn grown(column: &[u64]) -> usize {
    column.iter().map(|rest| rest.count_zeros() as usize).sum()
}

/// Only the part of the table near the straight way through it, three words at a time. A way that leaves that part
/// passes more than 64 letters by on one side, so the result is right when so few are without a partner, and otherwise
/// it is never too high. Gives up, with 0, when the first columns find little in common.
fn common_near<U: Unit>(places: &Blocks<U>, text: &[U]) -> usize {
    const WIDE: usize = 3;
    let words = places.size;
    let mut column = Small::<u64, 32>::of(words);
    column.fill(!0);
    let mut carries = [0; 64];
    for (step, text) in text.chunks(64).enumerate() {
        let first = step.saturating_sub(1);
        if first >= words {
            break;
        }
        let last = (first + WIDE).min(words);
        places.reach(last - 1);
        // Of a stretch at the end of the column every word counts, and in the middle nothing comes in from above.
        match last - first {
            3 => grow_words::<U, 3, false, false>(places, &mut column, first, text, &mut carries),
            2 => grow_words::<U, 2, false, false>(places, &mut column, first, text, &mut carries),
            _ => grow_words::<U, 1, false, false>(places, &mut column, first, text, &mut carries),
        }
        if step == 1 && grown(&column) < 64 {
            return 0;
        }
    }
    grown(&column)
}

/// For `a` of more than 64 letters, and no longer than `b`.
fn common_blocks<U: Unit>(a: &[U], b: &[U]) -> usize {
    let (n, m) = (a.len(), b.len());
    let places = Blocks::of(a);
    let longer = m - n;
    if places.size >= 5 && longer < 60 {
        let found = common_near(&places, b);
        // Letters without a partner: those that are passed by in the longer text are at most (missing + longer) / 2.
        if (n + m - 2 * found + longer) / 2 <= 64 {
            return found;
        }
    }
    let mut column = vec![!0u64; places.size];
    grow(&places, &mut column, b, &mut []);
    grown(&column)
}

/// How long the longest common subsequence of two texts is.
#[inline]
pub(crate) fn common<U: Unit>(first: &[U], second: &[U]) -> usize {
    let (a, b) = if first.len() <= second.len() { (first, second) } else { (second, first) };
    let whole = a.len();
    let (a, b) = trim(a, b);
    let ends = whole - a.len();
    if a.is_empty() {
        return ends;
    }
    if a.len() > 64 {
        return ends + common_blocks(a, b);
    }
    // The table has a column for each letter of the shorter, if the longer fits in a word.
    let (word, text) = if b.len() <= 64 { (b, a) } else { (a, b) };
    ends + with_places!(U, word, |places| common_word(places, word.len(), text))
}

/// The same, with the places of a text that has them.
#[inline]
pub(crate) fn common_of<U: Unit>(first: Text<U>, second: Text<U>) -> usize {
    if let Some(places) = first.places {
        return common_word(|letter| places.at(letter), first.len(), second.letters);
    }
    if let Some(places) = second.places {
        return common_word(|letter| places.at(letter), second.len(), first.letters);
    }
    common(first.letters, second.letters)
}
