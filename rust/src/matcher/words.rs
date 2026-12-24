//! A list of words made ready to search.

use alloc::vec;
use alloc::vec::Vec;

#[cfg(feature = "std")]
use super::later::Later;
use super::letters::{letters_of, Entries};
use super::pieces::{alike_at, cuts_for, number, power, slot, Pieces, BASE, SAMPLE};
use crate::units::Unit;

/// The most edits that there is an index for. The pieces get smaller each time, and more words share them.
const DEEPEST: usize = 5;
/// With swaps there is so much more to look up that an index for 3 edits only pays for a list of this many words, and
/// one for more edits never.
const MANY: usize = 16_000;

/// With fewer words of one length than this, going through them is as quick as looking up pieces.
const FEW: usize = 24;

/// A list made ready to search.
pub(super) struct Words<U> {
    /// The letters of every word, one word after another in list order.
    units: Vec<U>,
    /// Where each word starts in `units`, and where the last one ends.
    offsets: Vec<usize>,
    /// The words from the shortest to the longest, those of one length in list order.
    pub(super) by_length: Entries,
    /// The words of length `l` are at `by_length` from `starts[l]` up to `starts[l + 1]`.
    starts: Vec<u32>,
    pub(super) longest: usize,
    /// The first place of each word, plus one, at the slot that its number gives or the next free one.
    exact: Vec<u32>,
    /// Those of a `Matcher` are for one edit, for two, and so on.
    pub(super) pieces: Vec<Pieces>,
    /// Those for 3 edits and more, when they are not in `pieces`.
    #[cfg(feature = "std")]
    later: [Later; DEEPEST - 2],
}

/// The most edits that a lookup in a list of `total` words can have an index for.
pub(super) fn deepest(total: usize, swaps: bool) -> usize {
    let deepest = match swaps {
        false => DEEPEST,
        true if total >= MANY => 3,
        true => 2,
    };
    // An index has a 32-bit place for each piece, and one more piece than edits. That for 2 edits is always made.
    deepest.min((u32::MAX as usize / total.max(1)).saturating_sub(2)).max(2)
}

impl<U: Unit> Words<U> {
    /// `units` has the letters of every word and `offsets` where each starts. There is an index for each `(most,
    /// parts)`, and a table of exact words when `whole` is true.
    pub(super) fn new(units: Vec<U>, offsets: Vec<usize>, kinds: &[(usize, usize)], whole: bool) -> Self {
        let total = offsets.len() - 1;
        assert!(total < u32::MAX as usize, "the list is too long");
        let lengths = || offsets.windows(2).map(|ends| ends[1] - ends[0]);
        let longest = lengths().max().unwrap_or(0);
        let mut starts = vec![0; longest + 2];
        lengths().for_each(|length| starts[length + 1] += 1);
        for length in 0..=longest {
            starts[length + 1] += starts[length];
        }

        let mut by_length = Entries::new(total);
        let mut letters = Vec::with_capacity(total);
        let mut next = starts.clone();
        for (place, length) in lengths().enumerate() {
            letters.push(letters_of(&units[offsets[place]..offsets[place] + length]));
            let at = next[length] as usize;
            by_length.at[at] = place as u32;
            by_length.letters[at] = letters[place];
            next[length] += 1;
        }
        let mut words = Self {
            units,
            offsets,
            by_length,
            starts,
            longest,
            exact: Vec::new(),
            pieces: Vec::new(),
            #[cfg(feature = "std")]
            later: Default::default(),
        };
        let mut exact = vec![0; if whole { (total * 2 + 2).next_power_of_two() } else { 0 }];
        words.pieces = words.index(kinds, &letters, &mut exact);
        words.exact = exact;
        words
    }

