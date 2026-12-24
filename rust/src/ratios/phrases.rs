//! The words of a text, in order.

use core::cell::OnceCell;
use core::cmp::Ordering;

use crate::distance::shared_start;
use crate::small::Small;
use crate::units::{pack_few, Text, Unit};

/// Whether a letter is white space: what Unicode calls so, and the four separators U+001C to U+001F.
#[inline(always)]
pub(crate) fn is_space<U: Unit>(letter: U) -> bool {
    match letter.code() {
        0x21..=0x84 => false,
        0x20 | 0x09..=0x0d | 0x1c..=0x1f => true,
        0x85 | 0xa0 | 0x1680 | 0x2000..=0x200a | 0x2028 | 0x2029 | 0x202f | 0x205f | 0x3000 => true,
        _ => false,
    }
}

/// Whether a text is one word, with nothing around it.
#[inline(always)]
pub(crate) fn is_word<U: Unit>(text: &[U]) -> bool {
    !text.is_empty() && !text.iter().any(|&letter| is_space(letter))
}

/// Where a word is in a text.
#[derive(Clone, Copy, Default)]
pub(crate) struct Word {
    pub(crate) from: u32,
    pub(crate) to: u32,
    /// Whether it is the same as the word before it.
    pub(crate) again: bool,
}

impl Word {
    #[inline(always)]
    pub(crate) fn len(self) -> usize {
        (self.to - self.from) as usize
    }

    #[inline(always)]
    pub(crate) fn of<U>(self, text: &[U]) -> &[U] {
        &text[self.from as usize..self.to as usize]
    }
}

/// The words of a text in alphabetical order.
pub(crate) struct Phrase<'a, U: Unit> {
    /// The words with one space between them.
    pub(crate) text: Text<'a, U>,
    pub(crate) words: &'a [Word],
    /// A bit for each word. Texts that share none of them share no word.
    pub(crate) marks: u64,
    /// Whether any word comes twice.
    pub(crate) repeats: bool,
}

impl<U: Unit> Clone for Phrase<'_, U> {
    fn clone(&self) -> Self {
        *self
    }
}

impl<U: Unit> Copy for Phrase<'_, U> {}

impl<U: Unit> Phrase<'_, U> {
    #[inline(always)]
    fn word(&self, i: usize) -> &[U] {
        self.words[i].of(self.text.letters)
    }

    /// How long the words are when each is taken once.
    pub(crate) fn distinct(&self) -> usize {
        if !self.repeats {
            return self.text.len();
        }
        let once = self.words.iter().filter(|word| !word.again);
        once.map(|word| word.len() + 1).sum::<usize>().saturating_sub(1)
    }

    /// The place of the next word that is not the same as this one.
    #[inline(always)]
    fn skip(&self, mut word: usize) -> usize {
        word += 1;
        while word < self.words.len() && self.words[word].again {
            word += 1;
        }
        word
    }
}

/// Which of two words comes first.
#[inline(always)]
fn order<U: Unit>(a: &[U], b: &[U]) -> Ordering {
    let same = shared_start(a, b);
    if same < a.len().min(b.len()) {
        return a[same].code().cmp(&b[same].code());
    }
    a.len().cmp(&b.len())
}

#[inline(always)]
fn mark_of<U: Unit>(word: &[U]) -> u64 {
    let mixed = (word[0].code() * 31 + word[word.len() - 1].code()) * 31 + word.len();
    1 << ((mixed as u32).wrapping_mul(0x9e37_79b1) >> 26)
}

/// Holds what a `Phrase` points at.
pub(crate) struct Sorted<U> {
    pub(crate) letters: Small<U, 64>,
    pub(crate) words: Small<Word, 8>,
    pub(crate) marks: u64,
    pub(crate) repeats: bool,
}

