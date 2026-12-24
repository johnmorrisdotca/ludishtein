// The Levenshtein distance, and the same with a swap of two adjacent characters as one edit (optimal string alignment).
#pragma once

#include "blocks.hpp"
#include "column.hpp"
#include "few_edits.hpp"
#include "grid.hpp"
#include "vectors.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// Whether so many characters have no equal one near them in the other string that there are more than `limit` edits. A
// shortest way within the limit stays on at most limit + 1 diagonals: those from 0 to m - n, and (limit - (m - n)) / 2
// more on each side. Each character that finds no equal one there takes an edit of its own. With swaps, it is one more
// on each side. Counting such characters is an old way to rule a pair out (Tarhio and Ukkonen, 1993).
template <bool Swaps, class A, class B>
bool too_many_alone(const A* a, std::size_t n, const B* b, std::size_t m, std::size_t limit) {
    if constexpr (one_look<A, B>) {
        using Lane = std::make_unsigned_t<A>;
        constexpr std::size_t lanes = wide_bytes / sizeof(A), together = 2 * lanes;
        const std::size_t longer = m - n, spare = (limit - longer) / 2 + (Swaps ? 1 : 0),
                          diagonals = longer + 2 * spare + 1;
        if (limit >= n || diagonals > 48) return false;
        std::size_t alone = 0;
        // Only where all of those diagonals have a character in the longer string.
        for (std::size_t i = spare; i + spare + together <= n;) {
            const Wide<Lane> first = load<Lane>(a + i), second = load<Lane>(a + i + lanes);
            Wide<Lane> found[2] = {};
            for (const B *at = b + i - spare, *const end = at + diagonals; at != end; ++at) {
                found[0] = found[0] | where_same<Lane>(first, load<Lane>(at));
                found[1] = found[1] | where_same<Lane>(second, load<Lane>(at + lanes));
            }
            std::uint64_t bits[2 * wide_bytes / 8];
            std::memcpy(bits, found, sizeof bits);
            std::size_t partners = 0;
            for (const std::uint64_t some : bits) partners += ones(some);
            i += together;
            alone += together - partners / (8 * sizeof(A));
            if (alone > limit) return true;
            if (std::uint64_t{alone} * n < std::uint64_t{limit} * i) return false;  // It will not be enough.
        }
    }
    return false;
}

// The distance between a pattern of more than 64 characters and a string at least as long, or limit + 1. The ends that
// they share are off.
template <bool Swaps, class A, class B>
std::size_t many_words(const A* a, std::size_t n, const B* b, std::size_t m, std::size_t limit) {
    const Grid<10> peq(a, n, b, m);
    const std::size_t longer = m - n;
    std::size_t most = std::min(limit, m);
    // Strings that are alike are settled in a narrow band. Those that are not show it in the first columns, and what
    // the band makes of them then says how much of the table can be left out.
    if (longer <= 40) {
        const Banded band = n <= 320 || most <= 48 ? diagonals<Swaps, 1>(peq, n, m) : diagonals<Swaps, 2>(peq, n, m);
        if (band.distance <= band.sure) return std::min(band.distance, limit + 1);
        if (most <= band.sure) return limit + 1;
        most = std::min(most, band.distance);
    }
    if (n <= 256) {
        const std::size_t found = n <= 128   ? few_blocks<Swaps, 2>(peq, n, m)
                                  : n <= 192 ? few_blocks<Swaps, 3>(peq, n, m)
                                             : few_blocks<Swaps, 4>(peq, n, m);
        return std::min(found, limit + 1);
    }
    const std::size_t found = blocks<Swaps>(peq, n, m, most);
    if (found <= most) return found;
    if (most == std::min(limit, m)) return limit + 1;
    return std::min(blocks<Swaps>(peq, n, m, std::min(limit, found)), limit + 1);
}

// The distance between two strings, or limit + 1.
template <bool Swaps, class A, class B>
std::size_t between(Letters<A> first, Letters<B> second, std::size_t limit) {
    if (first.size() > second.size()) return between<Swaps>(second, first, limit);
    const A* a = first.data();
    const B* b = second.data();
    std::size_t n = first.size(), m = second.size();
    limit = std::min(limit, m);
    if (m - n > limit) return limit + 1;
    if (limit <= 2) return within_few<Swaps>(a, n, b, m, limit);
    trim(a, n, b, m);
    if (n == 0) return std::min(m, limit + 1);
    // Longer strings are often a typo or two apart, which the walk finds far sooner than the table. It gives up early.
    if (n >= 16 && m - n <= 2) {
        const std::size_t found = within_few<Swaps>(a, n, b, m, 2);
        if (found <= 2) return found;
    }
    if (n > 64) {
        if (too_many_alone<Swaps>(a, n, b, m, limit)) return limit + 1;
        if (const auto found = few_edits<Swaps>(a, n, b, m, limit)) return *found;
        return many_words<Swaps>(a, n, b, m, limit);
    }
    const Places<A> peq(a, n, b, m);
    return peq.use([&](const auto& places) { return one_word<Swaps>(places, n, b, m, limit); });
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
