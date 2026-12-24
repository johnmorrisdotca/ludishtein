//! The best part of the longer of two texts.

use alloc::vec;
use alloc::vec::Vec;

use crate::blocks::Blocks;
use crate::measures::{grow, grown};
use crate::places::{low_bits, with_places, Places};
use crate::units::{Text, Unit};

/// The score, 0 to 100, of two texts that have `common` letters in common and `total` between them.
#[inline(always)]
pub(crate) fn percent(common: usize, total: usize) -> f64 {
    if total == 0 {
        return 100.0;
    }
    (1.0 - (total - 2 * common) as f64 / total as f64) * 100.0
}

/// A part of the longer of two texts, and its score.
#[derive(Clone, Copy)]
pub(crate) struct Part {
    pub(crate) score: f64,
    pub(crate) start: usize,
    pub(crate) end: usize,
    /// Whether the text is the first one. Of two texts of one length it can be either.
    pub(crate) of_first: bool,
}

// A part is as long as the shorter text, or shorter where it is cut off by an end of the longer one. Going through a
// stretch of the longer text once gives the longest common subsequence with all of it, and no part inside the stretch
// can have a longer one. So the stretch is made longer until it has more than the best part, and the parts it has gone
// past are done.

/// The most letters a full part of `n` can have in common without being better than the best one.
#[inline(always)]
fn enough(best: f64, n: usize) -> usize {
    (best * n as f64 / 100.0 + 1e-9) as usize
}

/// The subsequence of the word and one more letter. Bits above the word are always 1, so whatever grows at its end is
/// carried out at the top.
#[inline(always)]
fn step(rest: &mut u64, same: u64) -> bool {
    let same = same & *rest;
    let (sum, grew) = rest.overflowing_add(same);
    *rest = sum | (*rest & !same);
    grew
}

/// For `a` of 1 to 64 letters, and no longer than `b`.
#[inline(always)]
fn one_word<U: Unit>(places: impl Fn(U) -> u64, a: &[U], b: &[U], best: &mut Part) {
    let (n, m) = (a.len(), b.len());
    let used = low_bits(n);
    let places = |letter: U| places(letter) & used;
    let mut rest = !0;
    let mut got = 0;
    // The parts that begin where the longer text begins.
    for (j, &letter) in b[..n].iter().enumerate() {
        if step(&mut rest, places(letter)) {
            got += 1;
            let score = percent(got, n + j + 1);
            if score > best.score {
                *best = Part { score, start: 0, end: j + 1, of_first: false };
            }
        }
    }
    let mut j = n;
    let mut limit = enough(best.score, n);
    while limit < n {
        while j < m && got <= limit {
            got += usize::from(step(&mut rest, places(b[j])));
            j += 1;
        }
        if got <= limit {
            break;
        }
        // Only a part that ends here can be better.
        rest = !0;
        for &letter in &b[j - n..j] {
            step(&mut rest, places(letter));
        }
        got = rest.count_zeros() as usize;
        if got > limit {
            *best = Part { score: percent(got, n * 2), start: j - n, end: j, of_first: false };
            limit = got;
        }
    }
    if percent(got, n + got) > best.score {
        last_parts(a, b, best);
    }
}

/// The parts that end where the longer text ends, by going through both texts from the back.
#[inline(never)]
fn last_parts<U: Unit>(a: &[U], b: &[U], best: &mut Part) {
    let (n, m) = (a.len(), b.len());
    let mut back = [U::default(); 64];
    for (to, &from) in back.iter_mut().zip(a.iter().rev()) {
        *to = from;
    }
    with_places!(U, &back[..n], |places| {
        let used = low_bits(n);
        let mut rest = !0;
        let mut got = 0;
        let mut found = false;
        for size in 1..n {
            if step(&mut rest, places(b[m - size]) & used) {
                got += 1;
                let score = percent(got, n + size);
                if score > best.score || found && score == best.score {
                    *best = Part { score, start: m - size, end: m, of_first: false };
                    found = true;
                }
            }
        }
    });
}

/// Whether `common` letters of `total` can score `best` or more. Rounding is left to `percent`.
#[inline(always)]
fn near(best: f64, common: usize, total: usize) -> bool {
    common as f64 * 200.0 >= best * total as f64 - 1e-6
}

/// Of the parts that start or stop at one end of a text, from the longest down, the size of the best one if it is
/// better than the best so far, otherwise 0. `gains` has where the `got` letters in common came in. Of two with the
/// same score it takes the longer, or with `least` the shorter.
fn at_end(gains: &[u8], mut got: usize, least: bool, best: &mut f64) -> usize {
    let n = gains.len();
    let mut size = 0;
    for i in (1..=n).rev() {
        if !near(*best, i, n + i) {
            break;
        }
        if near(*best, got, n + i) {
            let score = percent(got, n + i);
            if score > *best || least && size > 0 && score == *best {
                (*best, size) = (score, i);
            }
        }
        got -= gains[i - 1] as usize;
    }
    size
}

/// Where the subsequence gets longer along the word, from the column as it is.
fn along_word(column: &[u64], n: usize) -> Vec<u8> {
    (0..n).map(|i| (!column[i / 64] >> (i % 64)) as u8 & 1).collect()
}