    /// An index for each `(most, parts)`. `letters` has what `letters_of` gives for each word in list order. `exact` is
    /// filled as well, unless it is empty.
    fn index(&self, kinds: &[(usize, usize)], letters: &[u32], exact: &mut [u32]) -> Vec<Pieces> {
        let total = self.len();
        let whole = !exact.is_empty();
        let mut pieces = self.empty(kinds);
        let mut sums = vec![0; self.longest + 1];
        let mut numbers: Vec<Vec<u32>> =
            pieces.iter().map(|pieces| Vec::with_capacity(pieces.entries.at.len())).collect();
        for place in 0..total {
            let word = self.word(place);
            let length = word.len();
            if !whole && pieces.iter().all(|pieces| pieces.cuts_of(length).is_empty()) {
                continue;
            }
            number(word, &mut sums);
            if whole {
                let at = self.exact_slot(exact, word, sums[length]);
                if exact[at] == 0 {
                    exact[at] = place as u32 + 1;
                }
            }
            for (pieces, numbers) in pieces.iter_mut().zip(&mut numbers) {
                let Some(&[from, to]) = pieces.ends.get(length..length + 2) else {
                    continue;
                };
                let cuts = &pieces.cuts[from..to];
                for (piece, ends) in cuts.windows(2).enumerate() {
                    let number = sums[ends[1]].wrapping_sub(sums[ends[0]].wrapping_mul(power(ends[1] - ends[0])));
                    let number = slot(number, length, piece, pieces.shift);
                    numbers.push(number as u32);
                    pieces.heads[number] += 1;
                }
            }
        }
        for (pieces, numbers) in pieces.iter_mut().zip(&numbers) {
            let mut sum = 0;
            for head in &mut pieces.heads {
                sum += *head;
                *head = sum;
            }
            // From the last word back, so that the words of each piece end up in list order and heads[h] at the first.
            let mut numbers = numbers.iter().rev();
            for place in (0..total).rev() {
                let parts = pieces.cuts_of(self.word(place).len()).len().saturating_sub(1);
                for &number in numbers.by_ref().take(parts) {
                    let head = &mut pieces.heads[number as usize];
                    *head -= 1;
                    pieces.entries.at[*head as usize] = place as u32;
                    pieces.entries.letters[*head as usize] = letters[place];
                }
            }
        }
        pieces
    }

    /// The index of a `Matcher` for so many edits, up to `deepest`, or nothing as long as it is not worth making.
    pub(super) fn pieces_for(&self, edits: usize) -> Option<&Pieces> {
        let made = self.pieces.get(edits - 1);
        #[cfg(feature = "std")]
        let made = made.or_else(|| {
            self.later[edits - 3].get(|| {
                let mut letters = vec![0; self.len()];
                for (&place, &of_word) in self.by_length.at.iter().zip(&self.by_length.letters).take(self.len()) {
                    letters[place as usize] = of_word;
                }
                self.index(&[(edits, edits + 1)], &letters, &mut [])
            })
        });
        made
    }

    /// An index of each kind with its cuts made and nothing in it.
    fn empty(&self, kinds: &[(usize, usize)]) -> Vec<Pieces> {
        let mut cuts = vec![(Vec::new(), vec![0], 0usize); kinds.len()];
        for length in 0..=self.longest {
            let (from, to) = self.of_length(length);
            let size = to - from;
            // Far apart, and at no regular distance, because lists are often regular themselves.
            let far = |i: usize| ((u128::from((i as u64).wrapping_mul(BASE)) * size as u128) >> 64) as usize;
            let alike = (length > 0 && size >= FEW).then(|| {
                let some: Vec<&[U]> =
                    (1..=SAMPLE).map(|i| self.word(self.by_length.at[from + far(i)] as usize)).collect();
                alike_at(&some, length)
            });
            for (&(_, parts), (cuts, ends, entries)) in kinds.iter().zip(&mut cuts) {
                if let Some(alike) = &alike {
                    let found = cuts_for(alike, parts.min(length));
                    *entries = entries.saturating_add(found.len().saturating_sub(1).saturating_mul(size));
                    if !found.is_empty() {
                        // The lengths since the last one with cuts have none.
                        ends.resize(length + 1, cuts.len());
                        cuts.extend(found);
                        ends.push(cuts.len());
                    }
                }
            }
        }
        let made = kinds.iter().zip(cuts).map(|(&(most, parts), (cuts, ends, entries))| {
            assert!(entries < u32::MAX as usize, "the list is too long");
            let bits = (usize::BITS - entries.leading_zeros()).max(1);
            Pieces {
                most,
                parts,
                heads: vec![0; (1 << bits) + 1],
                entries: Entries::new(entries),
                shift: 64 - bits,
                cuts,
                ends,
            }
        });
        made.collect()
    }