impl<U: Unit> Sorted<U> {
    pub(crate) fn of(text: &[U]) -> Self {
        assert!(text.len() < u32::MAX as usize, "the string is too long");
        // Each word with its first letters as one number: most comparisons need no more than that.
        let mut found = Small::<(u64, Word), 8>::new();
        let mut i = 0;
        while i < text.len() {
            if is_space(text[i]) {
                i += 1;
                continue;
            }
            let from = i;
            while i < text.len() && !is_space(text[i]) {
                i += 1;
            }
            let key = U::in_order(pack_few(&text[from..i]));
            found.push((key, Word { from: from as u32, to: i as u32, again: false }));
        }
        let (mut letters, mut words) = (Small::new(), Small::new());
        found.sort_unstable_by(|(key, word), (other_key, other)| {
            key.cmp(other_key).then_with(|| order(word.of(text), other.of(text)))
        });
        let (mut marks, mut repeats) = (0, false);
        for (i, &(key, place)) in found.iter().enumerate() {
            let word = place.of(text);
            let mut again = false;
            if i > 0 {
                letters.push(U::SPACE);
                again = found[i - 1].0 == key && found[i - 1].1.of(text) == word;
            }
            let from = letters.len() as u32;
            letters.extend(word);
            words.push(Word { from, to: letters.len() as u32, again });
            marks |= mark_of(word);
            repeats |= again;
        }
        Self { letters, words, marks, repeats }
    }

    #[inline(always)]
    pub(crate) fn phrase(&self) -> Phrase<'_, U> {
        Phrase { text: Text::of(&self.letters), words: &self.words, marks: self.marks, repeats: self.repeats }
    }
}

/// The words that only one of two texts has, each once and in order, and how long those of both are with a space
/// between.
pub(crate) struct Compared<'a, U: Unit> {
    pub(crate) both: usize,
    pub(crate) first: Text<'a, U>,
    pub(crate) second: Text<'a, U>,
    /// Whether `first` and `second` are all the words there are.
    pub(crate) whole: bool,
}

/// Room for the letters of a `Compared`.
pub(crate) type Rest<U> = (Small<U, 64>, Small<U, 64>);

fn add<U: Unit>(into: &mut Small<U, 64>, word: &[U]) {
    if !into.is_empty() {
        into.push(U::SPACE);
    }
    into.extend(word);
}

#[inline]
pub(crate) fn compare<'a, U: Unit>(
    first: &Phrase<'a, U>,
    second: &Phrase<'a, U>,
    rest: &'a mut Rest<U>,
) -> Compared<'a, U> {
    if first.marks & second.marks == 0 && !first.repeats && !second.repeats {
        return Compared { both: 0, first: first.text, second: second.text, whole: true };
    }
    let (firsts, seconds) = rest;
    let (mut both, mut i, mut j) = (0, 0, 0);
    while i < first.words.len() && j < second.words.len() {
        let which = order(first.word(i), second.word(j));
        match which {
            Ordering::Less => add(firsts, first.word(i)),
            Ordering::Greater => add(seconds, second.word(j)),
            Ordering::Equal => both += first.words[i].len() + usize::from(both > 0),
        }
        if which.is_le() {
            i = first.skip(i);
        }
        if which.is_ge() {
            j = second.skip(j);
        }
    }
    while i < first.words.len() {
        add(firsts, first.word(i));
        i = first.skip(i);
    }
    while j < second.words.len() {
        add(seconds, second.word(j));
        j = second.skip(j);
    }
    let whole = both == 0 && firsts.len() == first.text.len() && seconds.len() == second.text.len();
    Compared { both, first: Text::of(firsts), second: Text::of(seconds), whole }
}

/// A text that is compared by itself and by its words. Those are looked for when they are first needed, unless they
/// were made ready beforehand.
pub(crate) struct Side<'a, U: Unit> {
    pub(crate) text: Text<'a, U>,
    ready: Option<Phrase<'a, U>>,
    own: OnceCell<Sorted<U>>,
}

impl<'a, U: Unit> Side<'a, U> {
    #[inline(always)]
    pub(crate) fn of(letters: &'a [U]) -> Self {
        Side { text: Text::of(letters), ready: None, own: OnceCell::new() }
    }

    #[inline(always)]
    pub(crate) fn ready(text: Text<'a, U>, words: Option<Phrase<'a, U>>) -> Self {
        Side { text, ready: words, own: OnceCell::new() }
    }

    #[inline(always)]
    pub(crate) fn words(&self) -> Phrase<'_, U> {
        match self.ready {
            Some(words) => words,
            None => self.own.get_or_init(|| Sorted::of(self.text.letters)).phrase(),
        }
    }

    /// Whether it is one word, with nothing around it.
    #[inline(always)]
    pub(crate) fn is_word(&self) -> bool {
        match self.ready {
            Some(words) => words.words.len() == 1 && words.text.len() == self.text.len(),
            None => is_word(self.text.letters),
        }
    }
}
