// Every measure by its name, for two strings.
#pragma once

#include "distance.hpp"
#include "ratios.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD {

/// The measures. Those up to `hamming_distance` return whole numbers.
enum class Kind {
    distance,
    osa_distance,
    damerau_distance,
    indel_distance,
    lcs_length,
    hamming_distance,
    similarity,
    jaro,
    jaro_winkler,
    ratio,
    quick_ratio,
    partial_ratio,
    token_sort_ratio,
    token_set_ratio,
    token_ratio,
    partial_token_sort_ratio,
    partial_token_set_ratio,
    partial_token_ratio,
    weighted_ratio,
};

namespace detail {

constexpr bool counts(Kind kind) { return kind <= Kind::hamming_distance; }
constexpr bool by_words(Kind kind) { return kind >= Kind::token_sort_ratio; }
constexpr bool only_by_words(Kind kind) { return by_words(kind) && kind != Kind::weighted_ratio; }

// Whether the lanes in lanes.hpp can work it out.
constexpr bool in_lanes(Kind kind) {
    switch (kind) {
        case Kind::distance:
        case Kind::osa_distance:
        case Kind::indel_distance:
        case Kind::lcs_length:
        case Kind::similarity:
        case Kind::ratio:
        case Kind::quick_ratio:
        case Kind::jaro:
        case Kind::jaro_winkler: return true;
        default: return false;
    }
}

template <Kind K>
using Value = std::conditional_t<counts(K), std::uint32_t, double>;

template <bool Swaps, class A, class B>
std::size_t edits_of(const Pattern<A>& a, const Pattern<B>& b) {
    const std::size_t n = a.size(), m = b.size();
    if (a.places != nullptr)
        return a.places->use([&](const auto& peq) { return one_word<Swaps>(peq, n, b.letters.data(), m, n + m); });
    if (b.places != nullptr)
        return b.places->use([&](const auto& peq) { return one_word<Swaps>(peq, m, a.letters.data(), n, n + m); });
    return between<Swaps>(a.letters, b.letters, any - 1);
}

// The value. When a score is not above `above`, some of them give another that is not above it either.
template <Kind K, class A, class B>
auto score_of(Side<A>& first, Side<B>& second, double above = 0) {
    const Pattern<A>& a = first.text();
    const Pattern<B>& b = second.text();
    if constexpr (K == Kind::distance) return edits_of<false>(a, b);
    else if constexpr (K == Kind::osa_distance) return edits_of<true>(a, b);
    else if constexpr (K == Kind::damerau_distance) return damerau(a.letters, b.letters);
    else if constexpr (K == Kind::indel_distance) return a.size() + b.size() - 2 * common(a, b);
    else if constexpr (K == Kind::lcs_length) return common(a, b);
    else if constexpr (K == Kind::hamming_distance) return hamming(a.letters, b.letters);
    else if constexpr (K == Kind::similarity) return likeness(edits_of<false>(a, b), std::max(a.size(), b.size()));
    else if constexpr (K == Kind::jaro) return jaro_of(a, b);
    else if constexpr (K == Kind::jaro_winkler)
        return winkler(jaro_of(a, b), a.letters, b.letters, usual_prefix_weight);
    else if constexpr (K == Kind::ratio) return ratio_of(a, b);
    else if constexpr (K == Kind::quick_ratio) return a.size() == 0 || b.size() == 0 ? 0.0 : ratio_of(a, b);
    else if constexpr (K == Kind::partial_ratio) return partial(a, b, above).score;
    else if constexpr (K == Kind::weighted_ratio) return weighted(first, second, above);
    else {
        const Phrase<A>& one = first.words();
        const Phrase<B>& other = second.words();
        if constexpr (K == Kind::token_sort_ratio) return ratio_of(one.pattern(), other.pattern());
        else if constexpr (K == Kind::token_set_ratio) return set_score(*Comparison<60, A, B>(one, other));
        else if constexpr (K == Kind::token_ratio) return any_order_score(one, other);
        else if constexpr (K == Kind::partial_token_sort_ratio)
            return partial(one.pattern(), other.pattern(), above).score;
        else if constexpr (K == Kind::partial_token_set_ratio) return part_set_score(one, other, above);
        else return any_part_score(one, other, above);
    }
}

// The memory for the words of a string, which a thread keeps from one call to the next. `Use` tells the two strings of a
// pair apart.
template <class C, int Use>
Splitter<C>& scratch_words() {
    thread_local Splitter<C> splitter;
    return splitter;
}

template <Kind K, class A, class B>
auto score_two(Letters<A> first, Letters<B> second, [[maybe_unused]] bool first_bytes,
               [[maybe_unused]] bool second_bytes) {
    if constexpr (by_words(K)) {
        Splitter<A>& words = scratch_words<A, 0>();
        Splitter<B>& other_words = scratch_words<B, 1>();
        Side<A> one({first}, first_bytes, words);
        Side<B> other({second}, second_bytes, other_words);
        const auto score = score_of<K>(one, other);
        // What a long string needed is given back.
        constexpr std::size_t kept = std::size_t{1} << 16;
        if (first.size() > kept) words = {};
        if (second.size() > kept) other_words = {};
        return score;
    } else {
        Side<A> one(Pattern<A>{first});
        Side<B> other(Pattern<B>{second});
        return score_of<K>(one, other);
    }
}

template <class Char>
inline constexpr bool in_bytes = std::same_as<Char, char> || std::same_as<Char, char8_t>;

}  // namespace detail

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD
