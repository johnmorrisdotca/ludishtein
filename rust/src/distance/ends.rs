//! What two texts share at their start and at their end.

use crate::units::Unit;

/// How many letters two texts share from their start.
#[inline(always)]
pub(crate) fn shared_start<U: Unit>(a: &[U], b: &[U]) -> usize {
    let shorter = a.len().min(b.len());
    let (a, b) = (&a[..shorter], &b[..shorter]);
    let mut same = 0;
    while same + U::LANES <= shorter {
        let differ = U::pack(&a[same..]) ^ U::pack(&b[same..]);
        if differ != 0 {
            return same + differ.trailing_zeros() as usize / (64 / U::LANES);
        }
        same += U::LANES;
    }
    while same < shorter && a[same] == b[same] {
        same += 1;
    }
    same
}

/// How many letters two texts share from their end.
#[inline(always)]
pub(crate) fn shared_end<U: Unit>(a: &[U], b: &[U]) -> usize {
    let shorter = a.len().min(b.len());
    let (a, b) = (&a[a.len() - shorter..], &b[b.len() - shorter..]);
    let mut left = shorter;
    while left >= U::LANES {
        let differ = U::pack(&a[left - U::LANES..]) ^ U::pack(&b[left - U::LANES..]);
        if differ != 0 {
            return shorter - left + differ.leading_zeros() as usize / (64 / U::LANES);
        }
        left -= U::LANES;
    }
    while left > 0 && a[left - 1] == b[left - 1] {
        left -= 1;
    }
    shorter - left
}

/// Two texts without the start and the end they share, which change nothing.
#[inline(always)]
pub(crate) fn trim<'a, U: Unit>(a: &'a [U], b: &'a [U]) -> (&'a [U], &'a [U]) {
    let start = shared_start(a, b);
    let (a, b) = (&a[start..], &b[start..]);
    let end = shared_end(a, b);
    (&a[..a.len() - end], &b[..b.len() - end])
}
