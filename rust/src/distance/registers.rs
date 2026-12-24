//! Whether two short words are within one or two edits, with each word held in one register.

use crate::units::{pack_few, Unit};

/// Whether two different short words are within one or two edits, with every letter of each in one register. The
/// furthest that each number of edits gets along each diagonal of the table is all that is kept (Ukkonen, 1985; Landau
/// and Vishkin, 1988), and nothing depends on a guess by the processor.
macro_rules! in_registers {
    ($name:ident, $register:ty) => {
        #[inline(always)]
        pub(crate) fn $name<U: Unit, const SWAPS: bool, const LIMIT: usize>(
            a: $register,
            n: i32,
            b: $register,
            m: i32,
        ) -> bool {
            let bits = 64 / U::LANES as u32;
            let pair: $register = (1 << bits << bits) - 1;
            let at = |text: $register, i: i32| text.wrapping_shr(i as u32 * bits);
            // From `i` letters into `a`, on the diagonal that is `k` further into `b`, as far as the letters are the
            // same.
            let along = |i: i32, k: i32| {
                let same = (at(a, i) ^ at(b, i + k)).trailing_zeros() / bits;
                (i + same as i32).min(n).min(m - k)
            };
            // One edit that stays on the diagonal: one letter for another, or two that changed places.
            let across = |i: i32, k: i32| {
                let (x, y) = (at(a, i) & pair, at(b, i + k) & pair);
                i + 1 + i32::from(SWAPS && x == (y >> bits | y << bits) & pair)
            };
            let longer = m - n;
            let none = along(0, 0);
            if LIMIT == 1 {
                let one = match longer {
                    0 => across(none, 0),
                    1 => none,
                    _ => none + 1,
                };
                return along(one, longer) == n;
            }
            let (left, on, right) = (along(none + 1, -1), along(across(none, 0), 0), along(none, 1));
            let two = match longer {
                0 => across(on, 0).max(left).max(right + 1),
                1 => across(right, 1).max(on),
                -1 => across(left, -1).max(on + 1),
                2 => right,
                _ => left + 1,
            };
            along(two, longer) == n
        }
    };
}

in_registers!(near_in_one, u64);
in_registers!(near_in_two, u128);

/// Up to twice `U::LANES` letters as one number, with zeros after them.
#[inline(always)]
pub(crate) fn pack_two<U: Unit>(text: &[U]) -> u128 {
    if text.len() <= U::LANES {
        return u128::from(pack_few(text));
    }
    u128::from(U::pack(text)) | u128::from(pack_few(&text[U::LANES..])) << 64
}
