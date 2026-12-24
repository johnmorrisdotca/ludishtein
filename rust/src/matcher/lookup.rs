//! Lookups in a list that was made ready.

use alloc::collections::BinaryHeap;
use alloc::vec::Vec;

use super::letters::{Entries, TOGETHER};
use super::pieces::{number, Pieces};
use super::typed::Typed;
use super::words::{deepest, Words};
use super::Match;
use crate::units::Unit;

/// Room for what a lookup changes as it goes: the number of each start of the text, and a copy of the text.
pub(super) struct Room<U> {
    few: ([u64; SHORT + 1], [U; SHORT]),
    many: (Vec<u64>, Vec<U>),
}

/// Up to this many letters need no memory of their own.
const SHORT: usize = 32;

impl<U: Unit> Room<U> {
    #[inline(always)]
    pub(super) fn new() -> Self {
        Self { few: ([0; SHORT + 1], [U::default(); SHORT]), many: (Vec::new(), Vec::new()) }
    }

    /// Fills it for a text.
    #[inline(always)]
    pub(super) fn of(&mut self, text: &[U]) -> (&mut [u64], &mut [U]) {
        let (sums, copy) = if text.len() <= SHORT {
            (&mut self.few.0[..=text.len()], &mut self.few.1[..text.len()])
        } else {
            self.many.0.resize(text.len() + 1, 0);
            self.many.1.resize(text.len(), U::default());
            (&mut self.many.0[..=text.len()], &mut self.many.1[..text.len()])
        };
        number(text, sums);
        copy.copy_from_slice(text);
        (sums, copy)
    }
}

