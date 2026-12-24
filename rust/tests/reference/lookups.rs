//! The closest words of a list, and its near-duplicates.

use ludishtein_match::*;

use crate::plain;
use crate::random::{Random, ALPHABETS};

/// Holds every way of asking a list to the textbook table.
fn check(words: &[String], random: &mut Random, alphabet: &[char], typed_words: usize) {
    let longest = words.iter().map(|word| word.chars().count()).max().unwrap_or(0);
    for swaps in [false, true] {
        let options = || MatchOptions::new().swaps(swaps);
        // One makes its indexes for more than 2 edits on the way, and the other has them from the start.
        let matchers = [options(), options().prepare_for(5)].map(|options| Matcher::with_options(words, options));
        assert_eq!((matchers[0].len(), matchers[0].is_empty()), (words.len(), words.is_empty()));
        for round in 0..typed_words {
            let typed = if words.is_empty() || round % 7 == 0 {
                random.text(alphabet, 0, longest + 3)
            } else {
                let (from, edits) = (random.below(words.len()), 1 + random.below(7));
                random.mistype(&words[from], edits, alphabet)
            };
            let mut all: Vec<Match> = words
                .iter()
                .enumerate()
                .map(|(index, word)| Match { index, distance: plain::table(&typed, word, swaps) })
                .collect();
            all.sort_by_key(|one| (one.distance, one.index));
            for max in [Some(0), Some(1), Some(2), Some(3), Some(4), Some(5), Some(6), None] {
                let near: Vec<Match> =
                    all.iter().copied().filter(|one| max.map_or(true, |max| one.distance <= max)).collect();
                assert_eq!(
                    closest_with(&typed, words, max, &options()),
                    near.first().copied(),
                    "{typed:?} {max:?} {swaps}"
                );
                for matcher in &matchers {
                    assert_eq!(matcher.closest(&typed, max), near.first().copied(), "{typed:?} {max:?} {swaps}");
                    for count in [0, 1, 3, 50, usize::MAX] {
                        assert_eq!(
                            matcher.search(&typed, count, max),
                            near[..near.len().min(count)],
                            "{typed:?} {count} {max:?} {swaps}"
                        );
                    }
                }
            }
        }
        let mut pairs = Vec::new();
        for (first, a) in words.iter().enumerate() {
            for (second, b) in words.iter().enumerate().skip(first + 1) {
                if a.encode_utf16().count().abs_diff(b.encode_utf16().count()) <= 4 {
                    pairs.push(Pair { first, second, distance: plain::table(a, b, swaps) });
                }
            }
        }
        for max in 0..=4 {
            let near: Vec<Pair> = pairs.iter().copied().filter(|pair| pair.distance <= max).collect();
            assert!(near_duplicates_with(words, max, &options()) == near, "{max} {swaps} {:?}", words.first());
        }
    }
}

#[test]
fn lookups() {
    let mut random = Random(3);
    for alphabet in ALPHABETS {
        let alphabet: Vec<char> = alphabet.chars().collect();
        for (size, low, high) in
            [(0, 0, 0), (1, 0, 5), (40, 0, 6), (600, 1, 7), (400, 6, 9), (120, 14, 18), (90, 30, 34), (60, 62, 67)]
        {
            let mut words: Vec<String> = Vec::new();
            while words.len() < size {
                let word = if words.len() > 4 && random.below(3) == 0 {
                    let (from, edits) = (random.below(words.len()), random.below(4));
                    random.mistype(&words[from], edits, &alphabet)
                } else {
                    random.text(&alphabet, low, high)
                };
                words.push(word);
            }
            check(&words, &mut random, &alphabet, 14);
        }
    }
}

// The pieces of these are cut by how much each place says, so not evenly.
#[test]
fn words_that_start_or_end_alike() {
    let mut random = Random(5);
    for alphabet in ["0123456789", "東京都大阪府かがきぎ"] {
        let alphabet: Vec<char> = alphabet.chars().collect();
        for (start, end) in [("https://example.com/", ""), ("", " Street West"), ("A", "Z"), ("名古屋市", "町")] {
            let words: Vec<String> =
                (0..200).map(|_| format!("{start}{}{end}", random.text(&alphabet, 1, 4))).collect();
            check(&words, &mut random, &alphabet, 20);
        }
        check(&vec!["the same word".to_string(); 60], &mut random, &alphabet, 20);
    }
}

#[test]
fn regular_lists() {
    let mut random = Random(7);
    let alphabet: Vec<char> = "0123456789-".chars().collect();
    let number = |i: usize| (i * 7919) % 1_000_000;
    let words: Vec<String> =
        (0..200).map(|i| format!("{}-2026-{:06}", if i % 3 == 0 { "ORD" } else { "INV" }, number(i))).collect();
    check(&words, &mut random, &alphabet, 20);
    let words: Vec<String> = (0..200).map(|i| format!("{:06}@example.org", number(i))).collect();
    check(&words, &mut random, &alphabet, 20);
}

