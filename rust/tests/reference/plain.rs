//! Every distance and score, worked out as plainly as possible. It shares no code with the crate, whose tests and
//! benchmarks check its results against this.

pub fn table(first: &str, second: &str, swaps: bool) -> usize {
    let (a, b) = (units(first), units(second));
    let mut table = vec![vec![0; b.len() + 1]; a.len() + 1];
    for i in 0..=a.len() {
        for j in 0..=b.len() {
            table[i][j] = if i == 0 || j == 0 {
                i + j
            } else {
                let mut least = (table[i - 1][j] + 1)
                    .min(table[i][j - 1] + 1)
                    .min(table[i - 1][j - 1] + usize::from(a[i - 1] != b[j - 1]));
                if swaps && i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1] {
                    least = least.min(table[i - 2][j - 2] + 1);
                }
                least
            };
        }
    }
    table[a.len()][b.len()]
}

pub fn units(text: &str) -> Vec<u16> {
    text.encode_utf16().collect()
}

/// Lowrance and Wagner's table for edits with swaps of any two letters that end up next to each other.
fn damerau(a: &[u16], b: &[u16]) -> usize {
    let far = a.len() + b.len();
    let mut table = vec![vec![far; b.len() + 2]; a.len() + 2];
    let mut last_row = std::collections::HashMap::new();
    for (i, row) in table.iter_mut().enumerate().skip(1) {
        row[1] = i - 1;
    }
    for j in 0..=b.len() {
        table[1][j + 1] = j;
    }
    for i in 1..=a.len() {
        let mut last_column = 0;
        for j in 1..=b.len() {
            let (row, column) = (last_row.get(&b[j - 1]).copied().unwrap_or(0), last_column);
            let same = a[i - 1] == b[j - 1];
            if same {
                last_column = j;
            }
            table[i + 1][j + 1] = (table[i][j] + usize::from(!same))
                .min(table[i + 1][j] + 1)
                .min(table[i][j + 1] + 1)
                .min(table[row][column] + (i - row - 1) + 1 + (j - column - 1));
        }
        last_row.insert(a[i - 1], i);
    }
    table[a.len() + 1][b.len() + 1]
}

fn common(a: &[u16], b: &[u16]) -> usize {
    let mut row = vec![0; b.len() + 1];
    for letter in a {
        let mut before = 0;
        for j in 1..=b.len() {
            let above = row[j];
            row[j] = if *letter == b[j - 1] { before + 1 } else { above.max(row[j - 1]) };
            before = above;
        }
    }
    row[b.len()]
}

fn jaro(a: &[u16], b: &[u16]) -> f64 {
    let (a, b) = if a.len() > b.len() { (b, a) } else { (a, b) };
    if b.is_empty() {
        return 1.0;
    }
    let range = (b.len() / 2).saturating_sub(1);
    let (mut from_a, mut taken) = (Vec::new(), vec![false; b.len()]);
    for (i, letter) in a.iter().enumerate() {
        let near = i.saturating_sub(range)..b.len().min(i + range + 1);
        if let Some(j) = near.clone().find(|&j| !taken[j] && b[j] == *letter) {
            taken[j] = true;
            from_a.push(*letter);
        }
    }
    if from_a.is_empty() {
        return 0.0;
    }
    let from_b = b.iter().zip(&taken).filter(|(_, &taken)| taken).map(|(letter, _)| letter);
    let moved = from_a.iter().zip(from_b).filter(|(one, other)| one != other).count();
    let pairs = from_a.len() as f64;
    (pairs / a.len() as f64 + pairs / b.len() as f64 + (from_a.len() - moved / 2) as f64 / pairs) / 3.0
}

pub fn ratio(a: &[u16], b: &[u16]) -> f64 {
    let total = a.len() + b.len();
    if total == 0 {
        return 100.0;
    }
    (1.0 - (total - 2 * common(a, b)) as f64 / total as f64) * 100.0
}

/// Every part of the longer text that is as long as the shorter one, and the shorter parts at both of its ends.
fn partial(a: &[u16], b: &[u16]) -> f64 {
    let (short, long) = if a.len() <= b.len() { (a, b) } else { (b, a) };
    if short.is_empty() {
        return if long.is_empty() { 100.0 } else { 0.0 };
    }
    let parts = |short: &[u16], long: &[u16]| {
        let n = short.len();
        let whole = long.windows(n).map(|part| ratio(short, part));
        let ends = (1..n).map(|size| ratio(short, &long[..size]).max(ratio(short, &long[long.len() - size..])));
        whole.chain(ends).fold(0.0, f64::max)
    };
    let best = parts(short, long);
    if short.len() == long.len() {
        best.max(parts(long, short))
    } else {
        best
    }
}

/// The words of a text in order, and those of two texts that only one of them has, each once.
fn words_of(text: &str) -> Vec<String> {
    let mut words: Vec<String> = text.split(' ').filter(|word| !word.is_empty()).map(String::from).collect();
    words.sort_by_key(|word| units(word));
    words
}

