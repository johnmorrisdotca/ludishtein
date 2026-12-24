// The longest common subsequence of two strings.
#pragma once

#include "grid.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// A string, and its table of positions when it was made ready beforehand. Only a string of 1 to 64 characters has one.
template <class C>
struct Pattern {
    Letters<C> letters;
    const Places<C>* places = nullptr;

    std::size_t size() const { return letters.size(); }
};

// The longest common subsequence in bit vectors (Hyyrö, 2004): bit i is 0 once the subsequence of the string so far and
// the first i + 1 characters of the pattern is longer than that of the first i.
template <class Peq, class B>
LUDISHTEIN_INLINE std::size_t common_one_word(const Peq& peq, const B* text, std::size_t m) {
    std::uint64_t rest = ~std::uint64_t{0};
    for (std::size_t j = 0; j < m; ++j) {
        const std::uint64_t same = peq(text[j]) & rest;
        rest = (rest + same) | (rest - same);
    }
    return ones(~rest);
}

// Takes W words of the column, from word `at` on, through the characters `from` up to `to` of the string. `carries` has
// a number for each of those characters: 1 where the word above grew by one, and afterwards 1 where the last of these
// words did.
template <std::size_t W, bool In, bool Out, class G>
void grow_words(const G& peq, std::uint64_t* state, std::size_t at, std::size_t from, std::size_t to,
                std::uint8_t* carries) {
    std::uint64_t rest[W];
    for (std::size_t w = 0; w < W; ++w) rest[w] = state[at + w];
    for (std::size_t j = from; j < to; ++j) {
        const std::uint64_t* const row = peq[j] + at;
        std::uint64_t carry = 0;
        if constexpr (In) carry = carries[j - from];
        for (std::size_t w = 0; w < W; ++w) {
            const std::uint64_t same = row[w] & rest[w];
            const std::uint64_t sum = add(rest[w], same, carry);
            rest[w] = sum | (rest[w] & ~same);
        }
        if constexpr (Out) carries[j - from] = static_cast<std::uint8_t>(carry);
    }
    for (std::size_t w = 0; w < W; ++w) state[at + w] = rest[w];
}

template <std::size_t W, class G>
void grow_some(const G& peq, std::uint64_t* state, std::size_t at, std::size_t from, std::size_t to,
               std::uint8_t* carries, bool in, bool out) {
    if (in)
        return out ? grow_words<W, true, true>(peq, state, at, from, to, carries)
                   : grow_words<W, true, false>(peq, state, at, from, to, carries);
    return out ? grow_words<W, false, true>(peq, state, at, from, to, carries)
               : grow_words<W, false, false>(peq, state, at, from, to, carries);
}

// The whole column of `words` words. With `gains`, it says for each character whether the subsequence grew.
template <class G>
void grow(const G& peq, std::uint64_t* state, std::size_t words, std::size_t from, std::size_t to,
          std::uint8_t* gains = nullptr) {
    constexpr std::size_t at_once = 8;
    if (words <= at_once && gains == nullptr) {
        switch (words) {
            case 1: return grow_words<1, false, false>(peq, state, 0, from, to, nullptr);
            case 2: return grow_words<2, false, false>(peq, state, 0, from, to, nullptr);
            case 3: return grow_words<3, false, false>(peq, state, 0, from, to, nullptr);
            case 4: return grow_words<4, false, false>(peq, state, 0, from, to, nullptr);
            case 5: return grow_words<5, false, false>(peq, state, 0, from, to, nullptr);
            case 6: return grow_words<6, false, false>(peq, state, 0, from, to, nullptr);
            case 7: return grow_words<7, false, false>(peq, state, 0, from, to, nullptr);
            default: return grow_words<8, false, false>(peq, state, 0, from, to, nullptr);
        }
    }
    const Room<std::uint8_t, 50> own(gains == nullptr ? to - from : 0);
    std::uint8_t* const carries = gains == nullptr ? own.data() : gains;
    for (std::size_t at = 0; at < words;) {
        const std::size_t left = words - at;
        const bool in = at > 0;
        if (left >= at_once)
            grow_some<8>(peq, state, at, from, to, carries, in, gains != nullptr || left > at_once), at += at_once;
        else if (left >= 4) grow_some<4>(peq, state, at, from, to, carries, in, gains != nullptr || left > 4), at += 4;
        else if (left >= 2) grow_some<2>(peq, state, at, from, to, carries, in, gains != nullptr || left > 2), at += 2;
        else grow_some<1>(peq, state, at, from, to, carries, in, gains != nullptr), at += 1;
    }
}

