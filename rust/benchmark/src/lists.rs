//! The crates that find the closest word in a list, and a loop over the list for those with only a distance.

use std::collections::HashMap;
use std::ops::Range;

use fst::{IntoStreamer, Streamer};
use rapidfuzz::distance::{levenshtein as rapid, osa as rapid_osa};

use crate::distances::{if_within, triple};
use crate::measure::{worked, Package};

/// The index of the closest word, and its distance.
pub type Found = Option<(usize, usize)>;

/// The loop a careful person writes around a distance with a limit. Every word comes with how many letters it has.
fn scan<W>(words: &[(W, usize)], letters: usize, limit: usize, distance: impl Fn(&W, usize) -> Option<usize>) -> Found {
    let mut best = None;
    let mut limit = limit;
    for (index, (word, length)) in words.iter().enumerate() {
        if length.abs_diff(letters) > limit {
            continue;
        }
        if let Some(edits) = distance(word, limit) {
            best = Some((index, edits));
            if edits == 0 {
                break;
            }
            limit = edits - 1;
        }
    }
    best
}

pub fn list<'a>(
    words: &'a [String],
    typed: &'a [String],
    limit: usize,
    swaps: bool,
    wanted: &dyn Fn(&str) -> bool,
) -> Vec<Package<'a, Found>> {
    let mut all: Vec<Package<'a, Found>> = Vec::new();
    // Those that count bytes give other answers for anything else.
    let ascii = words.iter().chain(typed).all(|word| word.is_ascii());
    let mut add =
        |name: &'static str, make: &dyn Fn() -> Box<dyn Fn(Range<usize>) -> Vec<Found> + 'a>, indexed: bool| {
            let counts_bytes = ["bk-tree", "triple_accel", "editdistancek", "distance-wasm"].contains(&name);
            if !wanted(name) || counts_bytes && !ascii {
                return;
            }
            let started = worked();
            let run = make();
            all.push(Package { name, run, ready: indexed.then(|| worked() - started) });
        };
    macro_rules! each {
        ($find:expr) => {{
            let find = $find;
            Box::new(move |some| typed[some].iter().map(|typed| find(typed.as_str())).collect())
        }};
    }
    let count = move |text: &str| if ascii { text.len() } else { text.chars().count() };
    let with_lengths = || -> Vec<(&'a str, usize)> { words.iter().map(|word| (word.as_str(), count(word))).collect() };
    let decoded =
        || -> Vec<(Vec<char>, usize)> { words.iter().map(|word| (word.chars().collect(), count(word))).collect() };

    // A loop over the list, for a crate with a distance and no more.
    macro_rules! add_loop {
        ($name:literal, $within:expr) => {
            add(
                $name,
                &|| {
                    let words = with_lengths();
                    each!(move |typed: &str| scan(&words, count(typed), limit, |word, limit| $within(
                        typed, word, limit
                    )))
                },
                false,
            )
        };
    }

    add(
        "ludishtein-match",
        &|| {
            let matcher =
                ludishtein_match::Matcher::with_options(words, ludishtein_match::MatchOptions::new().swaps(swaps));
            each!(move |typed: &str| matcher.closest(typed, limit).map(|found| (found.index, found.distance)))
        },
        true,
    );
    // The same question with nothing made ready, to set beside the crates that go through the list as well.
    add(
        "ludishtein-match, closest",
        &|| {
            let options = ludishtein_match::MatchOptions::new().swaps(swaps);
            each!(move |typed: &str| ludishtein_match::closest_with(typed, words, limit, &options)
                .map(|found| (found.index, found.distance)))
        },
        false,
    );
    if swaps {
        // Its own answer to equal distances is the higher count, so the earlier a word, the higher the count it gets.
        add(
            "symspell_rs",
            &|| {
                let mut made = symspell_rs::SymSpell::new(limit, None, 7, 1);
                for (index, word) in words.iter().enumerate() {
                    made.create_dictionary_entry(word.as_str(), words.len() - index);
                }
                each!(move |typed: &str| {
                    let found = made.lookup(typed, symspell_rs::Verbosity::Top, limit, &None, None, false);
                    found.first().map(|one| (words.len() - one.count, one.distance))
                })
            },
            true,
        );
        add(
            "symspell",
            &|| {
                let mut made: symspell::SymSpell<symspell::UnicodeStringStrategy> =
                    symspell::SymSpellBuilder::default().max_dictionary_edit_distance(limit as i64).build().unwrap();
                for (index, word) in words.iter().enumerate() {
                    made.load_dictionary_line(&format!("{word}\t{}", words.len() - index), 0, 1, "\t");
                }
                each!(move |typed: &str| {
                    let found = made.lookup(typed, symspell::Verbosity::Top, limit as i64);
                    found.first().map(|one| (words.len() - one.count as usize, one.distance as usize))
                })
            },
            true,
        );
        add(
            "rapidfuzz",
            &|| {
                if !ascii {
                    let words = decoded();
                    return each!(move |typed: &str| {
                        let held = rapid_osa::BatchComparator::new(typed.chars());
                        scan(&words, count(typed), limit, |word, limit| {
                            held.distance_with_args(
                                word.iter().copied(),
                                &rapid_osa::Args::default().score_cutoff(limit),
                            )
                        })
                    });
                }
                let words = with_lengths();
                each!(move |typed: &str| {
                    let held = rapid_osa::BatchComparator::new(typed.bytes());
                    scan(&words, count(typed), limit, |word, limit| {
                        held.distance_with_args(word.bytes(), &rapid_osa::Args::default().score_cutoff(limit))
                    })
                })
            },
            false,
        );
        add_loop!("strsim", |typed, word: &&str, limit| if_within(strsim::osa_distance(typed, word), limit));
        add_loop!("triple_accel", |typed, word: &&str, limit| triple(typed, word, limit, true));
    } else {
        add(
            "fst",
            &|| {
                let map = sorted(words);
                each!(move |typed: &str| {
                    (0..=limit).find_map(|edits| {
                        let near = fst::automaton::Levenshtein::new(typed, edits as u32).unwrap();
                        let mut stream = map.search(near).into_stream();
                        let mut first = None;
                        while let Some((_, index)) = stream.next() {
                            first = Some(first.map_or(index, |first: u64| first.min(index)));
                        }
                        first.map(|index| (index as usize, edits))
                    })
                })
            },
            true,
        );
        add(
            "bk-tree",
            &|| {
                let mut tree: bk_tree::BKTree<&str> = bk_tree::BKTree::new(bk_tree::metrics::Levenshtein);
                tree.extend(words.iter().map(String::as_str));
                let places: HashMap<&str, usize> =
                    words.iter().enumerate().map(|(index, word)| (word.as_str(), index)).collect();
                each!(move |typed: &str| tree
                    .find(typed, limit as u32)
                    .map(|(edits, word)| (edits as usize, places[word]))
                    .min()
                    .map(|(edits, index)| (index, edits)))
            },
            true,
        );
        add(
            "rapidfuzz",
            &|| {
                if !ascii {
                    let words = decoded();
                    return each!(move |typed: &str| {
                        let held = rapid::BatchComparator::new(typed.chars());
                        scan(&words, count(typed), limit, |word, limit| {
                            held.distance_with_args(word.iter().copied(), &rapid::Args::default().score_cutoff(limit))
                        })
                    });
                }
                let words = with_lengths();
                each!(move |typed: &str| {
                    let held = rapid::BatchComparator::new(typed.bytes());
                    scan(&words, count(typed), limit, |word, limit| {
                        held.distance_with_args(word.bytes(), &rapid::Args::default().score_cutoff(limit))
                    })
                })
            },
            false,
        );
        add_loop!("editdistancek", |typed: &str, word: &&str, limit| {
            editdistancek::edit_distance_bounded(typed.as_bytes(), word.as_bytes(), limit)
        });
        add_loop!("triple_accel", |typed, word: &&str, limit| triple(typed, word, limit, false));
        add_loop!("strsim", |typed, word: &&str, limit| if_within(strsim::levenshtein(typed, word), limit));
        add_loop!("levenshtein", |typed, word: &&str, limit| if_within(levenshtein::levenshtein(typed, word), limit));
        add_loop!("edit-distance", |typed, word: &&str, limit| if_within(
            edit_distance::edit_distance(typed, word),
            limit
        ));
        add_loop!("distance", |typed, word: &&str, limit| if_within(distance::levenshtein(typed, word), limit));
        add_loop!("distance-wasm", |typed, word: &&str, limit| {
            if_within(distance_wasm::levenshtein(typed, word) as usize, limit)
        });
    }
    // It counts a swap as one edit or as two, so it is measured both ways.
    add(
        "levenshtein_automata",
        &|| {
            let map = sorted(words);
            let builder = levenshtein_automata::LevenshteinAutomatonBuilder::new(limit as u8, swaps);
            each!(move |typed: &str| {
                let near = builder.build_dfa(typed);
                let mut stream = map.search_with_state(&near).into_stream();
                let mut best: Option<(u8, u64)> = None;
                while let Some((_, index, state)) = stream.next() {
                    if let levenshtein_automata::Distance::Exact(edits) = near.distance(state) {
                        best = Some(best.map_or((edits, index), |best| best.min((edits, index))));
                    }
                }
                best.map(|(edits, index)| (index as usize, edits as usize))
            })
        },
        true,
    );
    all
}

fn sorted(words: &[String]) -> fst::Map<Vec<u8>> {
    let mut places: Vec<(&str, u64)> =
        words.iter().enumerate().map(|(index, word)| (word.as_str(), index as u64)).collect();
    places.sort_unstable();
    fst::Map::from_iter(places).unwrap()
}