fn set(first: &[String], second: &[String], score: fn(&[u16], &[u16]) -> f64) -> (usize, [Vec<u16>; 3], f64) {
    let (mut one, mut other) = (first.to_vec(), second.to_vec());
    one.dedup();
    other.dedup();
    let both: Vec<String> = one.iter().filter(|word| other.contains(word)).cloned().collect();
    one.retain(|word| !both.contains(word));
    other.retain(|word| !both.contains(word));
    let (count, both, one, other) = (both.len(), both.join(" "), one.join(" "), other.join(" "));
    let with = |rest: &str| {
        units(
            if both.is_empty() || rest.is_empty() { [&both, rest].concat() } else { [&both, " ", rest].concat() }
                .as_str(),
        )
    };
    let rests = score(&units(&one), &units(&other));
    (count, [units(&both), with(&one), with(&other)], rests)
}

pub fn winkler(a: &[u16], b: &[u16], weight: f64) -> f64 {
    let alike = jaro(a, b);
    let prefix = a.iter().zip(b).take(4).take_while(|(one, other)| one == other).count() as f64;
    if alike > 0.7 {
        f64::min(1.0, alike + prefix * weight * (1.0 - alike))
    } else {
        alike
    }
}

fn token_set_ratio(one: &[String], other: &[String]) -> f64 {
    let (count, [both, with_one, with_other], rests) = set(one, other, ratio);
    if one.is_empty() || other.is_empty() {
        return 0.0;
    }
    if count == 0 {
        return rests;
    }
    if both.len() == with_one.len() || both.len() == with_other.len() {
        return 100.0;
    }
    // What is in front of both is in common, and the rest is compared by itself.
    let rest = |with: &[u16]| with[both.len() + 1..].to_vec();
    let alike = both.len() + 1 + common(&rest(&with_one), &rest(&with_other));
    let total = with_one.len() + with_other.len();
    let whole = (1.0 - (total - 2 * alike) as f64 / total as f64) * 100.0;
    whole.max(ratio(&both, &with_one)).max(ratio(&both, &with_other))
}

fn partial_token_set_ratio(one: &[String], other: &[String]) -> f64 {
    if one.is_empty() || other.is_empty() {
        return 0.0;
    }
    match set(one, other, partial) {
        (0, _, rests) => rests,
        _ => 100.0,
    }
}

/// The result of the function of the crate with that name.
pub fn score(name: &str, first: &str, second: &str) -> f64 {
    let (a, b) = (units(first), units(second));
    let (shorter, longer) = (a.len().min(b.len()), a.len().max(b.len()));
    let (one, other) = (words_of(first), words_of(second));
    let in_order = || (units(&one.join(" ")), units(&other.join(" ")));
    let sorted = || in_order_ratio(in_order(), ratio);
    let sorted_part = || in_order_ratio(in_order(), partial);
    match name {
        "distance" => table(first, second, false) as f64,
        "osa" => table(first, second, true) as f64,
        "damerau_distance" => damerau(&a, &b) as f64,
        "lcs_length" => common(&a, &b) as f64,
        "indel_distance" => (a.len() + b.len() - 2 * common(&a, &b)) as f64,
        "hamming_distance" => (a.iter().zip(&b).filter(|(one, other)| one != other).count() + longer - shorter) as f64,
        "similarity" if longer == 0 => 1.0,
        "similarity" => 1.0 - table(first, second, false) as f64 / longer as f64,
        "jaro" => jaro(&a, &b),
        "jaro_winkler" => winkler(&a, &b, 0.1),
        "ratio" => ratio(&a, &b),
        "quick_ratio" | "weighted_ratio" if shorter == 0 => 0.0,
        "quick_ratio" => ratio(&a, &b),
        "partial_ratio" => partial(&a, &b),
        "token_sort_ratio" => sorted(),
        "token_set_ratio" => token_set_ratio(&one, &other),
        "token_ratio" => token_set_ratio(&one, &other).max(sorted()),
        "partial_token_sort_ratio" => sorted_part(),
        "partial_token_set_ratio" => partial_token_set_ratio(&one, &other),
        "partial_token_ratio" => partial_token_set_ratio(&one, &other).max(sorted_part()),
        "weighted_ratio" if (longer as f64) < 1.5 * shorter as f64 => {
            ratio(&a, &b).max(0.95 * token_set_ratio(&one, &other).max(sorted()))
        }
        "weighted_ratio" => {
            let scale = if longer <= 8 * shorter { 0.9 } else { 0.6 };
            let any_part = partial_token_set_ratio(&one, &other).max(sorted_part());
            ratio(&a, &b).max(partial(&a, &b) * scale).max(any_part * 0.95 * scale)
        }
        _ => panic!("no such score: {name}"),
    }
}

fn in_order_ratio((one, other): (Vec<u16>, Vec<u16>), score: fn(&[u16], &[u16]) -> f64) -> f64 {
    score(&one, &other)
}
