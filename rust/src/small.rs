//! A list that only asks for memory when it gets long.

use alloc::vec;
use alloc::vec::Vec;
use core::ops::{Deref, DerefMut};

/// Room for `N` things without asking for memory, and for more with it.
pub(crate) struct Small<T, const N: usize> {
    few: [T; N],
    many: Vec<T>,
    size: usize,
}

impl<T: Copy + Default, const N: usize> Small<T, N> {
    #[inline(always)]
    pub(crate) fn new() -> Self {
        Self { few: [T::default(); N], many: Vec::new(), size: 0 }
    }

    /// Room for `size` things, each of them the default.
    #[inline(always)]
    pub(crate) fn of(size: usize) -> Self {
        Self { few: [T::default(); N], many: if size > N { vec![T::default(); size] } else { Vec::new() }, size }
    }

    #[inline(always)]
    pub(crate) fn push(&mut self, one: T) {
        self.extend(&[one]);
    }

    #[inline(always)]
    pub(crate) fn extend(&mut self, some: &[T]) {
        let to = self.size + some.len();
        if to <= N {
            self.few[self.size..to].copy_from_slice(some);
        } else {
            if self.many.is_empty() {
                self.many.extend_from_slice(&self.few[..self.size]);
            }
            self.many.extend_from_slice(some);
        }
        self.size = to;
    }
}

impl<T, const N: usize> Deref for Small<T, N> {
    type Target = [T];
    #[inline(always)]
    fn deref(&self) -> &[T] {
        if self.size <= N {
            &self.few[..self.size]
        } else {
            &self.many
        }
    }
}

impl<T, const N: usize> DerefMut for Small<T, N> {
    #[inline(always)]
    fn deref_mut(&mut self) -> &mut [T] {
        if self.size <= N {
            &mut self.few[..self.size]
        } else {
            &mut self.many
        }
    }
}
