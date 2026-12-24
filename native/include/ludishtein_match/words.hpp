// A list of words in order of length, and what rules most of them out for a query.
#pragma once

#include <limits>
#include <vector>

#include "letters.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// Which kinds of character a string has, and which it has twice. One edit takes away one bit at most and brings in one
// at most, so the bits that two strings do not share bound their distance from below. Characters that share a bit only
// weaken that. The bits for twice are the ones that no small character from a to z has.
struct Kinds {
    std::uint32_t once = 0, twice = 0;

    LUDISHTEIN_INLINE void add(std::uint32_t letter) {
        constexpr std::uint32_t second[8] = {1u, 1u << 27, 1u << 28, 1u << 29, 1u << 30, 1u << 31, 1u, 1u << 27};
        const std::uint32_t bit = std::uint32_t{1} << (letter & 31);
        twice |= (once & bit) != 0 ? second[letter & 7] : 0;
        once |= bit;
    }
    std::uint32_t bits() const { return once | twice; }
};

template <class C>
LUDISHTEIN_INLINE std::uint32_t kinds_of(const C* text, std::size_t n) {
    Kinds kinds;
    for (std::size_t i = 0; i < n; ++i) kinds.add(code(text[i]));
    return kinds.bits();
}

LUDISHTEIN_INLINE bool may_be_within(std::uint32_t mine, std::uint32_t theirs, std::size_t limit) {
    return ones(mine & ~theirs) <= limit && ones(theirs & ~mine) <= limit;
}

// How many words are looked at together. The compiler turns that into vector instructions.
inline constexpr std::size_t together = 16;

// Which of the next words may be within `limit` edits of one with the kinds `mine`, a bit for each.
LUDISHTEIN_INLINE std::uint32_t may_be_within_any(std::uint32_t mine, const std::uint32_t* theirs, std::size_t limit) {
    // With the lowest bit taken off once for each edit, nothing may be left.
    std::uint32_t left[together], kept = 0;
    const auto less = [](std::uint32_t bits) { return bits & (bits - 1); };
    if (limit == 1) {
        for (std::size_t i = 0; i < together; ++i) left[i] = less(mine & ~theirs[i]) | less(theirs[i] & ~mine);
    } else if (limit == 2) {
        for (std::size_t i = 0; i < together; ++i)
            left[i] = less(less(mine & ~theirs[i])) | less(less(theirs[i] & ~mine));
    } else {
        // The highest bit is set where one of the two is above the limit.
        const int most = static_cast<int>(std::min<std::size_t>(limit, 32));
        for (std::size_t i = 0; i < together; ++i)
            left[i] = static_cast<std::uint32_t>((most - std::popcount(mine & ~theirs[i])) |
                                                 (most - std::popcount(theirs[i] & ~mine))) >>
                      31;
    }
    for (std::size_t i = 0; i < together; ++i) kept |= static_cast<std::uint32_t>(left[i] == 0) << i;
    return kept;
}

// Calls `visit` with each of `count` indexes, which are in order, whose word may be within `limit` edits. Those from
// `end` on are left out. There must be `together` more kinds after the last.
template <class Visit>
LUDISHTEIN_INLINE void each_alike(const std::uint32_t* indexes, const std::uint32_t* kinds, std::size_t count,
                                  std::uint32_t mine, std::size_t limit, const std::size_t& end, Visit&& visit) {
    for (std::size_t from = 0; from < count && indexes[from] < end; from += together) {
        std::uint32_t kept = may_be_within_any(mine, kinds + from, limit);
        if (count - from < together) kept &= (std::uint32_t{1} << (count - from)) - 1;
        for (; kept != 0; kept &= kept - 1) {
            const std::size_t index = indexes[from + static_cast<std::size_t>(std::countr_zero(kept))];
            if (index >= end) return;
            visit(index);
        }
    }
}

// A number for any stretch of a string. The same characters give the same number, whatever type holds them. `Use` is as
// in Room.
template <int Use>
class Numbers {
public:
    template <class C>
    explicit Numbers(Letters<C> text) : sums_(text.size() + 1) {
        std::uint64_t sum = 0;
        sums_[0] = 0;
        for (std::size_t i = 0; i < text.size(); ++i) sums_[i + 1] = sum = sum * base + code(text[i]) + 1;
    }
    LUDISHTEIN_INLINE std::uint64_t operator()(std::size_t from, std::size_t size) const {
        return sums_[from + size] - sums_[from] * power(size);
    }

    template <class C>
    LUDISHTEIN_INLINE static std::uint64_t of(const C* text, std::size_t size) {
        std::uint64_t sum = 0;
        for (std::size_t i = 0; i < size; ++i) sum = sum * base + code(text[i]) + 1;
        return sum;
    }

private:
    static constexpr std::uint64_t base = 0x9e3779b97f4a7c15u;
    static constexpr std::size_t kept = 64;
    struct Powers {
        std::uint64_t at[kept];
        constexpr Powers() : at{} {
            at[0] = 1;
            for (std::size_t i = 1; i < kept; ++i) at[i] = at[i - 1] * base;
        }
    };
    LUDISHTEIN_INLINE static std::uint64_t power(std::size_t size) {
        static constexpr Powers powers;
        std::uint64_t out = 1;
        for (; size >= kept; size -= kept - 1) out *= powers.at[kept - 1];
        return out * powers.at[size];
    }
    Room<std::uint64_t, Use> sums_;
};

