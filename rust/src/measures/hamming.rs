//! The Hamming distance.

use crate::units::{in_units, Unit, HIGH};

/// Two ASCII texts of one length are compared a register at a time, and the same look says whether they are ASCII. Long
/// and other texts have a function that is not inlined, so that the short ones are not held up by what those need.
#[inline(always)]
pub(super) fn hamming(first: &str, second: &str) -> usize {
    let (a, b) = (first.as_bytes(), second.as_bytes());
    let size = a.len();
    if size == b.len() && size < 32 {
        let (all, ones) = if size < 8 {
            let (x, y) = (u8::pack_short(a), u8::pack_short(b));
            (x | y, used_bytes(x ^ y))
        } else if size < 16 {
            let ((all, one), (more, last)) = (eight_at(a, b, 0), eight_at(a, b, size - 8));
            // Of the last eight, only those that are not among the first.
            (all | more, used_bytes(one) + used_bytes(last >> (8 * (15 - size)) >> 8))
        } else {
            let ((all, one), (more, two)) = (eight_at(a, b, 0), eight_at(a, b, 8));
            let (rest, ones) = last_of(a, b, size - 16);
            (all | more | rest, used_bytes(one) + used_bytes(two) + ones)
        };
        if all & HIGH == 0 {
            return sum_of_bytes(ones);
        }
    }
    hamming_of_others(first, second)
}

/// Eight letters of each text: the bits of both, and the bits in which they differ.
#[inline(always)]
fn eight_at(a: &[u8], b: &[u8], at: usize) -> (u64, u64) {
    let (x, y) = (u8::pack(&a[at..]), u8::pack(&b[at..]));
    (x | y, x ^ y)
}

/// The bits of the last sixteen letters of both texts, and a one for each of the last `left`, up to 15, that differ.
#[inline(always)]
fn last_of(a: &[u8], b: &[u8], left: usize) -> (u64, u64) {
    let ((all, one), (more, two)) = (eight_at(a, b, a.len() - 16), eight_at(a, b, a.len() - 8));
    let last = (u128::from(one) | u128::from(two) << 64) >> (8 * (15 - left)) >> 8;
    (all | more, used_bytes(last as u64) + used_bytes((last >> 64) as u64))
}

/// A one for each byte that is not 0, when all are below 128. For others the answer is not used.
#[inline(always)]
fn used_bytes(x: u64) -> u64 {
    (x.wrapping_add(!HIGH) & HIGH) >> 7
}

/// The sum of eight bytes, when it is below 256.
#[inline(always)]
fn sum_of_bytes(x: u64) -> usize {
    (x.wrapping_mul(0x0101_0101_0101_0101) >> 56) as usize
}

#[inline(never)]
fn hamming_of_others(first: &str, second: &str) -> usize {
    let (a, b) = (first.as_bytes(), second.as_bytes());
    if a.len() == b.len() && a.len() >= 32 {
        if let Some(apart) = ascii_apart(a, b) {
            return apart;
        }
    }
    hamming_of_any(first, second)
}

/// For two texts of the same number of bytes, 16 or more. `None` if they are not ASCII.
#[inline(always)]
fn ascii_apart(a: &[u8], b: &[u8]) -> Option<usize> {
    let left = a.len() % 16;
    let whole = a.len() - left;
    let (rest, ones) = last_of(a, b, left);
    let (mut apart, mut all) = (sum_of_bytes(ones), 0);
    // In stretches short enough for a small counter, which the compiler can then keep in few registers.
    for (a, b) in a[..whole].chunks(240).zip(b[..whole].chunks(240)) {
        let count = |(sum, all): (u8, u8), (one, other): (&u8, &u8)| (sum + u8::from(one != other), all | one | other);
        let (sum, more) = a.iter().zip(b).fold((0, 0), count);
        apart += usize::from(sum);
        all |= more;
    }
    (all.is_ascii() && rest & HIGH == 0).then_some(apart)
}

#[inline(never)]
fn hamming_of_any(first: &str, second: &str) -> usize {
    in_units!(first, second, |a, b| apart(a, b))
}

fn apart<U: Unit>(a: &[U], b: &[U]) -> usize {
    let both = a.len().min(b.len());
    let stretches = a[..both].chunks(255).zip(b[..both].chunks(255));
    let apart =
        stretches.map(|(a, b)| a.iter().zip(b).fold(0u8, |sum, (one, other)| sum + u8::from(one != other)) as usize);
    a.len() + b.len() - 2 * both + apart.sum::<usize>()
}
