// The true Damerau-Levenshtein distance, Hamming, Jaro and Jaro-Winkler.
#pragma once

#include <limits>
#include <numeric>

#include "common.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// The true Damerau-Levenshtein distance in bit vectors. It is Hyyrö's method (2003), which has room for a swap of two
// neighbours only, with the wider swaps added.
//
// A swap that has characters put in or taken out between its two is worth its cost only when they all are in one of the
// strings (Zhao and Sahni, 2019). It then ends one edit above the cell two up and two back, and only if the table rises
// by one with every one of those characters. So one bit for each position, carried along while the table keeps rising,
// says that a swap can still end there: `open` along the string, and `within` along the pattern.
template <class Peq, class B>
std::size_t damerau_one_word(const Peq& peq, std::size_t n, const B* text, std::size_t m) {
    using Bits = std::uint64_t;
    Bits rises = ~Bits{0}, falls = 0, across = ~Bits{0}, before = 0, open = 0, rises_before = ~Bits{0};
    Bits plus_before = ~Bits{0}, plus_two_before = ~Bits{0};
    const Bits rows = low_bits(n);
    for (std::size_t j = 0; j < m; ++j) {
        const Bits same = peq(text[j]);
        open = before | (open & ((plus_two_before << 1) | 1));
        const Bits within = (((same & rises_before) + rises_before) ^ rises_before) | same;
        const Bits swapped = (((~across & within) << 1) & before) | (((~across & same) << 1) & open);
        across = (((same & rises) + rises) ^ rises) | same | falls | swapped;
        const Bits plus = ((falls | ~(across | rises)) << 1) | 1;
        const Bits minus = (across & rises) << 1;
        rises_before = rises;
        rises = minus | ~(across | plus);
        falls = plus & across;
        before = same;
        plus_two_before = plus_before;
        plus_before = plus;
    }
    return m + ones(rises & rows) - ones(falls & rows);
}

// The same for a longer pattern, a block of 64 rows at a time, each once along the whole string.
template <class G>
std::size_t damerau_blocks(const G& peq, std::size_t n, std::size_t m) {
    using Bits = std::uint64_t;
    // What a column hands to the block below it, one bit each: a rise at the bottom, a rise one position above it, a
    // fall at the bottom, a wide swap still open along the pattern, and the two kinds of swap that end just below.
    enum : unsigned { rise = 1, rise_above = 2, fall = 4, within_bit = 8, ends_within_bit = 16, ends_open_bit = 32 };
    const Room<std::uint8_t, 50> handed(m);
    std::memset(handed.data(), rise | rise_above, m);
    std::size_t score = m;
    const std::size_t words = (n + 63) / 64;
    for (std::size_t word = 0; word < words; ++word) {
        Bits rises = ~Bits{0}, falls = 0, across = ~Bits{0}, before = 0, open = 0, rises_before = ~Bits{0};
        Bits plus_before = ~Bits{0}, plus_two_before = ~Bits{0};
        unsigned enters_before = rise | rise_above, enters_two_before = rise | rise_above;
        for (std::size_t j = 0; j < m; ++j) {
            const Bits same = peq[j][word];
            const unsigned enters = handed[j];
            open = before | (open & ((plus_two_before << 1) | ((enters_two_before >> 1) & 1)));
            const Bits within = (((same & rises_before) + rises_before + ((enters >> 3) & 1)) ^ rises_before) | same;
            const Bits ends_within = ~across & within;
            const Bits ends_open = ~across & same;
            const Bits swapped =
                (((ends_within << 1) | ((enters >> 4) & 1)) & before) | (((ends_open << 1) | (enters >> 5)) & open);
            const Bits seen = same | ((enters >> 2) & 1);
            across = (((seen & rises) + rises) ^ rises) | seen | falls | swapped;
            const Bits plus = falls | ~(across | rises);
            const Bits minus = across & rises;
            const unsigned leaves =
                static_cast<unsigned>(plus >> 63) | (static_cast<unsigned>(plus >> 61) & rise_above) |
                (static_cast<unsigned>(minus >> 63) << 2) |
                (static_cast<unsigned>((within & rises_before) >> 63) << 3) |
                (static_cast<unsigned>(ends_within >> 63) << 4) | (static_cast<unsigned>(ends_open >> 63) << 5);
            handed[j] = static_cast<std::uint8_t>(leaves);
            const Bits plus_down = (plus << 1) | (enters & rise);
            const Bits minus_down = (minus << 1) | ((enters >> 2) & 1);
            rises_before = rises;
            rises = minus_down | ~(across | plus_down);
            falls = plus_down & across;
            before = same;
            plus_two_before = plus_before;
            plus_before = plus_down;
            enters_two_before = enters_before;
            enters_before = enters;
        }
        const Bits rows = low_bits(n - word * 64);
        score += ones(rises & rows);
        score -= ones(falls & rows);
    }
    return score;
}