    pub(super) fn len(&self) -> usize {
        self.offsets.len() - 1
    }

    /// Where the words of one length are in `by_length`, nowhere when the list has none as long.
    #[inline]
    pub(super) fn of_length(&self, length: usize) -> (usize, usize) {
        if length > self.longest {
            return (0, 0);
        }
        (self.starts[length] as usize, self.starts[length + 1] as usize)
    }

    #[inline(always)]
    pub(super) fn word(&self, place: usize) -> &[U] {
        &self.units[self.offsets[place]..self.offsets[place + 1]]
    }

    /// The word at a place, if it has `length` letters.
    #[inline(always)]
    pub(super) fn word_of(&self, place: u32, length: usize) -> Option<&[U]> {
        Some(self.word(place as usize)).filter(|word| word.len() == length)
    }

    #[inline(always)]
    fn exact_slot(&self, exact: &[u32], word: &[U], number: u64) -> usize {
        let mask = exact.len() - 1;
        let mut at = slot(number, 0, 0, 32) & mask;
        while exact[at] != 0 && self.word(exact[at] as usize - 1) != word {
            at = (at + 1) & mask;
        }
        at
    }

    /// The first place in the list of a word, which has this number.
    #[inline(always)]
    pub(super) fn place_of(&self, word: &[U], number: u64) -> Option<usize> {
        (self.exact[self.exact_slot(&self.exact, word, number)] as usize).checked_sub(1)
    }

    /// Calls `visit` with stretches of `Entries` that between them have every word of `length` letters within `most`
    /// edits of a text with these `sums`. A word can come up more than once, and now and then one of another length
    /// does.
    #[inline(always)]
    pub(super) fn each_near<'a>(
        &'a self,
        pieces: &'a Pieces,
        sums: &[u64],
        length: usize,
        swaps: bool,
        visit: &mut impl FnMut(&'a Entries, usize, usize),
    ) {
        // When neither has more letters than there are edits, every word is near enough.
        if pieces.cuts_of(length).is_empty() || length.max(sums.len() - 1) <= pieces.most {
            let (from, to) = self.of_length(length);
            return visit(&self.by_length, from, to);
        }
        pieces.each_shared(sums, length, swaps, visit);
    }