/// For `a` of more than 64 letters, and no longer than `b`.
fn many_words<U: Unit>(a: &[U], b: &[U], exact: bool, best: &mut Part) {
    let (n, m) = (a.len(), b.len());
    let mut column = vec![!0u64; n.div_ceil(64)];
    let mut gains = vec![0; n];

    // The last full part and the shorter ones at the end come first, because with a good score at hand most parts in
    // between need no look.
    {
        let (word, text): (Vec<U>, Vec<U>) =
            (a.iter().rev().copied().collect(), b[m - n..].iter().rev().copied().collect());
        grow(&Blocks::of(&word), &mut column, &text, &mut gains);
    }
    let last = at_end(&gains, grown(&column), false, &mut best.score);
    if last > 0 {
        (best.start, best.end) = (m - last, m);
    }
    // Two texts of one length: the column has the parts of the first text that all of the second is compared with.
    let last_gains = if n == m { along_word(&column, n) } else { Vec::new() };
    // Of two parts with the same score the first counts, so when the place matters, one that is just as good still
    // wins.
    let back_best = best.score;
    if exact && last > 0 {
        best.score -= 1e-6;
    }

    let places = Blocks::of(a);
    column.fill(!0);
    grow(&places, &mut column, &b[..n], &mut gains);
    let mut got = grown(&column);
    let first = at_end(&gains, got, true, &mut best.score);
    if first > 0 {
        (best.start, best.end) = (0, first);
    }
    let mut found = first > 0;
    let mut limit = enough(best.score, n);
    // The full parts between the first and the last.
    let mut j = n;
    let mut work = 0u64;
    while j + 1 < m && limit < n {
        let count = (m - 1 - j).min(if got <= limit { 2 * (limit - got) + 2 } else { 1 });
        gains.clear();
        gains.resize(count, 0);
        grow(&places, &mut column, &b[j..j + count], &mut gains);
        let mut passed = 0;
        while passed < count && got <= limit {
            got += gains[passed] as usize;
            passed += 1;
        }
        j += passed;
        if got <= limit {
            continue;
        }
        // Starting afresh at nearly every place, as with a text of one letter in one of two, would take a step for each
        // word of the column as many times as the longer text has cells. What is left is then done in a step for each
        // cell.
        work += (n + count) as u64 * column.len() as u64;
        if work > n as u64 * m as u64 {
            let from = j - n;
            every_part(a, &b[from..m - 1], |common, place| {
                if common > limit {
                    *best = Part {
                        score: percent(common, n * 2),
                        start: from + place,
                        end: from + place + n,
                        of_first: false,
                    };
                    (found, limit) = (true, common);
                }
            });
            break;
        }
        column.fill(!0);
        grow(&places, &mut column, &b[j - n..j], &mut []);
        got = grown(&column);
        if got > limit {
            *best = Part { score: percent(got, n * 2), start: j - n, end: j, of_first: false };
            (found, limit) = (true, got);
        }
    }
    if !found {
        best.score = back_best;
    }
    if n != m {
        return;
    }
    let first_of_word = at_end(&along_word(&column, n), got, true, &mut best.score);
    let last_of_word = at_end(&last_gains, got, false, &mut best.score);
    if first_of_word + last_of_word > 0 {
        (best.start, best.end) = if last_of_word > 0 { (n - last_of_word, n) } else { (0, first_of_word) };
        best.of_first = true;
    }
}

/// How long the longest common subsequence is of `a` and each part of `b` as long as `a`. `found` is asked for each
/// place of `b` in turn.
///
/// It takes a step for each cell of the table and no more, whatever the texts are (Alves, Cáceres and Song, 2008). A
/// line starts at the top of each column and goes down. Two lines that meet for the first time in a cell without a
/// match cross, and otherwise they turn away from each other. In any stretch of `b`, the letters in common are as many
/// as the lines that start in the stretch and do not end in it.
fn every_part<U: Unit>(a: &[U], b: &[U], mut found: impl FnMut(usize, usize)) {
    let (n, m) = (a.len(), b.len());
    // For each column, where the line that comes down it started, counted from 1. The lines from the left are all 0.
    let mut starts: Vec<usize> = (1..=m).collect();
    for &letter in a {
        let mut across = 0;
        for (down, &other) in starts.iter_mut().zip(b) {
            let turns = letter == other || *down < across;
            // Without a branch, because no processor can guess this one.
            let turned = (*down ^ across) & usize::from(turns).wrapping_neg();
            *down ^= turned;
            across ^= turned;
        }
    }
    // The line that ends in column j lies in the parts that start after j - n and not after the line does.
    let mut changes = vec![0isize; m + 1];
    for (j, &start) in starts.iter().enumerate() {
        let from = (j + 1).saturating_sub(n);
        if start > from {
            changes[from] += 1;
            changes[start] -= 1;
        }
    }
    let mut inside = 0;
    for (place, change) in changes[..=m - n].iter().enumerate() {
        inside += change;
        found(n - inside as usize, place);
    }
}

fn part_into<U: Unit>(short: Text<U>, long: Text<U>, exact: bool, best: &mut Part) {
    let (a, b) = (short.letters, long.letters);
    if let Some(places) = short.places {
        return one_word(|letter| places.at(letter), a, b, best);
    }
    if a.len() > 64 {
        return many_words(a, b, exact, best);
    }
    with_places!(U, a, |places| one_word(places, a, b, best));
}

/// The best score of the shorter text with any part of the longer, or `above` when none is better than that. For two
/// texts of one length, a part of either one counts, and one of the second goes first. Only with `exact` is the place
/// that of the first of several parts with the same score.
pub(crate) fn partial<U: Unit>(first: Text<U>, second: Text<U>, above: f64, exact: bool) -> Part {
    let (n, m) = (first.len(), second.len());
    if n == 0 || m == 0 {
        return Part { score: if n == m { 100.0 } else { above }, start: 0, end: 0, of_first: n > m };
    }
    let mut best = Part { score: above, start: 0, end: 0, of_first: false };
    if n <= m {
        part_into(first, second, exact, &mut best);
    }
    if n > m || n == m && n <= 64 && best.score < 100.0 {
        let before = best.score;
        part_into(second, first, exact, &mut best);
        best.of_first = n > m || best.score > before;
    }
    best
}
