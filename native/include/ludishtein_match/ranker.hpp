// The words of a list with the highest scores.
#pragma once

#include <functional>

#include "choices.hpp"
#include "lists.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD {

/// How `Ranker` scores: `weighted_ratio`, any other of the similarities and ratios, or a function of your own that
/// takes two string views and returns a number, higher for more similar strings. NaN is an error.
template <class Char = char>
class Scorer {
public:
    using View = std::basic_string_view<Char>;

    // A measure or a function is given as it is, as in `options.score = ratio`.
    // NOLINTBEGIN(misc-explicit-constructor)
    template <Kind K>
    Scorer(Measure<K>) : kind_(K) {
        static_assert(!detail::counts(K),
                      "this measure is not a score: use similarity or ratio, or Matcher for the "
                      "closest words by distance");
    }
    template <class Own>
        requires(std::is_invocable_r_v<double, const Own&, View, View> && !requires { Own::kind; } &&
                 !std::same_as<Own, Scorer>)
    Scorer(Own own) : own_(std::move(own)) {
        if (!own_) throw std::invalid_argument("the scorer is empty");
    }
    // NOLINTEND(misc-explicit-constructor)

    /// Your own function, or empty for one of the library's.
    const std::function<double(View, View)>& own() const { return own_; }
    Kind kind() const { return kind_; }

private:
    Kind kind_ = Kind::weighted_ratio;
    std::function<double(View, View)> own_;
};

/// How words are ranked.
template <class Char = char>
struct RankOptions {
    Scorer<Char> score = weighted_ratio;
    /// A function that is applied to every string before it is scored, in the list and in the query. The result still
    /// has the word as it is in the list.
    std::function<std::basic_string<Char>(std::basic_string_view<Char>)> normalize = {};
};

/// A word that was found, and its score.
template <class Char = char>
struct Ranked {
    /// The word as it is in the list. It points into the Ranker.
    std::basic_string_view<Char> word;
    /// Its index in the list.
    std::size_t index;
    double score;
    friend bool operator==(const Ranked&, const Ranked&) = default;
};

inline constexpr double any_score = -std::numeric_limits<double>::infinity();

/// An index of a list, for finding the words with the highest scores. The result is the same as from scoring every
/// word, but the index rules out most of them, which is much faster. For typos in single words, `Matcher` is faster. It
/// keeps a copy of the list, and can be used from several threads at once if your own function can.
template <class Char = char>
class Ranker {
public:
    template <TextList Range>
    explicit Ranker(const Range& words, RankOptions<Char> options = {})
        : options_(std::move(options)), kept_(detail::views(words)) {
        const detail::Keys<Char> keys(kept_.all(), options_);
        if (!options_.score.own()) {
            choices_ =
                std::make_unique<Inside>(keys.views.size(), options_.score.kind(), detail::in_bytes<Char>, keys.get());
        } else if (options_.normalize) {
            keys_ = detail::Kept<Char>(keys.views);
        }
    }

    std::size_t size() const { return kept_.size(); }

    /// The word with the highest score, if that is at least `minimum`. If two words have the same score, it returns the
    /// first.
    std::optional<Ranked<Char>> best(std::basic_string_view<Char> query, double minimum = any_score) const {
        const auto found = highest(query, 1, minimum);
        if (found.empty()) return std::nullopt;
        return Ranked<Char>{kept_[found[0].index], found[0].index, found[0].score};
    }

    /// The `count` words with the highest scores, highest first and then in list order. With `any` as the count, it
    /// returns every word that reaches `minimum`.
    std::vector<Ranked<Char>> search(std::basic_string_view<Char> query, std::size_t count,
                                     double minimum = any_score) const {
        if (count == 0) throw std::invalid_argument("count must be one or more");
        std::vector<Ranked<Char>> out;
        for (const auto& found : highest(query, count, minimum))
            out.push_back({kept_[found.index], found.index, found.score});
        return out;
    }

    /// `best` for many queries. If `threads` is 0, it uses all cores.
    template <TextList Range>
    std::vector<std::optional<Ranked<Char>>> best_many(const Range& queries, double minimum = any_score,
                                                       unsigned threads = 1) const {
        const auto all = detail::views(queries);
        std::vector<std::optional<Ranked<Char>>> out(all.size());
        detail::shared_out(all.size(), 1, threads, [&](std::size_t from, std::size_t to) {
            for (std::size_t i = from; i < to; ++i) out[i] = best(all[i], minimum);
        });
        return out;
    }

private:
    using Inside = detail::Choices<detail::Read<Char>>;
    RankOptions<Char> options_;
    detail::Kept<Char> kept_, keys_;
    std::unique_ptr<Inside> choices_;

    std::vector<detail::Scored> highest(std::basic_string_view<Char> query, std::size_t count, double minimum) const {
        if (minimum != minimum) throw std::invalid_argument("minimum must be a number");
        std::basic_string<Char> changed;
        if (options_.normalize) query = changed = options_.normalize(query);
        if (choices_) return choices_->search(detail::letters(query), count, minimum);
        const detail::Kept<Char>& keys = options_.normalize ? keys_ : kept_;
        detail::Best best(count >= keys.size() ? any : count, minimum);
        for (std::size_t i = 0; i < keys.size(); ++i) {
            const double score = options_.score.own()(query, keys[i]);
            if (score != score) throw std::invalid_argument("the score must be a number, and not NaN");
            best.take(i, score);
        }
        return best.done();
    }
};

template <TextList Range>
explicit Ranker(const Range&, RankOptions<detail::LetterIn<Range>> = {}) -> Ranker<detail::LetterIn<Range>>;

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD
