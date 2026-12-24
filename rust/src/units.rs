//! Letters as they are compared: one byte each for ASCII, otherwise UTF-16 code units.

use alloc::vec::Vec;

use crate::places::{Places, WidePlaces};

/// A letter as it is held for comparing: `u8` for ASCII, `u16` for everything else.
pub(crate) trait Unit: Copy + Eq + Default {
    /// For each letter, its places in a word of up to 64.
    type Places: Places<Self>;
    /// Whether all letters are ASCII.
    const ASCII: bool;
    /// How many letters fit in 64 bits.
    const LANES: usize;
    const SPACE: Self;
    /// How many rows a table has that is looked up by letter. The last is for a letter that has none of its own.
    const ROWS: usize;

    fn code(self) -> usize;
    /// `LANES` letters as one number, the first in the lowest bits.
    fn pack(text: &[Self]) -> u64;
    /// The same for a text with fewer letters than that, with zeros after them.
    fn pack_short(text: &[Self]) -> u64;
    /// What `pack` gives, with the first letter in the highest bits, so that numbers are in the order of the texts.
    fn in_order(packed: u64) -> u64;
    /// The letters of a text, which are put in `room` when they are not there to be borrowed.
    fn units_of<'a>(text: &'a str, room: &'a mut Vec<Self>) -> &'a [Self];
}

/// In an ASCII list, any typed letter that is not ASCII. It is in no word, so which letter it was makes no difference.
pub(crate) const FOREIGN: u8 = 0x80;

impl Unit for u8 {
    type Places = [u64; 256];
    const ASCII: bool = true;
    const LANES: usize = 8;
    const SPACE: Self = b' ';
    const ROWS: usize = FOREIGN as usize + 1;

    #[inline(always)]
    fn code(self) -> usize {
        self as usize
    }
    #[inline(always)]
    fn pack(text: &[Self]) -> u64 {
        match text.first_chunk() {
            Some(chunk) => u64::from_le_bytes(*chunk),
            None => 0,
        }
    }
    #[inline(always)]
    fn pack_short(text: &[Self]) -> u64 {
        // Two looks that overlap have every letter of four or more.
        if let (Some(first), Some(last)) = (text.first_chunk::<4>(), text.last_chunk::<4>()) {
            return u64::from(u32::from_le_bytes(*first))
                | u64::from(u32::from_le_bytes(*last)) << (text.len() * 8 - 32);
        }
        up_to_three(text)
    }
    #[inline(always)]
    fn in_order(packed: u64) -> u64 {
        packed.swap_bytes()
    }
    #[inline(always)]
    fn units_of<'a>(text: &'a str, room: &'a mut Vec<Self>) -> &'a [Self] {
        if is_ascii(text.as_bytes()) {
            return text.as_bytes();
        }
        room.clear();
        room.extend(text.encode_utf16().map(|unit| if unit < 128 { unit as Self } else { FOREIGN }));
        room
    }
}

impl Unit for u16 {
    type Places = WidePlaces;
    const ASCII: bool = false;
    const LANES: usize = 4;
    const SPACE: Self = b' ' as Self;
    const ROWS: usize = 257;

    #[inline(always)]
    fn code(self) -> usize {
        self as usize
    }
    #[inline(always)]
    fn pack(text: &[Self]) -> u64 {
        match text.first_chunk::<4>() {
            Some(&[a, b, c, d]) => u64::from(a) | u64::from(b) << 16 | u64::from(c) << 32 | u64::from(d) << 48,
            None => 0,
        }
    }
    #[inline(always)]
    fn pack_short(text: &[Self]) -> u64 {
        up_to_three(text)
    }
    #[inline(always)]
    fn in_order(packed: u64) -> u64 {
        packed << 48 | (packed & 0xffff_0000) << 16 | (packed >> 16) & 0xffff_0000 | packed >> 48
    }
    #[inline(always)]
    fn units_of<'a>(text: &'a str, room: &'a mut Vec<Self>) -> &'a [Self] {
        room.clear();
        // Kana, kanji and many other letters are three bytes each.
        let three = |bytes: &[u8]| match *bytes {
            [first @ 0xe0..=0xef, second, third] => {
                Some(Self::from(first) << 12 | (Self::from(second) & 0x3f) << 6 | (Self::from(third) & 0x3f))
            }
            _ => None,
        };
        room.extend(text.as_bytes().chunks_exact(3).map_while(three));
        let done = room.len() * 3;
        if done < text.len() {
            room.extend(text[done..].encode_utf16());
        }
        room
    }
}

