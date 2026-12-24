//! The edits from the whole table of distances, in bit vectors.

use alloc::vec;
use alloc::vec::Vec;

use super::diagonals::few_edits_back;
use super::{Change, EditOperation};
use crate::blocks::Blocks;
use crate::distance::{shared_start, trim};
use crate::places::{low_bits, with_places};
use crate::units::Unit;

/// No more words of the table than this are kept at once.
pub(super) const MOST: usize = 1 << 21;

/// Computes one column of the table of distances from the one before it: some words of where it rises by one, and then
/// as many of where it falls by one.
#[inline(always)]
fn next_column(before: &[u64], after: &mut [u64], places: impl Iterator<Item = u64>) {
    let words = before.len() / 2;
    let (rises, falls) = before.split_at(words);
    let (next_rises, next_falls) = after.split_at_mut(words);
    let (mut up, mut down) = (1, 0);
    let words = rises.iter().zip(falls).zip(next_rises.iter_mut().zip(next_falls));
    for (((&rises, &falls), (next_rises, next_falls)), same) in words.zip(places) {
        let across = same | falls;
        let seen = same | down;
        let level = ((seen & rises).wrapping_add(rises) ^ rises) | seen;
        let plus = falls | !(level | rises);
        let minus = rises & level;
        let shifted = (plus << 1) | up;
        *next_rises = (minus << 1) | down | !(across | shifted);
        *next_falls = shifted & across;
        (up, down) = (plus >> 63, minus >> 63);
    }
}

/// The same for a column of one word.
#[inline(always)]
fn next_word(rises: u64, falls: u64, same: u64) -> (u64, u64) {
    let across = same | falls;
    let level = ((same & rises).wrapping_add(rises) ^ rises) | same;
    let shifted = ((falls | !(level | rises)) << 1) | 1;
    (((rises & level) << 1) | !(across | shifted), shifted & across)
}

/// The way back through a table of distances, from the row and the column that are left to those before them.
struct Way<'a, U> {
    a: &'a [U],
    b: &'a [U],
    /// How many letters at the start of both are left out of `a` and `b`.
    start: usize,
    row: usize,
    column: usize,
    edits: Vec<EditOperation>,
}

impl<U: Unit> Way<'_, U> {
    #[inline(always)]
    fn add(&mut self, kind: Change) {
        self.edits.push(EditOperation { kind, from_index: self.start + self.row, to_index: self.start + self.column });
    }

    /// Goes back while there are rows, and columns after `first`. `rises` and `falls` say for a column and a row of the
    /// table whether it goes up or down there.
    ///
    /// Of several shortest lists this gives the one that `RapidFuzz` does: a deletion where one fits, then an insertion
    /// where that is shorter than pairing the two letters.
    #[inline(always)]
    fn back(&mut self, first: usize, rises: impl Fn(usize, usize) -> bool, falls: impl Fn(usize, usize) -> bool) {
        while self.row > 0 && self.column > first {
            if rises(self.column, self.row - 1) {
                self.row -= 1;
                self.add(Change::Delete);
            } else if falls(self.column - 1, self.row - 1) {
                self.column -= 1;
                self.add(Change::Insert);
            } else {
                self.row -= 1;
                self.column -= 1;
                if self.a[self.row] != self.b[self.column] {
                    self.add(Change::Replace);
                }
            }
        }
    }

    /// What is left once one of the two has come to its start.
    fn finish(mut self) -> Vec<EditOperation> {
        while self.row > 0 {
            self.row -= 1;
            self.add(Change::Delete);
        }
        while self.column > 0 {
            self.column -= 1;
            self.add(Change::Insert);
        }
        self.edits
    }
}

