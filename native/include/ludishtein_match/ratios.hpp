// The scores from 0 to 100 for whole phrases.
#pragma once

#include "phrases.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

struct Part {
    double score = 0;
    std::size_t start = 0, stop = 0;  // In the longer string.
    bool of_first = false;            // Whether that is the first one. Of two strings of one length it can be either.
};

// A part is as long as the shorter string, or shorter where it is cut off by an end of the longer one. Going through a
// stretch of the longer string once gives the longest common subsequence with all of it, and no part inside the stretch
// can have a longer one. So the stretch is made longer until it has more than the best part, and the parts it has gone
// past are done.

// The most characters a full part of `n` can have in common without being better than the best one.
LUDISHTEIN_INLINE std::size_t enough(double best, std::size_t n) {
    return static_cast<std::size_t>(best * static_cast<double>(n) / 100 + 1e-9);
}

// The parts that end where the longer string ends, by going through both strings from the back.
template <class A, class B>
void last_parts(const A* a, std::size_t n, const B* b, std::size_t m, Part& best) {
    A pattern[64];
    B text[64];
    std::reverse_copy(a, a + n, pattern);
    std::reverse_copy(b + (m - n), b + m, text);
    Places<A>(pattern, n, text, n).use([&](const auto& places) {
        std::uint64_t rest = ~std::uint64_t{0};
        std::size_t got = 0;
        bool found = false;
        for (std::size_t size = 1; size < n; ++size) {
            const std::uint64_t same = places(text[size - 1]) & rest;
            const std::uint64_t sum = rest + same;
            const bool grew = sum < rest;
            rest = sum | (rest - same);
            if (!grew) continue;
            const double score = percent(++got, n + size);
            if (score > best.score || (found && score == best.score)) best = {score, m - size, m}, found = true;
        }
    });
}

template <class Peq, class A, class B>
LUDISHTEIN_INLINE void part_one_word(const Peq& peq, const A* a, std::size_t n, const B* b, std::size_t m, Part& best) {
    std::uint64_t rest = ~std::uint64_t{0};
    std::size_t got = 0, j = 0;
    // Bits above the pattern are always 1, so whatever grows at its end carries out at the top.
    const auto step = [&](B letter) {
        const std::uint64_t same = peq(letter) & rest;
        const std::uint64_t sum = rest + same;
        const bool grew = sum < rest;
        rest = sum | (rest - same);
        return grew;
    };
    // The parts that begin where the longer string begins.
    for (; j < n; ++j) {
        if (!step(b[j])) continue;
        const double score = percent(++got, n + j + 1);
        if (score > best.score) best = {score, 0, j + 1};
    }
    std::size_t limit = enough(best.score, n);
    while (limit < n) {
        for (; j < m && got <= limit; ++j) got += step(b[j]);
        if (got <= limit) break;
        // Only a part that ends here can be better.
        const std::size_t from = j - n;
        rest = ~std::uint64_t{0};
        for (j = from; j < from + n; ++j) {
            const std::uint64_t same = peq(b[j]) & rest;
            rest = (rest + same) | (rest - same);
        }
        got = ones(~rest);
        if (got > limit) best = {percent(got, n * 2), from, j}, limit = got;
    }
    if (percent(got, n + got) > best.score) last_parts(a, n, b, m, best);
}

// Whether `common` characters of `total` can score `best` or more. Rounding is left to `percent`.
LUDISHTEIN_INLINE bool can_reach(double best, std::size_t common, std::size_t total) {
    return static_cast<double>(common) * 200 >= best * static_cast<double>(total) - 1e-6;
}

// Of the parts that start or stop at one end of a string, from the longest down, the size of the best one if it is
// better than the best so far, otherwise 0. `gains` has where the `got` characters in common came in. Of two with the
// same score it takes the longer, or with `least` the shorter.
inline std::size_t at_end(const std::uint8_t* gains, std::size_t got, std::size_t n, bool least, double& best) {
    std::size_t size = 0;
    for (std::size_t i = n; i > 0 && can_reach(best, i, n + i); got -= gains[--i]) {
        if (!can_reach(best, got, n + i)) continue;
        const double score = percent(got, n + i);
        if (score > best || (least && size > 0 && score == best)) best = score, size = i;
    }
    return size;
}

// Where the subsequence gets longer along the pattern, from the column as it is.
inline void along_pattern(const std::uint64_t* state, std::size_t n, std::uint8_t* into) {
    for (std::size_t i = 0; i < n; ++i) into[i] = static_cast<std::uint8_t>((~state[i / 64] >> (i % 64)) & 1);
}

