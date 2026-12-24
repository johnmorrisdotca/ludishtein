//! The index: words cut into pieces, and which words have each piece.

use alloc::vec;
use alloc::vec::Vec;

use super::letters::Entries;
use crate::units::Unit;

pub(super) const BASE: u64 = 0x9e37_79b9_7f4a_7c15;

const POWERS: [u64; 65] = {
    let mut powers = [1; 65];
    let mut i = 1;
    while i < 65 {
        powers[i] = BASE.wrapping_mul(powers[i - 1]);
        i += 1;
    }
    powers
};

#[inline(always)]
pub(super) fn power(size: usize) -> u64 {
    match POWERS.get(size) {
        Some(&power) => power,
        None => (0..size).fold(1, |power: u64, _| power.wrapping_mul(BASE)),
    }
}

/// Puts the number of each start of a text in `sums`, which has one place more than the text has letters. From two of
/// them comes the number of any stretch: the same letters have the same one in any text.
#[inline(always)]
pub(super) fn number<U: Unit>(text: &[U], sums: &mut [u64]) {
    let mut sum = sums[0];
    for (letter, to) in text.iter().zip(&mut sums[1..]) {
        sum = sum.wrapping_mul(BASE).wrapping_add(letter.code() as u64 + 1);
        *to = sum;
    }
}

/// Where a stretch goes in a table: 0 up to its size.
#[inline(always)]
pub(super) fn slot(number: u64, length: usize, piece: usize, shift: u32) -> usize {
    let mixed = number.wrapping_add(((length * 16 + piece) as u64).wrapping_mul(0xbf58_476d_1ce4_e5b9));
    ((mixed ^ (mixed >> 32)).wrapping_mul(0x94d0_49bb_1331_11eb) >> shift) as usize
}

/// An index for finding every word within `most` edits. A word cut into `most + 1` pieces keeps at least one of them
/// whole however `most` edits fall, so only the words that share a piece need comparing (Li et al., "Pass-Join", 2011).
/// A swap can break two pieces at once, so with swaps it takes `2 * most + 1` of them, or `across_cuts`. A word with
/// fewer letters than that is cut into single ones.
///
/// Where the cuts are makes no difference to what is found. The pieces are of even size, or where that serves badly,
/// placed so that each tells words apart about as well as the next: order numbers that all begin with INV-2026- are cut
/// in the digits after that.
pub(super) struct Pieces {
    pub(super) most: usize,
    pub(super) parts: usize,
    /// The words with a piece of number `h` are at `entries` from `heads[h]` up to `heads[h + 1]`, in list order. Two
    /// pieces that get the same number only add words to compare.
    pub(super) heads: Vec<u32>,
    pub(super) entries: Entries,
    pub(super) shift: u32,
    /// Where the pieces of a word of length `l` start, and its end, from `cuts[ends[l]]` up to `cuts[ends[l + 1]]`.
    /// `ends` stops at the longest length that has cuts: one very long word would otherwise make it as long as that.
    /// Lengths without any are gone through word by word, because they have few words or because too many share a
    /// piece.
    pub(super) cuts: Vec<usize>,
    pub(super) ends: Vec<usize>,
}

impl Pieces {
    /// Whether a swap over a cut has to be looked for apart.
    #[inline(always)]
    pub(super) fn has_large_pieces(&self) -> bool {
        self.most > 0 && self.parts == self.most + 1
    }

    #[inline(always)]
    pub(super) fn cuts_of(&self, length: usize) -> &[usize] {
        match self.ends.get(length..length + 2) {
            Some(&[from, to]) => &self.cuts[from..to],
            _ => &[],
        }
    }

