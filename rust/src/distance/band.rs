//! The table of distances for words of any length. Only the band of it that a path with few enough edits can cross is
//! worked out.

use alloc::vec;
use core::cell::Cell;

use super::column::Column;
use crate::blocks::Blocks;
use crate::units::Unit;

/// The highest limit for which one word holds the band, for texts of about the same length.
pub(super) const NARROW: usize = 60;

/// How far a path of at most `limit` edits can stray below and above the diagonal (Ukkonen, 1985). With swaps it is one
/// more, because a swap looks at its neighbours.
pub(super) fn band(n: usize, m: usize, limit: usize, swaps: bool) -> (usize, usize) {
    let spare = (limit - n.abs_diff(m)) / 2 + usize::from(swaps);
    (spare + n.saturating_sub(m), spare + m.saturating_sub(n))
}

/// The least that any place of a stretch of a column can be, from the values above and below it.
fn least_between(top: usize, bottom: usize, rows: usize) -> usize {
    (top + bottom).saturating_sub(rows) / 2
}

/// The distance after all `m` columns, if it goes on as in the first `columns`. The product can be too large for 32
/// bits.
fn whole_guess(distance: usize, columns: usize, m: usize) -> usize {
    (distance as u64 * m as u64 / columns as u64) as usize
}

/// The distance between two texts of any length when it is at most `limit`, otherwise a guess at it that is above
/// `limit`.
pub(crate) fn many_words<U: Unit, const SWAPS: bool>(places: &Blocks<U>, n: usize, text: &[U], limit: usize) -> usize {
    let limit = limit.min(n.max(text.len()));
    if n.abs_diff(text.len()) > limit {
        return limit + 1;
    }
    let (below, above) = band(n, text.len(), limit, SWAPS);
    if below + above < 64 && below <= n {
        let places = |j: usize, letter: U| {
            let end = j + below + 1;
            places.reach(((end - 1) / 64).min(places.size - 1));
            let row = places.at(letter);
            if end <= 64 {
                return row[0].get() << (64 - end);
            }
            let (block, bit) = ((end - 64) / 64, (end - 64) % 64);
            let next = row.get(block + 1).map_or(0, |next| next.get() << 1 << (63 - bit));
            row.get(block).map_or(0, |bits| bits.get() >> bit) | next
        };
        narrow_band::<U, SWAPS>(places, n, text, limit, below, above)
    } else {
        wide_band::<U, SWAPS>(places, n, text, limit, below, above)
    }
}

/// For a band of up to 64 rows. One word holds them all, and goes down a row with every column (Hyyrö, 2003). Its
/// highest bit is the lowest row, and `places` gives the places of a letter in the same way, for the column it is in.
#[inline(always)]
fn narrow_band<U: Unit, const SWAPS: bool>(
    mut places: impl FnMut(usize, U) -> u64,
    n: usize,
    text: &[U],
    limit: usize,
    below: usize,
    above: usize,
) -> usize {
    let m = text.len();
    let mut rises = !0u64 << (63 - below);
    let mut falls = 0;
    let mut across = 0;
    let mut before = 0;
    // The value at the lowest row of the band, and once that is past the end of the word, at the word's last letter.
    let mut score = below;
    for (j, &letter) in text.iter().enumerate() {
        let same = places(j, letter);
        let end = j + below + 1;
        let mut also = same;
        if SWAPS {
            also |= !across & (same << 1) & (before >> 1);
        }
        let sum = (same & rises).wrapping_add(rises);
        let diagonal = (sum ^ rises) | also | falls;
        let level = (sum | rises | also) & !falls;
        let down = diagonal & rises;
        if end <= n {
            score += (!diagonal >> 63) as usize;
        } else {
            let last = 63 - (end - n) as u32;
            score = score + 1 - ((level >> last) & 1) as usize - ((down >> last) & 1) as usize;
        }
        rises = down | (level & !(diagonal >> 1));
        falls = (diagonal >> 1) & !level;
        if SWAPS {
            across = diagonal;
            before = same;
        }
        // Every so often, whether anything in the band can still come in under the limit.
        if j % 8 == 7 && end <= n {
            // By now the highest bit is the row after the one that has the score.
            let rows = below + above;
            let used = !(!0 >> rows);
            let top = score + ((falls << 1) & used).count_ones() as usize - ((rises << 1) & used).count_ones() as usize;
            let least = least_between(top, score, rows);
            if least > limit {
                return whole_guess(least, j + 1, m).max(limit + 1);
            }
        }
    }
    score
}