template <class A, class B>
std::size_t damerau(Letters<A> first, Letters<B> second) {
    if (first.size() > second.size()) return damerau(second, first);
    const A* a = first.data();
    const B* b = second.data();
    std::size_t n = first.size(), m = second.size();
    trim(a, n, b, m);
    if (n == 0) return m;
    if (n > 64) return damerau_blocks(Grid<13>(a, n, b, m), n, m);
    const Places<A> peq(a, n, b, m);
    return peq.use([&](const auto& places) { return damerau_one_word(places, n, b, m); });
}

template <class A, class B>
std::size_t hamming(Letters<A> first, Letters<B> second) {
    const std::size_t both = std::min(first.size(), second.size());
    const A* const a = first.data();
    const B* const b = second.data();
    std::size_t apart = first.size() + second.size() - 2 * both;
    std::size_t from = 0;
    if constexpr (sizeof(A) == 1 && one_look<A, B>) {
        if (both >= 4 && both < 16) {
            // The first and the last characters, and of the last only those that are not among the first.
            constexpr std::uint64_t low = 0x7f7f7f7f7f7f7f7f, one = 0x0101010101010101;
            const auto where = [&](std::uint64_t x) {
                return ((((x & low) + low) | x) >> 7) & one;
            };  // A one for each byte of x that is not 0.
            if (both >= 8) {
                const std::uint64_t last =
                    (eight_bytes(a + both - 8) ^ eight_bytes(b + both - 8)) >> (8 * (15 - both)) >> 8;
                const std::uint64_t found = where(eight_bytes(a) ^ eight_bytes(b)) + where(last);
                return apart + static_cast<std::size_t>((found * one) >> 56);
            }
            std::uint32_t x[4];
            std::memcpy(&x[0], a, 4), std::memcpy(&x[1], b, 4), std::memcpy(&x[2], a + both - 4, 4),
                std::memcpy(&x[3], b + both - 4, 4);
            const std::uint64_t found = where((x[0] ^ x[1]) | std::uint64_t{x[2] ^ x[3]} >> (8 * (8 - both)) << 32);
            return apart + static_cast<std::size_t>((found * one) >> 56);
        }
    }
    while (both - from >= 16) {
        // In stretches short enough for a small counter, which the compiler can then keep in few registers.
        const std::size_t to = from + std::min<std::size_t>((both - from) / 16 * 16, 60000);
        std::uint16_t here = 0;
        for (; from < to; ++from) here = static_cast<std::uint16_t>(here + (code(a[from]) != code(b[from])));
        apart += here;
    }
    // Counted from the end down, one at a time: too few for vectors.
    for (std::size_t left = both - from; left > 0; --left) apart += code(a[both - left]) != code(b[both - left]);
    return apart;
}

// Half of the characters that are out of order is rounded down, as in Winkler's own program.
LUDISHTEIN_INLINE double jaro_score(std::size_t pairs, std::size_t moved, std::size_t n, std::size_t m) {
    if (pairs == 0) return 0;
    const std::size_t swapped = moved / 2;
    const double shared = static_cast<double>(pairs);
    return (shared / static_cast<double>(n) + shared / static_cast<double>(m) +
            static_cast<double>(pairs - swapped) / shared) /
           3;
}

// Bit i of `open` is 1 while position i of the shorter string has no partner, and `reach` has the positions close
// enough to the character at hand. Each character takes the first open position that holds the same character.
template <class Peq, class A, class B>
double jaro_one_word(const Peq& peq, const A* a, std::size_t n, const B* b, std::size_t m, std::size_t range) {
    const std::size_t last = std::min(m, n + range);
    B partners[65];
    std::uint64_t open = ~std::uint64_t{0};
    std::uint64_t reach = low_bits(range + 1);
    std::size_t pairs = 0;
    for (std::size_t j = 0; j < last; ++j) {
        const std::uint64_t can = peq(b[j]) & open & reach;
        open ^= can & (~can + 1);
        partners[pairs] = b[j];
        pairs += can != 0;
        reach = (reach << 1) | (j < range ? 1 : 0);
    }
    std::size_t moved = 0, k = 0;
    for (std::uint64_t taken = ~open & low_bits(n); taken != 0; taken &= taken - 1)
        moved += code(a[std::countr_zero(taken)]) != code(partners[k++]);
    return jaro_score(pairs, moved, n, m);
}

