//! The calls that share their work over threads give what one thread gives, in the same order.
#![cfg(feature = "threads")]

use ludishtein::{distance, distance_table, osa_distance, osa_distance_table, score_table, MatchOptions, Matcher};

// The same texts on every run, many of them near one another.
fn words(count: usize, mut seed: u64) -> Vec<String> {
    let letters: Vec<char> = "abcdeé東😀".chars().collect();
    let mut next = move |below: usize| {
        seed = seed.wrapping_mul(6_364_136_223_846_793_005).wrapping_add(1);
        (seed >> 33) as usize % below
    };
    (0..count)
        .map(|_| {
            let length = if next(20) == 0 { 40 + next(60) } else { next(9) };
            (0..length).map(|_| letters[next(letters.len())]).collect()
        })
        .collect()
}

#[test]
fn a_table_is_the_measure_of_every_query_and_choice() {
    for (rows, columns) in [(0, 5), (5, 0), (1, 1), (3, 2000), (2000, 3), (300, 200)] {
        let queries = words(rows, 1);
        let choices = words(columns, 2);
        for measure in [distance as fn(&str, &str) -> usize, osa_distance] {
            let want: Vec<usize> =
                queries.iter().flat_map(|query| choices.iter().map(move |choice| measure(query, choice))).collect();
            for threads in [0, 1, 2, 7] {
                assert_eq!(score_table(measure, &queries, &choices, threads), want, "{rows} x {columns}, {threads}");
            }
        }
    }
}

#[test]
fn closest_many_is_closest_for_each_query() {
    let list = words(3000, 3);
    let queries = words(4000, 4);
    for swaps in [false, true] {
        let matcher = Matcher::with_options(&list, MatchOptions::new().swaps(swaps));
        for max in [None, Some(0), Some(2)] {
            let want: Vec<_> = queries.iter().map(|query| matcher.closest(query, max)).collect();
            for threads in [0, 1, 3] {
                assert_eq!(matcher.closest_many(&queries, max, threads), want, "{swaps} {max:?} {threads}");
            }
        }
    }
    assert!(Matcher::new(&list).closest_many::<String>(&[], None, 0).is_empty());
}

// Words of one length, or of the lengths around the last of each width of lane.
fn of_length(count: usize, length: usize, letters: &[char], seed: &mut u64) -> Vec<String> {
    let mut next = move || {
        *seed = seed.wrapping_mul(6_364_136_223_846_793_005).wrapping_add(1);
        (*seed >> 33) as usize
    };
    (0..count).map(|_| (0..length).map(|_| letters[next() % letters.len()]).collect()).collect()
}

fn check(rows: &[String], columns: &[String], threads: usize) -> usize {
    for (got, measure) in [
        (distance_table(rows, columns, threads), distance as fn(&str, &str) -> usize),
        (osa_distance_table(rows, columns, threads), osa_distance),
    ] {
        assert_eq!(got.len(), rows.len() * columns.len());
        for (at, &found) in got.iter().enumerate() {
            let (row, column) = (&rows[at / columns.len()], &columns[at % columns.len()]);
            assert_eq!(found, measure(row, column), "{row:?} and {column:?}");
        }
    }
    rows.len() * columns.len()
}

#[test]
fn many_words_at_once_give_what_one_at_a_time_gives() {
    let alphabets: [Vec<char>; 4] =
        ["ab", "abcdefghijklmnopqrstuvwxyz", "あいうえお漢字語", "a😀b😁é"].map(|letters| letters.chars().collect());
    let lengths = [0, 1, 7, 8, 9, 15, 16, 17, 31, 32, 33, 63, 64, 65];
    let mut seed = 5;
    for letters in &alphabets {
        for &length in &lengths {
            // Not a multiple of any number of lanes.
            let columns = of_length(299, length, letters, &mut seed);
            let mut rows: Vec<String> =
                lengths.iter().flat_map(|&other| of_length(1, other, letters, &mut seed)).collect();
            rows.extend_from_slice(&columns[..3]);
            check(&rows, &columns, 1);
        }
    }
    // Lists of mixed lengths, longer than a block, and turned over.
    let mut pairs = 0;
    for seed in 6..10 {
        let long = words(2500, seed);
        let short = words(23, seed + 100);
        for threads in [1, 0] {
            pairs += check(&short, &long, threads);
            pairs += check(&long, &short, threads);
        }
    }
    assert!(pairs >= 100_000);
}

#[test]
fn a_table_of_words_with_many_kinds_of_characters_is_the_same() {
    let letters: Vec<char> = (0x4e00..0x4f40).filter_map(char::from_u32).collect();
    let mut seed = 5;
    let queries = of_length(40, 3, &letters, &mut seed);
    let choices = of_length(2000, 3, &letters, &mut seed);
    let want: Vec<usize> =
        queries.iter().flat_map(|query| choices.iter().map(move |choice| distance(query, choice))).collect();
    assert_eq!(distance_table(&queries, &choices, 1), want);
}
