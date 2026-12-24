//! A list of strings made ready for one score.

use alloc::vec;
use alloc::vec::Vec;
use core::ops::Range;

use super::best::Best;
use super::bounds::{Levels, Sizes};
use super::lanes::{Alphabet, Table, Working, MOST_LANES};
use super::look::Look;
use super::Scorer;
use crate::places::Places;
use crate::ratios::{Phrase, Side, Sorted, Word};
use crate::small::Small;
use crate::units::{is_ascii, pack_few, with_ascii, with_wide, Text, Unit, FOREIGN};

/// Entries next to each other in `Held` whose texts are as long, and whose words in order are too.
pub(super) struct Group {
    pub(super) first: usize,
    pub(super) size: usize,
    pub(super) length: usize,
    /// Without the words that come twice, for the scores that take each once.
    pub(super) words: usize,
    /// Whether they are in the tables. The others are compared one by one.
    pub(super) laned: bool,
}

impl Group {
    pub(super) fn entries(&self) -> Range<usize> {
        self.first..self.first + self.size
    }
}

/// A list of strings made ready for one score.
pub(super) enum Choices {
    /// `spare` is a letter that no string of the list has. It stands for any typed letter that is not ASCII.
    Ascii {
        held: Held<u8>,
        spare: u8,
    },
    Wide(Held<u16>),
}

impl Choices {
    pub(super) fn of<S: AsRef<str>>(words: &[S], kind: Scorer) -> Self {
        assert!(words.len() < u32::MAX as usize, "the list is too long");
        let mut used = [false; 128];
        let ascii = words.iter().all(|word| {
            let bytes = word.as_ref().as_bytes();
            is_ascii(bytes) && {
                bytes.iter().for_each(|&letter| used[letter as usize & 127] = true);
                true
            }
        });
        // A letter that is not ASCII can be white space, so the spare one needs the bit that white space has in
        // `Levels`.
        let spare = [0, b'@'].into_iter().find(|&letter| !used[letter as usize]);
        match spare {
            Some(spare) if ascii => Self::Ascii { held: Held::of(words, kind), spare },
            _ => Self::Wide(Held::of(words, kind)),
        }
    }

    pub(super) fn kind(&self) -> Scorer {
        match self {
            Self::Ascii { held, .. } => held.kind,
            Self::Wide(held) => held.kind,
        }
    }

    pub(super) fn len(&self) -> usize {
        match self {
            Self::Ascii { held, .. } => held.order.len(),
            Self::Wide(held) => held.order.len(),
        }
    }

    pub(super) fn search(&self, query: &str, best: &mut Best) {
        match self {
            Self::Wide(held) => with_wide(query, |text| held.search(text, None, best)),
            Self::Ascii { held, .. } if is_ascii(query.as_bytes()) => held.search(query.as_bytes(), None, best),
            &Self::Ascii { ref held, spare } => {
                let known = |letter: u8| if letter == FOREIGN { spare } else { letter };
                let text: Vec<u8> = with_ascii(query, |text| text.iter().map(|&letter| known(letter)).collect());
                // Which words are the same, and where they end, is only plain from the letters as they were.
                let words = with_wide(query, Sorted::of);
                let mut letters = Small::new();
                for &letter in words.letters.iter() {
                    letters.push(if letter < 128 { letter as u8 } else { spare });
                }
                held.search(
                    &text,
                    Some(Sorted { letters, words: words.words, marks: words.marks, repeats: words.repeats }),
                    best,
                );
            }
        }
    }
}

/// The list itself, with the entries of one length next to each other. `at` is always a place in that order.
pub(super) struct Held<U> {
    pub(super) kind: Scorer,
    /// For each entry, its index in the list.
    pub(super) order: Vec<u32>,
    pub(super) groups: Vec<Group>,
    /// The letters of all texts, and where each starts.
    letters: Vec<U>,
    starts: Vec<usize>,
    /// The words of all texts in order, for a score that goes by those.
    sorted: Vec<U>,
    sorted_starts: Vec<usize>,
    words: Vec<Word>,
    word_starts: Vec<usize>,
    marks: Vec<u64>,
    pub(super) levels: Vec<Levels>,
    /// The entries that have a word with the number h: `holders[heads[h]..heads[h + 1]]`. Two words that get one number
    /// only cost time.
    heads: Vec<u32>,
    holders: Vec<u32>,
    shift: u32,
    pub(super) alphabet: Alphabet,
    pub(super) texts: Table,
    pub(super) sorts: Table,
}