/// A narrow band between two ASCII texts. Which letters are in the band is kept up as it goes down the word, so a look
/// at the first few columns is enough to give up on most texts that are too far apart.
#[inline(never)]
pub(super) fn narrow_ascii<U: Unit, const SWAPS: bool>(
    word: &[U],
    text: &[U],
    limit: usize,
    below: usize,
    above: usize,
) -> usize {
    let n = word.len();
    // For each letter, its places in the band when that ended at the row beside them.
    let mut rows = [(0u64, 0usize); 128];
    let up = |(bits, end): (u64, usize), now: usize| if now - end < 64 { bits >> (now - end) } else { 0 };
    let add = |rows: &mut [(u64, usize); 128], i: usize| {
        let row = &mut rows[word[i].code() & 127];
        *row = (up(*row, i) | 1 << 63, i);
    };
    for i in 0..below {
        add(&mut rows, i);
    }
    let places = |j: usize, letter: U| {
        let end = j + below;
        if end < n {
            add(&mut rows, end);
        }
        up(rows[letter.code() & 127], end)
    };
    narrow_band::<U, SWAPS>(places, n, text, limit, below, above)
}

/// How many columns of a wide band are worked out together.
const TOGETHER: usize = 4;

/// The next `N` columns of some blocks, with the places of the letter of each. The last block ends at place `end`.
/// Returns in how many of them the value there does not go up, and those where it goes down once more.
///
/// All `N` are done for a block before the next one, so that the processor can begin with that while it still works on
/// this one.
#[inline(always)]
fn some_columns<const N: usize, const SWAPS: bool>(blocks: &mut [Column], same: [&[Cell<u64>]; N], end: u32) -> usize {
    let same = same.map(|row| &row[..blocks.len()]);
    let mut handed = [Column::TOP; N];
    let last = blocks.len() - 1;
    for (i, block) in blocks.iter_mut().enumerate() {
        let mut column = *block;
        for (handed, same) in handed.iter_mut().zip(&same) {
            *handed = column.step::<SWAPS>(same[i].get(), *handed, if i == last { end } else { 63 });
        }
        *block = column;
    }
    handed.iter().map(|(level, down, _)| (level + down) as usize).sum()
}

/// For a wider band: a column of blocks, of which only those in the band are worked out. Everything else is taken as no
/// lower.
fn wide_band<U: Unit, const SWAPS: bool>(
    places: &Blocks<U>,
    n: usize,
    text: &[U],
    limit: usize,
    below: usize,
    above: usize,
) -> usize {
    let m = text.len();
    let blocks = places.size;
    let mut few = [Column::START; 16];
    let mut heap = vec![Column::START; if blocks > few.len() { blocks } else { 0 }];
    let columns = if blocks > few.len() { &mut heap[..] } else { &mut few[..blocks] };
    let end = ((n - 1) % 64) as u32;

    let mut first = 0;
    let mut last = (below / 64).min(blocks - 1);
    // The value at the last row of the last block worked out.
    let mut score = if last == blocks - 1 { n } else { (last + 1) * 64 };
    for (j, letters) in (0..).step_by(TOGETHER).zip(text.chunks(TOGETHER)) {
        let next = j + letters.len();
        let reach = ((next - 1 + below) / 64).min(blocks - 1);
        while last < reach {
            last += 1;
            score += if last == blocks - 1 { n - last * 64 } else { 64 };
        }
        if j > above {
            first = ((j - above) / 64).min(last);
        }
        places.reach(last);
        let columns = &mut columns[first..=last];
        let end = if last == blocks - 1 { end } else { 63 };
        let row = |letter: U| &places.at(letter)[first..=last];
        let level = match letters.first_chunk::<TOGETHER>() {
            Some(letters) => some_columns::<TOGETHER, SWAPS>(columns, letters.map(row), end),
            None => letters.iter().map(|&letter| some_columns::<1, SWAPS>(columns, [row(letter)], end)).sum(),
        };
        score = score + letters.len() - level;

        if last == blocks - 1 && score > limit + (m - next) {
            return limit + 1;
        }
        if next % 32 == 0 && limit < m / 2 {
            let mut bottom = score;
            let mut least = usize::MAX;
            for (i, column) in columns.iter().enumerate().rev() {
                let rows = if first + i == blocks - 1 { end + 1 } else { 64 };
                let used = !0 >> (64 - rows);
                let top =
                    bottom + (column.falls & used).count_ones() as usize - (column.rises & used).count_ones() as usize;
                least = least.min(least_between(top, bottom, rows as usize));
                bottom = top;
            }
            if least > limit {
                return whole_guess(least, next, m).max(limit + 1);
            }
        }
    }
    score
}
