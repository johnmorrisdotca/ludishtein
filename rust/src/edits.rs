//! The edits that turn one string into another.

mod diagonals;
mod table;

use alloc::string::String;
use alloc::vec::Vec;

use crate::units::in_units;
use table::{edits_back, MOST};

/// The kind of an edit or of a block.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{edit_operations, Change};
///
/// let kinds: Vec<Change> = edit_operations("kitten", "sitting").iter().map(|edit| edit.kind).collect();
/// assert_eq!(kinds, [Change::Replace, Change::Replace, Change::Insert]);
/// ```
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum Change {
    /// The two parts are equal. Only a block of [`edit_blocks`] can be this, never an edit.
    Equal,
    /// Characters are replaced with the same number of others.
    Replace,
    /// Characters are inserted.
    Insert,
    /// Characters are deleted.
    Delete,
}

/// One edit of [`edit_operations`]: a single character that is replaced, inserted or deleted.
///
/// Positions count characters as everywhere in this crate: in UTF-16 code units, starting at 0. In an ASCII string they
/// are also byte positions.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{edit_operations, Change, EditOperation};
///
/// // Insert the h, which has position 2 in the second string, before position 2 of the first.
/// let edits = edit_operations("Jon", "John");
/// assert_eq!(edits, [EditOperation { kind: Change::Insert, from_index: 2, to_index: 2 }]);
/// ```
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct EditOperation {
    /// What happens to the character.
    pub kind: Change,
    /// The position in the first string of the character that is replaced or deleted, or that the new one goes before.
    pub from_index: usize,
    /// The position in the second string of the new character or, for a deletion, of the character that follows.
    pub to_index: usize,
}

/// One block of [`edit_blocks`]: a part of two strings that is equal, or that one kind of edit changes.
///
/// Positions count characters as everywhere in this crate: in UTF-16 code units, starting at 0. In an ASCII string they
/// are also byte positions, so you can slice the string with them.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{edit_blocks, Change, EditBlock};
///
/// let blocks = edit_blocks("Jon", "John");
/// assert_eq!(blocks[1], EditBlock { kind: Change::Insert, from_start: 2, from_end: 2, to_start: 2, to_end: 3 });
/// ```
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct EditBlock {
    /// What happens to the block.
    pub kind: Change,
    /// Where the block starts in the first string.
    pub from_start: usize,
    /// Where it ends in the first string, one past its last character. An insertion is empty there.
    pub from_end: usize,
    /// Where it starts in the second string.
    pub to_start: usize,
    /// Where it ends in the second string, one past its last character. A deletion is empty there.
    pub to_end: usize,
}

/// Returns the shortest list of edits that turns one string into another, in order.
///
/// The number of edits is the [`distance`](crate::distance) of the two strings. Every position is a position in the
/// original strings, so earlier edits do not move later ones. If several lists are equally short, the result is always
/// the same one.
///
/// To show the difference between two strings, [`edit_blocks`] is easier to use. To apply the edits, use
/// [`apply_edits`].
///
/// # Examples
///
/// ```
/// use ludishtein_match::{distance, edit_operations, Change, EditOperation};
///
/// let edits = edit_operations("Winnepeg", "Winnipeg MB");
/// assert_eq!(edits[0], EditOperation { kind: Change::Replace, from_index: 4, to_index: 4 });
/// assert_eq!(edits.len(), distance("Winnepeg", "Winnipeg MB"));
/// ```
#[must_use]
pub fn edit_operations(from: &str, to: &str) -> Vec<EditOperation> {
    let mut edits = in_units!(from, to, |a, b| edits_back(a, b, MOST));
    edits.reverse();
    edits
}

/// Returns the difference between two strings as a list of blocks that together cover both: what is equal, replaced,
/// inserted or deleted.
///
/// The blocks are in order, and none is empty. Use it to show the difference between two strings.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{edit_blocks, Change};
///
/// let (from, to) = ("Winnepeg MB", "Winnipeg");
/// let mut shown = String::new();
/// for block in edit_blocks(from, to) {
///     let (old, new) = (&from[block.from_start..block.from_end], &to[block.to_start..block.to_end]);
///     match block.kind {
///         Change::Equal => shown += old,
///         _ => shown += &format!("[{old}|{new}]"),
///     }
/// }
/// assert_eq!(shown, "Winn[e|i]peg[ MB|]");
/// ```
#[must_use]
pub fn edit_blocks(from: &str, to: &str) -> Vec<EditBlock> {
    in_units!(from, to, |a, b| blocks(a.len(), b.len(), &edits_back(a, b, MOST)))
}

/// `edits` has the last first.
fn blocks(n: usize, m: usize, edits: &[EditOperation]) -> Vec<EditBlock> {
    let mut blocks = Vec::new();
    let (mut from_end, mut to_end) = (0, 0);
    let mut edits = edits.iter().rev().peekable();
    while let Some(&&EditOperation { kind, from_index: from_start, to_index: to_start }) = edits.peek() {
        if from_start > from_end {
            blocks.push(EditBlock {
                kind: Change::Equal,
                from_start: from_end,
                from_end: from_start,
                to_start: to_end,
                to_end: to_start,
            });
        }
        (from_end, to_end) = (from_start, to_start);
        while edits.next_if_eq(&&EditOperation { kind, from_index: from_end, to_index: to_end }).is_some() {
            from_end += usize::from(kind != Change::Insert);
            to_end += usize::from(kind != Change::Delete);
        }
        blocks.push(EditBlock { kind, from_start, from_end, to_start, to_end });
    }
    if from_end < n {
        blocks.push(EditBlock { kind: Change::Equal, from_start: from_end, from_end: n, to_start: to_end, to_end: m });
    }
    blocks
}

/// Applies the edits of [`edit_operations`] to a string.
///
/// Pass the same two strings as to `edit_operations`, and the edits in the same order. With all of them, the result is
/// `to`. With only the first few, it is a string in between. Returns `None` if an edit does not fit the strings,
/// because the list was made from others.
///
/// An emoji is two UTF-16 code units. If a list is cut between the edits of the two, the result has the replacement
/// character `U+FFFD` for the half that is left.
///
/// # Examples
///
/// ```
/// use ludishtein_match::{apply_edits, edit_operations};
///
/// let edits = edit_operations("kitten", "sitting");
/// assert_eq!(apply_edits(&edits, "kitten", "sitting").unwrap(), "sitting");
/// assert_eq!(apply_edits(&edits[..1], "kitten", "sitting").unwrap(), "sitten");
///
/// // These edits are for other strings.
/// assert_eq!(apply_edits(&edits, "", "sitting"), None);
/// ```
#[must_use]
pub fn apply_edits(operations: &[EditOperation], from: &str, to: &str) -> Option<String> {
    let (a, b): (Vec<u16>, Vec<u16>) = (from.encode_utf16().collect(), to.encode_utf16().collect());
    let mut out = Vec::with_capacity(a.len().max(b.len()));
    let mut done = 0;
    for &EditOperation { kind, from_index, to_index } in operations {
        if kind == Change::Equal {
            return None;
        }
        out.extend_from_slice(a.get(done..from_index)?);
        done = from_index + usize::from(kind != Change::Insert);
        if done > a.len() {
            return None;
        }
        if kind != Change::Delete {
            out.push(*b.get(to_index)?);
        }
    }
    out.extend_from_slice(&a[done..]);
    Some(String::from_utf16_lossy(&out))
}
