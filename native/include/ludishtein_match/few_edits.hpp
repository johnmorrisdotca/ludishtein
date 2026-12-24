// The distance between two strings that differ in few places.
#pragma once

#include <cmath>
#include <optional>

#include "letters.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// The method for strings that differ in few places. For each number of edits, and each diagonal k with the cells (row,
// row + k), it keeps the furthest row that so many edits reach (Ukkonen, 1985; Landau and Vishkin, 1988). The distance
// never falls along a diagonal, so all rows before that one are reached too. It needs no table of the characters.
//
// It works from both ends at once (Myers, "An O(ND) difference algorithm", 1986): `ahead` goes on from the start, and
// `back` has the lowest rows from which so many edits reach the end. Once they meet on a diagonal, their edits together
// are the distance, and each has only looked at a quarter of the cells that it would alone.
//
// In both, `before` and `now` point at diagonal `low`, for one edit less and for this number of edits. Two places on
// each side of what they fill in are never reached.
using Row = std::int32_t;

template <bool Swaps, class A, class B>
LUDISHTEIN_INLINE void ahead(const A* a, Row n, const B* b, Row m, const Row* LUDISHTEIN_RESTRICT before,
                             Row* LUDISHTEIN_RESTRICT now, Row low, Row high) {
    const Row count = high - low + 1;
    Row down = 0, right = 0;  // How far any diagonal is in each string.
    for (Row x = 0; x < count; ++x) {
        const Row row =
            std::min(std::min(n, m - low - x), std::max(std::max(before[x], before[x + 1]) + 1, before[x - 1]));
        now[x] = row, down = std::max(down, row), right = std::max(right, row + x);
    }
    const auto follow = [&](auto shared) {
        for (Row x = 0, k = low; x < count; ++x, ++k) {
            Row i = now[x];
            if constexpr (Swaps) {
                const Row from = before[x];
                if (from >= 0 && i < from + 2 && from + 2 <= std::min(n, m - k) &&
                    code(a[from]) == code(b[from + k + 1]) && code(a[from + 1]) == code(b[from + k]))
                    i = from + 2;
            }
            now[x] = i + shared(a + i, b + i + k, i, k);
        }
    };
    const auto carefully = [&](const A* p, const B* q, Row i, Row k) {
        return static_cast<Row>(shared_start(p, q, static_cast<std::size_t>(std::min(n, m - k) - i)));
    };
    if constexpr (one_look<A, B>) {
        // Nearly always eight bytes of both strings are left, and they say how many characters are the same.
        constexpr Row step = 8 / sizeof(A), room = step + (Swaps ? 2 : 0);
        if (down + room <= n && right + low + room <= m) {
            follow([&](const A* p, const B* q, Row i, Row k) {
                const std::uint64_t apart = eight_bytes(p) ^ eight_bytes(q);
                return apart != 0 ? static_cast<Row>(std::countr_zero(apart)) / static_cast<Row>(8 * sizeof(A))
                                  : step + carefully(p + step, q + step, i + step, k);
            });
            now[-2] = now[-1] = now[count] = now[count + 1] = -2;
            return;
        }
    }
    follow(carefully);
    now[-2] = now[-1] = now[count] = now[count + 1] = -2;
}

template <bool Swaps, class A, class B>
LUDISHTEIN_INLINE void back(const A* a, Row n, const B* b, const Row* LUDISHTEIN_RESTRICT before,
                            Row* LUDISHTEIN_RESTRICT now, Row low, Row high) {
    const Row count = high - low + 1;
    Row up = n, left = n + count;
    for (Row x = 0; x < count; ++x) {
        const Row row =
            std::max(std::max(Row{0}, -low - x), std::min(std::min(before[x], before[x - 1]) - 1, before[x + 1]));
        now[x] = row, up = std::min(up, row), left = std::min(left, row + x);
    }
    const auto follow = [&](auto shared) {
        for (Row x = 0, k = low; x < count; ++x, ++k) {
            Row i = now[x];
            if constexpr (Swaps) {
                const Row from = before[x];
                if (from <= n && i > from - 2 && from - 2 >= std::max(Row{0}, -k) &&
                    code(a[from - 1]) == code(b[from + k - 2]) && code(a[from - 2]) == code(b[from + k - 1]))
                    i = from - 2;
            }
            now[x] = i - shared(a + i, b + i + k, i, k);
        }
    };
    const auto carefully = [&](const A* p, const B* q, Row i, Row k) {
        return static_cast<Row>(shared_end(p, q, static_cast<std::size_t>(i - std::max(Row{0}, -k))));
    };
    if constexpr (one_look<A, B>) {
        constexpr Row step = 8 / sizeof(A), room = step + (Swaps ? 2 : 0);
        if (up >= room && left + low >= room) {
            follow([&](const A* p, const B* q, Row i, Row k) {
                const std::uint64_t apart = eight_bytes(p - step) ^ eight_bytes(q - step);
                return apart != 0 ? static_cast<Row>(std::countl_zero(apart)) / static_cast<Row>(8 * sizeof(A))
                                  : step + carefully(p - step, q - step, i - step, k);
            });
            now[-2] = now[-1] = now[count] = now[count + 1] = n + 3;
            return;
        }
    }
    follow(carefully);
    now[-2] = now[-1] = now[count] = now[count + 1] = n + 3;
}