/// Words of several kinds in one list, `sizes` of each, shuffled or one kind after another.
fn several_kinds(random: &mut Random, sizes: &[usize]) -> Vec<String> {
    let letters: Vec<char> = ('a'..='z').collect();
    let digits: Vec<char> = ('0'..='9').collect();
    let mut words = Vec::new();
    for &size in sizes {
        let kind = random.below(7);
        for _ in 0..size {
            words.push(match kind {
                0 => random.text(&letters, 3, 14),
                1 => format!("INV-2026-{}{}", random.text(&digits, 3, 3), random.text(&['A', 'B', 'C', 'D'], 1, 1)),
                2 => format!("INV-2025-{}", random.text(&digits, 4, 6)),
                3 => format!("https://a.ca/p/{}", random.text(&letters, 2, 6)),
                4 => format!("{}@example.org", random.text(&digits, 3, 6)),
                5 => random.text(&['a', 'b'], 12, 15),
                _ => format!("PO{}-2026", random.text(&digits, 1, 3)),
            });
        }
    }
    if random.below(2) == 0 {
        for last in (1..words.len()).rev() {
            words.swap(last, random.below(last + 1));
        }
    }
    words
}

// The index cuts the words of each length in another way, and those of different lengths can end up in one slot.
#[test]
fn several_kinds_of_words_in_one_list() {
    let alphabet: Vec<char> = ('a'..='z').chain('0'..='9').chain(['-']).collect();
    for seed in 20..28 {
        let mut random = Random(seed);
        let sizes: Vec<usize> = (0..1 + random.below(5)).map(|_| [30, 90, 270][random.below(3)]).collect();
        let words = several_kinds(&mut random, &sizes);
        check(&words, &mut random, &alphabet, 20);
    }
}

// How many letters there are to choose from at each place. The cut into two is after four letters, and those into three
// are after one and three. A swap of the first two letters and another over the fourth and fifth leave no piece whole
// in either index, not even when the first of them is undone.
#[test]
fn two_swaps_over_different_cuts() {
    let mut random = Random(8);
    let variety = [7, 3, 3, 1, 1, 1, 1, 6, 1];
    let words: Vec<String> = (0..200)
        .map(|_| {
            variety.iter().enumerate().map(|(i, &size)| (b'a' + (i * 2 + random.below(size)) as u8) as char).collect()
        })
        .collect();
    let matcher = Matcher::with_options(&words, MatchOptions::new().swaps(true));
    for word in &words[..12] {
        for (first, second) in (0..8).flat_map(|first| (first + 2..8).map(move |second| (first, second))) {
            let mut letters: Vec<char> = word.chars().collect();
            letters.swap(first, first + 1);
            letters.swap(second, second + 1);
            let typed: String = letters.into_iter().collect();
            let near = |(index, word): (usize, &String)| Match { index, distance: plain::table(&typed, word, true) };
            let mut right: Vec<Match> = words.iter().enumerate().map(near).filter(|one| one.distance <= 2).collect();
            right.sort_by_key(|one| (one.distance, one.index));
            assert_eq!(matcher.search(&typed, usize::MAX, 2), right, "{typed}");
            assert_eq!(matcher.closest(&typed, 2), right.first().copied(), "{typed}");
        }
    }
}

// Only a list as long as these has an index for 3 edits when a swap is one. The first has words of several kinds. In
// the second most words are close to many others, and in the third to none. Other edits move some of the swaps away
// from the cuts that they were across.
#[test]
fn swaps_in_a_long_list() {
    let mut random = Random(16);
    let mut lists = vec![(('0'..='9').collect(), several_kinds(&mut random, &[4000; 4]))];
    for (alphabet, low, high) in
        [("abcde", 3, 12), ("abcdefghijklmnopqrstuvwxyz", 9, 14), ("東京都大阪府かがきぎ", 7, 9)]
    {
        let alphabet: Vec<char> = alphabet.chars().collect();
        let words = (0..16_000).map(|_| random.text(&alphabet, low, high)).collect();
        lists.push((alphabet, words));
    }
    for (alphabet, words) in lists {
        let options = || MatchOptions::new().swaps(true);
        let matchers = [options(), options().prepare_for(3)].map(|options| Matcher::with_options(&words, options));
        for round in 0..50 {
            let mut letters: Vec<char> = words[random.below(words.len())].chars().collect();
            for swap in 0..3 {
                let at = random.below(letters.len() + 1);
                if swap <= round % 3 && 0 < at && at < letters.len() {
                    letters.swap(at - 1, at);
                } else if round % 2 == 0 || at == letters.len() {
                    letters.insert(at, alphabet[random.below(alphabet.len())]);
                } else {
                    letters.remove(at);
                }
            }
            let typed: String = letters.into_iter().collect();
            let near = |(index, word): (usize, &String)| Match { index, distance: plain::table(&typed, word, true) };
            let mut right: Vec<Match> = words.iter().enumerate().map(near).filter(|one| one.distance <= 4).collect();
            right.sort_by_key(|one| (one.distance, one.index));
            let within = right.partition_point(|one| one.distance <= 3);
            for matcher in &matchers {
                assert_eq!(matcher.closest(&typed, 4), right.first().copied(), "{typed}");
                assert_eq!(matcher.search(&typed, usize::MAX, 3), right[..within], "{typed}");
                assert_eq!(matcher.search(&typed, 20, 4), right[..right.len().min(20)], "{typed}");
            }
        }
    }
}