template <class A, class B>
void part_many_words(const A* a, std::size_t n, const B* b, std::size_t m, bool exact, Part& best) {
    const std::size_t words = (n + 63) / 64;
    const Room<std::uint64_t, 54> column(words);
    const Room<std::uint8_t, 55> gains(m);
    const Room<std::uint8_t, 56> last_gains(n);
    std::uint64_t* const state = column.data();
    std::uint8_t* const steps = gains.data();
    const auto clear = [&] { std::fill_n(state, words, ~std::uint64_t{0}); };

    // The last full part and the shorter ones at the end come first, because with a good score at hand most parts in
    // between need no look.
    std::size_t got;
    {
        const Room<A, 57> pattern(n);
        const Room<B, 58> text(n);
        std::reverse_copy(a, a + n, pattern.data());
        std::reverse_copy(b + (m - n), b + m, text.data());
        const Grid<16> back(pattern.data(), n, text.data(), n);
        clear();
        grow(back, state, words, 0, n, steps);
        got = grown(state, words);
    }
    const std::size_t last = at_end(steps, got, n, false, best.score);
    if (last > 0) best.start = m - last, best.stop = m;
    // Two strings of one length: the column has the parts of the first string that all of the second is compared with.
    if (n == m) along_pattern(state, n, last_gains.data());
    // Of two parts with the same score the first counts, so when the position matters, one that is just as good still
    // wins.
    const double back_best = best.score;
    if (exact && last > 0) best.score -= 1e-6;

    const Grid<13> peq(a, n, b, m);
    clear();
    grow(peq, state, words, 0, n, steps);
    got = grown(state, words);
    const std::size_t first = at_end(steps, got, n, true, best.score);
    if (first > 0) best.start = 0, best.stop = first;
    bool found = first > 0;
    std::size_t limit = enough(best.score, n);
    // The full parts between the first and the last.
    for (std::size_t j = n; j + 1 < m && limit < n;) {
        const std::size_t count = std::min(m - 1 - j, got <= limit ? 2 * (limit - got) + 2 : 1);
        grow(peq, state, words, j, j + count, steps);
        std::size_t passed = 0;
        for (; passed < count && got <= limit; ++passed) got += steps[passed];
        j += passed;
        if (got <= limit) continue;
        clear();
        grow(peq, state, words, j - n, j);
        got = grown(state, words);
        if (got > limit) best = {percent(got, n * 2), j - n, j}, found = true, limit = got;
    }
    if (!found) best.score = back_best;
    if (n != m) return;
    along_pattern(state, n, steps);
    const std::size_t first_of_pattern = at_end(steps, got, n, true, best.score);
    const std::size_t last_of_pattern = at_end(last_gains.data(), got, n, false, best.score);
    if (first_of_pattern + last_of_pattern == 0) return;
    best.start = last_of_pattern > 0 ? n - last_of_pattern : 0;
    best.stop = last_of_pattern > 0 ? n : first_of_pattern;
    best.of_first = true;
}

template <class A, class B>
void part_into(const Pattern<A>& shorter, const Pattern<B>& longer, bool exact, Part& best) {
    const A* const a = shorter.letters.data();
    const B* const b = longer.letters.data();
    const std::size_t n = shorter.size(), m = longer.size();
    if (n > 64) return part_many_words(a, n, b, m, exact, best);
    const auto work = [&](const auto& places) { part_one_word(places, a, n, b, m, best); };
    if (shorter.places != nullptr) shorter.places->use(work);
    else Places<A>(a, n, b, m).use(work);
}

// The best score of the shorter string with any part of the longer, or `above` when none is better than that. For two
// strings of one length, a part of either one counts, and one of the second goes first. Only with `exact` is the
// position that of the first of several parts with the same score.
template <class A, class B>
Part partial(const Pattern<A>& first, const Pattern<B>& second, double above = 0, bool exact = false) {
    const std::size_t n = first.size(), m = second.size();
    if (n == 0 || m == 0) return {n == m ? 100 : above, 0, 0, n > m};
    Part best{above, 0, 0};
    if (n <= m) part_into(first, second, exact, best);
    if (n > m || (n == m && n <= 64 && best.score < 100)) {
        const double before = best.score;
        part_into(second, first, exact, best);
        best.of_first = n > m || best.score > before;
    }
    return best;
}

template <class A, class B>
double ratio_of(const Pattern<A>& a, const Pattern<B>& b) {
    return percent(common(a, b), a.size() + b.size());
}

