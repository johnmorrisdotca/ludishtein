//! The distance between two texts that differ in few places, from both of their ends at once.

use core::mem::swap;

use super::band::NARROW;
use super::ends::{shared_end, shared_start};
use crate::units::Unit;

/// In a place that no edits reach, however many more there are.
pub(crate) const NEVER: i32 = i32::MIN / 4;
/// How many diagonals are computed together.
const LANES: usize = 8;

/// How many places the rows of two ends need on the diagonals up to `furthest`, on both sides of the middle. Each has
/// to be `NEVER` at first.
pub(crate) const fn room_for(furthest: usize) -> usize {
    4 * (2 * (furthest + LANES) + 1)
}

/// For one edit more than in `before`, the furthest row of the table that so many edits reach on each of `count`
/// diagonals from `low` on (Ukkonen, 1985; Landau and Vishkin, 1988). The distance never falls along a diagonal, so
/// they reach all rows before that one too. `before` starts one diagonal earlier.
///
/// With `BACK`, both texts are read from the last letter to the first, and rows and diagonals are counted from there.
///
/// Returns whether any of them comes to where `other` is, or further. That ends with the rows from the other end.
#[inline(never)]
fn further<U: Unit, const SWAPS: bool, const BACK: bool>(
    a: &[U],
    b: &[U],
    [before, other]: [&[i32]; 2],
    now: &mut [i32],
    low: i32,
    count: usize,
) -> bool {
    let (n, m) = (a.len() as i32, b.len() as i32);
    let mut met = false;
    for start in (0..count).step_by(LANES) {
        let k = low + start as i32;
        let (Some(before), Some(now), Some(other)) = (
            before[start..].first_chunk::<{ LANES + 2 }>(),
            now[start..].first_chunk_mut::<LANES>(),
            other[..other.len() - start].last_chunk::<LANES>(),
        ) else {
            break;
        };
        let mut rows: [i32; LANES] =
            core::array::from_fn(|x| before[x].max(before[x + 1].max(before[x + 2]) + 1).min(n).min(m - k - x as i32));
        for x in 0..LANES.min(count - start) {
            let (k, on) = (k + x as i32, before[x + 1]);
            let mut row = rows[x];
            if SWAPS && on >= 0 && row < on + 2 && on + 2 <= n.min(m - k) {
                let at = |text: &[U], i: i32| if BACK { text[text.len() - 1 - i as usize] } else { text[i as usize] };
                if at(a, on) == at(b, on + k + 1) && at(a, on + 1) == at(b, on + k) {
                    row = on + 2;
                }
            }
            rows[x] = row + same::<U, BACK>(a, b, row as u32 as usize, (row + k) as u32 as usize) as i32;
        }
        met |= (0..LANES).fold(false, |met, x| met | (rows[x] + other[LANES - 1 - x] >= n));
        *now = rows;
    }
    met
}

/// How many letters are the same after the first `i` of `a` and the first `j` of `b`, or with `BACK`, before the last.
#[inline(always)]
fn same<U: Unit, const BACK: bool>(a: &[U], b: &[U], i: usize, j: usize) -> usize {
    // Nearly always one look finds a difference.
    let looks = if BACK {
        let (i, j) = (a.len().wrapping_sub(i), b.len().wrapping_sub(j));
        (a.get(i.wrapping_sub(U::LANES)..i), b.get(j.wrapping_sub(U::LANES)..j))
    } else {
        (a.get(i..i + U::LANES), b.get(j..j + U::LANES))
    };
    if let (Some(one), Some(other)) = looks {
        let differ = U::pack(one) ^ U::pack(other);
        if differ != 0 {
            let zeros = if BACK { differ.leading_zeros() } else { differ.trailing_zeros() };
            return zeros as usize / (64 / U::LANES);
        }
    }
    many_same::<U, BACK>(a, b, i, j)
}

#[inline(never)]
fn many_same<U: Unit, const BACK: bool>(a: &[U], b: &[U], i: usize, j: usize) -> usize {
    if BACK {
        shared_end(&a[..a.len() - i], &b[..b.len() - j])
    } else {
        shared_start(&a[i..], &b[j..])
    }
}

/// The furthest row of the table that a number of edits reaches from one end, on each diagonal.
pub(crate) struct End<'a> {
    pub(crate) edits: i32,
    /// The rows by diagonal, with diagonal 0 in the middle, and before that those for one edit less.
    rows: &'a mut [i32],
    before: &'a mut [i32],
}

impl<'a> End<'a> {
    fn new(room: &'a mut [i32]) -> Self {
        let (rows, before) = room.split_at_mut(room.len() / 2);
        rows[rows.len() / 2] = 0;
        Self { edits: 0, rows, before }
    }

    /// The rows on the diagonals from `low` to `high`.
    #[inline(always)]
    pub(crate) fn rows(&self, low: i32, high: i32) -> &[i32] {
        let middle = (self.rows.len() / 2) as i32;
        &self.rows[(middle + low) as usize..=(middle + high) as usize]
    }

