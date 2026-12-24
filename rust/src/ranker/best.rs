//! The best entries so far.

use alloc::collections::BinaryHeap;
use alloc::vec::Vec;
use core::cmp::Ordering;

use super::Ranked;

struct Scored(Ranked);

// The worst of several is the greatest, so that it is on top of a heap. A score is never NaN here.
impl Ord for Scored {
    fn cmp(&self, other: &Self) -> Ordering {
        let by_score = other.0.score.partial_cmp(&self.0.score).unwrap_or(Ordering::Equal);
        by_score.then(self.0.index.cmp(&other.0.index))
    }
}

impl PartialOrd for Scored {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl PartialEq for Scored {
    fn eq(&self, other: &Self) -> bool {
        self.cmp(other).is_eq()
    }
}

impl Eq for Scored {}

/// The best so far, up to `wanted` of them.
pub(super) struct Best {
    /// The score that an entry needs to be among them.
    pub(super) needed: f64,
    wanted: usize,
    held: Vec<Scored>,
    /// All of them, once there are as many as are wanted.
    full: BinaryHeap<Scored>,
}

impl Best {
    pub(super) fn new(wanted: usize, minimum: f64) -> Self {
        Self { needed: minimum, wanted, held: Vec::new(), full: BinaryHeap::new() }
    }

    #[inline(always)]
    pub(super) fn take(&mut self, index: usize, score: f64) {
        // Not a number is not enough either.
        if score >= self.needed {
            self.add(Scored(Ranked { index, score }));
        }
    }

    fn add(&mut self, one: Scored) {
        if self.full.is_empty() {
            self.held.push(one);
            if self.held.len() < self.wanted {
                return;
            }
            self.full = core::mem::take(&mut self.held).into();
        } else if let Some(mut worst) = self.full.peek_mut() {
            if one < *worst {
                *worst = one;
            }
        }
        if let Some(worst) = self.full.peek() {
            self.needed = worst.0.score;
        }
    }

    /// Whether an entry could get in with the highest score there is.
    #[inline(always)]
    pub(super) fn may_take(&self, index: usize, highest: f64) -> bool {
        self.needed < highest || self.full.peek().map_or(true, |worst| index < worst.0.index)
    }

    pub(super) fn done(self) -> Vec<Ranked> {
        let mut held = if self.full.is_empty() { self.held } else { self.full.into_vec() };
        held.sort_unstable();
        held.into_iter().map(|one| one.0).collect()
    }
}