// The words of both strings count as one string that each of the two has more to add to.
template <class A, class B>
double set_score(const Compared<A, B>& compared) {
    const std::size_t both = compared.both, one = compared.first.size(), other = compared.second.size();
    if (one == 0 || other == 0) return both == 0 ? 0 : 100;
    const std::size_t alike = common(compared.first, compared.second);
    if (both == 0) return percent(alike, one + other);
    return std::max(percent(both + 1 + alike, 2 * (both + 1) + one + other),
                    percent(both, 2 * both + 1 + std::min(one, other)));
}

template <class A, class B>
double any_order_score(const Phrase<A>& first, const Phrase<B>& second) {
    const Comparison<60, A, B> compared(first, second);
    const double in_order = ratio_of(first.pattern(), second.pattern());
    // With no word in common and none twice, the two are the same comparison.
    return compared->whole ? in_order : std::max(in_order, set_score(*compared));
}

// These, and `weighted`, give the score, or any lower one than that when it is not above `above`.
template <class A, class B>
double part_set_score(const Phrase<A>& first, const Phrase<B>& second, double above = 0) {
    const Comparison<60, A, B> compared(first, second);
    if (compared->both > 0) return 100;
    if (compared->first.size() == 0 || compared->second.size() == 0) return 0;
    return partial(compared->first, compared->second, above).score;
}

template <class A, class B>
double any_part_score(const Phrase<A>& first, const Phrase<B>& second, double above = 0) {
    const Comparison<60, A, B> compared(first, second);
    if (compared->both > 0) return 100;
    const double in_order = partial(first.pattern(), second.pattern(), above).score;
    if (compared->whole) return in_order;
    return partial(compared->first, compared->second, in_order).score;
}

// A string that is compared by itself and by its words. Those are looked for when they are first needed, unless they
// were made ready beforehand.
template <class C>
class Side {
public:
    explicit Side(Pattern<C> text) : text_(text) {}  // For the measures that never ask for the words.
    Side(Pattern<C> text, bool bytes, Splitter<C>& splitter) : text_(text), bytes_(bytes), splitter_(&splitter) {}
    Side(Pattern<C> text, const Phrase<C>& phrase) : text_(text), phrase_(phrase) {}

    const Pattern<C>& text() const { return text_; }
    const Phrase<C>& words() {
        if (splitter_ != nullptr) phrase_ = splitter_->read(text_.letters, bytes_), splitter_ = nullptr;
        return phrase_;
    }

private:
    Pattern<C> text_;
    bool bytes_ = false;
    Splitter<C>* splitter_ = nullptr;
    Phrase<C> phrase_;
};

// Whether `weighted` compares two strings as a whole, and not a part of the longer one.
LUDISHTEIN_INLINE bool of_a_length(std::size_t n, std::size_t m) {
    return static_cast<double>(std::max(n, m)) < static_cast<double>(std::min(n, m)) * 1.5;
}
LUDISHTEIN_INLINE double part_scale(std::size_t n, std::size_t m) {
    return std::max(n, m) <= std::min(n, m) * 8 ? 0.9 : 0.6;
}

template <class A, class B>
double weighted(Side<A>& first, Side<B>& second, double above = 0) {
    const std::size_t n = first.text().size(), m = second.text().size();
    if (n == 0 || m == 0) return 0;
    const auto single = [&] {
        return first.words().letters.size() == n && first.words().words.size() == 1 &&
               second.words().letters.size() == m && second.words().words.size() == 1;
    };
    if (of_a_length(n, m)) {
        const double plain = ratio_of(first.text(), second.text());
        // Two single words are the same comparison in any order.
        if (plain >= 95 || single()) return plain;
        return std::max(plain, any_order_score(first.words(), second.words()) * 0.95);
    }
    const double scale = part_scale(n, m);
    // A little under a score that is already sure of its position, so that rounding never puts a worse one above it.
    const auto under = [](double score, double weight) { return score / weight - 1e-9; };
    const bool one_each = single();
    double best = above;
    // Strings that share a word have most of their score at once, and the rest is then soon ruled out.
    if (!one_each && (first.words().marks & second.words().marks) != 0 &&
        Comparison<60, A, B>(first.words(), second.words())->both > 0)
        best = std::max(best, 100 * 0.95 * scale);
    best = std::max(best, partial(first.text(), second.text(), under(best, scale)).score * scale);
    if (!one_each && best < 95 * scale)
        best = std::max(best, any_part_score(first.words(), second.words(), under(best, 0.95 * scale)) * 0.95 * scale);
    // The whole strings differ so much in length that they seldom score higher than a part.
    return percent(std::min(n, m), n + m) > best ? std::max(best, ratio_of(first.text(), second.text())) : best;
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
