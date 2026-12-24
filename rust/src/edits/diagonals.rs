//! The edits between two texts that differ in few places, from the diagonals of the table alone.

use alloc::vec;
use alloc::vec::Vec;

use super::{Change, EditOperation};
use crate::distance::{meet, room_for, Meeting, NEVER};
use crate::units::Unit;

/// The most edits that the method below is tried for. It keeps a cell for the square of the number of edits.
const MOST: usize = 2048;

/// For each number of edits, the furthest rows that so many reach from one end, on the diagonals from two before the
/// first that can be reached to two after the last.
struct Rows(Vec<i32>);

impl Rows {
    /// For no edits, when the first letters differ.
    fn new() -> Self {
        let mut rows = Vec::with_capacity(256);
        rows.extend_from_slice(&[-2, -2, 0, -2, -2]);
        Self(rows)
    }

    /// The place of diagonal `k` for `edits` edits.
    #[inline(always)]
    fn at(&self, edits: i32, k: i32) -> i32 {
        self.0[(edits * (edits + 4) + edits + 2 + k) as usize]
    }
}

/// The edits that turn `a` into `b`, the last first, for texts that differ in few places. Gives nothing when the table
/// is likely to be faster.
///
/// The distance never falls along a diagonal, so a cell is within a number of edits exactly when it is no further than
/// the furthest row that so many reach there. This is all that the way back has to know, and it takes one step for each
/// edit. The time grows with the square of the number of edits, and hardly with the length.
pub(super) fn few_edits_back<U: Unit>(a: &[U], b: &[U], start: usize) -> Option<Vec<EditOperation>> {
    let both = a.len() + b.len();
    if both >= 1 << 28 {
        return None;
    }
    // What the table costs. Here each edit costs 135 and twice the number of edits. Both are from measuring.
    let table_cost = 3 * (2 * a.len().div_ceil(64) as u64 * b.len() as u64 + 4 * both as u64);
    let cost = |edits: usize| edits as u64 * (2 * edits as u64 + 135);
    let most = (0..12)
        .rev()
        .fold(0, |most, bit| if cost(most | 1 << bit) <= table_cost { most | 1 << bit } else { most })
        .min(MOST);
    let too_dear = |edits: usize, guess: usize| 3 * cost(guess) > if edits == 4 { 5 } else { 3 } * table_cost;
    let mut room = vec![NEVER; room_for(most + a.len().abs_diff(b.len()).min(most))];
    let (mut starts, mut ends) = (Rows::new(), Rows::new());
    let met = meet::<U, false>((a, b), most, &mut room, too_dear, |end, back| {
        let rows = end.rows(-end.edits - 2, end.edits + 2);
        if back { &mut ends } else { &mut starts }.0.extend_from_slice(rows);
    });
    let Meeting::Met(mut one, other) = met else {
        return None;
    };
    // The way back needs the rows from the start only. From where the two met they are computed for as long as the rest
    // of the edits can still reach the end, which leaves next to nothing to do.
    let (n, m) = (a.len() as i32, b.len() as i32);
    let (last, edits) = (m - n, one.edits + other.edits);
    let (mut lowest, mut highest) = (-one.edits, one.edits);
    while one.edits < edits - 1 {
        let (low, high) = one.diagonals(n, m, edits);
        (lowest, highest) = (low.max(lowest - 1), high.min(highest + 1));
        one.next::<U, false, false>(&other, (a, b), (lowest, highest));
        let left = edits - one.edits;
        let ahead = |k: i32| one.rows(k, k)[0] + ends.at(left, last - k) >= n;
        while !ahead(lowest) {
            lowest += 1;
        }
        while !ahead(highest) {
            highest -= 1;
        }
        starts.0.extend_from_slice(one.rows(-one.edits - 2, one.edits + 2));
    }
    let mut back = Vec::with_capacity(edits as usize);
    let (mut row, mut k) = (n, last);
    for left in (0..edits).rev() {
        let before = |k: i32| starts.at(left, k);
        // The first row, going back along the diagonal, in which each kind of edit fits. The order is that of the
        // table.
        let replaced = before(k) + 1;
        let deleted = row.min(before(k + 1) + 1);
        let inserted = row.min(before(k - 1));
        let kind = if deleted >= replaced && deleted >= inserted {
            (row, k) = (deleted - 1, k + 1);
            Change::Delete
        } else if inserted > replaced {
            (row, k) = (inserted, k - 1);
            Change::Insert
        } else {
            row = replaced - 1;
            Change::Replace
        };
        back.push(EditOperation { kind, from_index: start + row as usize, to_index: start + (row + k) as usize });
    }
    Some(back)
}
