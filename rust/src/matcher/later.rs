//! The indexes that are made when lookups need them.

use alloc::vec::Vec;
use core::sync::atomic::{AtomicUsize, Ordering::Relaxed};
use std::sync::OnceLock;

use super::pieces::Pieces;

/// How many lookups go through the list before an index is made. By then they have cost about as much as making it.
const ENOUGH: usize = 32;

/// An index that is made once enough lookups have needed it.
#[derive(Default)]
pub(super) struct Later {
    needed: AtomicUsize,
    made: OnceLock<Vec<Pieces>>,
}

impl Later {
    /// The index, or nothing as long as there is none. Exactly one lookup makes it, and no other waits for that.
    #[inline]
    pub(super) fn get(&self, make: impl FnOnce() -> Vec<Pieces>) -> Option<&Pieces> {
        if let Some(made) = self.made.get() {
            return made.first();
        }
        if self.needed.load(Relaxed) >= ENOUGH || self.needed.fetch_add(1, Relaxed) + 1 != ENOUGH {
            return None;
        }
        self.made.get_or_init(make).first()
    }
}

#[cfg(test)]
mod tests {
    use super::super::words::Words;
    use super::*;
    use alloc::vec;

    #[test]
    fn made_once_when_enough_have_needed_it() {
        let index = || Words::new(vec![b'a'], vec![0, 1], &[(3, 4)], false).pieces;
        let later = Later::default();
        for _ in 1..ENOUGH {
            assert!(later.get(|| unreachable!()).is_none());
        }
        assert!(later.get(index).is_some_and(|pieces| pieces.most == 3));
        assert!(later.get(|| unreachable!()).is_some());
    }
}