    /// As `each_near`, for the words it misses when a swap counts as one edit and the word is cut into only one piece
    /// more than there are edits. A swap across the cut between two pieces breaks both of them. Undone in the text, it
    /// leaves one edit fewer to find, which the index before `pieces` can do. `text` and `sums` end up as they were.
    pub(super) fn across_cuts<'a>(
        &'a self,
        pieces: &Pieces,
        text: &mut [U],
        sums: &mut [u64],
        length: usize,
        visit: &mut impl FnMut(&'a Entries, usize, usize),
    ) {
        let n = text.len();
        let longer = n as isize - length as isize;
        let (parts, others) = (pieces.parts, pieces.most as isize - 1);
        if pieces.cuts_of(length).is_empty() || length < parts || n.max(length) <= pieces.most || longer.abs() > others
        {
            return;
        }
        let fewer = &self.pieces[pieces.most.max(2) - 2];
        // What the other edits add before the swap moves it, and with what they add after it that comes to `longer`.
        let spare = (others - longer.abs()) / 2;
        for piece in 1..parts {
            let cut = pieces.cuts_of(length)[piece] as isize;
            let (low, high) = (cut + longer.min(0) - spare, cut + longer.max(0) + spare);
            for place in low.max(1) as usize..(high + 1).min(n as isize) as usize {
                if text[place - 1] == text[place] {
                    continue;
                }
                text.swap(place - 1, place);
                number(&text[place - 1..], &mut sums[place - 1..]);
                self.each_near(fewer, sums, length, true, visit);
                if pieces.most > 1 {
                    self.across_cuts(fewer, text, sums, length, visit);
                }
                text.swap(place - 1, place);
                number(&text[place - 1..], &mut sums[place - 1..]);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use alloc::format;
    use alloc::string::String;

    // Tables by length that went up to the longest word would take 24 bytes for each of its letters.
    #[test]
    fn one_long_word_does_not_make_the_index_long() {
        let mut units: Vec<u8> = (0..30 * 6).map(|i: usize| b'a' + (i * i % 23) as u8).collect();
        let mut offsets: Vec<usize> = (0..=30).map(|i| i * 6).collect();
        units.resize(units.len() + 10_000, b'z');
        offsets.push(units.len());
        let words = Words::new(units, offsets, &[(1, 2), (2, 3)], true);
        assert!(words.pieces.iter().all(|pieces| pieces.ends.len() == 8));
    }

    #[test]
    fn how_deep_an_index_goes() {
        assert_eq!([0, 1, 1 << 20].map(|total| deepest(total, false)), [5, 5, 5]);
        assert_eq!([0, MANY - 1, MANY, 1 << 20].map(|total| deepest(total, true)), [2, 2, 3, 3]);
        // As many pieces as 32 bits can count, or fewer.
        #[cfg(target_pointer_width = "64")]
        for (total, most) in [(613_566_756, 5), (613_566_757, 4), (1 << 30, 2), (1 << 31, 2), (1 << 40, 2)] {
            assert_eq!(deepest(total, false), most, "{total}");
        }
    }

    // The answers would be the same without an index, so this counts how many words are looked at.
    #[test]
    fn the_index_is_used() {
        let digits = |i: usize| (i * 7919) % 1_000_000;
        let shuffled =
            |i: usize| (0..7).map(|at| (b'a' + (slot(i as u64, at, 0, 32) % 26) as u8) as char).collect::<String>();
        let lists: [&dyn Fn(usize) -> String; 4] = [
            &shuffled,
            &|i| format!("INV-2026-{:06}", digits(i)),
            &|i| format!("{:06}-invoice-2026", digits(i)),
            &|i| format!("scan-{:06}.png", digits(i)),
        ];
        for entry in lists {
            let texts: Vec<Vec<u8>> = (0..5000).map(|i| entry(i).into_bytes()).collect();
            let mut offsets = vec![0];
            offsets.extend(texts.iter().scan(0, |sum, text| {
                *sum += text.len();
                Some(*sum)
            }));
            let words = Words::new(texts.concat(), offsets, &[(1, 2), (2, 3), (3, 4)], false);
            for (most, share) in [(1, 0.01), (2, 0.1), (3, 0.5)] {
                let mut looked = 0;
                for text in texts.iter().step_by(50) {
                    let (mut sums, mut copy) = (vec![0; text.len() + 1], text.clone());
                    number(text, &mut sums);
                    for length in text.len() - most..=(text.len() + most).min(words.longest) {
                        let mut visit = |places: &Entries, from, to| {
                            places.each_alike(from, to, letters_of(text), most, u32::MAX, |_| {
                                looked += 1;
                                true
                            });
                        };
                        let pieces = &words.pieces[most - 1];
                        // With swaps, the index for 3 edits is only for longer lists than these.
                        let swaps = most < 3;
                        words.each_near(pieces, &sums, length, swaps, &mut visit);
                        if swaps {
                            words.across_cuts(pieces, &mut copy, &mut sums, length, &mut visit);
                        }
                    }
                }
                let looked = f64::from(looked) / 100.0;
                assert!(looked >= 1.0 && looked < texts.len() as f64 * share, "{looked} words for {:?}", entry(0));
            }
        }
    }
}