fn mix<U: Unit>(word: &[U]) -> u64 {
    let mut mixed = word.len() as u64;
    for some in word.chunks(U::LANES) {
        mixed = (mixed ^ pack_few(some)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
        mixed ^= mixed >> 32;
    }
    mixed
}

impl<U: Unit> Held<U> {
    fn of<S: AsRef<str>>(list: &[S], kind: Scorer) -> Self {
        struct Entry {
            laned: bool,
            length: usize,
            words: usize,
            index: u32,
        }
        let in_words = kind.by_words();
        let mut room = Vec::new();
        let sorted_of = |text: &[U]| if in_words { Sorted::of(text) } else { Sorted::of(&[]) };
        let mut entries: Vec<Entry> = Vec::with_capacity(list.len());
        for (index, word) in list.iter().enumerate() {
            let text = U::units_of(word.as_ref(), &mut room);
            let sorted = sorted_of(text);
            let words = if in_words { sorted.phrase().distinct() } else { text.len() };
            let twice = sorted.repeats && kind != Scorer::TokenSortRatio && kind != Scorer::PartialTokenSortRatio;
            let words = if twice { words } else { words.max(sorted.letters.len()) };
            let laned = (1..=64).contains(&text.len()) && words > 0 && !twice;
            entries.push(Entry { laned, length: text.len(), words, index: index as u32 });
        }
        entries.sort_by_key(|entry| (entry.laned, entry.length, entry.words));

        let mut held = Self {
            kind,
            order: entries.iter().map(|entry| entry.index).collect(),
            groups: Vec::new(),
            letters: Vec::new(),
            starts: vec![0],
            sorted: Vec::new(),
            sorted_starts: vec![0],
            words: Vec::new(),
            word_starts: vec![0],
            marks: Vec::new(),
            levels: Vec::with_capacity(list.len()),
            heads: Vec::new(),
            holders: Vec::new(),
            shift: 0,
            alphabet: Alphabet::new(),
            texts: Table::default(),
            sorts: Table::default(),
        };
        for (at, entry) in entries.iter().enumerate() {
            let text = U::units_of(list[entry.index as usize].as_ref(), &mut room);
            held.levels.push(Levels::of(text));
            held.letters.extend_from_slice(text);
            held.starts.push(held.letters.len());
            if in_words {
                let sorted = sorted_of(text);
                held.sorted.extend_from_slice(&sorted.letters);
                held.words.extend_from_slice(&sorted.words);
                held.marks.push(sorted.marks);
                held.sorted_starts.push(held.sorted.len());
                held.word_starts.push(held.words.len());
            }
            match held.groups.last_mut() {
                Some(group)
                    if (group.laned, group.length, group.words) == (entry.laned, entry.length, entry.words)
                        && (group.size < MOST_LANES || !group.laned) =>
                {
                    group.size += 1;
                }
                _ => {
                    let (length, words, laned) = (entry.length, entry.words, entry.laned);
                    held.groups.push(Group { first: at, size: 1, length, words, laned });
                }
            }
        }
        held.fill_tables();
        if kind.shares() {
            held.hold_words();
        }
        held
    }

    fn fill_tables(&mut self) {
        let mut alphabet = Alphabet::new();
        for group in self.groups.iter().filter(|group| group.laned) {
            let Range { start, end } = group.entries();
            alphabet.add(&self.letters[self.starts[start]..self.starts[end]]);
            if self.kind.by_words() {
                alphabet.add(&self.sorted[self.sorted_starts[start]..self.sorted_starts[end]]);
            }
        }
        let (mut texts, mut sorts) = (Table::default(), Table::default());
        let mut working = Working::default();
        for group in &self.groups {
            if group.laned && self.kind.by_text() {
                texts.add(&alphabet, group.length, group.size, &mut working, |lane| self.text(group.first + lane));
            } else {
                texts.skip();
            }
            if group.laned && self.kind.by_words() {
                sorts.add(&alphabet, group.words, group.size, &mut working, |lane| self.sort(group.first + lane));
            } else {
                sorts.skip();
            }
        }
        (self.alphabet, self.texts, self.sorts) = (alphabet, texts, sorts);
    }

    #[inline(always)]
    pub(super) fn text(&self, at: usize) -> &[U] {
        &self.letters[self.starts[at]..self.starts[at + 1]]
    }

    #[inline(always)]
    fn sort(&self, at: usize) -> &[U] {
        &self.sorted[self.sorted_starts[at]..self.sorted_starts[at + 1]]
    }

    #[inline(always)]
    pub(super) fn phrase(&self, at: usize) -> Phrase<'_, U> {
        let words = &self.words[self.word_starts[at]..self.word_starts[at + 1]];
        let repeats = words.iter().any(|word| word.again);
        Phrase { text: Text::of(self.sort(at)), words, marks: self.marks[at], repeats }
    }

    #[inline(always)]
    pub(super) fn side(&self, at: usize) -> Side<'_, U> {
        Side::ready(Text::of(self.text(at)), self.kind.by_words().then(|| self.phrase(at)))
    }

    pub(super) fn sizes(&self, at: usize, typed: Sizes) -> Sizes {
        let length = self.starts[at + 1] - self.starts[at];
        Sizes { length, length_words: if self.kind.by_words() { self.phrase(at).distinct() } else { length }, ..typed }
    }

    #[inline(always)]
    fn slot(&self, word: &[U]) -> usize {
        (mix(word) >> self.shift) as usize
    }

    /// The entries that have a word, and any that have another with the same number.
    pub(super) fn with_word(&self, word: &[U]) -> &[u32] {
        let slot = self.slot(word);
        &self.holders[self.heads[slot] as usize..self.heads[slot + 1] as usize]
    }

    fn hold_words(&mut self) {
        assert!(self.words.len() < u32::MAX as usize, "the list has too many words");
        let slots = (self.words.len() + 1).next_power_of_two().max(2);
        self.shift = 64 - slots.trailing_zeros();
        let each = |visit: &mut dyn FnMut(usize, usize)| {
            for at in 0..self.order.len() {
                let words = &self.words[self.word_starts[at]..self.word_starts[at + 1]];
                for word in words.iter().filter(|word| !word.again) {
                    visit(at, self.slot(word.of(self.sort(at))));
                }
            }
        };
        let mut heads = vec![0u32; slots + 1];
        each(&mut |_, slot| heads[slot + 1] += 1);
        for slot in 1..=slots {
            heads[slot] += heads[slot - 1];
        }
        let mut holders = vec![0; heads[slots] as usize];
        let mut next = heads.clone();
        each(&mut |at, slot| {
            holders[next[slot] as usize] = at as u32;
            next[slot] += 1;
        });
        (self.heads, self.holders) = (heads, holders);
    }

    fn search(&self, text: &[U], sorted: Option<Sorted<U>>, best: &mut Best) {
        let ready = |text: &[U]| (1..=64).contains(&text.len()).then(|| U::Places::of(text));
        let places = ready(text);
        let sorted = match sorted {
            Some(sorted) => sorted,
            None if self.kind.by_words() => Sorted::of(text),
            None => Sorted::of(&[]),
        };
        let sorted_places = ready(&sorted.letters);
        let mut phrase = sorted.phrase();
        phrase.text.places = sorted_places.as_ref();
        let typed =
            Side::ready(Text { letters: text, places: places.as_ref() }, self.kind.by_words().then_some(phrase));
        Look { held: self, typed: &typed, highest: self.kind.highest(), best }.all();
    }
}
