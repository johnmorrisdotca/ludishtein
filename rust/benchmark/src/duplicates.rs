//! The crates that find every pair of names that are close to each other, and a loop over all pairs for those with only
//! a distance.

use std::collections::HashMap;
use std::ops::Range;

use fst::{IntoStreamer, Streamer};
use rapidfuzz::distance::{levenshtein as rapid, osa as rapid_osa};

use crate::distances::{if_within, triple};
use crate::measure::Package;

/// The indexes of two names, and their distance.
pub type Pair = (usize, usize, usize);

/// The places of each name in the list. A dictionary has every name once, so `add` only gets the first of those that
/// are the same.
fn places_of<'a>(names: &'a [String], mut add: impl FnMut(&'a str)) -> HashMap<&'a str, Vec<usize>> {
    let mut places: HashMap<&str, Vec<usize>> = HashMap::new();
    for (index, name) in names.iter().enumerate() {
        let known = places.entry(name).or_default();
        known.push(index);
        if known.len() == 1 {
            add(name);
        }
    }
    places
}

pub fn duplicates<'a>(
    names: &'a [String],
    limit: usize,
    swaps: bool,
    wanted: &dyn Fn(&str) -> bool,
) -> Vec<Package<'a, Pair>> {
    let mut all: Vec<Package<'a, Pair>> = Vec::new();
    // These two take more than 10 seconds for 10,000 names, and the benchmark is to end within a minute.
    let too_slow = |name| names.len() > 1000 && ["distance", "fst"].contains(&name);
    let mut add = |name: &'static str, run: Box<dyn Fn(Range<usize>) -> Vec<Pair> + 'a>| {
        if wanted(name) && !too_slow(name) {
            all.push(Package { name, run, ready: None });
        }
    };
    // The names in order for `fst`, and the places in the list of each of them.
    let grouped = move || {
        let mut order: Vec<usize> = (0..names.len()).collect();
        order.sort_unstable_by_key(|&index| (&names[index], index));
        let mut groups: Vec<Vec<usize>> = Vec::new();
        for &index in &order {
            match groups.last_mut() {
                Some(group) if names[group[0]] == names[index] => group.push(index),
                _ => groups.push(vec![index]),
            }
        }
        let places = groups.iter().enumerate().map(|(place, group)| (&names[group[0]], place as u64));
        (fst::Map::from_iter(places).unwrap(), groups)
    };
    // Every name against the ones after it, those of a length too far off left out.
    macro_rules! each_pair {
        ($first:ident, $hold:expr, $distance:expr) => {
            Box::new(move |_| {
                let mut pairs = Vec::new();
                for (one, $first) in names.iter().enumerate() {
                    let held = $hold;
                    for (two, second) in names.iter().enumerate().skip(one + 1) {
                        if second.len().abs_diff($first.len()) <= limit {
                            if let Some(edits) = $distance(&held, second) {
                                pairs.push((one, two, edits));
                            }
                        }
                    }
                }
                pairs
            })
        };
    }

    add(
        "ludishtein-match",
        Box::new(move |_| {
            let pairs = ludishtein_match::near_duplicates_with(
                names,
                limit,
                &ludishtein_match::MatchOptions::new().swaps(swaps),
            );
            pairs.into_iter().map(|pair| (pair.first, pair.second, pair.distance)).collect()
        }),
    );
    if swaps {
        add(
            "symspell_rs",
            Box::new(move |_| {
                let mut made = symspell_rs::SymSpell::new(limit, None, 7, 1);
                let places = places_of(names, |name| {
                    made.create_dictionary_entry(name, 1);
                });
                let mut pairs = Vec::new();
                for (one, name) in names.iter().enumerate() {
                    for found in made.lookup(name, symspell_rs::Verbosity::All, limit, &None, None, false) {
                        pairs.extend(
                            places[found.term.as_str()]
                                .iter()
                                .filter(|&&two| two > one)
                                .map(|&two| (one, two, found.distance)),
                        );
                    }
                }
                pairs.sort_unstable();
                pairs
            }),
        );
        add(
            "rapidfuzz",
            each_pair!(
                first,
                rapid_osa::BatchComparator::new(first.bytes()),
                |held: &rapid_osa::BatchComparator<u8>, second: &String| held
                    .distance_with_args(second.bytes(), &rapid_osa::Args::default().score_cutoff(limit))
            ),
        );
        add(
            "symspell",
            Box::new(move |_| {
                let mut made: symspell::SymSpell<symspell::UnicodeStringStrategy> =
                    symspell::SymSpellBuilder::default().max_dictionary_edit_distance(limit as i64).build().unwrap();
                let places = places_of(names, |name| {
                    made.load_dictionary_line(&format!("{name}\t1"), 0, 1, "\t");
                });
                let mut pairs = Vec::new();
                for (one, name) in names.iter().enumerate() {
                    for found in made.lookup(name, symspell::Verbosity::All, limit as i64) {
                        let others = places[found.term.as_str()].iter().filter(|&&two| two > one);
                        pairs.extend(others.map(|&two| (one, two, found.distance as usize)));
                    }
                }
                pairs.sort_unstable();
                pairs
            }),
        );
        add("triple_accel", each_pair!(first, first, |first: &&String, second| triple(first, second, limit, true)));
        add(
            "strsim",
            each_pair!(first, first, |first: &&String, second| if_within(strsim::osa_distance(first, second), limit)),
        );
    } else {
        add(
            "rapidfuzz",
            each_pair!(
                first,
                rapid::BatchComparator::new(first.bytes()),
                |held: &rapid::BatchComparator<u8>, second: &String| held
                    .distance_with_args(second.bytes(), &rapid::Args::default().score_cutoff(limit))
            ),
        );
        add(
            "editdistancek",
            each_pair!(first, first, |first: &&String, second: &String| editdistancek::edit_distance_bounded(
                first.as_bytes(),
                second.as_bytes(),
                limit
            )),
        );
        add("triple_accel", each_pair!(first, first, |first: &&String, second| triple(first, second, limit, false)));
        add(
            "strsim",
            each_pair!(first, first, |first: &&String, second| if_within(strsim::levenshtein(first, second), limit)),
        );
        add(
            "levenshtein",
            each_pair!(first, first, |first: &&String, second| if_within(
                levenshtein::levenshtein(first, second),
                limit
            )),
        );
        add(
            "edit-distance",
            each_pair!(first, first, |first: &&String, second| if_within(
                edit_distance::edit_distance(first, second),
                limit
            )),
        );
        add(
            "distance",
            each_pair!(first, first, |first: &&String, second| if_within(distance::levenshtein(first, second), limit)),
        );
        add(
            "distance-wasm",
            each_pair!(first, first, |first: &&String, second| if_within(
                distance_wasm::levenshtein(first, second) as usize,
                limit
            )),
        );
        add(
            "fst",
            Box::new(move |_| {
                let (map, groups) = grouped();
                let mut pairs = Vec::new();
                for (one, name) in names.iter().enumerate() {
                    let mut seen: Vec<u64> = Vec::new();
                    for edits in 0..=limit {
                        let near = fst::automaton::Levenshtein::new(name, edits as u32).unwrap();
                        let mut stream = map.search(near).into_stream();
                        while let Some((_, place)) = stream.next() {
                            if !seen.contains(&place) {
                                seen.push(place);
                                let others = groups[place as usize].iter().filter(|&&two| two > one);
                                pairs.extend(others.map(|&two| (one, two, edits)));
                            }
                        }
                    }
                }
                pairs.sort_unstable();
                pairs
            }),
        );
        add(
            "bk-tree",
            Box::new(move |_| {
                let mut places: HashMap<&str, Vec<usize>> = HashMap::new();
                let mut tree: bk_tree::BKTree<&str> = bk_tree::BKTree::new(bk_tree::metrics::Levenshtein);
                let mut pairs = Vec::new();
                for (two, name) in names.iter().enumerate() {
                    for (edits, found) in tree.find(name.as_str(), limit as u32) {
                        pairs.extend(places[found].iter().map(|&one| (one, two, edits as usize)));
                    }
                    let known = places.entry(name).or_default();
                    known.push(two);
                    if known.len() == 1 {
                        tree.add(name);
                    }
                }
                pairs.sort_unstable();
                pairs
            }),
        );
    }
    // It counts a swap as one edit or as two, so it is measured both ways.
    add(
        "levenshtein_automata",
        Box::new(move |_| {
            let (map, groups) = grouped();
            let builder = levenshtein_automata::LevenshteinAutomatonBuilder::new(limit as u8, swaps);
            let mut pairs = Vec::new();
            for (one, name) in names.iter().enumerate() {
                let near = builder.build_dfa(name);
                let mut stream = map.search_with_state(&near).into_stream();
                while let Some((_, place, state)) = stream.next() {
                    if let levenshtein_automata::Distance::Exact(edits) = near.distance(state) {
                        pairs.extend(
                            groups[place as usize]
                                .iter()
                                .filter(|&&two| two > one)
                                .map(|&two| (one, two, edits as usize)),
                        );
                    }
                }
            }
            pairs.sort_unstable();
            pairs
        }),
    );
    all
}
