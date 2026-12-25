// Many strings against one, side by side: each has a lane to itself, as narrow as its length lets it be, in a plain array
// that the compiler turns into vector instructions. The method is that of lanes.hpp in the C++ version.

use alloc::vec::Vec;

use crate::many::shared;
use crate::{distance, osa_distance};

// The bytes of a group of lanes: one register of 128 bits.
const BYTES: usize = 16;
// The longest string that has a lane. A longer one is compared by itself.
const LONGEST: usize = 64;
// How many columns are made ready together, which keeps the tables and each lot of work small.
const BLOCK: usize = 1024;
// Making words ready costs more than it saves in a table with fewer cells than this, or with fewer columns or rows.
const SMALL: usize = 4000;
const FEW: usize = 8;
const FEW_TEXTS: usize = 3;

trait Lane: Copy + Default + Send + Sync {
    const ALL: Self;
    fn bit(at: usize) -> Self;
    fn and(self, other: Self) -> Self;
    fn or(self, other: Self) -> Self;
    fn xor(self, other: Self) -> Self;
    fn not(self) -> Self;
    fn add(self, other: Self) -> Self;
    fn ones(self) -> usize;
}

macro_rules! lane {
    ($kind:ty) => {
        impl Lane for $kind {
            const ALL: Self = <$kind>::MAX;
            #[inline(always)]
            fn bit(at: usize) -> Self {
                1 << at
            }
            #[inline(always)]
            fn and(self, other: Self) -> Self {
                self & other
            }
            #[inline(always)]
            fn or(self, other: Self) -> Self {
                self | other
            }
            #[inline(always)]
            fn xor(self, other: Self) -> Self {
                self ^ other
            }
            #[inline(always)]
            fn not(self) -> Self {
                !self
            }
            #[inline(always)]
            fn add(self, other: Self) -> Self {
                self.wrapping_add(other)
            }
            #[inline(always)]
            fn ones(self) -> usize {
                self.count_ones() as usize
            }
        }
    };
}
lane!(u8);
lane!(u16);
lane!(u32);
lane!(u64);

// A row for each character, with a bit for each place that has it in a string. After those, one with a bit for each
// place that a string has at all.
fn table<T: Lane, const N: usize>(words: &[&[u16]], numbers: &[u16], characters: usize) -> Vec<[T; N]> {
    let mut rows = alloc::vec![[T::default(); N]; characters + 2];
    for (lane, word) in words.iter().enumerate() {
        for (at, &unit) in word.iter().enumerate() {
            let number = usize::from(numbers[usize::from(unit)]);
            rows[number][lane] = rows[number][lane].or(T::bit(at));
            rows[characters + 1][lane] = rows[characters + 1][lane].or(T::bit(at));
        }
    }
    rows
}

// The distance of each lane's string to a text, which is given as the numbers of its characters. Myers' method (1999),
// with Hyyrö's swaps (2003).
#[inline(always)]
fn column<T: Lane, const N: usize, const SWAPS: bool>(rows: &[[T; N]], text: &[u16]) -> [usize; N] {
    let zero = T::default();
    let (mut rises, mut falls) = ([T::ALL; N], [zero; N]);
    let (mut across, mut before) = ([T::ALL; N], [zero; N]);
    for &number in text {
        let row = &rows[usize::from(number)];
        for lane in 0..N {
            let (same, rise, fall) = (row[lane], rises[lane], falls[lane]);
            let mut ends = same;
            if SWAPS {
                let free = across[lane].not().and(same);
                ends = ends.or(free.add(free).and(before[lane]));
                before[lane] = same;
            }
            let sum = same.and(rise).add(rise);
            let diagonal = ends.or(fall);
            let still = fall.add(fall).not();
            if SWAPS {
                across[lane] = sum.xor(rise).or(diagonal);
            }
            let minus = rise.and(sum.and(ends.not()).not());
            let level = sum.or(rise.or(ends));
            let level = level.add(level);
            rises[lane] = minus.add(minus).or(level.and(still.and(diagonal.not())));
            falls[lane] = diagonal.and(level.and(still).not());
        }
    }
    let places = &rows[rows.len() - 1];
    core::array::from_fn(|lane| {
        text.len() + rises[lane].and(places[lane]).ones() - falls[lane].and(places[lane]).ones()
    })
}

