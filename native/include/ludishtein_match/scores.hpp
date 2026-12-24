// The measures and scores as functions of two strings.
#pragma once

#include "kinds.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD {

/// A measure of two strings. It is a constant that can be called like a function, and passed to `score_pairs`,
/// `score_table` and `Ranker`.
template <Kind K>
struct Measure {
    static constexpr Kind kind = K;
    /// A whole number for the distances and `lcs_length`, and a floating-point number for the others.
    using Result = std::conditional_t<detail::counts(K), std::size_t, double>;

    template <Text A, Text B>
    Result operator()(const A& first, const B& second) const {
        const auto a = detail::letters(first);
        const auto b = detail::letters(second);
        // These want nothing made ready.
        if constexpr (K == Kind::distance) return detail::between<false>(a, b, any - 1);
        else if constexpr (K == Kind::osa_distance) return detail::between<true>(a, b, any - 1);
        else
            return static_cast<Result>(
                detail::score_two<K>(a, b, detail::in_bytes<LetterOf<A>>, detail::in_bytes<LetterOf<B>>));
    }
    /// For the two distances that can stop early: the distance, or `max_distance + 1` when it is more than that.
    template <Text A, Text B>
        requires(K == Kind::distance || K == Kind::osa_distance)
    Result operator()(const A& first, const B& second, std::size_t max_distance) const {
        return detail::between<K == Kind::osa_distance>(detail::letters(first), detail::letters(second),
                                                        std::min(max_distance, any - 1));
    }
    /// For `jaro_winkler`: how much each character of the common prefix counts, 0 to 1. The result is never above 1.
    template <Text A, Text B>
        requires(K == Kind::jaro_winkler)
    Result operator()(const A& first, const B& second, double prefix_weight) const {
        if (!(prefix_weight >= 0 && prefix_weight <= 1))
            throw std::invalid_argument("prefix_weight must be a number from 0 to 1");
        const auto a = detail::letters(first);
        const auto b = detail::letters(second);
        using One = typename decltype(a)::value_type;
        using Other = typename decltype(b)::value_type;
        return detail::winkler(detail::jaro_of(detail::Pattern<One>{a}, detail::Pattern<Other>{b}), a, b,
                               prefix_weight);
    }
};

/// The Levenshtein distance: the fewest characters to add, remove or replace to turn one string into the other.
inline constexpr Measure<Kind::distance> distance{};
/// The Levenshtein distance with a swap of two adjacent characters as one edit (optimal string alignment).
inline constexpr Measure<Kind::osa_distance> osa_distance{};
/// The full Damerau-Levenshtein distance: characters can also be added or removed between two that were swapped.
inline constexpr Measure<Kind::damerau_distance> damerau_distance{};
/// The fewest characters to add or remove to turn one string into the other. Replacing a character counts as two edits.
inline constexpr Measure<Kind::indel_distance> indel_distance{};
/// The length of the longest common subsequence: the most characters that both have in the same order.
inline constexpr Measure<Kind::lcs_length> lcs_length{};
/// The number of positions with a different character. Each extra character of a longer string counts as one.
inline constexpr Measure<Kind::hamming_distance> hamming_distance{};
/// 1 minus the Levenshtein distance divided by the longer length: 1 for equal strings.
inline constexpr Measure<Kind::similarity> similarity{};
/// The Jaro similarity, 0 to 1, made for the names of people.
inline constexpr Measure<Kind::jaro> jaro{};
/// The Jaro similarity, raised for strings with a common prefix of up to four characters.
inline constexpr Measure<Kind::jaro_winkler> jaro_winkler{};
/// 0 to 100: twice the length of the longest common subsequence, divided by the length of both strings together.
inline constexpr Measure<Kind::ratio> ratio{};
/// The same as `ratio`, but 0 if either string is empty, even if both are.
inline constexpr Measure<Kind::quick_ratio> quick_ratio{};
/// The `ratio` of the shorter string and the most similar part of the longer one.
inline constexpr Measure<Kind::partial_ratio> partial_ratio{};
/// The `ratio` with the words of each string sorted first.
inline constexpr Measure<Kind::token_sort_ratio> token_sort_ratio{};
/// A score for the words in common, in any order. 100 when every word of one string is in the other.
inline constexpr Measure<Kind::token_set_ratio> token_set_ratio{};
/// The higher of `token_sort_ratio` and `token_set_ratio`, faster than calling both.
inline constexpr Measure<Kind::token_ratio> token_ratio{};
/// The `partial_ratio` with the words of each string sorted first.
inline constexpr Measure<Kind::partial_token_sort_ratio> partial_token_sort_ratio{};
/// 100 when two strings have a word in common, otherwise the `partial_ratio` of their sorted words, without repeats.
inline constexpr Measure<Kind::partial_token_set_ratio> partial_token_set_ratio{};
/// The higher of `partial_token_sort_ratio` and `partial_token_set_ratio`, faster than calling both.
inline constexpr Measure<Kind::partial_token_ratio> partial_token_ratio{};
/// A good general-purpose score: the highest of `ratio`, `token_ratio` and, for strings of different length, the
/// partial ones. The less strict ones are multiplied by a weight below 1.
inline constexpr Measure<Kind::weighted_ratio> weighted_ratio{};

/// One of the two arguments of a function.
enum class Which { first, second };

/// The part of a string that `partial_match` found.
struct PartialMatch {
    /// The `partial_ratio` of the two strings, 0 to 100.
    double score;
    /// The string that has the part: the longer one, or either if they are equally long.
    Which within;
    /// Where the part starts in that string.
    std::size_t start;
    /// Where it ends, one past its last character.
    std::size_t end;
    friend bool operator==(const PartialMatch&, const PartialMatch&) = default;
};

/// The part of the longer string that is most similar to the shorter one, and its score. If several parts have that
/// score, it returns the first. If the strings are equally long, a part of the second comes before one of the first. If
/// they have no character in common, the part is empty.
template <Text A, Text B>
PartialMatch partial_match(const A& first, const B& second) {
    const auto a = detail::letters(first);
    const auto b = detail::letters(second);
    using One = typename decltype(a)::value_type;
    using Other = typename decltype(b)::value_type;
    const detail::Part best = detail::partial(detail::Pattern<One>{a}, detail::Pattern<Other>{b}, 0, true);
    return {best.score, best.of_first ? Which::first : Which::second, best.start, best.stop};
}

/// The words of a string, sorted, with one space between them, for matching that ignores their order. Words are
/// separated as in the token ratios.
template <Text T>
    requires Character<LetterOf<T>>
std::basic_string<LetterOf<T>> sort_words(const T& text) {
    using Char = LetterOf<T>;
    detail::Splitter<detail::Read<Char>> splitter;
    const auto words = splitter.read(detail::letters(text), detail::in_bytes<Char>).letters;
    return std::basic_string<Char>(words.begin(), words.end());
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD
