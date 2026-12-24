//! The table of distances in bit vectors, for a word of up to 64 letters: 64 rows of a column in one step.

use crate::places::places_in;
use crate::units::Unit;

/// What a block hands to the one below it: 1 unless its last row went up by one, 1 when it went down by one, and 1 when
/// a swap can begin there.
pub(super) type Below = (u64, u64, u64);

/// Myers' bit-vector algorithm (1999), with Hyyrö's swaps (2003): one column of the distance table, held as the places
/// where it rises by one and the places where it falls by one.
#[derive(Clone, Copy)]
pub(super) struct Column {
    pub(super) rises: u64,
    pub(super) falls: u64,
    across: u64,
    before: u64,
}

impl Column {
    pub(super) const START: Self = Self { rises: !0, falls: 0, across: 0, before: 0 };
    /// Above the first block is the row of the empty word, which goes up by one with every letter.
    pub(super) const TOP: Below = (0, 0, 0);

    /// The next column. `same` has the places of its letter, and `last` is the place whose changes are handed down.
    ///
    /// The places that do not go up are worked out from the sum itself, where the papers wait for `diagonal`. The
    /// answer is the same, in 7 steps that wait for one another where there were 11.
    #[inline(always)]
    pub(super) fn step<const SWAPS: bool>(
        &mut self,
        same: u64,
        (level_above, down_above, open_above): Below,
        last: u32,
    ) -> Below {
        let seen = same | down_above;
        let mut also = seen;
        let mut open = 0;
        if SWAPS {
            open = !self.across & same;
            also |= ((open << 1) | open_above) & self.before;
        }
        let sum = (seen & self.rises).wrapping_add(self.rises);
        let diagonal = (sum ^ self.rises) | also | self.falls;
        let level = (sum | self.rises | also) & !self.falls;
        let down = diagonal & self.rises;
        let still = (level << 1) | level_above;
        self.rises = (down << 1) | down_above | (still & !diagonal);
        self.falls = diagonal & !still;
        if SWAPS {
            self.across = diagonal;
            self.before = same;
        }
        ((level >> last) & 1, (down >> last) & 1, open >> 63)
    }

    /// The value in the row of the last of `n` letters, 1 to 64, after `m` columns.
    #[inline(always)]
    fn last(&self, n: usize, m: usize) -> usize {
        let used = !0 >> (64 - n);
        // One count is enough for both when they fit side by side.
        if n <= 32 {
            let both = (self.rises & used) << 32 | (!self.falls & used);
            return m + both.count_ones() as usize - n;
        }
        m + (self.rises & used).count_ones() as usize - (self.falls & used).count_ones() as usize
    }
}

/// The distance from a word of `n` letters, 1 to 64, to `text`.
#[inline(always)]
pub(super) fn whole_word<U: Unit, const SWAPS: bool>(places: impl Fn(U) -> u64, n: usize, text: &[U]) -> usize {
    if n + text.len() <= 64 {
        return sliding::<SWAPS>(text.iter().map(|&letter| places(letter)), n as u32, text.len() as u32);
    }
    // For other letters than ASCII the places take most of the time.
    if U::ASCII && !SWAPS && text.len() >= 24 {
        return from_both_sides(places, n, text);
    }
    let mut column = Column::START;
    for &letter in text {
        column.step::<SWAPS>(places(letter), Column::TOP, 0);
    }
    column.last(n, text.len())
}

/// The same from both ends of `text` at once: two columns that do not wait for one another, as those of one end do.
/// Where they meet, the word is cut in two at the place where the distances of its parts add up to the least
/// (Hirschberg, 1975). That is not right with swaps, because one can lie across the cut.
#[inline(always)]
fn from_both_sides<U: Unit>(places: impl Fn(U) -> u64, n: usize, text: &[U]) -> usize {
    let used = !0 >> (64 - n);
    let turned = |places: u64| places.reverse_bits() >> (64 - n);
    let (start, end) = text.split_at(text.len() / 2);
    let (mut ahead, mut back) = (Column::START, Column::START);
    let mut end = end.iter().rev();
    for (&first, &last) in start.iter().zip(&mut end) {
        ahead.step::<false>(places(first), Column::TOP, 0);
        back.step::<false>(turned(places(last)), Column::TOP, 0);
    }
    if let Some(&last) = end.next() {
        back.step::<false>(turned(places(last)), Column::TOP, 0);
    }
    // With the whole word in the second part, and then for each letter of it that goes over to the first.
    let whole = start.len() + back.last(n, text.len() - start.len());
    let more = [ahead.rises | !used, turned(back.falls)];
    let less = [ahead.falls & used, turned(back.rises)];
    whole - most_saved(more, less)
}