LUDISHTEIN_INLINE std::size_t grown(const std::uint64_t* state, std::size_t words) {
    std::size_t total = 0;
    for (std::size_t w = 0; w < words; ++w) total += ones(~state[w]);
    return total;
}

// Only the part of the table near the straight way through it, 2 * Side + 1 words at a time. A way that leaves that
// part passes more than 64 * Side characters by on one side, so the result is right when so few are without a partner,
// and otherwise it is never too high. Gives up, with 0, when the columns so far find little in common.
template <std::size_t Side, class G>
std::size_t common_near(const G& peq, std::size_t n, std::size_t m) {
    constexpr std::size_t W = 2 * Side + 1;
    const std::size_t words = (n + 63) / 64;
    const Room<std::uint64_t, 51> state(words + W + Side);
    std::fill_n(state.data(), words + W + Side, ~std::uint64_t{0});
    std::uint8_t carries[64];
    for (std::size_t j = 0; j < m; j += 64) {
        const std::size_t to = std::min(m, j + 64);
        const std::size_t first = j / 64 > Side ? j / 64 - Side : 0;
        const std::size_t wide = std::min(W, words > first ? words - first : 0);
        if (wide == W) grow_words<W, false, false>(peq, state.data(), first, j, to, nullptr);
        else if (wide > 0) {
            for (std::size_t w = 0; w < wide; ++w)
                grow_some<1>(peq, state.data(), first + w, j, to, carries, w > 0, w + 1 < wide);
        }
        // More than 64 characters without a partner are too many, and so it will be if it goes on like this.
        const std::size_t alone = to - grown(state.data(), words);
        if (std::uint64_t{alone} * m > (64 + 64 / 4) * std::uint64_t{to}) return 0;
    }
    return grown(state.data(), words);
}

template <class A, class B>
std::size_t common_many_words(const A* a, std::size_t n, const B* b, std::size_t m) {
    const Grid<13> peq(a, n, b, m);
    const std::size_t words = (n + 63) / 64;
    const std::size_t longer = m - n;
    if (words >= 5 && longer < 60) {
        const std::size_t found = common_near<1>(peq, n, m);
        // Characters without a partner: those that are passed by in the longer string are at most (missing + longer) /
        // 2.
        if ((n + m - 2 * found + longer) / 2 <= 64) return found;
    }
    const Room<std::uint64_t, 51> state(words);
    std::fill_n(state.data(), words, ~std::uint64_t{0});
    grow(peq, state.data(), words, 0, m);
    return grown(state.data(), words);
}

// How long the longest common subsequence of two strings is.
template <class A, class B>
std::size_t common(Letters<A> first, Letters<B> second) {
    if (first.size() > second.size()) return common(second, first);
    const A* a = first.data();
    const B* b = second.data();
    std::size_t n = first.size(), m = second.size();
    const std::size_t ends = trim(a, n, b, m);
    if (n == 0) return ends;
    if (n > 64) return ends + common_many_words(a, n, b, m);
    const Places<A> peq(a, n, b, m);
    return ends + peq.use([&](const auto& places) { return common_one_word(places, b, m); });
}

template <class A, class B>
std::size_t common(const Pattern<A>& first, const Pattern<B>& second) {
    if (first.places != nullptr)
        return first.places->use(
            [&](const auto& places) { return common_one_word(places, second.letters.data(), second.size()); });
    if (second.places != nullptr)
        return second.places->use(
            [&](const auto& places) { return common_one_word(places, first.letters.data(), first.size()); });
    return common(first.letters, second.letters);
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
