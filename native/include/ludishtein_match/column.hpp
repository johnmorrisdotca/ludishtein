// The distance from a string of up to 64 characters.
#pragma once

#include "letters.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// For limits of 0, 1 and 2: with the shared ends off, the first characters differ, so one of the few edits there is
// must be used. No tables are needed. Returns the distance, or limit + 1.
template <bool Swaps, class A, class B>
std::size_t within_few(const A* a, std::size_t n, const B* b, std::size_t m, std::size_t limit) {
    trim(a, n, b, m);
    if (n == 0 || m == 0) return std::min(n + m, limit + 1);
    if (limit == 0 || (n > m ? n - m : m - n) > limit) return limit + 1;
    const bool swapped = Swaps && n >= 2 && m >= 2 && code(a[0]) == code(b[1]) && code(a[1]) == code(b[0]);
    if (limit == 1) return (n == 1 && m == 1) || (swapped && n == 2 && m == 2) ? 1 : 2;
    std::size_t rest = within_few<Swaps>(a + 1, n - 1, b + 1, m - 1, limit - 1);
    if (rest != 0) rest = std::min(rest, within_few<Swaps>(a + 1, n - 1, b, m, limit - 1));
    if (rest != 0) rest = std::min(rest, within_few<Swaps>(a, n, b + 1, m - 1, limit - 1));
    if (rest != 0 && swapped) rest = std::min(rest, within_few<Swaps>(a + 2, n - 2, b + 2, m - 2, limit - 1));
    return std::min(rest + 1, limit + 1);
}

// One column of the table of distances, as Myers (1999) keeps it: a bit for each row that is one more than the row
// above it, and one for each that is one less. `Swaps` adds what Hyyrö (2003) does for a swap of two adjacent
// characters.
//
// Written so that as little as can be waits for the sum, because every column waits for the one before it.
template <bool Swaps>
struct Column {
    std::uint64_t rises = ~std::uint64_t{0}, falls = 0, across = ~std::uint64_t{0}, before = 0;

    LUDISHTEIN_INLINE void step(std::uint64_t same) {
        std::uint64_t ends = same;
        if constexpr (Swaps) {
            ends |= ((~across & same) << 1) & before;
            before = same;
        }
        const std::uint64_t sum = (same & rises) + rises;
        const std::uint64_t diagonal = ends | falls;
        const std::uint64_t still = ~(falls << 1);
        const std::uint64_t open = still & ~diagonal;
        if constexpr (Swaps) across = (sum ^ rises) | diagonal;
        const std::uint64_t minus = rises & ~(sum & ~ends);
        // One bit for each row that does not rise along the string.
        const std::uint64_t level = (sum | (rises | ends)) << 1;
        rises = (minus << 1) | (level & open);
        falls = diagonal & ~(level & still);
    }
    // The value at the bottom of column `j`, for a pattern whose rows are the bits of `rows`.
    LUDISHTEIN_INLINE std::size_t bottom(std::size_t j, std::uint64_t rows) const {
        return j + ones(rises & rows) - ones(falls & rows);
    }
};

// How many columns go by between two looks at whether the limit can still be kept.
inline constexpr std::size_t between_looks = 8;

// The distance from a pattern of 1 to 64 characters to a string, or limit + 1 once it is certain to be above `limit`.
template <bool Swaps, class Peq, class B>
LUDISHTEIN_INLINE std::size_t one_word(const Peq& peq, std::size_t n, const B* text, std::size_t m, std::size_t limit) {
    const std::uint64_t rows = low_bits(n);
    Column<Swaps> column;
    std::size_t j = 0;
    if (limit < std::max(n, m)) {
        for (; j + between_looks < m;) {
            for (const std::size_t stop = j + between_looks; j < stop; ++j) column.step(peq(text[j]));
            if (column.bottom(j, rows) > limit + (m - j)) return limit + 1;
        }
    }
    for (; j < m; ++j) column.step(peq(text[j]));
    return std::min(column.bottom(m, rows), limit + 1);
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