// Words in one buffer, from the shortest to the longest, those of one length in list order. A word's position in that
// order is called `at` here, and its position in the caller's list `index`.
template <class C>
struct Words {
    std::vector<C> units;
    std::vector<std::size_t> starts;     // The words of length l are at starts[l] up to starts[l + 1].
    std::vector<std::size_t> offsets;    // Where the first word of length l is in `units`.
    std::vector<std::uint32_t> order;    // Each word's index.
    std::vector<std::uint32_t> places;   // Each index's word.
    std::vector<std::uint32_t> lengths;  // By index.
    std::vector<std::uint32_t> kinds;    // With some more after the last, as each_alike wants.
    std::uint32_t in_every = ~std::uint32_t{0}, in_some = 0;  // The kinds that every word has, and that any has.
    std::size_t longest = 0;

    std::size_t size() const { return order.size(); }
    LUDISHTEIN_INLINE const C* word(std::size_t at, std::size_t length) const {
        return units.data() + offsets[length] + (at - starts[length]) * length;
    }

    bool none_of(std::size_t length) const { return starts[length] == starts[length + 1]; }
    std::size_t length_at(std::size_t at) const {
        return static_cast<std::size_t>(std::upper_bound(starts.begin(), starts.end(), at) - starts.begin()) - 1;
    }

    // `text(i, use)` calls `use` with word i of the list, as characters of any type whose values fit in a C.
    template <class Get>
    void fill(std::size_t total, Get&& text) {
        if (total >= std::numeric_limits<std::uint32_t>::max() / 2) throw std::length_error("the list is too long");
        lengths.resize(total);
        for (std::size_t i = 0; i < total; ++i) {
            text(i, [&](auto letters) {
                if (letters.size() >= std::numeric_limits<std::uint32_t>::max())
                    throw std::length_error("a word is too long");
                lengths[i] = static_cast<std::uint32_t>(letters.size());
                longest = std::max(longest, letters.size());
            });
        }
        starts.assign(longest + 2, 0);
        offsets.assign(longest + 1, 0);
        for (const std::uint32_t length : lengths) ++starts[length + 1];
        std::size_t used = 0;
        for (std::size_t length = 0; length <= longest; ++length) {
            offsets[length] = used;
            used += starts[length + 1] * length;
            starts[length + 1] += starts[length];
        }
        units.resize(used + 16);  // So that the last word can be read whole, as near.hpp does.
        order.resize(total);
        places.resize(total);
        kinds.resize(total + together);
        std::vector<std::size_t> next(starts.begin(), starts.end() - 1);
        for (std::size_t i = 0; i < total; ++i) {
            const std::size_t length = lengths[i];
            const std::size_t at = next[length]++;
            order[at] = static_cast<std::uint32_t>(i);
            places[i] = static_cast<std::uint32_t>(at);
            C* const out = units.data() + offsets[length] + (at - starts[length]) * length;
            text(i, [&](auto letters) {
                Kinds seen;
                for (std::size_t k = 0; k < length; ++k) {
                    out[k] = static_cast<C>(letters[k]);
                    seen.add(code(letters[k]));
                }
                kinds[at] = seen.bits();
                in_every &= kinds[at], in_some |= kinds[at];
            });
        }
    }

    // Whether any word can be within `limit` edits, 1 or more, of a string with these kinds.
    LUDISHTEIN_INLINE bool possible(std::uint32_t mine, std::size_t limit) const {
        const std::uint32_t gone = mine & ~in_some, come = in_every & ~mine;
        return (gone | come) == 0 || (ones(gone) <= limit && ones(come) <= limit);
    }
};

// For finding a word that is this very string.
struct Exact {
    std::vector<std::uint32_t> slots;  // Open addressing. One more than a word's `at`, or 0.

    static std::size_t mixed(std::uint64_t number, std::size_t n) {
        return static_cast<std::size_t>(((number ^ n) * 0xbf58476d1ce4e5b9u) >> 32);
    }

    template <class C>
    void fill(const Words<C>& words) {
        slots.assign(std::bit_ceil(words.size() * 2 + 2), 0);
        const std::size_t mask = slots.size() - 1;
        // Words of one length are in list order, so the first of two equal ones is the one kept.
        for (std::size_t length = 0; length <= words.longest; ++length) {
            for (std::size_t at = words.starts[length]; at < words.starts[length + 1]; ++at) {
                const C* const word = words.word(at, length);
                std::size_t slot = mixed(Numbers<30>::of(word, length), length) & mask;
                for (; slots[slot] != 0; slot = (slot + 1) & mask) {
                    const std::size_t other = slots[slot] - 1;
                    if (other >= words.starts[length] &&
                        equal(Letters<C>(words.word(other, length), length), Letters<C>(word, length)))
                        break;
                }
                if (slots[slot] == 0) slots[slot] = static_cast<std::uint32_t>(at + 1);
            }
        }
    }
    // The index of the first word that is the string with this number.
    template <class C, class T>
    std::size_t find(const Words<C>& words, Letters<T> text, std::uint64_t number) const {
        const std::size_t n = text.size();
        if (n > words.longest || words.size() == 0) return any;
        const std::size_t mask = slots.size() - 1, first = words.starts[n], stop = words.starts[n + 1];
        for (std::size_t slot = mixed(number, n) & mask; slots[slot] != 0; slot = (slot + 1) & mask) {
            const std::size_t at = slots[slot] - 1;
            if (at >= first && at < stop && equal(Letters<C>(words.word(at, n), n), text)) return words.order[at];
        }
        return any;
    }
};

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
