//! The places of each letter in a word of any length, and the rows of a table that is looked up by letter.

use alloc::vec;
use alloc::vec::Vec;
use core::cell::Cell;

use crate::units::Unit;

/// How many letters a text has that are not among the first 256.
pub(crate) fn high_letters<U: Unit>(text: &[U]) -> usize {
    text.iter().filter(|letter| letter.code() >= 256).count()
}

/// The same, with those that come more than once counted once.
fn different_high_letters<U: Unit>(text: &[U]) -> usize {
    let mut seen = [0u64; 1024];
    for code in text.iter().map(|letter| letter.code()).filter(|&code| code >= 256) {
        seen[code >> 6] |= 1 << (code & 63);
    }
    seen.iter().map(|bits| bits.count_ones() as usize).sum()
}

/// The row of each letter of a text in a table. A letter below 256 has one in any table, and the others are in a table
/// that is never more than half full, which is empty when there are none.
pub(crate) struct Rows {
    high: Vec<Cell<u16>>,
}

impl Rows {
    /// Rows for a text with `high` letters from 256 on. Those that come more than once only have to be counted once.
    pub(crate) fn with_room_for(high: usize) -> Self {
        let slots = if high == 0 { 0 } else { (high.min(0x10000) * 2 + 2).next_power_of_two() };
        Self { high: vec![Cell::new(0); slots] }
    }

    /// How many rows there are.
    pub(crate) fn count<U: Unit>(&self) -> usize {
        U::ROWS + self.high.len()
    }

    fn slot(&self, code: usize) -> usize {
        let mask = self.high.len() - 1;
        let mut slot = (code * 0x9e37) & mask;
        while self.high[slot].get() != 0 && self.high[slot].get() as usize != code {
            slot = (slot + 1) & mask;
        }
        slot
    }

    /// The row of a letter of the text itself.
    #[inline(always)]
    pub(crate) fn add<U: Unit>(&self, letter: U) -> usize {
        let code = letter.code();
        if code < 256 {
            return code;
        }
        let slot = self.slot(code);
        self.high[slot].set(code as u16);
        U::ROWS + slot
    }

    /// The row of any letter. All that `add` never had share the last of `Unit::ROWS`.
    #[inline(always)]
    pub(crate) fn find<U: Unit>(&self, letter: U) -> usize {
        let code = letter.code();
        if code < 256 {
            return code;
        }
        if !self.high.is_empty() {
            let slot = self.slot(code);
            if self.high[slot].get() != 0 {
                return U::ROWS + slot;
            }
        }
        U::ROWS - 1
    }
}

/// For each letter, its places in a word of any length, 64 to a block. A block is filled in when it is first needed,
/// since two texts that are far apart are given up on after the first few.
pub(crate) struct Blocks<'a, U> {
    word: &'a [U],
    pub(crate) size: usize,
    filled: Cell<usize>,
    rows: Rows,
    /// `size` blocks for each row.
    bits: Vec<Cell<u64>>,
}

impl<'a, U: Unit> Blocks<'a, U> {
    pub(crate) fn of(word: &'a [U]) -> Self {
        let size = word.len().div_ceil(64);
        // Every row has a block for each 64 letters. In a long text, where most letters come more than once, one row
        // for each letter of the text would take far more memory than there is.
        let mut high = high_letters(word);
        if high > 2048 {
            high = different_high_letters(word);
        }
        let rows = Rows::with_room_for(high);
        let bits = vec![Cell::new(0); rows.count::<U>() * size];
        Blocks { word, size, filled: Cell::new(0), rows, bits }
    }

    /// To be called before `at` is asked about `block`.
    #[inline(always)]
    pub(crate) fn reach(&self, block: usize) {
        while self.filled.get() <= block {
            self.fill();
        }
    }

    #[inline(never)]
    fn fill(&self) {
        let block = self.filled.get();
        for (i, &letter) in self.word[block * 64..].iter().take(64).enumerate() {
            let bits = &self.bits[self.rows.add(letter) * self.size + block];
            bits.set(bits.get() | 1 << i);
        }
        self.filled.set(block + 1);
    }

    #[inline(always)]
    pub(crate) fn at(&self, letter: U) -> &[Cell<u64>] {
        let row = self.rows.find(letter);
        &self.bits[row * self.size..(row + 1) * self.size]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    // With a row for each letter of the text, and not only for each different one, the memory would grow with the
    // square of the length: 32 GB for a million letters.
    #[test]
    fn a_long_text_with_few_different_letters_needs_few_rows() {
        let word: Vec<u16> = "東京都大阪府".encode_utf16().cycle().take(100_000).collect();
        assert!(Blocks::of(&word).rows.count::<u16>() < 512);
    }
}
