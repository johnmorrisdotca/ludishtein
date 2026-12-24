// Where each character is in a string of any length, as bits.
#pragma once

#include <optional>

#include "letters.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// The positions of each character in a pattern of any length, 64 to a word, and the string as rows of that table: a row
// of zeros for a character that the pattern does not have. Each row has a word of zeros before it and two after it.
//
// There is a row for each character between the lowest and the highest of the pattern, which takes no looking up. Where
// that would be too large a table, there are rows only for the characters that the pattern has.
template <int Use>
class Grid {
public:
    template <class A, class B>
    Grid(const A* a, std::size_t n, const B* b, std::size_t m) : words_((n + 63) / 64), stride_(words_ + 3), text_(m) {
        using Code = std::make_unsigned_t<A>;
        Code lowest = static_cast<Code>(a[0]), highest = lowest;
        for (std::size_t i = 1; i < n; ++i)
            lowest = std::min(lowest, static_cast<Code>(a[i])), highest = std::max(highest, static_cast<Code>(a[i]));
        const std::uint32_t low = lowest, span = highest - low;
        if (span < most_cells / stride_) {
            clear(span + 1);
            set(n, [&](std::size_t i) { return code(a[i]) - low; });
            for (std::size_t j = 0; j < m; ++j) text_[j] = std::min(code(b[j]) - low, span + 1);
            return;
        }
        const Room<std::uint32_t, Use + 2> pattern(n);
        std::uint32_t used = 0;
        if constexpr (sizeof(A) == 1) {
            std::uint32_t row_of[256] = {};
            for (std::size_t i = 0; i < n; ++i) {
                if (row_of[a[i]] == 0) row_of[a[i]] = ++used;
                pattern[i] = row_of[a[i]];
            }
            for (std::size_t j = 0; j < m; ++j) text_[j] = code(b[j]) < 256 ? row_of[code(b[j]) & 255] : 0;
        } else {
            const unsigned bits = bits_for(n, span);
            const std::size_t slots = std::size_t{1} << bits, mask = slots - 1;
            const Room<std::uint64_t, Use + 1> rows(slots);  // The character, and its row below it.
            std::memset(rows.data(), 0, slots * sizeof(std::uint64_t));
            const auto find = [&](std::uint32_t c) {
                std::size_t at = (c * 0x9e3779b1u) >> (32 - bits);
                while (rows[at] != 0 && static_cast<std::uint32_t>(rows[at] >> 32) != c) at = (at + 1) & mask;
                return at;
            };
            for (std::size_t i = 0; i < n; ++i) {
                const std::uint32_t c = code(a[i]);
                const std::size_t at = find(c);
                if (rows[at] == 0) rows[at] = (static_cast<std::uint64_t>(c) << 32) | ++used;
                pattern[i] = static_cast<std::uint32_t>(rows[at]);
            }
            for (std::size_t j = 0; j < m; ++j) text_[j] = static_cast<std::uint32_t>(rows[find(code(b[j]))]);
        }
        clear(used);
        set(n, [&](std::size_t i) { return pattern[i]; });
    }
    std::size_t words() const { return words_; }
    // The positions of character `j` of the string. Word -1 and the two past the last are zeros.
    const std::uint64_t* operator[](std::size_t j) const { return bits_->data() + text_[j] * stride_ + 1; }

private:
    static constexpr std::size_t most_cells = 4096;

    void clear(std::size_t last) {
        const std::size_t size = product(last + 1, stride_);
        bits_.emplace(size);
        std::memset(bits_->data(), 0, size * sizeof(std::uint64_t));
    }
    template <class RowOf>
    LUDISHTEIN_INLINE void set(std::size_t n, RowOf row_of) {
        for (std::size_t from = 0; from < n; from += 64) {
            std::uint64_t* const word = bits_->data() + 1 + from / 64;
            const std::size_t to = std::min(n, from + 64);
            for (std::size_t i = from; i < to; ++i)
                word[std::size_t{row_of(i)} * stride_] |= std::uint64_t{1} << (i % 64);
        }
    }

    std::size_t words_, stride_;
    Room<std::uint32_t, Use> text_;
    std::optional<Room<std::uint64_t, Use>> bits_;
};

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