/// How far a sum gets below 0 that starts there and changes by one for each bit in `more` and `less`, from the lowest
/// on. It never gets more than 100 below or above.
#[inline(always)]
fn most_saved(more: [u64; 2], less: [u64; 2]) -> usize {
    const EACH: u64 = 0x0101_0101_0101_0101;
    // One bit of eight in each byte.
    let spread = |bits: u64| ((((bits & 0xff) * EACH) & 0x8040_2010_0804_0201) + 0x7f * EACH) >> 7 & EACH;
    let mut sum = 100;
    let mut least = [100; 8];
    for start in (0..64).step_by(8) {
        let each = |bits: [u64; 2]| spread(bits[0] >> start) + spread(bits[1] >> start);
        // The changes are 2 too high, so that none is below 0, and the product adds up those before each byte.
        let changes = (each(more) + 2 * EACH - each(less)).wrapping_mul(EACH);
        let sums = sum * EACH + changes - 0x100e_0c0a_0806_0402;
        for (least, sum) in least.iter_mut().zip(sums.to_le_bytes()) {
            *least = sum.min(*least);
        }
        sum = sums >> 56;
    }
    100 - usize::from(least.into_iter().fold(100, u8::min))
}

/// The same when the two have no more than 64 letters between them. The highest bit is row `n` in the first column and
/// a row lower in each one after it, so nothing has to be moved back into place (Hyyrö, 2003).
#[inline(always)]
fn sliding<const SWAPS: bool>(places: impl Iterator<Item = u64>, n: u32, m: u32) -> usize {
    let (mut rises, mut falls, mut across, mut before) = (!0u64 << (64 - n), 0u64, 0u64, 0u64);
    let mut shift = 64 - n;
    for same in places {
        let same = same << shift;
        shift = shift.wrapping_sub(1);
        let mut also = same;
        if SWAPS {
            also |= !across & (same << 1) & (before >> 1);
        }
        let sum = (same & rises).wrapping_add(rises);
        let diagonal = (sum ^ rises) | (also | falls);
        let level = (sum | (rises | also)) & !falls;
        let next = diagonal >> 1;
        rises = (diagonal & rises) | (level & !next);
        falls = next & !level;
        if SWAPS {
            across = diagonal;
            before = same;
        }
    }
    let (rises, falls) = (rises << (m & 63), falls << (m & 63));
    if n <= 32 {
        return (m + (rises | (!falls >> 32)).count_ones() - 32) as usize;
    }
    (m + rises.count_ones() - falls.count_ones()) as usize
}

/// The distance from a word of `n` letters, 1 to 64, to `text`, or `limit + 1` once it is certain to be above `limit`.
#[inline]
pub(crate) fn one_word<U: Unit, const SWAPS: bool>(
    places: impl Fn(U) -> u64,
    n: usize,
    text: &[U],
    limit: usize,
) -> usize {
    let last = n as u32 - 1;
    let mut column = Column::START;
    let mut score = n;
    let mut most = limit.saturating_add(text.len());
    for &letter in text {
        let (level, down, _) = column.step::<SWAPS>(places(letter), Column::TOP, last);
        score = score + 1 - (level + down) as usize;
        most -= 1;
        if score > most {
            return limit + 1;
        }
    }
    score
}

/// The same for four texts of one length. A column waits for the one before it, which leaves the processor time for
/// those of the other three.
#[inline]
pub(crate) fn one_word_to_four<U: Unit, const SWAPS: bool>(
    places: impl Fn(U) -> u64,
    n: usize,
    texts: [&[U]; 4],
    limit: usize,
) -> [usize; 4] {
    let m = texts[0].len();
    let texts = texts.map(|text| &text[..m]);
    let mut columns = [Column::START; 4];
    for j in 0..m {
        for (column, text) in columns.iter_mut().zip(&texts) {
            column.step::<SWAPS>(places(text[j]), Column::TOP, 0);
        }
        // What is left can take back one edit for each letter.
        if j % 8 == 7 && columns.iter().all(|column| column.last(n, j + 1) > limit.saturating_add(m - j - 1)) {
            return [limit + 1; 4];
        }
    }
    columns.map(|column| column.last(n, m))
}

/// The distance between two ASCII texts of up to eight letters. Each is held in one register, and no table is made.
#[inline(always)]
pub(super) fn few_letters<const SWAPS: bool>(a: u64, n: u32, b: u64, m: u32) -> usize {
    // The table has a column for each letter of the shorter.
    let (mut a, mut n, mut b, mut m) = if n >= m { (a, n, b, m) } else { (b, m, a, n) };
    // For fewer than this it is quicker to work out every column than to see which are not needed.
    if m > 4 {
        let start = (a ^ b).trailing_zeros() / 8;
        if start >= m {
            return (n - m) as usize;
        }
        (a, b, n, m) = (a >> (start * 8), b >> (start * 8), n - start, m - start);
        let end = ((a << (64 - n * 8)) ^ (b << (64 - m * 8))).leading_zeros() / 8;
        (n, m) = (n - end.min(m), m - end.min(m));
    }
    if m == 0 {
        return n as usize;
    }
    let places = (0..m).map(|_| {
        let letter = b as u8;
        b >>= 8;
        places_in(a, letter)
    });
    sliding::<SWAPS>(places, n, m)
}

#[cfg(test)]
mod tests {
    use super::*;

    // As many letters as are too many for a test of the whole function.
    #[cfg(target_pointer_width = "64")]
    #[test]
    fn a_text_of_more_letters_than_32_bits_can_count() {
        let columns = (1 << 32) + 5;
        assert_eq!(Column::START.last(1, columns), columns + 1);
    }
}
