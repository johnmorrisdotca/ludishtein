//! The words of the benchmarks, from a fixed seed.

use std::collections::HashSet;

const SEED: u32 = 20261223;
const STARTS: &[&str] =
    &["b", "c", "d", "f", "g", "h", "k", "l", "m", "n", "p", "r", "s", "t", "v", "st", "tr", "ch", "sh", "pl"];
const VOWELS: &[&str] = &["a", "e", "i", "o", "u", "ai", "ou", "ea"];

struct Random(u32);

impl Random {
    fn next(&mut self) -> f64 {
        self.0 = self.0.wrapping_mul(1664525).wrapping_add(1013904223);
        self.0 as f64 / 4294967296.0
    }
    fn below(&mut self, n: usize) -> usize {
        (self.next() * n as f64) as usize
    }
    fn pick<'a, T>(&mut self, from: &'a [T]) -> &'a T {
        &from[self.below(from.len())]
    }
    /// `alphabet` has the letters that can be typed by mistake.
    fn mistype(&mut self, text: &str, edits: usize, alphabet: &[char]) -> String {
        let mut out: Vec<char> = text.chars().collect();
        for _ in 0..edits {
            let at = self.below(out.len() + 1);
            let how = self.next();
            if how < 0.3 && out.len() > 2 {
                if at < out.len() {
                    out.remove(at);
                }
            } else if how < 0.6 || out.is_empty() {
                out.insert(at, *self.pick(alphabet));
            } else if how < 0.85 {
                // After the last letter, a new one goes there.
                let letter = *self.pick(alphabet);
                match out.get_mut(at) {
                    Some(old) => *old = letter,
                    None => out.push(letter),
                }
            } else if at > 0 && at < out.len() {
                out.swap(at - 1, at);
            }
        }
        out.into_iter().collect()
    }
    fn word(&mut self, syllables: usize) -> String {
        let mut out = String::new();
        for _ in 0..syllables {
            out += self.pick(STARTS);
            out += self.pick(VOWELS);
        }
        if self.next() < 0.3 {
            out += self.pick(STARTS);
        }
        out
    }

    fn name(&mut self) -> String {
        let syllables = 1 + self.below(3);
        let first = self.word(syllables);
        let syllables = 2 + self.below(2);
        format!("{first} {}", self.word(syllables))
    }
    fn sentence(&mut self) -> String {
        let words = 8 + self.below(7);
        let one = |random: &mut Random| {
            let syllables = 1 + random.below(3);
            random.word(syllables)
        };
        (0..words).map(|_| one(self)).collect::<Vec<_>>().join(" ")
    }
}

fn small_letters() -> Vec<char> {
    ('a'..='z').collect()
}

/// Pairs of strings of one length: with nothing in common, or a few typing mistakes apart, one for every 16 letters.
pub fn pairs(length: usize, alike: bool, count: usize) -> Vec<(String, String)> {
    let mut random = Random(SEED + length as u32 * 31 + alike as u32);
    let letters = small_letters();
    let text = |random: &mut Random| (0..length).map(|_| *random.pick(&letters)).collect::<String>();
    (0..count)
        .map(|_| {
            let first = text(&mut random);
            let second = if alike { random.mistype(&first, (length >> 4).max(1), &letters) } else { text(&mut random) };
            (first, second)
        })
        .collect()
}

/// A list of different words, and what is typed.
pub struct List {
    pub words: Vec<String>,
    /// Words of the list with one or two typing mistakes, all different, none of them in the list any more.
    pub typed: Vec<String>,
}

/// A list of made-up words.
pub fn list(size: usize) -> List {
    let mut random = Random(SEED + size as u32);
    let mut known = HashSet::new();
    let mut words = Vec::new();
    while words.len() < size {
        let syllables = 1 + random.below(4);
        let word = random.word(syllables);
        if known.insert(word.clone()) {
            words.push(word);
        }
    }
    typed_for(words, known, &mut random)
}

/// The words of a file, one to a line.
pub fn file(path: &str) -> std::io::Result<List> {
    let text = std::fs::read_to_string(path)?;
    let mut known = HashSet::new();
    let words = text.lines().map(|line| line.trim().to_string());
    // A letter beyond the first 65,536 is two units for us and one letter for the others, so the answers would differ.
    let words = words
        .filter(|word| {
            !word.is_empty() && word.chars().all(|letter| letter < '\u{10000}') && known.insert(word.clone())
        })
        .collect();
    Ok(typed_for(words, known, &mut Random(SEED)))
}

fn typed_for(words: Vec<String>, mut known: HashSet<String>, random: &mut Random) -> List {
    const TYPED: usize = 20_000;
    let letters: Vec<char> = if words.iter().all(|word| word.is_ascii()) {
        small_letters()
    } else {
        words.iter().flat_map(|word| word.chars()).collect()
    };
    let mut typed = Vec::new();
    while typed.len() < TYPED {
        let word = random.pick(&words);
        let one = random.mistype(word, 1 + typed.len() % 2, &letters);
        if known.insert(one.clone()) {
            typed.push(one);
        }
    }
    List { words, typed }
}

/// Two-part names, one in ten of them a copy of another with up to three mistakes.
pub fn names(size: usize) -> Vec<String> {
    let mut random = Random(SEED + size as u32 * 7);
    let letters = small_letters();
    let mut words: Vec<String> = Vec::new();
    while words.len() < size {
        if words.len() % 10 == 9 {
            let word = random.pick(&words).clone();
            let edits = random.below(4);
            words.push(random.mistype(&word, edits, &letters));
        } else {
            words.push(random.name());
        }
    }
    words
}

/// The kinds of text that scores are measured with.
pub const TEXTS: [&str; 4] = ["words", "names", "sentences", "paragraphs"];

/// The pairs that the benchmarks for JavaScript, C++ and Python have too. In turn: mistyped, its words in another
/// order, some of its words missing, and another text altogether.
pub fn texts(kind: &str) -> Vec<(String, String)> {
    let mut random = Random(SEED + kind.len() as u32 * 5);
    let letters = small_letters();
    let make = |random: &mut Random| match kind {
        "words" => {
            let syllables = 2 + random.below(2);
            random.word(syllables)
        }
        "names" => random.name(),
        "sentences" => random.sentence(),
        _ => (0..5).map(|_| random.sentence()).collect::<Vec<_>>().join(" "),
    };
    let pair = |i: usize| {
        let one = make(&mut random);
        let words: Vec<&str> = one.split(' ').collect();
        let other = match i % 4 {
            3 => make(&mut random),
            1 if words.len() > 1 => random.mistype(&[&words[1..], &words[..1]].concat().join(" "), 1, &letters),
            2 if words.len() > 2 => {
                let left = words.iter().enumerate().filter(|(at, _)| at % 3 != 1).map(|(_, word)| *word);
                left.collect::<Vec<_>>().join(" ")
            }
            _ => random.mistype(&one, (one.len() * 2 + 12).div_euclid(24).max(1), &letters),
        };
        (one, other)
    };
    (0..1_000).map(pair).collect()
}

/// Names with one typing mistake, and every second of them with its two parts the other way round.
pub fn typed_names(names: &[String]) -> Vec<String> {
    let mut random = Random(SEED + names.len() as u32 * 11);
    let letters = small_letters();
    let one = |i: usize| {
        let name = random.pick(names).clone();
        let name = if i.is_multiple_of(2) { name.split(' ').rev().collect::<Vec<_>>().join(" ") } else { name };
        random.mistype(&name, 1, &letters)
    };
    (0..1_000).map(one).collect()
}
