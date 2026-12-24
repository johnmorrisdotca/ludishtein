//! Many texts of one length against another text, side by side: each has a lane that is as narrow as the length allows,
//! and the bit vectors of Hyyrö (2004) then go through all lanes together, which the compiler makes vector instructions
//! of.
//!
//! Several texts in one register are in Hyyrö, Fredriksson and Navarro, "Increased bit-parallelism for approximate and
//! multiple string matching" (2005).

use alloc::vec;
use alloc::vec::Vec;
use core::array;
use core::ops::Range;

use crate::places::low_bits;
use crate::units::Unit;

/// How many texts there can be in one group.
pub(super) const MOST_LANES: usize = 4096;

/// A letter that fewer than one in so many texts of a group have is looked up text by text.
const RARE: usize = 16;

/// The bits of all groups, by how wide a lane is.
#[derive(Default)]
pub(super) struct Bits {
    eight: Vec<u8>,
    sixteen: Vec<u16>,
    thirty_two: Vec<u32>,
    sixty_four: Vec<u64>,
}

trait Lane: Copy + Default {
    const ALL: Self;
    fn low(bits: u64) -> Self;
    fn with(self, place: usize) -> Self;
    /// The column of the longest common subsequence, one letter further.
    fn grown(self, places: Self) -> Self;
    /// The open places, once the lowest of those that hold the letter and are in reach is taken.
    fn paired(self, places: Self, reach: Self) -> Self;
    fn zeros(self) -> u8;
    fn of(bits: &Bits) -> &Vec<Self>;
    fn of_mut(bits: &mut Bits) -> &mut Vec<Self>;
}

macro_rules! lane {
    ($unsigned:ty, $held:ident) => {
        impl Lane for $unsigned {
            const ALL: Self = !0;
            #[inline(always)]
            fn low(bits: u64) -> Self {
                bits as Self
            }
            #[inline(always)]
            fn with(self, place: usize) -> Self {
                self | 1 << place
            }
            #[inline(always)]
            fn grown(self, places: Self) -> Self {
                let same = self & places;
                self.wrapping_add(same) | (self & !places)
            }
            #[inline(always)]
            fn paired(self, places: Self, reach: Self) -> Self {
                let can = self & places & reach;
                self & !(can & can.wrapping_neg())
            }
            #[inline(always)]
            fn zeros(self) -> u8 {
                self.count_zeros() as u8
            }
            #[inline(always)]
            fn of(bits: &Bits) -> &Vec<Self> {
                &bits.$held
            }
            #[inline(always)]
            fn of_mut(bits: &mut Bits) -> &mut Vec<Self> {
                &mut bits.$held
            }
        }
    };
}
lane!(u8, eight);
lane!(u16, sixteen);
lane!(u32, thirty_two);
lane!(u64, sixty_four);

/// `$body`, with `$lane` as the narrowest type that has a bit for each of `$length` letters.
macro_rules! with_lane {
    ($length:expr, $lane:ident => $body:expr) => {
        match $length {
            0..=8 => {
                type $lane = u8;
                $body
            }
            9..=16 => {
                type $lane = u16;
                $body
            }
            17..=32 => {
                type $lane = u32;
                $body
            }
            _ => {
                type $lane = u64;
                $body
            }
        }
    };
}

/// A number for each letter that the texts of a list have, from 1. All others are 0.
pub(super) struct Alphabet {
    // Letters come in pages of 256, and the first page is for those that are not there.
    pages: [u16; 256],
    numbers: Vec<u32>,
    size: u32,
}

impl Alphabet {
    pub(super) fn new() -> Self {
        Self { pages: [0; 256], numbers: vec![0; 256], size: 0 }
    }

    pub(super) fn add<U: Unit>(&mut self, text: &[U]) {
        for letter in text {
            let page = &mut self.pages[letter.code() >> 8];
            if *page == 0 {
                *page = (self.numbers.len() / 256) as u16;
                self.numbers.resize(self.numbers.len() + 256, 0);
            }
            let number = &mut self.numbers[*page as usize * 256 + (letter.code() & 255)];
            if *number == 0 {
                self.size += 1;
                *number = self.size;
            }
        }
    }

    #[inline(always)]
    fn number<U: Unit>(&self, letter: U) -> u32 {
        self.numbers[self.pages[letter.code() >> 8] as usize * 256 + (letter.code() & 255)]
    }

