//! Random strings, the same in every run.

pub struct Random(pub u32);

impl Random {
    pub fn below(&mut self, n: usize) -> usize {
        self.0 = self.0.wrapping_mul(1664525).wrapping_add(1013904223);
        ((u64::from(self.0) * n as u64) >> 32) as usize
    }
    pub fn text(&mut self, alphabet: &[char], low: usize, high: usize) -> String {
        let length = low + self.below(high - low + 1);
        (0..length).map(|_| alphabet[self.below(alphabet.len())]).collect()
    }
    pub fn mistype(&mut self, word: &str, edits: usize, alphabet: &[char]) -> String {
        let mut letters: Vec<char> = word.chars().collect();
        for _ in 0..edits {
            let at = self.below(letters.len() + 1);
            let letter = alphabet[self.below(alphabet.len())];
            match self.below(4) {
                0 if at < letters.len() => drop(letters.remove(at)),
                1 if at < letters.len() => letters[at] = letter,
                2 if at > 0 && at < letters.len() => letters.swap(at - 1, at),
                _ => letters.insert(at, letter),
            }
        }
        letters.into_iter().collect()
    }
}

pub const ALPHABETS: [&str; 6] =
    ["ab", "abcd", "abcdefghijklmnopqrstuvwxyz ", "aeéèbcç\0", "東京都大阪府かがきぎ", "a😀😃🎌漢"];