// The distance between two strings without a shared start or end, or limit + 1. Returns nothing when another method is
// likely to be faster.
template <bool Swaps, class A, class B>
std::optional<std::size_t> few_edits(const A* a, std::size_t rows, const B* b, std::size_t columns, std::size_t limit) {
    constexpr Row widest = 256;
    if (rows + columns >= std::size_t{1} << 31) return std::nullopt;
    const Row n = static_cast<Row>(rows), m = static_cast<Row>(columns), both = n + m, last = m - n;
    const Row most = static_cast<Row>(
        std::min({static_cast<std::size_t>(widest), limit, static_cast<std::size_t>(std::sqrt(2.0 * both))}));
    const auto none = [&] { return static_cast<std::size_t>(most) == limit ? std::optional(limit + 1) : std::nullopt; };
    if (n <= most) return std::nullopt;
    if (last > most) return none();
    // By diagonal, from the one that no edits reach: 0 from the start, and `last` from the end.
    Row starts[2][widest + 5], ends[2][widest + 5];
    constexpr Row middle = widest / 2 + 2;
    std::fill_n(starts[0] + middle - 2, 5, Row{-2}), std::fill_n(ends[0] + middle - 2, 5, n + 3);
    starts[0][middle] = 0, ends[0][middle] = n;
    for (Row edits = 1, e = 0, f = 0; edits <= most; ++edits) {
        // A diagonal that is further from the other end than the edits that are left is on no shortest way.
        if (e == f) {
            ++e;
            const Row low = std::max(-e, last - (most - e)), high = std::min(e, last + (most - e));
            ahead<Swaps>(a, n, b, m, starts[~e & 1] + middle + low, starts[e & 1] + middle + low, low, high);
        } else {
            ++f;
            const Row low = std::max(last - f, -(most - f)), high = std::min(last + f, most - f);
            back<Swaps>(a, n, b, ends[~f & 1] + middle + low - last, ends[f & 1] + middle + low - last, low, high);
        }
        const Row* const start = starts[e & 1] + middle;
        const Row* const end = ends[f & 1] + middle - last;
        const Row low = std::max({-e, last - f, last - (most - e), -(most - f)}),
                  high = std::min({e, last + f, last + (most - e), most - f});
        Row met = 0;
        for (Row k = low; k <= high; ++k) met |= start[k] >= end[k];
        if (met != 0) return static_cast<std::size_t>(edits);
        if (edits >= 4 && (edits & (edits - 1)) == 0) {
            // How many edits it will be if the rest is like what has been read so far. Four edits do not say much yet.
            Row first = 1, second = both;
            for (Row k = std::max(-e, last - (most - e)); k <= std::min(e, last + (most - e)); ++k)
                first = std::max(first, 2 * start[k] + k);
            for (Row k = std::max(last - f, -(most - f)); k <= std::min(last + f, most - f); ++k)
                second = std::min(second, 2 * end[k] + k);
            const std::int64_t guess = std::min(
                static_cast<std::int64_t>(edits) * both / (std::int64_t{first} + both - second), std::int64_t{1} << 20);
            // What that many edits cost here, and the other methods, from measuring both.
            if (guess * ((Swaps ? 2 : 1) * guess + 25) > std::int64_t{edits == 4 ? 5 : 3} * both) return std::nullopt;
        }
    }
    return none();
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
