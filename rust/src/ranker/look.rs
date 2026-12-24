//! One lookup: which entries can be among the best, and their scores.

use alloc::collections::BinaryHeap;
use alloc::vec;
use alloc::vec::Vec;
use core::cmp::Ordering;

use super::best::Best;
use super::bounds::{bound, sharing_bound, Bounds, Levels, Sizes, NEVER, SLACK};
use super::choices::{Group, Held};
use super::lanes::{each_at_least, Working, MOST_LANES};
use super::Scorer;
use crate::measures::{common_of, prefix_of, range_of, winkler, PREFIX_WEIGHT};
use crate::ratios::Side;
use crate::units::{Text, Unit};

/// An entry that is still to be scored, and the highest score it can have.
struct Possible {
    most: f64,
    at: u32,
}

impl Ord for Possible {
    fn cmp(&self, other: &Self) -> Ordering {
        self.most.total_cmp(&other.most).then(other.at.cmp(&self.at))
    }
}

impl PartialOrd for Possible {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl PartialEq for Possible {
    fn eq(&self, other: &Self) -> bool {
        self.cmp(other).is_eq()
    }
}

impl Eq for Possible {}

/// One lookup.
pub(super) struct Look<'a, U: Unit> {
    pub(super) held: &'a Held<U>,
    pub(super) typed: &'a Side<'a, U>,
    pub(super) highest: f64,
    pub(super) best: &'a mut Best,
}

impl<U: Unit> Look<'_, U> {
    #[inline(always)]
    fn score(&mut self, at: usize) {
        let index = self.held.order[at] as usize;
        if !self.best.may_take(index, self.highest) {
            return;
        }
        // A score that is just as high can still win by its index, so this is under it by more than any rounding.
        let above = f64::max(0.0, self.best.needed - 1e-6);
        let score = self.held.kind.score(self.typed, &self.held.side(at), above);
        self.best.take(index, score);
    }

    pub(super) fn all(&mut self) {
        let held = self.held;
        let kind = held.kind;
        let typed = self.typed.text.letters;
        let mut sizes = Sizes { typed: typed.len(), typed_words: typed.len(), length: 0, length_words: 0 };
        let mut one_by_one = typed.is_empty();
        let mut shared = Vec::new();
        if kind.by_words() {
            let phrase = self.typed.words();
            sizes.typed_words = if kind.shares() { phrase.distinct() } else { phrase.text.len() };
            one_by_one |= phrase.words.is_empty() || kind.shares() && phrase.repeats;
        }

        // What is not in the tables, and what shares a word with the query.
        let mut possible = Vec::new();
        let levels = Levels::of(typed);
        if kind.shares() {
            shared = vec![0u32; held.order.len()];
            self.sharing(&levels, sizes, &mut shared, &mut possible);
        }
        for group in held.groups.iter().filter(|group| !group.laned || one_by_one) {
            for at in group.entries().filter(|&at| shared.get(at).map_or(true, |&both| both == 0)) {
                let most = bound(kind, levels.common(&held.levels[at]), held.sizes(at, sizes));
                if most + SLACK >= self.best.needed {
                    possible.push(Possible { most, at: at as u32 });
                }
            }
        }
        self.best_first(possible, |look, at| {
            shared.get(at).is_some_and(|&both| both > 0) || look.common_is_enough(at, sizes)
        });
        if one_by_one {
            return;
        }

        let bounds_of =
            |group: &Group| Bounds { kind, sizes: Sizes { length: group.length, length_words: group.words, ..sizes } };
        let laned = held.groups.iter().enumerate().filter(|(_, group)| group.laned);
        let mut groups: Vec<(f64, usize)> = laned.map(|(number, group)| (bounds_of(group).most(), number)).collect();
        groups.sort_unstable_by(|(one, first), (other, second)| other.total_cmp(one).then(first.cmp(second)));
        let mut lanes = Lanes {
            typed: held.alphabet.numbers(typed),
            sorted: if kind.by_words() { held.alphabet.numbers(self.typed.words().text.letters) } else { Vec::new() },
            texts: [0; MOST_LANES],
            sorts: [0; MOST_LANES],
            working: Working::default(),
        };
        for (most, number) in groups {
            if most + SLACK < self.best.needed {
                break;
            }
            self.group(number, bounds_of(&held.groups[number]), &shared, &mut lanes);
        }
    }

    /// Finds the entries that share a word with the query, and gives each its place in `possible`.
    fn sharing(&self, levels: &Levels, sizes: Sizes, shared: &mut [u32], possible: &mut Vec<Possible>) {
        let held = self.held;
        let phrase = self.typed.words();
        for word in phrase.words.iter().filter(|word| !word.again) {
            for &at in held.with_word(word.of(phrase.text.letters)) {
                let both = &mut shared[at as usize];
                if *both == 0 {
                    possible.push(Possible { most: 0.0, at });
                }
                *both += word.len() as u32 + 1;
            }
        }
        for one in possible {
            let at = one.at as usize;
            let common = levels.common(&held.levels[at]);
            one.most = sharing_bound(held.kind, shared[at] as usize - 1, common, held.sizes(at, sizes));
        }
    }

    /// Scores entries, highest possible score first. Most are never looked at, so they are taken off a heap one by one
    /// and not all sorted.
    #[inline(always)]
    fn best_first(&mut self, possible: Vec<Possible>, worth: impl Fn(&Self, usize) -> bool) {
        let mut possible = BinaryHeap::from(possible);
        while let Some(one) = possible.pop() {
            if one.most + SLACK < self.best.needed {
                break;
            }
            if worth(self, one.at as usize) {
                self.score(one.at as usize);
            }
        }
    }

    fn group(&mut self, number: usize, bounds: Bounds, shared: &[u32], lanes: &mut Lanes) {
        let held = self.held;
        let group = &held.groups[number];
        let sizes = bounds.sizes;
        let (by_text, by_words) = (|common| bounds.by_text(common), |common| bounds.by_words(common));
        let (most_text, most_words) = (sizes.typed.min(sizes.length), sizes.typed_words.min(sizes.length_words));
        let (texts, sorts) = (&mut lanes.texts[..group.size], &mut lanes.sorts[..group.size]);
        // What cannot be enough on its own is not counted.
        let counts_text = by_text(most_text) + SLACK >= self.best.needed && held.kind.by_text();
        if counts_text {
            if held.kind.by_pairs() {
                let range = range_of(sizes.typed.max(sizes.length));
                held.texts.pairs(number, group.length, &lanes.typed, range, &mut lanes.working, texts);
            } else {
                held.texts.common(number, group.length, &lanes.typed, &mut lanes.working, texts);
            }
        }
        let counts_words = by_words(most_words) + SLACK >= self.best.needed && held.kind.by_words();
        if counts_words {
            held.sorts.common(number, group.words, &lanes.sorted, &mut lanes.working, sorts);
        }
        let mut in_text = if counts_text { Bounds::least(by_text, 0, most_text, self.best.needed) } else { NEVER };
        let mut in_words = if counts_words { Bounds::least(by_words, 0, most_words, self.best.needed) } else { NEVER };
        let most_of = |text: u8, words: u8| {
            let text = if counts_text { by_text(text as usize) } else { f64::NEG_INFINITY };
            text.max(if counts_words { by_words(words as usize) } else { f64::NEG_INFINITY })
        };
        let alone = |at: usize| shared.get(at).map_or(true, |&both| both == 0);
        let (texts, sorts) = (&*texts, &*sorts);

        if !bounds.exact() {
            let mut possible = Vec::new();
            each_at_least((texts, in_text), (sorts, in_words), 0..group.size, |lane| {
                if alone(group.first + lane) {
                    possible
                        .push(Possible { most: most_of(texts[lane], sorts[lane]), at: (group.first + lane) as u32 });
                }
            });
            if held.kind == Scorer::JaroWinkler {
                return self.best_first(possible, |look, at| {
                    look.prefix_is_enough(at, texts[at - group.first] as usize, sizes)
                });
            }
            return self.best_first(possible, |_, _| true);
        }
        // The one with the most in common goes first, and is often the only one.
        let top =
            (0..group.size).max_by_key(|&lane| (texts[lane], sorts[lane])).filter(|&lane| alone(group.first + lane));
        let give = |lane: usize, best: &mut Best| {
            best.take(held.order[group.first + lane] as usize, most_of(texts[lane], sorts[lane]));
        };
        if let Some(lane) = top {
            give(lane, self.best);
        }
        for from in (0..group.size).step_by(64) {
            if counts_text && in_text != NEVER {
                in_text = Bounds::least(by_text, in_text, most_text, self.best.needed);
            }
            if counts_words && in_words != NEVER {
                in_words = Bounds::least(by_words, in_words, most_words, self.best.needed);
            }
            let some = from..(from + 64).min(group.size);
            each_at_least((texts, in_text), (sorts, in_words), some, |lane| {
                if Some(lane) != top && alone(group.first + lane) {
                    give(lane, self.best);
                }
            });
        }
    }

    /// The score of a part takes long to work out, and the longest common subsequence of two texts that share no word
    /// rules most of them out in much less.
    fn common_is_enough(&self, at: usize, sizes: Sizes) -> bool {
        let held = self.held;
        let sizes = held.sizes(at, sizes);
        let whole = Bounds { kind: held.kind, sizes }.exact()
            || matches!(held.kind, Scorer::Similarity | Scorer::Jaro | Scorer::JaroWinkler);
        if whole || self.best.needed <= 0.0 {
            return true;
        }
        let mut common = 0;
        if held.kind.by_text() {
            common = common_of(self.typed.text, Text::of(held.text(at)));
        }
        if held.kind.by_words() {
            let (typed, words) = (self.typed.words(), held.phrase(at));
            if typed.repeats || words.repeats {
                return true;
            }
            common = common.max(common_of(typed.text, words.text));
        }
        bound(held.kind, common, sizes) + SLACK >= self.best.needed
    }

    /// With the letters that pair up, and those that the two texts really share at their start.
    fn prefix_is_enough(&self, at: usize, pairs: usize, sizes: Sizes) -> bool {
        let jaro = Bounds { kind: Scorer::Jaro, sizes }.by_text(pairs);
        let most = winkler(jaro, prefix_of(self.typed.text.letters, self.held.text(at)), PREFIX_WEIGHT);
        most.max(jaro) + SLACK >= self.best.needed
    }
}

/// What the lanes need for one lookup, and give for one group.
struct Lanes {
    typed: Vec<u32>,
    sorted: Vec<u32>,
    texts: [u8; MOST_LANES],
    sorts: [u8; MOST_LANES],
    working: Working,
}
