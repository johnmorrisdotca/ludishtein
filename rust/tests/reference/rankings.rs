//! The entries of a list with the highest scores.

use ludishtein_match::*;

use crate::random::Random;
use crate::scores::SCORES;

/// Holds every way of ranking a list to the scores of all its entries.
fn check_ranking(list: &[String], queries: &[String]) {
    for (scorer, _, score) in SCORES {
        let ranker = Ranker::with_options(list, RankOptions::new().score(scorer));
        assert_eq!((ranker.len(), ranker.is_empty()), (list.len(), list.is_empty()));
        for typed in queries {
            let mut all: Vec<Ranked> =
                list.iter().enumerate().map(|(index, entry)| Ranked { index, score: score(typed, entry) }).collect();
            all.sort_by(|one, other| other.score.partial_cmp(&one.score).unwrap().then(one.index.cmp(&other.index)));
            let middle = all.get(all.len() / 9).map(|one| one.score);
            for minimum in [None, middle, all.first().map(|one| one.score), Some(-1.0), Some(200.0)] {
                let enough = all.iter().filter(|one| minimum.map_or(true, |minimum| one.score >= minimum)).count();
                assert_eq!(
                    ranker.best(typed, minimum),
                    all[..enough].first().copied(),
                    "{scorer:?} {typed:?} {minimum:?}"
                );
                for count in [0, 1, 2, 7, usize::MAX] {
                    let right = &all[..enough.min(count)];
                    assert_eq!(ranker.search(typed, count, minimum), right, "{scorer:?} {typed:?} {count} {minimum:?}");
                }
            }
        }
    }
}

#[test]
fn rankings() {
    let mut random = Random(12);
    let letters = [
        "abcdefgh ",
        "ab ",
        "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-' ",
        "aeéèbcç\0 ",
        "東京都大阪府かがきぎ \u{3000}",
        "a😀😃🎌漢 ",
    ];
    for alphabet in letters {
        let alphabet: Vec<char> = alphabet.chars().collect();
        for (size, low, high) in
            [(0, 0, 0), (1, 0, 5), (300, 0, 12), (300, 8, 20), (60, 14, 40), (40, 60, 68), (20, 100, 200)]
        {
            let mut list: Vec<String> = Vec::new();
            while list.len() < size {
                let entry = if list.len() > 4 && random.below(3) == 0 {
                    let (from, edits) = (random.below(list.len()), random.below(4));
                    random.mistype(&list[from], edits, &alphabet)
                } else {
                    random.text(&alphabet, low, high)
                };
                list.push(entry);
            }
            let mut queries = vec![
                String::new(),
                " ".into(),
                "漢字 a".into(),
                "a\u{a0}b".into(),
                random.text(&alphabet, 0, high + 3),
            ];
            for entry in list.iter().step_by(size / 4 + 1) {
                let edits = 1 + random.below(3);
                queries.push(random.mistype(entry, edits, &alphabet));
                queries.push(entry.split(' ').rev().collect::<Vec<_>>().join(" "));
            }
            check_ranking(&list, &queries);
        }
    }
}

// More of one length than are compared side by side at once, a list that has every ASCII character, and one that
// repeats itself.
#[test]
fn unusual_rankings() {
    let mut random = Random(13);
    let alphabet: Vec<char> = "abcdefghij".chars().collect();
    let mut list: Vec<String> = (0..9000).map(|_| random.text(&alphabet, 9, 9)).collect();
    let queries = [list[8999].clone(), random.mistype(&list[5000], 2, &alphabet)];
    list.push((0..128u8).map(char::from).collect());
    check_ranking(&list, &queries);
    check_ranking(&vec!["the same words".to_string(); 70], &["same the".to_string(), "words words the".to_string()]);
}

// A list that is all ASCII and has U+0000 in it, asked for words with white space between them that is not ASCII. The
// entry that is as good as can be has more letters than are compared side by side.
#[test]
fn white_space_that_no_entry_has() {
    let word = |letter: char| String::from(letter).repeat(26);
    let words = [word('a'), word('b'), word('c')];
    let list = ["\0".to_string(), words.join(" "), words.concat()];
    check_ranking(&list, &[words.join("\u{a0}"), words.join("\u{3000}")]);
}

#[test]
fn ranking_with_your_own_function() {
    let list = ["V8W 1P6", "v5k 0a1", "V5K 0A1"];
    let near = |query: &str, code: &str| -(hamming_distance(query, code) as f64);
    let ranker = Ranker::with_options(&list, RankOptions::new().score_with(near).normalize(|text| text.to_uppercase()));
    assert_eq!(ranker.search("v5k 0a2", usize::MAX, -1.0), [1, 2].map(|index| Ranked { index, score: -1.0 }));
    let never = Ranker::with_options(&list, RankOptions::new().score_with(|_, _| f64::NAN));
    assert_eq!(never.best("V8W 1P6", None), None);
    assert!(format!("{ranker:?}").contains("your own function"));
    assert!(std::panic::catch_unwind(|| Ranker::new(&list).best("V8W 1P6", f64::NAN)).is_err());
}
