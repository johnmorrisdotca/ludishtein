//! The places of each letter in a word of up to 64, one bit for each.

pub(crate) trait Places<U> {
    /// The places of the letters of `word`, which has 1 to 64 of them.
    fn of(word: &[U]) -> Self;
    fn at(&self, letter: U) -> u64;
}

impl Places<u8> for [u64; 256] {
    fn of(word: &[u8]) -> Self {
        let mut places = [0; 256];
        for (i, &letter) in word.iter().enumerate() {
            places[letter as usize] |= 1 << i;
        }
        places
    }
    #[inline(always)]
    fn at(&self, letter: u8) -> u64 {
        self[letter as usize]
    }
}

/// Letters below 256 have a row each. The others, at most 64 of them, are in a table that is never more than half full.
pub(crate) struct WidePlaces {
    low: [u64; 256],
    high: [u64; 128],
    letters: [u16; 128],
}

impl WidePlaces {
    #[inline(always)]
    fn slot(&self, letter: u16) -> usize {
        let mut slot = (letter ^ (letter >> 7)) as usize & 127;
        while self.letters[slot] != 0 && self.letters[slot] != letter {
            slot = (slot + 1) & 127;
        }
        slot
    }
}

impl Places<u16> for WidePlaces {
    fn of(word: &[u16]) -> Self {
        let mut places = Self { low: [0; 256], high: [0; 128], letters: [0; 128] };
        for (i, &letter) in word.iter().enumerate() {
            if letter < 256 {
                places.low[letter as usize] |= 1 << i;
            } else {
                let slot = places.slot(letter);
                places.letters[slot] = letter;
                places.high[slot] |= 1 << i;
            }
        }
        places
    }
    #[inline(always)]
    fn at(&self, letter: u16) -> u64 {
        if letter < 256 {
            self.low[letter as usize]
        } else {
            self.high[self.slot(letter)]
        }
    }
}

/// Which of eight ASCII letters are `letter`, one bit for each.
#[inline(always)]
pub(crate) fn places_in(eight: u64, letter: u8) -> u64 {
    const EACH: u64 = 0x0101_0101_0101_0101;
    let differ = eight ^ (u64::from(letter) * EACH);
    let same = !(differ + 0x7f * EACH) & (0x80 * EACH);
    same.wrapping_mul(0x0002_0408_1020_4081) >> 56
}

/// `$body`, with `$places` as the function that gives the places of a letter in `$word`, which has 1 to 64 letters. In
/// a word of up to 16, the letter with the number 0 has places after the end too.
macro_rules! with_places {
    ($unit:ty, $word:expr, |$places:ident| $body:expr) => {{
        let word: &[$unit] = $word;
        if <$unit>::ASCII && word.len() <= 8 {
            let few = $crate::units::pack_few(word);
            let $places = |letter: $unit| $crate::places::places_in(few, letter.code() as u8);
            $body
        } else if <$unit>::ASCII && word.len() <= 16 {
            let (few, more) = ($crate::units::pack_few(word), $crate::units::pack_few(&word[8..]));
            let $places = |letter: $unit| {
                $crate::places::places_in(few, letter.code() as u8)
                    | $crate::places::places_in(more, letter.code() as u8) << 8
            };
            $body
        } else if <$unit>::ASCII {
            let mut places = [0u64; 128];
            for (i, letter) in word.iter().enumerate() {
                places[letter.code() & 127] |= 1 << i;
            }
            let $places = |letter: $unit| places[letter.code() & 127];
            $body
        } else {
            let places = <<$unit as $crate::units::Unit>::Places as $crate::places::Places<$unit>>::of(word);
            let $places = |letter: $unit| $crate::places::Places::at(&places, letter);
            $body
        }
    }};
}
pub(crate) use with_places;

/// The lowest `count` bits, up to all 64.
#[inline(always)]
pub(crate) fn low_bits(count: usize) -> u64 {
    match count {
        0 => 0,
        1..=63 => !0 >> (64 - count),
        _ => !0,
    }
}