    /// The lowest and the highest diagonal that can matter for one edit more: one that is further from the other end
    /// than what is then left of `most` is on no shortest way.
    #[inline(always)]
    pub(crate) fn diagonals(&self, n: i32, m: i32, most: i32) -> (i32, i32) {
        let (edits, left) = (self.edits + 1, most - self.edits - 1);
        ((-edits).max(-n).max(m - n - left), edits.min(m).min(m - n + left))
    }

    /// One edit more, on the diagonals from `low` to `high`. Returns whether it now meets the other end.
    #[inline(always)]
    pub(crate) fn next<U: Unit, const SWAPS: bool, const BACK: bool>(
        &mut self,
        other: &Self,
        (a, b): (&[U], &[U]),
        (low, high): (i32, i32),
    ) -> bool {
        self.edits += 1;
        swap(&mut self.rows, &mut self.before);
        if low > high {
            return false;
        }
        let middle = (self.rows.len() / 2) as i32;
        let from = (middle + low) as usize;
        // Diagonal k of the one is diagonal m - n - k of the other.
        let last = b.len() as i32 - a.len() as i32;
        let other = &other.rows[..=(middle + last - low) as usize];
        let count = (high - low + 1) as usize;
        further::<U, SWAPS, BACK>(a, b, [&self.before[from - 1..], other], &mut self.rows[from..], low, count)
    }

    /// The most letters of both texts together that have been read.
    fn read(&self) -> i32 {
        self.rows(-self.edits, self.edits).iter().zip(-self.edits..).map(|(&row, k)| 2 * row + k).max().unwrap_or(0)
    }
}

pub(crate) enum Meeting<'a> {
    /// The edits of the two together are the distance.
    Met(End<'a>, End<'a>),
    /// The distance is above the limit.
    Above,
    /// Another method is likely to be faster.
    GivenUp,
}

/// Goes on from both ends at once until they meet (Myers, “An O(ND) difference algorithm”, 1986), so that each looks at
/// only a quarter of the cells that it would alone. The first letters of the texts differ, and so do the last. `room`
/// is what `room_for` gives for half of `limit`, rounded up, and the difference in length together.
///
/// `too_dear` says for a number of edits and a guess at the distance made then whether to give up. `keep` is called
/// after each edit from the start, and after each from the end.
#[inline(always)]
pub(crate) fn meet<'a, U: Unit, const SWAPS: bool>(
    (a, b): (&[U], &[U]),
    limit: usize,
    room: &'a mut [i32],
    too_dear: impl Fn(usize, usize) -> bool,
    mut keep: impl FnMut(&End, bool),
) -> Meeting<'a> {
    let both = a.len() + b.len();
    let (n, m, most) = (a.len() as i32, b.len() as i32, limit as i32);
    if (m - n).abs() > most {
        return Meeting::Above;
    }
    let (one, other) = room.split_at_mut(room.len() / 2);
    let (mut start, mut end) = (End::new(one), End::new(other));
    for edits in 1..=limit {
        let back = start.edits > end.edits;
        let met = if back {
            end.next::<U, SWAPS, true>(&start, (a, b), end.diagonals(n, m, most))
        } else {
            start.next::<U, SWAPS, false>(&end, (a, b), start.diagonals(n, m, most))
        };
        keep(if back { &end } else { &start }, back);
        if met {
            return Meeting::Met(start, end);
        }
        if edits >= 4 && edits.is_power_of_two() {
            // How many edits it will be if the rest is like what has been read so far.
            // The product can be too large for 32 bits.
            let guess = edits as u64 * both as u64 / (start.read() + end.read()) as u64;
            if too_dear(edits, guess as usize) {
                return Meeting::GivenUp;
            }
        }
    }
    Meeting::Above
}

/// The distance, or anything above `limit`, or nothing when a band is likely to be faster. `a` is not the longer one.
#[inline(never)]
pub(super) fn from_both_ends<U: Unit, const SWAPS: bool>(a: &[U], b: &[U], limit: usize) -> Option<usize> {
    const MOST: usize = 128;
    const FURTHEST: usize = 80;
    let both = a.len() + b.len();
    let most = limit.min(MOST);
    if both >= 1 << 28 || b.len() - a.len() + most.div_ceil(2) > FURTHEST {
        return None;
    }
    // What so many edits cost here, and what the bands cost, from measuring both. Four edits do not say much yet.
    let too_dear = |edits: usize, guess: usize| {
        let guess = guess.min(limit);
        let band = both as u64 * if U::ASCII && guess <= NARROW { 3 } else { 6 };
        // The square of a guess can be too large for 32 bits.
        let guess = guess as u64;
        let cost = guess * (if SWAPS { 3 * guess } else { guess } + 25);
        cost > if edits == 4 { band * 5 / 3 } else { band }
    };
    if too_dear(0, b.len() - a.len()) {
        return None;
    }
    let mut room = [NEVER; room_for(FURTHEST)];
    match meet::<U, SWAPS>((a, b), most, &mut room, too_dear, |_, _| ()) {
        Meeting::Met(start, end) => Some((start.edits + end.edits) as usize),
        Meeting::Above if limit == most => Some(limit + 1),
        _ => None,
    }
}