enum Table {
    Eight(Vec<[u8; BYTES]>),
    Sixteen(Vec<[u16; BYTES / 2]>),
    ThirtyTwo(Vec<[u32; BYTES / 4]>),
    SixtyFour(Vec<[u64; BYTES / 8]>),
}

// Some columns of a table made ready: groups of strings of about one length, each with its table and the places of its
// strings among those columns.
struct Block {
    // The number of each character, from 1, and 0 for every other one.
    numbers: Vec<u16>,
    groups: Vec<(Vec<usize>, Table)>,
    // The strings with no lane: the empty ones and those longer than `LONGEST`.
    rest: Vec<usize>,
}

impl Block {
    fn new(words: &[Vec<u16>]) -> Self {
        let (mut order, rest): (Vec<usize>, Vec<usize>) =
            (0..words.len()).partition(|&at| (1..=LONGEST).contains(&words[at].len()));
        order.sort_by_key(|&at| words[at].len());
        let mut numbers = alloc::vec![0u16; 0x10000];
        let mut characters = 0;
        for &at in &order {
            for &unit in &words[at] {
                let number = &mut numbers[usize::from(unit)];
                if *number == 0 {
                    characters += 1;
                    *number = characters;
                }
            }
        }
        let characters = usize::from(characters);
        let mut groups = Vec::new();
        let mut from = 0;
        while from < order.len() {
            // As narrow as the shortest string left can have it, as long as that fills the lanes or nearly so.
            let mut bits = words[order[from]].len().next_power_of_two().max(8);
            let count = loop {
                let free = (order.len() - from).min(BYTES * 8 / bits);
                let count = order[from..from + free].iter().take_while(|&&at| words[at].len() <= bits).count();
                if count * 4 >= free * 3 || bits == LONGEST || from + count == order.len() {
                    break count;
                }
                bits *= 2;
            };
            let places = order[from..from + count].to_vec();
            let held: Vec<&[u16]> = places.iter().map(|&at| words[at].as_slice()).collect();
            let table = match bits {
                8 => Table::Eight(table(&held, &numbers, characters)),
                16 => Table::Sixteen(table(&held, &numbers, characters)),
                32 => Table::ThirtyTwo(table(&held, &numbers, characters)),
                _ => Table::SixtyFour(table(&held, &numbers, characters)),
            };
            groups.push((places, table));
            from += count;
        }
        Self { numbers, groups, rest }
    }

    fn against<const SWAPS: bool>(&self, text: &[u16], out: &mut [usize]) {
        let text: Vec<u16> = text.iter().map(|&unit| self.numbers[usize::from(unit)]).collect();
        fn put<const N: usize>(places: &[usize], found: [usize; N], out: &mut [usize]) {
            for (&place, distance) in places.iter().zip(found) {
                out[place] = distance;
            }
        }
        for (places, table) in &self.groups {
            match table {
                Table::Eight(rows) => put(places, column::<_, BYTES, SWAPS>(rows, &text), out),
                Table::Sixteen(rows) => put(places, column::<_, { BYTES / 2 }, SWAPS>(rows, &text), out),
                Table::ThirtyTwo(rows) => put(places, column::<_, { BYTES / 4 }, SWAPS>(rows, &text), out),
                Table::SixtyFour(rows) => put(places, column::<_, { BYTES / 8 }, SWAPS>(rows, &text), out),
            }
        }
    }
}

fn units<S: AsRef<str>>(texts: &[S]) -> Vec<Vec<u16>> {
    texts.iter().map(|text| text.as_ref().encode_utf16().collect()).collect()
}

// A table has a row for every character of its strings, so with many kinds of them it costs more than it saves, in time
// and in memory.
const KINDS: usize = 256;

fn many_kinds<S: AsRef<str>>(words: &[S]) -> bool {
    let mut known = alloc::vec![false; 0x10000];
    let mut kinds = 0;
    words.iter().any(|word| {
        if word.as_ref().encode_utf16().nth(LONGEST).is_some() {
            return false;
        }
        word.as_ref().encode_utf16().any(|unit| {
            if !known[usize::from(unit)] {
                known[usize::from(unit)] = true;
                kinds += 1;
            }
            kinds > KINDS
        })
    })
}

