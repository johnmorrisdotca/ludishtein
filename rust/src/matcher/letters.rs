//! Which letters each word has, to leave most words out without a look at their text.

use alloc::vec;
use alloc::vec::Vec;

use crate::units::Unit;

/// Which letters a text has, and which it has twice, as 32 bits. One edit takes away one bit at most and adds one at
/// most, so the bits that two texts do not share say how far apart they are at the least. Letters that share a bit only
/// make that smaller. The bits for twice are the ones that no small letter from a to z has.
pub(super) fn letters_of<U: Unit>(text: &[U]) -> u32 {
    const TWICE: [u32; 8] = [1, 1 << 27, 1 << 28, 1 << 29, 1 << 30, 1 << 31, 1, 1 << 27];
    let (mut once, mut twice) = (0u32, 0u32);
    for letter in text {
        let bit = 1 << (letter.code() & 31);
        twice |= if once & bit != 0 { TWICE[letter.code() & 7] } else { 0 };
        once |= bit;
    }
    once | twice
}

/// How many words are looked at together. The compiler turns that into vector instructions.
pub(super) const TOGETHER: usize = 16;

/// Which of the words with these letters may be within `limit` edits of one with the letters `mine`, one bit for each.
#[inline(always)]
fn alike(mine: u32, letters: &[u32; TOGETHER], limit: usize) -> u32 {
    let mut kept = 0;
    for (i, &letters) in letters.iter().enumerate() {
        let most = (mine & !letters).count_ones().max((letters & !mine).count_ones());
        kept |= u32::from(most <= limit as u32) << i;
    }
    kept
}

/// Places in a list, in order, each with the letters of the word there.
pub(super) struct Entries {
    pub(super) at: Vec<u32>,
    pub(super) letters: Vec<u32>,
}

impl Entries {
    /// Room for `size` places, and after them for a last look at several together.
    pub(super) fn new(size: usize) -> Self {
        Self { at: vec![0; size + TOGETHER], letters: vec![0; size + TOGETHER] }
    }

    /// Calls `visit` with the places from `from` up to `to` whose words may be within `limit` edits of one with the
    /// letters `mine`, until it gives false. Places from `end` on are left out.
    #[inline(always)]
    pub(super) fn each_alike(
        &self,
        from: usize,
        to: usize,
        mine: u32,
        limit: usize,
        end: u32,
        mut visit: impl FnMut(u32) -> bool,
    ) {
        let mut from = from;
        while from < to {
            let (Some(at), Some(letters)) =
                (self.at[from..].first_chunk::<TOGETHER>(), self.letters[from..].first_chunk::<TOGETHER>())
            else {
                return;
            };
            if at[0] >= end {
                return;
            }
            let mut kept = alike(mine, letters, limit);
            if to - from < TOGETHER {
                kept &= (1 << (to - from)) - 1;
            }
            while kept != 0 {
                let place = at[kept.trailing_zeros() as usize % TOGETHER];
                if place >= end || !visit(place) {
                    return;
                }
                kept &= kept - 1;
            }
            from += TOGETHER;
        }
    }
}