    #[inline(always)]
    pub(super) fn each_shared<'a>(
        &'a self,
        sums: &[u64],
        length: usize,
        swaps: bool,
        visit: &mut impl FnMut(&'a Entries, usize, usize),
    ) {
        let n = sums.len() - 1;
        let longer = n as isize - length as isize;
        let edits = self.most as isize;
        // With one piece more than there are edits, the first whole piece from either end has a broken one for each
        // edit before it. Otherwise what is added before a piece and after it comes to `longer`, in `most` edits at the
        // most, and a single letter may have been swapped with its neighbour as well.
        let short = length < self.parts;
        let exact = !short && self.parts == self.most + 1;
        let slack = edits + isize::from(swaps && short);
        let (back, forth) = ((longer - slack + 1).div_euclid(2), (longer + slack).div_euclid(2));
        for (piece, ends) in self.cuts_of(length).windows(2).enumerate() {
            let (start, size) = (ends[0], ends[1] - ends[0]);
            let number = piece as isize;
            let (back, forth) = if exact {
                ((-number).max(longer - (edits - number)), number.min(longer + (edits - number)))
            } else {
                (back, forth)
            };
            let low = (start as isize + back).max(0);
            let high = (start as isize + forth).min(n as isize - size as isize);
            let power = power(size);
            for from in low..=high {
                let (from, to) = (from as usize, from as usize + size);
                let number = slot(sums[to].wrapping_sub(sums[from].wrapping_mul(power)), length, piece, self.shift);
                let (first, last) = (self.heads[number], self.heads[number + 1]);
                if first < last {
                    visit(&self.entries, first as usize, last as usize);
                }
            }
        }
    }
}

/// How many words of one length are looked at to place its cuts.
pub(super) const SAMPLE: usize = 48;
const PAIRS: usize = SAMPLE * (SAMPLE - 1) / 2;

/// How many pairs of the words have the same letter at each place.
pub(super) fn alike_at<U: Unit>(words: &[&[U]], length: usize) -> Vec<usize> {
    let same = |at: usize, i: usize| words[..i].iter().filter(|other| other[at] == words[i][at]).count();
    (0..length).map(|at| (0..words.len()).map(|i| same(at, i)).sum()).collect()
}

/// The cuts for words of one length, or nothing when the pieces would pick out as many words as there are. `alike` is
/// what `alike_at` gives.
pub(super) fn cuts_for(alike: &[usize], parts: usize) -> Vec<usize> {
    let length = alike.len();
    // The share of the words that the pieces of a word pick out, at every place each may have moved to.
    let share = |cuts: &[usize]| -> f64 {
        let picked = cuts.windows(2).enumerate().map(|(piece, ends)| {
            let places = piece.min(parts - 1 - piece) * 2 + 1;
            alike[ends[0]..ends[1]]
                .iter()
                .fold(places as f64, |share, &same| share * (same as f64 + 0.5) / (PAIRS as f64 + 0.5))
        });
        picked.sum()
    };
    let even: Vec<usize> = (0..=parts).map(|piece| piece * length / parts).collect();

    // How well the first letters tell words apart: nothing for a place where all have the same one, and one more bit
    // each time half as many pairs do. In elevenths of a bit.
    let bits = |pairs: usize| (pairs as u128 * 2 + 1).pow(11).ilog2() as usize;
    let mut told = vec![0];
    told.extend(alike.iter().scan(0, |sum, &same| {
        *sum += bits(PAIRS) - bits(same);
        Some(*sum)
    }));
    let mut weighed = vec![0];
    let mut at = 0;
    for piece in 1..parts {
        // Weights times pieces can be too large for 32 bits.
        let wanted = told[length] as u64 * piece as u64;
        at += 1;
        // On to the place nearest the wanted weight, leaving a letter for each piece to come.
        while at < length - (parts - piece) && (told[at] + told[at + 1]) as u64 * (parts as u64) < wanted * 2 {
            at += 1;
        }
        weighed.push(at);
    }
    weighed.push(length);

    // Even cuts unless the others are clearly better: the weights are only an estimate.
    let (share, other) = (share(&even), share(&weighed));
    if share.min(other) >= 1.0 {
        Vec::new()
    } else if other < share / 2.0 {
        weighed
    } else {
        even
    }
}