    pub(super) fn numbers<U: Unit>(&self, text: &[U]) -> Vec<u32> {
        text.iter().map(|&letter| self.number(letter)).collect()
    }
}

/// Where a letter is in the texts of a group.
#[derive(Clone, Copy)]
struct Row {
    /// Bits for each text, or for each that has the letter.
    bits: usize,
    /// The first of those in `Table::lanes`, and how many. None when there are bits for each text.
    lanes: usize,
    count: usize,
}

/// Groups of texts, made ready to be compared with others. The texts of a group have one length, 1 to 64.
#[derive(Default)]
pub(super) struct Table {
    /// For each group, where its numbers of rows start in `index`.
    groups: Vec<usize>,
    /// For each group and letter, one more than the number of its row, or 0.
    index: Vec<u32>,
    rows: Vec<Row>,
    lanes: Vec<u16>,
    bits: Bits,
}

/// Room to work in.
#[derive(Default)]
pub(super) struct Working {
    bits: Bits,
    counts: Vec<u32>,
}

impl Table {
    /// Adds a group. `text` gives the letters of each of its texts.
    pub(super) fn add<'a, U: Unit + 'a>(
        &mut self,
        alphabet: &Alphabet,
        length: usize,
        size: usize,
        working: &mut Working,
        text: impl Fn(usize) -> &'a [U],
    ) {
        with_lane!(length, T => self.add_lanes::<T, U>(alphabet, size, working, text));
    }

    /// Adds a group that is not to be asked about, to keep the numbers of the others.
    pub(super) fn skip(&mut self) {
        self.groups.push(self.index.len());
    }

    fn add_lanes<'a, T: Lane, U: Unit + 'a>(
        &mut self,
        alphabet: &Alphabet,
        size: usize,
        working: &mut Working,
        text: impl Fn(usize) -> &'a [U],
    ) {
        let counts = &mut working.counts;
        counts.clear();
        counts.resize(alphabet.size as usize + 1, 0);
        for lane in 0..size {
            for &letter in text(lane) {
                counts[alphabet.number(letter) as usize] += 1;
            }
        }
        let first = self.index.len();
        self.groups.push(first);
        self.index.resize(first + counts.len(), 0);
        let bits = T::of_mut(&mut self.bits);
        for (number, &count) in counts.iter().enumerate().filter(|(_, &count)| count > 0) {
            // A text that has the letter more than once has fewer lanes than this, and the rest stay empty.
            let few = (count as usize) < size.div_ceil(RARE);
            let count = if few { count as usize } else { 0 };
            self.rows.push(Row { bits: bits.len(), lanes: self.lanes.len(), count });
            self.index[first + number] = self.rows.len() as u32;
            bits.resize(bits.len() + if few { count } else { size }, T::default());
            self.lanes.resize(self.lanes.len() + count, 0);
        }
        // From here on, how many lanes each rare letter has so far.
        counts.fill(0);
        for lane in 0..size {
            for (place, &letter) in text(lane).iter().enumerate() {
                let number = alphabet.number(letter) as usize;
                let row = self.rows[self.index[first + number] as usize - 1];
                if row.count == 0 {
                    let to = &mut bits[row.bits + lane];
                    *to = to.with(place);
                    continue;
                }
                let done = &mut counts[number];
                if *done == 0 || self.lanes[row.lanes + *done as usize - 1] != lane as u16 {
                    self.lanes[row.lanes + *done as usize] = lane as u16;
                    *done += 1;
                }
                let to = &mut bits[row.bits + *done as usize - 1];
                *to = to.with(place);
            }
        }
    }