fn filled<Q, C, const SWAPS: bool>(queries: &[Q], choices: &[C], threads: usize) -> Vec<usize>
where
    Q: AsRef<str> + Sync,
    C: AsRef<str> + Sync,
{
    let columns = choices.len();
    let cells = queries.len().checked_mul(columns).expect("the table is too large");
    let measure = if SWAPS { osa_distance } else { distance };
    if columns < FEW || queries.len() < FEW_TEXTS || cells < SMALL || many_kinds(choices) {
        return crate::score_table(measure, queries, choices, threads);
    }
    let mut out = alloc::vec![0; cells];
    let texts = units(queries);
    let blocks: Vec<Block> = choices.chunks(BLOCK).map(|some| Block::new(&units(some))).collect();
    let mut lots: Vec<(usize, &mut [usize])> = out
        .chunks_mut(columns)
        .enumerate()
        .flat_map(|(row, places)| places.chunks_mut(BLOCK).map(move |part| (row, part)))
        .collect();
    let lots_of_a_row = blocks.len();
    shared(&mut lots, threads, |from, lots| {
        for (at, (row, places)) in lots.iter_mut().enumerate() {
            let which = (from + at) % lots_of_a_row;
            let block = &blocks[which];
            block.against::<SWAPS>(&texts[*row], places);
            for &column in &block.rest {
                places[column] = measure(queries[*row].as_ref(), choices[which * BLOCK + column].as_ref());
            }
        }
    });
    out
}

// The words that are side by side are those of the longer list: with more queries than choices, the table is worked
// out turned over and then turned back.
fn either<Q, C, const SWAPS: bool>(queries: &[Q], choices: &[C], threads: usize) -> Vec<usize>
where
    Q: AsRef<str> + Sync,
    C: AsRef<str> + Sync,
{
    let (rows, columns) = (queries.len(), choices.len());
    if rows <= columns {
        return filled::<Q, C, SWAPS>(queries, choices, threads);
    }
    let turned = filled::<C, Q, SWAPS>(choices, queries, threads);
    let mut out = alloc::vec![0; turned.len()];
    for (column, places) in turned.chunks(rows).enumerate() {
        for (row, &distance) in places.iter().enumerate() {
            out[row * columns + column] = distance;
        }
    }
    out
}

/// The [`distance`](crate::distance) of every query to every choice, on several threads. Needs the `threads` feature.
///
/// The result has `queries.len() * choices.len()` values, row by row: that of query `r` and choice `c` is at
/// `r * choices.len() + c`. `threads` is the most threads to use, and 0 is one for each core. In a large table many
/// strings are compared at once, which is several times faster than [`score_table`](crate::score_table) with
/// `distance`. That needs the longer list to have no more than 256 different characters, as text in a Latin alphabet or
/// in kana does; with more, such as in kanji, they are compared one at a time.
///
/// # Examples
///
/// ```
/// use ludishtein::distance_table;
///
/// assert_eq!(distance_table(&["comit", "psh"], &["commit", "push"], 0), [1, 5, 6, 1]);
/// ```
///
/// # Panics
///
/// Panics if the table has more values than a `usize` can count.
#[must_use]
pub fn distance_table<Q, C>(queries: &[Q], choices: &[C], threads: usize) -> Vec<usize>
where
    Q: AsRef<str> + Sync,
    C: AsRef<str> + Sync,
{
    either::<Q, C, false>(queries, choices, threads)
}

/// [`distance_table`] with a swap of two adjacent characters as 1 edit, as in
/// [`osa_distance`](crate::osa_distance). Needs the `threads` feature.
///
/// # Examples
///
/// ```
/// use ludishtein::osa_distance_table;
///
/// assert_eq!(osa_distance_table(&["psuh"], &["push", "pull"], 0), [1, 3]);
/// ```
///
/// # Panics
///
/// Panics if the table has more values than a `usize` can count.
#[must_use]
pub fn osa_distance_table<Q, C>(queries: &[Q], choices: &[C], threads: usize) -> Vec<usize>
where
    Q: AsRef<str> + Sync,
    C: AsRef<str> + Sync,
{
    either::<Q, C, true>(queries, choices, threads)
}
