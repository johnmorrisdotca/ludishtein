// The distance from a longer string: 64 rows of the table of distances in each computer word.
#pragma once

#include "letters.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

struct Banded {
    std::size_t distance;  // Never too low.
    std::size_t sure;      // `distance` is right when it is no higher than this. 0 when it was given up.
};

// Only the 64 * W diagonals around the straight way through the table (Hyyrö, 2003), in W words that move down a row
// with each character of the string, which is as long as the pattern or up to 64 * W - 1 characters longer. Gives up
// when the first columns say that the strings have little in common, which is a guess that only costs time when it is
// wrong.
template <bool Swaps, std::size_t W, class G>
Banded diagonals(const G& peq, std::size_t n, std::size_t m) {
    using Signed = std::ptrdiff_t;
    constexpr std::size_t width = 64 * W;
    const std::size_t longer = m - n;
    // A way that leaves the band takes at least as many edits as it needs to get out and back again, on either side.
    const std::size_t under = (width + 1 - longer) / 2;  // How far down the band goes, plus one.
    const std::size_t over = width + 1 - under;          // How far up.
    const std::size_t lost = Swaps ? 1 : 0;              // The outermost diagonals cannot tell a swap.
    const std::size_t sure = std::min(2 * (under - lost) + longer, 2 * (over - lost) - longer) - 1;

    std::uint64_t rises[W], falls[W], across[W], before[W];
    // Before the string starts, the rows of the pattern count up from 0, and the rows above it do not count at all.
    for (std::size_t w = 0; w < W; ++w) {
        const std::size_t end = (w + 1) * 64;
        rises[w] = end < over ? 0 : over + 63 <= end ? ~std::uint64_t{0} : ~std::uint64_t{0} << (over + 63 - end);
        falls[w] = 0;
        across[w] = ~std::uint64_t{0};
        before[w] = 0;
    }
    // The value on the lowest diagonal, and from the last row of the pattern on, the value in that row.
    std::size_t score = std::min(n, under - 1);
    const std::size_t turn = n - score;  // The last column in which the lowest diagonal has a row.
    // Strings that differ in more than half of their first characters are not worth the rest.
    constexpr std::size_t tried = 32;
    for (std::size_t j = 1; j <= m; ++j) {
        // The row that bit 0 stands for, from 0. It is below 0 at first.
        const Signed first = static_cast<Signed>(j) - static_cast<Signed>(over);
        const std::uint64_t* const row = peq[j - 1];
        std::uint64_t same[W];
        {
            // Rows of the band from `first` on, whichever word they start in. Words outside the pattern are zeros.
            const Signed word = first >> 6;
            const unsigned shift = static_cast<unsigned>(first & 63);
            const Signed last = static_cast<Signed>((n + 63) / 64);
            const auto at = [&](Signed w) { return w < -1 || w > last ? 0 : row[w]; };
            for (std::size_t w = 0; w < W; ++w) {
                const Signed here = word + static_cast<Signed>(w);
                same[w] = shift == 0 ? at(here) : (at(here) >> shift) | (at(here + 1) << (64 - shift));
            }
        }
        std::uint64_t carry = 0;
        std::uint64_t plus[W], minus[W], level[W];
        for (std::size_t w = 0; w < W; ++w) {
            std::uint64_t ends = same[w];
            if constexpr (Swaps) {
                const std::uint64_t above = (same[w] << 1) | (w > 0 ? same[w - 1] >> 63 : 0);
                const std::uint64_t below = (before[w] >> 1) | (w + 1 < W ? before[w + 1] << 63 : 0);
                ends |= ~across[w] & above & below;
            }
            const std::uint64_t sum = add(ends & rises[w], rises[w], carry);
            level[w] = (sum ^ rises[w]) | ends | falls[w];
            plus[w] = falls[w] | ~(level[w] | rises[w]);
            minus[w] = level[w] & rises[w];
        }
        if (j <= turn) {
            score += static_cast<std::size_t>(~level[W - 1] >> 63);
        } else {
            const std::size_t bit = static_cast<std::size_t>(static_cast<Signed>(n) - 1 - first);
            score += (plus[bit / 64] >> (bit % 64)) & 1;
            score -= (minus[bit / 64] >> (bit % 64)) & 1;
        }
        for (std::size_t w = 0; w < W; ++w) {
            const std::uint64_t down = (level[w] >> 1) | (w + 1 < W ? level[w + 1] << 63 : 0);
            rises[w] = minus[w] | ~(down | plus[w]);
            falls[w] = down & plus[w];
            if constexpr (Swaps) across[w] = level[w], before[w] = same[w];
        }
        if (W == 1 && j == tried) {
            // From the value on the lowest diagonal up to that on the straight one.
            const std::uint64_t below = (~std::uint64_t{0} << (over - 1)) & (~std::uint64_t{0} >> 1);
            if (score + ones(falls[0] & below) > tried / 2 + ones(rises[0] & below)) return {any, 0};
        }
    }
    return {score, sure};
}

