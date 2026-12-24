// The best words so far, and what rules the others out.
#pragma once

#include <limits>

#include "kinds.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

struct Scored {
    double score;
    std::size_t index;
    // Whether this one goes before another in the result.
    bool operator<(const Scored& other) const {
        return score != other.score ? score > other.score : index < other.index;
    }
};

// The best so far, up to `wanted` of them, and the score that a word needs to be among them.
class Best {
public:
    Best(std::size_t wanted, double minimum) : needed(minimum), wanted_(wanted) {}

    double needed;

    LUDISHTEIN_INLINE void take(std::size_t index, double score) {
        if (!(score >= needed)) return;
        const Scored one{score, index};
        if (held_.size() == wanted_) {
            if (!(one < held_.front())) return;
            std::pop_heap(held_.begin(), held_.end());
            held_.back() = one;
        } else {
            held_.push_back(one);
        }
        // A list that has room for every word needs no order until the end.
        if (wanted_ == any) return;
        std::push_heap(held_.begin(), held_.end());
        if (held_.size() == wanted_) needed = held_.front().score;
    }
    std::size_t wanted() const { return wanted_; }
    // Whether a word at this index could still get in if it had the highest score there is.
    bool may_take(std::size_t index, double highest) const {
        return needed < highest || held_.size() < wanted_ || index < held_.front().index;
    }
    std::vector<Scored> done() {
        std::sort(held_.begin(), held_.end());
        return std::move(held_);
    }

private:
    std::size_t wanted_;
    std::vector<Scored> held_;  // A heap with the worst on top.
};

// A bit for each kind of character that a string has, for each it has twice and for each it has three times, and how
// many more there are. Characters that share a bit only make what two strings seem to have in common larger. All white
// space is one character, because sorted words have a space for any of it.
struct Levels {
    std::uint64_t once = 0, twice = 0, thrice = 0, more = 0;

    template <class C>
    static Levels of(Letters<C> text, bool bytes) {
        Levels out;
        for (const C letter : text) {
            const std::uint64_t bit = is_space(letter, bytes) ? 1 : std::uint64_t{1} << (code(letter) & 63);
            const std::uint64_t second = out.once & bit, third = out.twice & second, fourth = out.thrice & third;
            out.once |= bit, out.twice |= second, out.thrice |= third;
            out.more += fourth != 0;
        }
        return out;
    }
    LUDISHTEIN_INLINE std::uint32_t common(const Levels& other) const {
        return static_cast<std::uint32_t>(ones(once & other.once) + ones(twice & other.twice) +
                                          ones(thrice & other.thrice) + std::min(more, other.more));
    }
};

// The lengths of a query and of a word in the list, and what is left of each at the least once white space is single
// and words that come twice are out.
struct Sizes {
    std::size_t typed, typed_words, length, length_words;
};

// The highest score there can be for two strings that share no word, when they have `common` characters in common at
// most. It never falls as `common` rises. No subsequence of both is longer than that.
template <Kind K>
LUDISHTEIN_INLINE double bound(std::size_t common, const Sizes& sizes) {
    const auto whole = [&](std::size_t n, std::size_t m) { return percent(std::min({common, n, m}), n + m); };
    // Of the lengths there can be, the one that scores highest is the closest to what is in common.
    const auto fit = [&](std::size_t least, std::size_t most) { return std::max(least, std::min(most, common)); };
    // A part of the longer string has at least the characters it has in common with the shorter one.
    const auto part = [&](std::size_t n, std::size_t m) {
        const std::size_t shorter = std::min(n, m), shared = std::min(common, shorter);
        return percent(shared, shorter + shared);
    };
    const auto in_words = [&] {
        return whole(fit(sizes.typed_words, sizes.typed), fit(sizes.length_words, sizes.length));
    };
    const std::size_t n = sizes.typed, m = sizes.length;
    if constexpr (K == Kind::ratio || K == Kind::quick_ratio) return whole(n, m);
    else if constexpr (K == Kind::token_sort_ratio || K == Kind::token_set_ratio || K == Kind::token_ratio)
        return in_words();
    else if constexpr (K == Kind::partial_ratio) return part(n, m);
    else if constexpr (K == Kind::weighted_ratio) {
        if (of_a_length(n, m)) return std::max(whole(n, m), in_words() * 0.95);
        const double scale = part_scale(n, m);
        return std::max({whole(n, m), part(n, m) * scale, part(sizes.typed_words, sizes.length_words) * 0.95 * scale});
    } else if constexpr (K == Kind::similarity) {
        return n + m == 0 ? 1 : static_cast<double>(std::min({common, n, m})) / static_cast<double>(std::max(n, m));
    } else if constexpr (K == Kind::jaro || K == Kind::jaro_winkler) {
        if (n + m == 0) return 1;
        if (common == 0) return 0;
        const double shared = static_cast<double>(common);
        const double most =
            (std::min(1.0, shared / static_cast<double>(n)) + std::min(1.0, shared / static_cast<double>(m)) + 1) / 3;
        return K == Kind::jaro ? most : most + 0.4 * (1 - most);
    } else {
        return part(sizes.typed_words, sizes.length_words);
    }
}

// Whether two strings that share a word can score higher than `bound` says.
constexpr bool shares(Kind kind) { return kind >= Kind::token_set_ratio && kind != Kind::partial_token_sort_ratio; }

// The highest score of two strings that share words `both` characters long in all.
template <Kind K>
double sharing_bound(std::size_t both, std::size_t common, const Sizes& sizes) {
    if constexpr (K == Kind::partial_token_set_ratio || K == Kind::partial_token_ratio) return 100;
    const auto rest_of = [&](std::size_t size) { return size > both + 1 ? size - both - 1 : 0; };
    const std::size_t one = rest_of(sizes.typed_words), other = rest_of(sizes.length_words);
    double set = 100;
    if (one > 0 && other > 0) {
        const std::size_t rest = std::min({common > both + 1 ? common - both - 1 : 0, one, other});
        set = std::max(percent(both + 1 + rest, 2 * (both + 1) + one + other),
                       percent(both, 2 * both + 1 + std::min(one, other)));
    }
    if constexpr (K == Kind::token_set_ratio) return set;
    const double plain = bound<K>(common, sizes);
    if constexpr (K == Kind::token_ratio) return std::max(set, plain);
    return std::max(plain,
                    of_a_length(sizes.typed, sizes.length) ? set * 0.95 : 95 * part_scale(sizes.typed, sizes.length));
}

// Bounds are computed with the same divisions as scores, and this is far more than the rounding of those.
inline constexpr double slack = 1e-9;

// How long the words of a string are, with those that come twice taken once.
template <class C>
std::size_t distinct_size(const Phrase<C>& phrase) {
    if (!phrase.repeats) return phrase.letters.size();
    std::size_t size = 0;
    for (std::size_t i = 0; i < phrase.words.size(); ++i) {
        if (i == 0 || !equal(phrase.word(i - 1), phrase.word(i))) size += phrase.words[i].size() + (size > 0 ? 1 : 0);
    }
    return size;
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