/// The edits from one text to another, the last first. No more than `most` words of the table are kept at once. A
/// larger one is computed twice: once to keep a column here and there, and then a stretch of columns at a time, from
/// the last to the first.
pub(super) fn edits_back<U: Unit>(from: &[U], to: &[U], most: usize) -> Vec<EditOperation> {
    let start = shared_start(from, to);
    let (a, b) = trim(from, to);
    let mut way = Way { a, b, start, row: a.len(), column: b.len(), edits: Vec::new() };
    if a.is_empty() || b.is_empty() {
        return way.finish();
    }
    if a.len() <= 64 && b.len() <= 64 {
        // One word for each column, and no memory to ask for.
        let (mut rises, mut falls) = ([!0u64; 65], [0u64; 65]);
        with_places!(U, a, |places| {
            for (j, &letter) in b.iter().enumerate() {
                (rises[j + 1], falls[j + 1]) = next_word(rises[j], falls[j], places(letter));
            }
        });
        way.edits.reserve(distance_at(b.len(), a.len(), &rises[b.len()..=b.len()], &falls[b.len()..=b.len()]));
        way.back(0, |column, row| rises[column] >> row & 1 != 0, |column, row| falls[column] >> row & 1 != 0);
        return way.finish();
    }
    if let Some(edits) = few_edits_back(a, b, start) {
        return edits;
    }
    let places = Blocks::of(a);
    places.reach(places.size - 1);
    let same = |letter: U| places.at(letter).iter().map(|places| places.get());
    let (words, m) = (places.size, b.len());
    let size = words * 2;
    // No shorter than about the square root of the number of columns: with shorter stretches, the first columns of all
    // of them would take more than the one stretch that is kept, and grow with the cube of the length.
    let root = 1 << ((usize::BITS - m.leading_zeros()) / 2);
    let span = m.min((most / size).max(root)).max(1);
    let last_stretch = m.div_ceil(span) - 1;
    let mut table = vec![0u64; (span + 1) * size];
    table[..words].fill(!0);
    // The first column of each stretch.
    let mut firsts = Vec::new();
    if last_stretch > 0 {
        firsts.reserve((last_stretch + 1) * size);
        firsts.extend_from_slice(&table[..size]);
        let (mut before, mut after) = (table[..size].to_vec(), vec![0; size]);
        for (j, &letter) in b[..last_stretch * span].iter().enumerate() {
            next_column(&before, &mut after, same(letter));
            core::mem::swap(&mut before, &mut after);
            if (j + 1) % span == 0 {
                firsts.extend_from_slice(&before);
            }
        }
    }
    for stretch in (0..=last_stretch).rev() {
        if way.row == 0 {
            break;
        }
        let first = stretch * span;
        if last_stretch > 0 {
            table[..size].copy_from_slice(&firsts[stretch * size..(stretch + 1) * size]);
        }
        for (j, &letter) in b[first..way.column].iter().enumerate() {
            let (before, after) = table[j * size..(j + 2) * size].split_at_mut(size);
            next_column(before, after, same(letter));
        }
        if stretch == last_stretch {
            let bottom = &table[(m - first) * size..(m - first + 1) * size];
            way.edits.reserve(distance_at(m, a.len(), &bottom[..words], &bottom[words..]));
        }
        let bit = |at: usize, row: usize| table[at + row / 64] >> (row % 64) & 1 != 0;
        way.back(
            first,
            |column, row| bit((column - first) * size, row),
            |column, row| bit((column - first) * size + words, row),
        );
    }
    way.finish()
}

/// The distance in the last row of `n`, from the column at `column`.
fn distance_at(column: usize, n: usize, rises: &[u64], falls: &[u64]) -> usize {
    let count = |words: &[u64]| -> usize {
        words.iter().enumerate().map(|(i, word)| (word & low_bits(n - i * 64)).count_ones() as usize).sum()
    };
    column + count(rises) - count(falls)
}

#[cfg(test)]
mod tests {
    use super::*;

    // With little room the table is worked out a stretch of columns at a time, which must not change the edits.
    #[test]
    fn a_table_in_stretches_gives_the_same_edits() {
        let text = |step: usize| (0..400).map(|i| b'a' + (i * i / step % 7) as u8).collect::<Vec<u8>>();
        let (a, b) = (text(3), text(5));
        let whole = edits_back(&a, &b, MOST);
        assert!(whole.len() > 100);
        for most in [1, 100, 1_000, 5_000] {
            assert_eq!(edits_back(&a, &b, most), whole, "{most}");
        }
    }
}