    /// Goes through the letters of `other` that the group has: many lanes at once with `all`, and single ones with
    /// `one`.
    #[inline(always)]
    fn through<T: Lane>(
        &self,
        group: usize,
        other: &[u32],
        state: &mut [T],
        reach: impl Fn(usize) -> T,
        step: impl Fn(T, T, T) -> T + Copy,
    ) {
        let index = &self.index[self.groups[group]..];
        let bits = T::of(&self.bits);
        let mut held: [(&[T], T); 4] = array::from_fn(|_| (&bits[..0], T::default()));
        let mut holds = 0;
        for (j, &number) in other.iter().enumerate() {
            let Some(row) = (index[number as usize] as usize).checked_sub(1).map(|row| self.rows[row]) else {
                continue;
            };
            if row.count == 0 {
                held[holds] = (&bits[row.bits..row.bits + state.len()], reach(j));
                holds += 1;
                if holds == held.len() {
                    several(state, &held, step);
                    holds = 0;
                }
                continue;
            }
            several(state, &held[..holds], step);
            holds = 0;
            let range = row.lanes..row.lanes + row.count;
            for (&lane, &places) in self.lanes[range].iter().zip(&bits[row.bits..row.bits + row.count]) {
                let lane = &mut state[lane as usize];
                *lane = step(*lane, places, reach(j));
            }
        }
        several(state, &held[..holds], step);
    }

    /// For each text of a group, the length of the longest common subsequence of it and `other`.
    pub(super) fn common(&self, group: usize, length: usize, other: &[u32], working: &mut Working, counts: &mut [u8]) {
        with_lane!(length, T => {
            let state = started::<T>(&mut working.bits, counts.len());
            self.through(group, other, state, |_| T::ALL, |rest, places, _| rest.grown(places));
            zeros(state, counts);
        });
    }

    /// For each text of a group, how many of its letters have a partner in `other` in the sense of Jaro. `reach` has
    /// the places that are close enough to each letter of `other`.
    pub(super) fn pairs(
        &self,
        group: usize,
        length: usize,
        other: &[u32],
        range: usize,
        working: &mut Working,
        counts: &mut [u8],
    ) {
        let reach = |j: usize| low_bits(length.min(j + range + 1)) & !low_bits(length.min(j.saturating_sub(range)));
        with_lane!(length, T => {
            let state = started::<T>(&mut working.bits, counts.len());
            self.through(group, other, state, |j| T::low(reach(j)), |open, places, reach| open.paired(places, reach));
            zeros(state, counts);
        });
    }
}

fn started<T: Lane>(bits: &mut Bits, size: usize) -> &mut [T] {
    let state = T::of_mut(bits);
    state.clear();
    state.resize(size, T::ALL);
    state
}

fn zeros<T: Lane>(state: &[T], counts: &mut [u8]) {
    for (count, bits) in counts.iter_mut().zip(state) {
        *count = bits.zeros();
    }
}

/// Up to four letters in one pass, so that what is worked out for a lane stays in a register.
#[inline(always)]
fn several<T: Lane>(state: &mut [T], rows: &[(&[T], T)], step: impl Fn(T, T, T) -> T) {
    match *rows {
        [(a, near)] => {
            for (lane, &a) in state.iter_mut().zip(a) {
                *lane = step(*lane, a, near);
            }
        }
        [(a, near), (b, next)] => {
            for ((lane, &a), &b) in state.iter_mut().zip(a).zip(b) {
                *lane = step(step(*lane, a, near), b, next);
            }
        }
        [(a, near), (b, next), (c, third)] => {
            for (((lane, &a), &b), &c) in state.iter_mut().zip(a).zip(b).zip(c) {
                *lane = step(step(step(*lane, a, near), b, next), c, third);
            }
        }
        [(a, near), (b, next), (c, third), (d, last)] => {
            for ((((lane, &a), &b), &c), &d) in state.iter_mut().zip(a).zip(b).zip(c).zip(d) {
                *lane = step(step(step(step(*lane, a, near), b, next), c, third), d, last);
            }
        }
        _ => {}
    }
}

/// The lanes of `range` that have at least `first` in one or `second` in the other.
#[inline(always)]
pub(super) fn each_at_least(
    (one, first): (&[u8], u8),
    (other, second): (&[u8], u8),
    range: Range<usize>,
    mut found: impl FnMut(usize),
) {
    const AT_ONCE: usize = 32;
    for from in range.clone().step_by(AT_ONCE) {
        let to = (from + AT_ONCE).min(range.end);
        let (ones, others) = (&one[from..to], &other[from..to]);
        let enough = |(&a, &b): (&u8, &u8)| u8::from(a >= first) | u8::from(b >= second);
        if ones.iter().zip(others).fold(0, |any, both| any | enough(both)) == 0 {
            continue;
        }
        for (lane, both) in ones.iter().zip(others).enumerate() {
            if enough(both) != 0 {
                found(from + lane);
            }
        }
    }
}
