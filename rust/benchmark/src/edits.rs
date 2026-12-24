//! The crates that give the edits between two strings.

use std::ops::Range;

use levenshtein_diff::Edit as Diff;
use ludishtein_match as lm;
use seqalign::measures::{Levenshtein, LevenshteinOp};
use seqalign::op::IndexedOperation;
use seqalign::Align;
use triple_accel::EditType;

use crate::measure::Package;

/// The edits of one crate, in the form it gives them.
pub enum Edits {
    Operations(Vec<lm::EditOperation>),
    Blocks(Vec<lm::EditBlock>),
    Edlib(Vec<rust_edlib::Run>),
    Triple(Vec<triple_accel::Edit>),
    Diff(Vec<Diff<u8>>),
    Script(Vec<IndexedOperation<LevenshteinOp>>),
}

impl Edits {
    /// How many edits there are, if together they turn `from` into `to`.
    pub fn changes(&self, from: &[u8], to: &[u8]) -> Option<usize> {
        // Each step as how many letters of the first string it takes, how many of the second, and whether they are the
        // same.
        let mut steps: Vec<(usize, usize, bool)> = Vec::new();
        match self {
            Edits::Operations(edits) => {
                let text = |bytes: &[u8]| String::from_utf8(bytes.to_vec()).unwrap();
                return (lm::apply_edits(edits, &text(from), &text(to))? == text(to)).then_some(edits.len());
            }
            Edits::Diff(edits) => {
                // Its positions are only documented through its own function, which gives the result.
                return (levenshtein_diff::apply_edits(from, edits) == to).then_some(edits.len());
            }
            Edits::Blocks(blocks) => {
                for block in blocks {
                    let (one, other) = (block.from_end - block.from_start, block.to_end - block.to_start);
                    steps.push((one, other, block.kind == lm::Change::Equal));
                }
            }
            Edits::Edlib(runs) => {
                for run in runs {
                    match run.op {
                        rust_edlib::EditOperation::Match => steps.push((run.len, run.len, true)),
                        rust_edlib::EditOperation::Mismatch => steps.push((run.len, run.len, false)),
                        rust_edlib::EditOperation::Insert => steps.push((run.len, 0, false)),
                        rust_edlib::EditOperation::Delete => steps.push((0, run.len, false)),
                    }
                }
            }
            Edits::Triple(runs) => {
                for run in runs {
                    match run.edit {
                        EditType::Match => steps.push((run.count, run.count, true)),
                        EditType::Mismatch => steps.push((run.count, run.count, false)),
                        EditType::AGap => steps.push((0, run.count, false)),
                        EditType::BGap => steps.push((run.count, 0, false)),
                        EditType::Transpose => return None,
                    }
                }
            }
            Edits::Script(edits) => {
                for edit in edits {
                    steps.push(match edit.operation() {
                        LevenshteinOp::Match => (1, 1, true),
                        LevenshteinOp::Substitute(_) => (1, 1, false),
                        LevenshteinOp::Insert(_) => (0, 1, false),
                        LevenshteinOp::Delete(_) => (1, 0, false),
                    });
                }
            }
        }
        let (mut i, mut j, mut changes) = (0, 0, 0);
        for (one, other, same) in steps {
            if same && from.get(i..i + one)? != to.get(j..j + other)? {
                return None;
            }
            (i, j) = (i + one, j + other);
            changes += if same { 0 } else { one.max(other) };
        }
        (i == from.len() && j == to.len()).then_some(changes)
    }
}

pub fn edits<'a>(form: &str, pairs: &'a [(String, String)], wanted: &dyn Fn(&str) -> bool) -> Vec<Package<'a, Edits>> {
    let mut all: Vec<Package<'a, Edits>> = Vec::new();
    macro_rules! add {
        ($name:literal, |$a:ident, $b:ident| $edits:expr) => {
            let run = |some: Range<usize>| pairs[some].iter().map(|($a, $b): &(String, String)| $edits).collect();
            all.push(Package { name: $name, run: Box::new(run), ready: None });
        };
    }
    let operations = form == "edit operations";
    if operations {
        add!("ludishtein-match", |a, b| Edits::Operations(lm::edit_operations(a, b)));
    } else {
        add!("ludishtein-match", |a, b| Edits::Blocks(lm::edit_blocks(a, b)));
    }
    add!("rust-edlib", |a, b| {
        let found = rust_edlib::align_runs(a.as_bytes(), b.as_bytes(), rust_edlib::AlignmentMode::Global, None, &[]);
        Edits::Edlib(found.unwrap().unwrap().runs)
    });
    // With a limit it only goes through part of the table, so the distance is worked out first.
    add!("triple_accel", |a, b| {
        let (a, b) = (a.as_bytes(), b.as_bytes());
        let max = triple_accel::levenshtein_exp(a, b);
        let costs = triple_accel::levenshtein::LEVENSHTEIN_COSTS;
        let found = triple_accel::levenshtein::levenshtein_simd_k_with_opts(a, b, max, true, costs);
        Edits::Triple(found.unwrap().1.unwrap())
    });
    if operations {
        add!("levenshtein-diff", |a, b| {
            let (a, b) = (a.as_bytes(), b.as_bytes());
            let (_, table) = levenshtein_diff::distance(a, b);
            Edits::Diff(levenshtein_diff::generate_edits(a, b, &table).unwrap())
        });
        add!("seqalign", |a, b| {
            let measure = Levenshtein::new(1, 1, 1);
            let script = measure.align(a.as_bytes(), b.as_bytes()).edit_script();
            Edits::Script(script)
        });
    }
    all.retain(|one| wanted(one.name));
    all
}
