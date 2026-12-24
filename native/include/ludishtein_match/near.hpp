// Whether two short words are within one or two edits, with every character of each in one register.
#pragma once

#include "letters.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

#if defined(__SIZEOF_INT128__)
__extension__ typedef unsigned __int128 Wide128;
inline constexpr std::size_t register_bytes = 16;
#else
using Wide128 = std::uint64_t;
inline constexpr std::size_t register_bytes = 8;
#endif

template <class R>
LUDISHTEIN_INLINE int zeros_below(R bits) {
    if constexpr (sizeof(R) > 8) {
        const auto low = static_cast<std::uint64_t>(bits);
        return low != 0 ? std::countr_zero(low) : 64 + std::countr_zero(static_cast<std::uint64_t>(bits >> 64));
    } else {
        return std::countr_zero(bits);
    }
}

// The first `size` characters of a string that can be read for as long as a register is, with zeros after them.
template <class R, class C>
LUDISHTEIN_INLINE R packed(const C* text, std::size_t size) {
    R out;
    std::memcpy(&out, text, sizeof(R));
    if constexpr (std::endian::native != std::endian::little) {
        out = 0;
        for (std::size_t i = 0; i < size; ++i) out |= static_cast<R>(code(text[i])) << (i * 8 * sizeof(C));
        return out;
    }
    return size * sizeof(C) >= sizeof(R) ? out : out & ((R{1} << (size * 8 * sizeof(C))) - 1);
}

// The furthest that each number of edits gets along each diagonal of the table is all that is kept (Ukkonen, 1985;
// Landau and Vishkin, 1988), and nothing depends on a guess by the processor. The words must not be the same, and must
// have at least one character each. Their lengths are no more than `Limit` apart.
template <bool Swaps, int Limit, class C, class R>
LUDISHTEIN_INLINE bool near_in_registers(R a, int n, R b, int m) {
    constexpr int bits = 8 * static_cast<int>(sizeof(C)), all = 8 * static_cast<int>(sizeof(R));
    constexpr R letter = (R{1} << bits) - 1;
    constexpr R pair = (((R{1} << bits) - 1) << bits) | letter;
    // A shift by a whole register or more only comes up past the end of a word, where the result is cut down to its
    // length.
    const auto at = [](R text, int i) { return static_cast<R>(text >> ((i * bits) & (all - 1))); };
    // From `i` characters into `a`, on the diagonal that is `k` further into `b`, as far as the characters are the
    // same.
    const auto along = [&](int i, int k) {
        return std::min({i + zeros_below(static_cast<R>(at(a, i) ^ at(b, i + k))) / bits, n, m - k});
    };
    // One edit that stays on the diagonal: one character for another, or two that were swapped.
    const auto across = [&](int i, int k) {
        if constexpr (!Swaps) return i + 1;
        const R x = at(a, i) & pair, y = at(b, i + k) & pair;
        return i + 1 + (x == static_cast<R>(((y >> bits) | (y << bits)) & pair) ? 1 : 0);
    };
    const int longer = m - n, none = along(0, 0);
    if constexpr (Limit == 1) return along(longer == 0 ? across(none, 0) : longer == 1 ? none : none + 1, longer) == n;
    const int left = along(none + 1, -1), on = along(across(none, 0), 0), right = along(none, 1);
    int two;
    switch (longer) {
        case 0: two = std::max({across(on, 0), left, right + 1}); break;
        case 1: two = std::max(across(right, 1), on); break;
        case -1: two = std::max(across(left, -1), on + 1); break;
        case 2: two = right; break;
        default: two = left + 1;
    }
    return along(two, longer) == n;
}

// A query of up to `most` characters in a register, to be compared with words in characters of type C.
template <class C>
class Packed {
public:
    static constexpr std::size_t most = register_bytes / sizeof(C);
    static constexpr std::size_t few = 8 / sizeof(C);

    template <class T>
    explicit Packed(Letters<T> text) : size_(text.size()) {
        if (size_ == 0 || size_ > most) return;
        C copy[most] = {};
        for (std::size_t i = 0; i < size_; ++i) {
            copy[i] = static_cast<C>(text[i]);
            // A character that no word here can have.
            if (code(copy[i]) != code(text[i])) return;
        }
        text_ = packed<Wide128>(copy, size_);
        good_ = true;
    }
    // Whether it can be used for words of this length.
    bool fits(std::size_t length) const { return good_ && length > 0 && length <= most; }

    // Whether a word is within `Limit` edits, 1 or 2. It can be read for as long as a register is.
    template <int Limit>
    LUDISHTEIN_INLINE bool within(const C* word, std::size_t length, bool swaps) const {
        const int n = static_cast<int>(size_), m = static_cast<int>(length);
        if (std::max(size_, length) <= few) {
            const auto a = static_cast<std::uint64_t>(text_), b = packed<std::uint64_t>(word, length);
            return swaps ? near_in_registers<true, Limit, C>(a, n, b, m)
                         : near_in_registers<false, Limit, C>(a, n, b, m);
        }
        const Wide128 b = packed<Wide128>(word, length);
        return swaps ? near_in_registers<true, Limit, C>(text_, n, b, m)
                     : near_in_registers<false, Limit, C>(text_, n, b, m);
    }

private:
    std::size_t size_;
    Wide128 text_ = 0;
    bool good_ = false;
};

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
