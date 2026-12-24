//! Edit operations and blocks.

use ludishtein_match::*;

use crate::plain;
use crate::random::{Random, ALPHABETS};

#[test]
fn edits_give_the_other_string() {
    let mut random = Random(11);
    for round in 0..3000 {
        let alphabet: Vec<char> = ALPHABETS[round % ALPHABETS.len()].chars().collect();
        let first = random.text(&alphabet, 0, [4, 20, 70, 140, 700][round % 5]);
        let edits = random.below(if round % 2 == 0 { 6 } else { 60 });
        let second =
            if round % 4 == 0 { random.text(&alphabet, 0, 90) } else { random.mistype(&first, edits, &alphabet) };
        let (a, b) = (plain::units(&first), plain::units(&second));
        let edits = edit_operations(&first, &second);
        assert_eq!(edits.len(), plain::table(&first, &second, false), "{first:?} {second:?}");
        assert_eq!(apply_edits(&edits, &first, &second).as_ref(), Some(&second), "{first:?} {second:?}");
        let (mut i, mut j) = (0, 0);
        let mut from_blocks = Vec::new();
        for block in edit_blocks(&first, &second) {
            assert_eq!((block.from_start, block.to_start), (i, j), "{first:?} {second:?}");
            (i, j) = (block.from_end, block.to_end);
            let (old, new) = (&a[block.from_start..i], &b[block.to_start..j]);
            match block.kind {
                Change::Equal => assert!(old == new && !old.is_empty()),
                Change::Replace => assert!(old.len() == new.len() && !old.is_empty()),
                Change::Insert => assert!(old.is_empty() && !new.is_empty()),
                Change::Delete => assert!(new.is_empty() && !old.is_empty()),
            }
            if block.kind != Change::Equal {
                from_blocks.extend((0..old.len().max(new.len())).map(|k| EditOperation {
                    kind: block.kind,
                    from_index: block.from_start + if old.is_empty() { 0 } else { k },
                    to_index: block.to_start + if new.is_empty() { 0 } else { k },
                }));
            }
        }
        assert_eq!((i, j), (a.len(), b.len()), "{first:?} {second:?}");
        assert_eq!(from_blocks, edits, "{first:?} {second:?}");
    }
}

#[test]
fn edits_that_do_not_fit() {
    let edit = |kind, from_index, to_index| EditOperation { kind, from_index, to_index };
    assert_eq!(apply_edits(&[], "abc", "xyz").as_deref(), Some("abc"));
    assert_eq!(apply_edits(&[edit(Change::Replace, 1, 1)], "abc", "xyz").as_deref(), Some("ayc"));
    assert_eq!(apply_edits(&[edit(Change::Delete, 3, 0)], "abc", "xyz"), None);
    assert_eq!(apply_edits(&[edit(Change::Insert, 0, 3)], "abc", "xyz"), None);
    assert_eq!(apply_edits(&[edit(Change::Delete, 2, 0), edit(Change::Delete, 0, 0)], "abc", "xyz"), None);
    // Part of a block, and no edit.
    assert_eq!(apply_edits(&[edit(Change::Equal, 0, 0)], "abc", "xyz"), None);
    // Half of the smile is left.
    assert_eq!(apply_edits(&[edit(Change::Delete, 0, 0)], "😀", "").as_deref(), Some("\u{FFFD}"));
}
