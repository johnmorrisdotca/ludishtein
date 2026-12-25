//! The calls that share their work over threads give what one thread gives, in the same order.
#![cfg(feature = "threads")]

use ludishtein::{distance, osa_distance, score_table, MatchOptions, Matcher};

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
