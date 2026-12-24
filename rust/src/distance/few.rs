//! Distances of a few edits, without a table.

use super::ends::{shared_start, trim};
use crate::units::Unit;

/// The distance, or `limit + 1` when it is above a limit of 0, 1 or 2. With the shared ends off, the first letters
/// differ, so one of the few edits there are must be used there. No tables are needed.
#[inline]
pub(crate) fn within_few<U: Unit, const SWAPS: bool>(a: &[U], b: &[U], limit: usize) -> usize {
    let (a, b) = trim(a, b);
    let (n, m) = (a.len(), b.len());
    if n == 0 || m == 0 {
        return (n + m).min(limit + 1);
    }
    if limit == 0 || n.abs_diff(m) > limit {
        return limit + 1;
    }
    let swapped = SWAPS && n >= 2 && m >= 2 && a[0] == b[1] && a[1] == b[0];
    if limit == 1 {
        return if n == 1 && m == 1 || swapped && n == 2 && m == 2 { 1 } else { 2 };
    }
    let mut rest = within_one::<U, SWAPS>(&a[1..], &b[1..]);
    if rest != 0 {
        rest = rest.min(within_one::<U, SWAPS>(&a[1..], b)).min(within_one::<U, SWAPS>(a, &b[1..]));
        if swapped {
            rest = rest.min(within_one::<U, SWAPS>(&a[2..], &b[2..]));
        }
    }
    rest + 1
}

#[inline]
fn within_one<U: Unit, const SWAPS: bool>(a: &[U], b: &[U]) -> usize {
    if a.len().abs_diff(b.len()) > 1 {
        return 2;
    }
    within_few::<U, SWAPS>(a, b, 1)
}

pub(super) const MOST_BY_DIAGONALS: usize = 8;

/// The distance when it is at most `limit`, itself at most `MOST_BY_DIAGONALS`, and otherwise anything above `limit`.
///
/// The furthest that each number of edits gets along each diagonal of the table is all that is kept (Ukkonen, 1985;
/// Landau and Vishkin, 1988). With `edits` of them used, only the diagonals count that the edits left can still lead
/// back from.
pub(super) fn by_diagonals<U: Unit, const SWAPS: bool>(a: &[U], b: &[U], limit: usize) -> usize {
    const FAR: isize = isize::MIN / 2;
    let (n, m, limit) = (a.len() as isize, b.len() as isize, limit as isize);
    let longer = m - n;
    if longer.abs() > limit {
        return usize::MAX;
    }
    // From `i` letters into `a`, on the diagonal that is `k` further into `b`, as far as the letters are the same.
    let along = |i: isize, k: isize| i + shared_start(&a[i as usize..], &b[(i + k) as usize..]) as isize;
    // One edit that stays on the diagonal: one letter for another, or two that changed places.
    let across = |i: isize, k: isize| {
        let swapped = SWAPS && i >= 0 && {
            let (i, j) = (i as usize, (i + k) as usize);
            i + 1 < a.len() && j + 1 < b.len() && a[i] == b[j + 1] && a[i + 1] == b[j]
        };
        i + 1 + isize::from(swapped)
    };
    const MIDDLE: isize = MOST_BY_DIAGONALS as isize + 1;
    let mut furthest = [FAR; 2 * MIDDLE as usize + 1];
    furthest[MIDDLE as usize] = along(0, 0);
    let mut edits = 0;
    while furthest[(MIDDLE + longer) as usize] != n {
        edits += 1;
        if edits > limit {
            break;
        }
        let spare = limit - edits;
        let mut left = FAR;
        let low = (-edits).max(longer - spare).max(-n);
        if low > -edits {
            left = furthest[(MIDDLE + low - 1) as usize];
        }
        for k in low..=edits.min(longer + spare).min(m) {
            let at = (MIDDLE + k) as usize;
            let on = furthest[at];
            let i = across(on, k).max(left).max(furthest[at + 1] + 1).min(n).min(m - k);
            furthest[at] = along(i, k);
            left = on;
        }
    }
    edits as usize
}