#[test]
fn a_very_long_word_in_a_list() {
    let mut random = Random(9);
    let long = random.text(&['a', 'b'], 70_000, 70_000);
    let words = ["a", long.as_str(), "ab"];
    let matcher = Matcher::new(&words);
    assert_eq!(matcher.closest(&long, None), Some(Match { index: 1, distance: 0 }));
    assert_eq!(matcher.closest(&format!("{}c", &long[1..]), 3), Some(Match { index: 1, distance: 2 }));
    assert_eq!(closest_with(&long, &words, None, &MatchOptions::new()), Some(Match { index: 1, distance: 0 }));
    let longer = format!("{long}c");
    let pairs = near_duplicates_with(&[long.as_str(), "a", longer.as_str(), "ab"], 1, &MatchOptions::new());
    assert_eq!(pairs, [Pair { first: 0, second: 2, distance: 1 }, Pair { first: 1, second: 3, distance: 1 }]);
}

#[test]
fn a_changed_text_is_what_is_compared() {
    let options = || MatchOptions::new().normalize(|text| text.to_lowercase());
    let words = ["MONTRÉAL", "Québec", "québec"];
    assert_eq!(Matcher::with_options(&words, options()).closest("QUÉBEC", 0), Some(Match { index: 1, distance: 0 }));
    assert_eq!(closest_with("montréa", &words, 1, &options()), Some(Match { index: 0, distance: 1 }));
    assert_eq!(near_duplicates_with(&words, 0, &options()), [Pair { first: 1, second: 2, distance: 0 }]);
    // One word longer than any other, and longer than the words of the list were before.
    let doubled = MatchOptions::new().normalize(|text| text.repeat(20));
    assert_eq!(closest_with("abc", &["xyz"], None, &doubled), Some(Match { index: 0, distance: 60 }));
}

#[test]
fn several_threads_can_share_a_matcher() {
    let words: Vec<String> = (0..2000).map(|number| format!("word number {number}")).collect();
    let matcher = Matcher::new(&words);
    std::thread::scope(|scope| {
        for from in 0..4 {
            let (matcher, words) = (&matcher, &words);
            scope.spawn(move || {
                for (index, word) in words.iter().enumerate().skip(from).step_by(4) {
                    assert_eq!(matcher.closest(word, 2), Some(Match { index, distance: 0 }));
                }
            });
        }
    });
    assert_eq!(
        format!("{matcher:?}"),
        "Matcher { len: 2000, options: MatchOptions { swaps: false, normalize: false, prepare_for: 0 } }"
    );
}

// All of them ask for the same indexes before there are any.
#[test]
fn threads_that_need_an_index_which_is_not_there() {
    let mut random = Random(17);
    let alphabet: Vec<char> = "abcdefghij".chars().collect();
    let words: Vec<String> = (0..3000).map(|_| random.text(&alphabet, 6, 12)).collect();
    let typed: Vec<String> = (0..400).map(|at| random.mistype(&words[at * 7], 5, &alphabet)).collect();
    let prepared = Matcher::with_options(&words, MatchOptions::new().prepare_for(5));
    let right: Vec<Vec<Match>> = typed.iter().map(|typed| prepared.search(typed, 9, 5)).collect();
    let matcher = Matcher::new(&words);
    std::thread::scope(|scope| {
        for from in 0..8 {
            let (matcher, typed, right) = (&matcher, &typed, &right);
            scope.spawn(move || {
                for (typed, right) in typed.iter().zip(right).skip(from).step_by(3) {
                    assert_eq!(matcher.search(typed, 9, 5), *right, "{typed}");
                    assert_eq!(matcher.closest(typed, 5), right.first().copied(), "{typed}");
                }
            });
        }
    });
}

// The white space of Python's str.isspace, which every version of the library splits at.
#[test]
fn sort_words_splits_at_white_space() {
    let mut spaces =
        vec!['\u{85}', '\u{a0}', '\u{1680}', '\u{2028}', '\u{2029}', '\u{202f}', '\u{205f}', '\u{3000}', ' '];
    spaces.extend(('\t'..='\r').chain('\u{1c}'..='\u{1f}').chain('\u{2000}'..='\u{200a}'));
    for letter in '\0'..=char::MAX {
        let words = sort_words(&format!("{letter}d{letter}{letter}c{letter}"));
        assert_eq!(words == "c d", spaces.contains(&letter), "{letter:?} {words:?}");
    }
}