/// Words of one length that wait until there are four of them, because four are compared in little more time than one.
struct Fours<'a, U> {
    waiting: [(u32, &'a [U]); 4],
    held: usize,
}

impl<'a, U: Unit> Fours<'a, U> {
    #[inline(always)]
    fn new() -> Self {
        Self { waiting: [(0, &[]); 4], held: 0 }
    }

    /// Calls `take` with the place and the distance of each word, once there are four.
    #[inline(always)]
    fn add<const SWAPS: bool>(
        &mut self,
        typed: &Typed<U>,
        one: (u32, &'a [U]),
        limit: usize,
        mut take: impl FnMut(u32, usize),
    ) {
        self.waiting[self.held] = one;
        self.held += 1;
        if self.held == 4 {
            self.held = 0;
            let edits = typed.edits_of_four::<SWAPS>(self.waiting.map(|(_, word)| word), limit);
            for ((place, _), edits) in self.waiting.into_iter().zip(edits) {
                take(place, edits);
            }
        }
    }

    /// The same for those that still wait.
    #[inline(always)]
    fn rest<const SWAPS: bool>(&mut self, typed: &Typed<U>, limit: usize, mut take: impl FnMut(u32, usize)) {
        for (place, word) in &self.waiting[..self.held] {
            take(*place, typed.edits::<SWAPS>(word, limit));
        }
        self.held = 0;
    }
}

/// How many words are gone through before the limit is looked at again.
const STRETCH: usize = 8 * TOGETHER;

/// Lengths up to `longest`, the nearest to `n` first, each with how far it is from `n`.
fn by_length(n: usize, longest: usize) -> impl Iterator<Item = (usize, usize)> {
    let most = n.max(longest.saturating_sub(n));
    (0..=most).flat_map(move |gap| {
        let longer = Some(n + gap).filter(|&length| length <= longest);
        let shorter = n.checked_sub(gap).filter(|&length| gap != 0 && length <= longest);
        longer.into_iter().chain(shorter).map(move |length| (length, gap))
    })
}

impl<U: Unit> Words<U> {
    /// Calls `visit` with stretches of places that have every word of `length` letters within `pieces.most` edits.
    #[inline(always)]
    pub(super) fn each_stretch<'a, const SWAPS: bool>(
        &'a self,
        pieces: &'a Pieces,
        sums: &mut [u64],
        copy: &mut [U],
        length: usize,
        mut visit: impl FnMut(&'a Entries, usize, usize),
    ) {
        self.each_near(pieces, sums, length, SWAPS, &mut visit);
        if SWAPS && pieces.has_large_pieces() {
            self.across_cuts(pieces, copy, sums, length, &mut visit);
        }
    }

    /// The first place in the list of a word within `limit` edits, as many as `pieces` is for.
    #[inline(always)]
    fn first_within<const SWAPS: bool>(
        &self,
        pieces: &Pieces,
        limit: usize,
        typed: &Typed<U>,
        (sums, copy): (&mut [u64], &mut [U]),
        mut is_near: impl FnMut(&[U]) -> bool,
    ) -> Option<u32> {
        let mut first = u32::MAX;
        let n = typed.text.len();
        for length in n.saturating_sub(limit)..=(n + limit).min(self.longest) {
            self.each_stretch::<SWAPS>(pieces, sums, copy, length, |places, from, to| {
                places.each_alike(from, to, typed.letters, limit, first, |place| {
                    let near = self.word_of(place, length).is_some_and(&mut is_near);
                    if near {
                        first = place;
                    }
                    !near
                });
            });
        }
        (first != u32::MAX).then_some(first)
    }

    pub(super) fn closest<const SWAPS: bool>(&self, text: &[U], max: usize) -> Option<Match> {
        let mut room = Room::new();
        let (sums, copy) = room.of(text);
        if let Some(index) = self.place_of(text, sums[text.len()]) {
            return Some(Match { index, distance: 0 });
        }
        if max == 0 || self.len() == 0 {
            return None;
        }
        let typed = Typed::new(text);
        // Nothing is nearer than the edits that were asked for, or it would have been found before, so all that is left
        // to know is which comes first in the list.
        let near = |word: &[U]| typed.is_near::<SWAPS, 1>(word);
        if let Some(place) = self.first_within::<SWAPS>(&self.pieces[0], 1, &typed, (sums, copy), near) {
            return Some(Match { index: place as usize, distance: 1 });
        }
        if max == 1 {
            return None;
        }
        let near = |word: &[U]| typed.is_near::<SWAPS, 2>(word);
        if let Some(place) = self.first_within::<SWAPS>(&self.pieces[1], 2, &typed, (sums, copy), near) {
            return Some(Match { index: place as usize, distance: 2 });
        }
        if max == 2 {
            return None;
        }
        self.beyond_two::<SWAPS>(&typed, (sums, copy), max)
    }

    /// The closest word, when it is known that all are more than two edits away.
    fn beyond_two<const SWAPS: bool>(
        &self,
        typed: &Typed<U>,
        (sums, copy): (&mut [u64], &mut [U]),
        max: usize,
    ) -> Option<Match> {
        let most = max.min(typed.text.len().max(self.longest));
        let deepest = deepest(self.len(), SWAPS);
        let (mut searched, mut met) = (2, 0);
        while searched < most.min(deepest) && (most <= deepest || self.few(met)) {
            let limit = searched + 1;
            let Some(pieces) = self.pieces_for(limit) else {
                break;
            };
            let mut first = u32::MAX;
            met += self.each_sharing::<SWAPS>(pieces, typed, (sums, copy), |place, edits| {
                if edits <= limit {
                    first = first.min(place);
                }
                first
            });
            if first != u32::MAX {
                return Some(Match { index: first as usize, distance: limit });
            }
            searched = limit;
        }
        if searched < most {
            self.nearest::<SWAPS>(typed, most, searched + 1)
        } else {
            None
        }
    }

    /// Calls `take` with every word that may be within `pieces.most` edits, and its distance, or something above that.
    /// A word can come up more than once. `take` gives the place in the list from which on words may be left out.
    /// Returns how many words were compared.
    #[inline(always)]
    fn each_sharing<const SWAPS: bool>(
        &self,
        pieces: &Pieces,
        typed: &Typed<U>,
        (sums, copy): (&mut [u64], &mut [U]),
        mut take: impl FnMut(u32, usize) -> u32,
    ) -> usize {
        let (n, limit) = (typed.text.len(), pieces.most);
        let (mut end, mut met) = (u32::MAX, 0);
        for length in n.saturating_sub(limit)..=(n + limit).min(self.longest) {
            let mut fours = Fours::new();
            self.each_stretch::<SWAPS>(pieces, sums, copy, length, |places, from, to| {
                places.each_alike(from, to, typed.letters, limit, end, |place| {
                    if let Some(word) = self.word_of(place, length) {
                        met += 1;
                        fours.add::<SWAPS>(typed, (place, word), limit, |place, edits| end = take(place, edits));
                    }
                    place < end
                });
            });
            fours.rest::<SWAPS>(typed, limit, |place, edits| end = take(place, edits));
        }
        met
    }

    /// Whether so few words shared a piece that it is better to look for one edit more than to go through the list,
    /// when that is what it may come to in the end.
    fn few(&self, met: usize) -> bool {
        met <= self.len() / 8
    }

    /// The closest word, by going through them all, when it is known that none is within less than `least` edits.
    fn nearest<const SWAPS: bool>(&self, typed: &Typed<U>, most: usize, least: usize) -> Option<Match> {
        // A word as far off as the best so far only wins by coming earlier in the list.
        let mut best = (most, u32::MAX);
        self.go_through::<SWAPS>(typed, most, |place, edits| {
            best = best.min((edits, place));
            // When nothing can be closer than the best so far, only what comes before it in the list counts.
            (best.0, if best.0 <= least { best.1 } else { u32::MAX })
        });
        (best.1 != u32::MAX).then_some(Match { index: best.1 as usize, distance: best.0 })
    }

    pub(super) fn search<const SWAPS: bool>(&self, text: &[U], count: usize, max: usize) -> Vec<Match> {
        let mut room = Room::new();
        let (sums, copy) = room.of(text);
        let typed = Typed::new(text);
        let most = max.min(text.len().max(self.longest));
        // Distance, then place in the list.
        let mut found: Vec<(usize, u32)> = Vec::new();
        let mut deepest = deepest(self.len(), SWAPS);
        // Several words are seldom all within 3 edits, and with swaps that index is too slow to be tried in vain.
        if SWAPS && most > deepest {
            deepest = 2;
        }
        // When every word is wanted, there is no need to begin with the closest.
        let from = if count >= self.len() && most <= deepest { most.max(1) } else { 1 };
        let (mut searched, mut met) = (0, 0);
        for limit in from..=most.clamp(1, deepest) {
            if found.len() >= count || most > deepest && !self.few(met) {
                break;
            }
            let Some(pieces) = self.pieces_for(limit) else {
                break;
            };
            found.clear();
            met += self.each_sharing::<SWAPS>(pieces, &typed, (sums, copy), |place, edits| {
                if edits <= limit.min(most) {
                    found.push((edits, place));
                }
                u32::MAX
            });
            // A word that shares several pieces came up as many times.
            found.sort_unstable();
            found.dedup();
            searched = limit;
        }
        if found.len() < count && most > searched {
            found = self.nearest_few::<SWAPS>(&typed, count, most);
            found.sort_unstable();
        }
        found.truncate(count);
        found.into_iter().map(|(distance, place)| Match { index: place as usize, distance }).collect()
    }

    /// The `count` closest words, each with its distance, by going through them all.
    fn nearest_few<const SWAPS: bool>(&self, typed: &Typed<U>, count: usize, most: usize) -> Vec<(usize, u32)> {
        // A heap with the worst of the words held on top, which sets the limit once enough are held.
        let mut held = BinaryHeap::new();
        self.go_through::<SWAPS>(typed, most, |place, edits| {
            let one = (edits, place);
            if held.len() < count {
                if edits <= most {
                    held.push(one);
                }
            } else if let Some(mut worst) = held.peek_mut().filter(|worst| one < **worst) {
                *worst = one;
            }
            (held.peek().filter(|_| held.len() == count).map_or(most, |worst| worst.0), u32::MAX)
        });
        held.into_vec()
    }

    /// Calls `take` with every word that may be within `limit` edits, and its distance, or something above `limit`.
    /// `take` gives the limit from then on, and the place in the list from which on words may be left out.
    #[inline(always)]
    fn go_through<const SWAPS: bool>(
        &self,
        typed: &Typed<U>,
        mut limit: usize,
        mut take: impl FnMut(u32, usize) -> (usize, u32),
    ) {
        let mut end = u32::MAX;
        for (length, gap) in by_length(typed.text.len(), self.longest) {
            if gap > limit {
                break;
            }
            let mut fours = Fours::new();
            let (from, to) = self.of_length(length);
            for from in (from..to).step_by(STRETCH) {
                self.by_length.each_alike(from, to.min(from + STRETCH), typed.letters, limit, end, |place| {
                    let one = (place, self.word(place as usize));
                    fours.add::<SWAPS>(typed, one, limit, |place, edits| (limit, end) = take(place, edits));
                    true
                });
            }
            fours.rest::<SWAPS>(typed, limit, |place, edits| (limit, end) = take(place, edits));
        }
    }
}
