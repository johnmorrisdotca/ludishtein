// The closest words of a list.
#pragma once

#include <functional>
#include <memory>
#include <optional>

#include "lists.hpp"
#include "lookup.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD {

/// How words are compared.
template <class Char = char>
struct MatchOptions {
    /// Count a swap of two adjacent characters as one edit, not as two.
    bool swaps = false;
    /// A function that is applied to every string before it is compared, in the list and in the query. The result still
    /// has the word as it is in the list.
    std::function<std::basic_string<Char>(std::basic_string_view<Char>)> normalize = {};
    /// Make the indexes for up to this many edits when the Matcher is created, so that no lookup has to wait for one.
    /// More than there are indexes for makes all of them. The functions `closest` and `near_duplicates` ignore it.
    std::size_t prepare_for = 0;
};

/// A word that was found.
template <class Char = char>
struct Match {
    /// The word as it is in the list. It points into the Matcher, or into the list given to `closest`.
    std::basic_string_view<Char> word;
    /// Its index in the list.
    std::size_t index;
    /// Its edit distance to the query. 0 is an exact match.
    std::size_t distance;
    friend bool operator==(const Match&, const Match&) = default;
};

/// An index of a list, for finding the closest word to a query. It keeps a copy of the list, and can be used from
/// several threads at once.
///
/// There is one index for each number of edits up to 5. With `swaps` there are two, and a third for lists of 16,000
/// words or more. A lookup makes the index that it needs if it is not there yet. Those for 3 edits or more wait until
/// ten lookups have needed them, and until then the whole list is searched. `prepare_for` makes them at once. For
/// 100,000 words, each index takes about 3 milliseconds to make and 25 to 75 bytes a word.
template <class Char = char>
class Matcher {
public:
    template <TextList Range>
    explicit Matcher(const Range& words, MatchOptions<Char> options = {})
        : options_(std::move(options)), kept_(detail::views(words)) {
        const detail::Keys<Char> keys(kept_.all(), options_);
        lookup_ = std::make_unique<Inside>(kept_.size(), options_.swaps, options_.prepare_for, keys.get());
    }

    std::size_t size() const { return kept_.size(); }

    /// The closest word within `max_distance` edits. If two words are equally close, it returns the first in the list.
    std::optional<Match<Char>> closest(std::basic_string_view<Char> query, std::size_t max_distance = any) const {
        const auto found = with_key(query, [&](auto key) { return lookup_->closest(key, max_distance); });
        if (found.index == any) return std::nullopt;
        return match(found);
    }

    /// The closest `count` words, closest first and then in list order. With `any` as the count, it
    /// returns every word within `max_distance`.
    std::vector<Match<Char>> search(std::basic_string_view<Char> query, std::size_t count,
                                    std::size_t max_distance = any) const {
        if (count == 0) throw std::invalid_argument("count must be one or more");
        std::vector<Match<Char>> out;
        for (const auto& found : with_key(query, [&](auto key) { return lookup_->search(key, count, max_distance); }))
            out.push_back(match(found));
        return out;
    }

    /// `closest` for many queries. If `threads` is 0, it uses all cores.
    template <TextList Range>
    std::vector<std::optional<Match<Char>>> closest_many(const Range& queries, std::size_t max_distance = any,
                                                         unsigned threads = 1) const {
        const auto all = detail::views(queries);
        std::vector<std::optional<Match<Char>>> out(all.size());
        detail::shared_out(all.size(), 1 + all.size() / 2000, threads, [&](std::size_t from, std::size_t to) {
            for (std::size_t i = from; i < to; ++i) out[i] = closest(all[i], max_distance);
        });
        return out;
    }

private:
    using Inside = detail::Lookup<detail::Read<Char>>;
    MatchOptions<Char> options_;
    detail::Kept<Char> kept_;
    std::unique_ptr<Inside> lookup_;

    template <class Work>
    auto with_key(std::basic_string_view<Char> query, Work&& work) const {
        if (!options_.normalize) return work(detail::letters(query));
        const std::basic_string<Char> key = options_.normalize(query);
        return work(detail::letters(key));
    }
    Match<Char> match(const detail::Found& found) const { return {kept_[found.index], found.index, found.distance}; }
};

template <TextList Range>
explicit Matcher(const Range&, MatchOptions<detail::LetterIn<Range>> = {}) -> Matcher<detail::LetterIn<Range>>;

/// The closest word in a list, for a single lookup without an index. The result is the same as
/// `Matcher(words).closest(query)`, but the word points into `words`, which must still be there when it is used.
template <Text T, TextList Range>
std::optional<Match<LetterOf<T>>> closest(const T& query, const Range& words, std::size_t max_distance = any,
                                          const MatchOptions<LetterOf<T>>& options = {}) {
    detail::must_last<Range>();
    using Char = LetterOf<T>;
    const std::basic_string<Char> key =
        options.normalize ? options.normalize(detail::view_of(query)) : std::basic_string<Char>();
    const auto text = options.normalize ? detail::letters(key) : detail::letters(query);
    detail::Typed<detail::Read<Char>> typed(text, options.swaps);
    detail::OneByOne all(max_distance);
    std::optional<Match<Char>> best;
    for (const auto& entry : words) {
        const std::basic_string_view<Char> word = detail::view_of(entry);
        std::basic_string<Char> changed;
        if (options.normalize) changed = options.normalize(word);
        if (all.take(typed, text, options.normalize ? detail::letters(changed) : detail::letters(word))) {
            best = Match<Char>{word, all.best().index, all.best().distance};
            if (best->distance == 0) break;
        }
    }
    return best;
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD
