#![no_std]
#![forbid(unsafe_code)]
#![doc = include_str!("../README.md")]

// `inline(always)` is on what runs for every pair, word or letter. With `inline` alone the compiler leaves some of it
// as calls, and the ratio of two short words takes 1.6 times as long.

extern crate alloc;
#[cfg(feature = "std")]
extern crate std;

mod blocks;
mod distance;
mod edits;
#[cfg(feature = "threads")]
mod lanes;
#[cfg(feature = "threads")]
mod many;
mod matcher;
mod measures;
mod places;
mod ranker;
mod ratios;
mod small;
mod text;
mod units;

pub use distance::{distance, distance_within, osa_distance, osa_distance_within};
pub use edits::{apply_edits, edit_blocks, edit_operations, Change, EditBlock, EditOperation};
#[cfg(feature = "threads")]
pub use lanes::{distance_table, osa_distance_table};
#[cfg(feature = "threads")]
pub use many::score_table;
pub use matcher::{closest, closest_with, near_duplicates, near_duplicates_with, Match, MatchOptions, Matcher, Pair};
pub use measures::{
    damerau_distance, hamming_distance, indel_distance, jaro, jaro_winkler, jaro_winkler_with, lcs_length, similarity,
};
pub use ranker::{RankOptions, Ranked, Ranker, Scorer};
pub use ratios::{
    partial_match, partial_ratio, partial_token_ratio, partial_token_set_ratio, partial_token_sort_ratio, quick_ratio,
    ratio, token_ratio, token_set_ratio, token_sort_ratio, weighted_ratio, PartialMatch, Which,
};
pub use text::sort_words;