// 64 rows of one column.
struct State {
    std::uint64_t rises, falls, across;
};
// What a block hands to the one below it: its bits, of which the top one counts.
struct Edge {
    std::uint64_t plus, minus, free;
};
inline constexpr State fresh{~std::uint64_t{0}, 0, ~std::uint64_t{0}};
inline constexpr Edge edge{std::uint64_t{1} << 63, 0, 0};

// Moves 64 rows on to the next column, in which `same` has the positions of its character and `before` those of the one
// before it.
template <bool Swaps>
LUDISHTEIN_INLINE void cell(State& s, Edge& e, std::uint64_t same, [[maybe_unused]] std::uint64_t before) {
    const std::uint64_t seen = same | (e.minus >> 63);
    const std::uint64_t rises = s.rises, falls = s.falls;
    std::uint64_t ends = seen, diagonal = same | falls;
    if constexpr (Swaps) {
        const std::uint64_t free = ~s.across & same;
        const std::uint64_t swapped = ((free << 1) | (e.free >> 63)) & before;
        ends |= swapped, diagonal |= swapped;
        e.free = free;
    }
    const std::uint64_t sum = (seen & rises) + rises;
    const std::uint64_t plus = falls | ~(sum | (rises | ends));
    const std::uint64_t minus = rises & ~(sum & ~ends);
    if constexpr (Swaps) s.across = (sum ^ rises) | ends | falls;
    const std::uint64_t plus_down = (plus << 1) | (e.plus >> 63);
    const std::uint64_t minus_down = (minus << 1) | (e.minus >> 63);
    e.plus = plus, e.minus = minus;
    s.rises = minus_down | ~(diagonal | plus_down);
    s.falls = plus_down & diagonal;
}

// The whole table for a pattern of at most 64 * W characters, held in registers.
template <bool Swaps, std::size_t W, class G>
std::size_t few_blocks(const G& peq, std::size_t n, std::size_t m) {
    State state[W];
    std::uint64_t before[W] = {};
    for (State& one : state) one = fresh;
    for (std::size_t j = 0; j < m; ++j) {
        const std::uint64_t* const row = peq[j];
        Edge e = edge;
        for (std::size_t w = 0; w < W; ++w) {
            cell<Swaps>(state[w], e, row[w], before[w]);
            if constexpr (Swaps) before[w] = row[w];
        }
    }
    std::size_t score = m;
    for (std::size_t w = 0; w < W; ++w) {
        const std::uint64_t rows = low_bits(n > w * 64 ? n - w * 64 : 0);
        score += ones(state[w].rises & rows);
        score -= ones(state[w].falls & rows);
    }
    return score;
}