/// The bit of each byte that no ASCII letter has.
pub(crate) const HIGH: u64 = 0x8080_8080_8080_8080;

#[inline(always)]
pub(crate) fn is_ascii(text: &[u8]) -> bool {
    match text.len() {
        0..=8 => pack_few(text) & HIGH == 0,
        // The last eight are a second look at some of them.
        size @ 9..=64 => {
            text.chunks_exact(8).fold(u8::pack(&text[size - 8..]), |all, eight| all | u8::pack(eight)) & HIGH == 0
        }
        _ => text.is_ascii(),
    }
}

/// Up to `U::LANES` letters as one number, with zeros after them.
#[inline(always)]
pub(crate) fn pack_few<U: Unit>(text: &[U]) -> u64 {
    if text.len() >= U::LANES {
        U::pack(text)
    } else {
        U::pack_short(text)
    }
}

/// Up to three letters in one register: the first, the middle and the last are all of them.
#[inline(always)]
fn up_to_three<U: Unit>(text: &[U]) -> u64 {
    let [first, ..] = text else {
        return 0;
    };
    let (middle, last, bits) = (text.len() / 2, text.len() - 1, 64 / U::LANES);
    first.code() as u64 | (text[middle].code() as u64) << (middle * bits) | (text[last].code() as u64) << (last * bits)
}

/// `$body`, with the letters of two strings: ASCII if both are, otherwise UTF-16 units.
macro_rules! in_units {
    ($first:expr, $second:expr, |$a:ident, $b:ident| $body:expr) => {{
        let (first, second): (&str, &str) = ($first, $second);
        if $crate::units::is_ascii(first.as_bytes()) && $crate::units::is_ascii(second.as_bytes()) {
            let ($a, $b) = (first.as_bytes(), second.as_bytes());
            $body
        } else {
            $crate::units::with_wide(first, |$a| $crate::units::with_wide(second, |$b| $body))
        }
    }};
}
pub(crate) use in_units;

/// A text, and the places of its letters when they were made ready beforehand. Only a text of 1 to 64 letters has
/// those.
pub(crate) struct Text<'a, U: Unit> {
    pub(crate) letters: &'a [U],
    pub(crate) places: Option<&'a U::Places>,
}

impl<U: Unit> Clone for Text<'_, U> {
    fn clone(&self) -> Self {
        *self
    }
}

impl<U: Unit> Copy for Text<'_, U> {}

impl<'a, U: Unit> Text<'a, U> {
    #[inline(always)]
    pub(crate) fn of(letters: &'a [U]) -> Self {
        Text { letters, places: None }
    }

    #[inline(always)]
    pub(crate) fn len(&self) -> usize {
        self.letters.len()
    }
}

// Texts of up to this many bytes are turned into units without asking for memory.
const SHORT: usize = 96;

/// Calls `then` with the UTF-16 units of a text.
#[inline]
pub(crate) fn with_wide<T>(text: &str, then: impl FnOnce(&[u16]) -> T) -> T {
    if text.len() > SHORT {
        return then(&text.encode_utf16().collect::<Vec<_>>());
    }
    let mut units = [0; SHORT];
    let mut size = 0;
    for (unit, to) in text.encode_utf16().zip(&mut units) {
        *to = unit;
        size += 1;
    }
    then(&units[..size])
}

/// Calls `then` with a text as an ASCII list sees it.
#[inline]
pub(crate) fn with_ascii<T>(text: &str, then: impl FnOnce(&[u8]) -> T) -> T {
    then(u8::units_of(text, &mut Vec::new()))
}