// For longer strings, the positions of each character in the shorter one are a list from first to last. What is too far
// back for one character of the longer string is too far back for all that follow, so no list is gone through twice and
// the time grows with the length and not with its square.
template <class A, class B>
double jaro_by_lists(const A* a, std::size_t n, const B* b, std::size_t m, std::size_t range) {
    constexpr std::uint32_t taken = ~std::uint32_t{0};
    if (n >= taken) throw std::length_error("the texts are too long");
    // Only a very long text is looked through for its highest character, which makes the tables smaller.
    std::uint32_t highest = static_cast<std::uint32_t>(std::numeric_limits<A>::max());
    if (n > 0x10ffff)
        highest = std::accumulate(a, a + n, std::uint32_t{0}, [](std::uint32_t all, A one) { return all | code(one); });
    const unsigned bits = bits_for(n, highest);
    const std::size_t slots = std::size_t{1} << bits, mask = slots - 1;
    // The character, and below it one more than its first free position.
    const Room<std::uint64_t, 52> heads(slots);
    std::memset(heads.data(), 0, slots * sizeof(std::uint64_t));
    const Room<std::uint32_t, 52> next(n + 1);
    const Room<std::uint8_t, 52> known(slots);
    std::memset(known.data(), 0, slots);
    const auto find = [&](std::uint32_t c) {
        std::size_t at = (c * 0x9e3779b1u) >> (32 - bits);
        while (known[at] != 0 && static_cast<std::uint32_t>(heads[at] >> 32) != c) at = (at + 1) & mask;
        return at;
    };
    for (std::size_t i = n; i > 0; --i) {
        const std::uint32_t c = code(a[i - 1]);
        const std::size_t at = find(c);
        next[i] = known[at] != 0 ? static_cast<std::uint32_t>(heads[at]) : 0;
        known[at] = 1;
        heads[at] = (static_cast<std::uint64_t>(c) << 32) | i;
    }
    const Room<std::uint32_t, 53> partners(n + 1);
    std::size_t pairs = 0;
    for (std::size_t j = 1, last = std::min(m, n + range); j <= last; ++j) {
        const std::uint32_t c = code(b[j - 1]);
        const std::size_t slot = find(c);
        std::uint32_t at = known[slot] != 0 ? static_cast<std::uint32_t>(heads[slot]) : 0;
        if (at == 0) continue;
        while (at != 0 && at + range < j) at = next[at];
        if (at != 0 && at <= j + range) {
            partners[pairs++] = c;
            const std::uint32_t after = next[at];
            next[at] = taken;
            at = after;
        }
        heads[slot] = (static_cast<std::uint64_t>(c) << 32) | at;
    }
    std::size_t moved = 0;
    for (std::size_t i = 1, k = 0; i <= n; ++i) {
        if (next[i] == taken) moved += code(a[i - 1]) != partners[k++];
    }
    return jaro_score(pairs, moved, n, m);
}

template <class A, class B>
double jaro_of(const Pattern<A>& first, const Pattern<B>& second) {
    if (first.size() > second.size()) return jaro_of(second, first);
    const std::size_t n = first.size(), m = second.size();
    if (n == m && equal(first.letters, second.letters)) return 1;
    if (n == 0) return 0;
    const std::size_t range = m > 3 ? m / 2 - 1 : 0;
    const A* const a = first.letters.data();
    const B* const b = second.letters.data();
    if (n > 64) return jaro_by_lists(a, n, b, m, range);
    const auto work = [&](const auto& places) { return jaro_one_word(places, a, n, b, m, range); };
    if (first.places != nullptr) return first.places->use(work);
    return Places<A>(a, n, b, m).use(work);
}

inline constexpr double usual_prefix_weight = 0.1;

template <class A, class B>
double winkler(double alike, Letters<A> first, Letters<B> second, double prefix_weight) {
    if (alike <= 0.7) return alike;
    const std::size_t most = std::min({std::size_t{4}, first.size(), second.size()});
    std::size_t shared = 0;
    while (shared < most && code(first[shared]) == code(second[shared])) ++shared;
    // Kept apart from the sum, or some compilers make one instruction of the two, with another last digit.
    const volatile double raised = static_cast<double>(shared) * prefix_weight * (1 - alike);
    return std::min(1.0, alike + raised);
}

// The score, 0 to 100, of two strings that have `common` characters in common and `total` between them.
LUDISHTEIN_INLINE double percent(std::size_t common, std::size_t total) {
    return total == 0 ? 100 : (1 - static_cast<double>(total - 2 * common) / static_cast<double>(total)) * 100;
}

LUDISHTEIN_INLINE double likeness(std::size_t distance, std::size_t longer) {
    return longer == 0 ? 1 : 1 - static_cast<double>(distance) / static_cast<double>(longer);
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