// The whole table, or the part of it that a way of at most `limit` edits can go through (Ukkonen, 1985), in blocks of
// 64 rows. The result is right when it is no higher than `limit`, and otherwise it is never too low.
//
// Four columns are computed together, each a block behind the one before it, so that none has to wait for another.
template <bool Swaps, class G>
std::size_t blocks(const G& peq, std::size_t n, std::size_t m, std::size_t limit) {
    const std::size_t count = (n + 63) / 64;
    const std::size_t longer = m - n;
    limit = std::min(limit, m);
    if (limit < longer) return any;
    const std::size_t under = (limit - longer) / 2, over = (limit + longer) / 2;
    const Room<State, 20> state(count);
    std::size_t first = 0, last = 0;  // The blocks that have been started, `last` not included.
    std::size_t above = 0;            // The value in the row above block `first`.
    static constexpr std::uint64_t nothing[1] = {0};
    for (std::size_t j = 0; j < m;) {
        const std::size_t together = std::min<std::size_t>(4, m - j);
        const std::size_t reach = std::min(n - 1, j + together - 1 + under) / 64 + 1;
        for (; last < reach; ++last) state[last] = fresh;
        const std::size_t top = j > over ? (j - over) / 64 : 0;
        for (const std::size_t from = Swaps && top > 0 ? top - 1 : top; first < from; ++first) {
            above += ones(state[first].rises) - ones(state[first].falls);
        }
        const std::uint64_t* row[5];
        row[0] = j > 0 ? peq[j - 1] : nothing;
        for (std::size_t k = 0; k < together; ++k) row[k + 1] = peq[j + k];
        const auto before = [&](std::size_t k, std::size_t block) -> std::uint64_t {
            if constexpr (Swaps) return row[k] == nothing ? 0 : row[k][block];
            else return 0;
        };
        if (together < 4 || last - first < 4) {
            for (std::size_t k = 0; k < together; ++k) {
                Edge e = edge;
                for (std::size_t block = first; block < last; ++block)
                    cell<Swaps>(state[block], e, row[k + 1][block], before(k, block));
            }
        } else {
            Edge a = edge, b = edge, c = edge, d = edge;
            State one = state[first], two, three;
            cell<Swaps>(one, a, row[1][first], before(0, first));
            two = one, one = state[first + 1];
            cell<Swaps>(two, b, row[2][first], before(1, first));
            cell<Swaps>(one, a, row[1][first + 1], before(0, first + 1));
            three = two, two = one, one = state[first + 2];
            cell<Swaps>(three, c, row[3][first], before(2, first));
            cell<Swaps>(two, b, row[2][first + 1], before(1, first + 1));
            cell<Swaps>(one, a, row[1][first + 2], before(0, first + 2));
            for (std::size_t block = first + 3; block < last; ++block) {
                State four = three;
                three = two, two = one, one = state[block];
                cell<Swaps>(four, d, row[4][block - 3], before(3, block - 3));
                cell<Swaps>(three, c, row[3][block - 2], before(2, block - 2));
                cell<Swaps>(two, b, row[2][block - 1], before(1, block - 1));
                cell<Swaps>(one, a, row[1][block], before(0, block));
                state[block - 3] = four;
            }
            cell<Swaps>(three, d, row[4][last - 3], before(3, last - 3));
            cell<Swaps>(two, c, row[3][last - 2], before(2, last - 2));
            cell<Swaps>(two, d, row[4][last - 2], before(3, last - 2));
            cell<Swaps>(one, b, row[2][last - 1], before(1, last - 1));
            cell<Swaps>(one, c, row[3][last - 1], before(2, last - 1));
            cell<Swaps>(one, d, row[4][last - 1], before(3, last - 1));
            state[last - 3] = three, state[last - 2] = two, state[last - 1] = one;
        }
        above += together;
        j += together;
    }
    std::size_t score = above;
    for (std::size_t block = first; block < last; ++block) {
        const std::uint64_t rows = low_bits(n - block * 64);
        score += ones(state[block].rises & rows);
        score -= ones(state[block].falls & rows);
    }
    return score;
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
