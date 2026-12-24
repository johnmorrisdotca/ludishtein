// The entries of a list that are close to each other.
#pragma once

#include <numeric>

#include "matcher.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD {

/// Two entries of one list that are close to each other.
struct Pair {
    /// The index of the earlier entry in the list.
    std::size_t first;
    /// The index of the later entry.
    std::size_t second;
    /// Their edit distance. 0 is an exact duplicate.
    std::size_t distance;
    friend bool operator==(const Pair&, const Pair&) = default;
};

namespace detail {

// Every pair of entries within `max_distance` edits, in list order. `text` is as in Words::fill.
template <class C, class Get>
std::vector<Pair> pairs_within(std::size_t total, std::size_t max_distance, bool swaps, unsigned threads, Get&& text) {
    Words<C> words;
    words.fill(total, std::forward<Get>(text));
    const std::size_t most = std::min(max_distance, words.longest);
    // With swaps, one piece more than there are edits and a search across the cuts for one or two edits, and more
    // pieces above that.
    const bool across = swaps && (most == 1 || most == 2);
    Pieces pieces, single;
    if (most < words.longest) pieces.fill(words, most, swaps && !across ? most * 2 + 1 : most + 1);
    else pieces.most = most;
    if (across && most == 2) single.fill(words, 1, 2);
    const Pieces* const indexes[2] = {most == 2 ? &single : &pieces, &pieces};

    constexpr std::size_t lot = 64;
    std::vector<std::vector<Pair>> lots(total / lot + 1);
    shared_out(total, lot, threads, [&](std::size_t from, std::size_t to) {
        std::vector<Pair> mine;
        std::vector<std::uint32_t> places;
        std::size_t length = static_cast<std::size_t>(std::upper_bound(words.starts.begin(), words.starts.end(), from) -
                                                      words.starts.begin()) -
                             1;
        for (std::size_t at = from; at < to; ++at) {
            while (at >= words.starts[length + 1]) ++length;
            const Letters<C> word(words.word(at, length), length);
            const std::size_t one = words.order[at];
            const std::uint32_t kinds = words.kinds[at];
            const Numbers<30> numbers(word);
            Typed<C> typed(word, swaps);
            for (std::size_t other = length, last = std::min(words.longest, length + most); other <= last; ++other) {
                places.clear();
                // Each entry against those after it, which are as long or longer.
                const auto visit = [&](std::size_t, std::size_t found) {
                    if (found > at) places.push_back(static_cast<std::uint32_t>(found));
                };
                search(words, pieces, numbers, length, kinds, other, swaps, any, visit);
                if (across) {
                    const Room<C, 32> copy(length + 1);
                    std::copy(word.begin(), word.end(), copy.data());
                    search_across_cuts(words, indexes, most, copy.data(), length, kinds, other, any, visit);
                }
                if (places.size() > 1) {
                    std::sort(places.begin(), places.end());
                    places.erase(std::unique(places.begin(), places.end()), places.end());
                }
                for (const std::uint32_t found : places) {
                    const std::size_t edits = typed.edits(words.word(found, other), other, most);
                    if (edits > most) continue;
                    const std::size_t two = words.order[found];
                    mine.push_back({std::min(one, two), std::max(one, two), edits});
                }
            }
        }
        lots[from / lot] = std::move(mine);
    });

    // Into list order: each pair to the stretch of its first entry, and then every stretch by the second. The stretch
    // of entry i begins at starts[i + 1] while it is filled, which leaves its end there.
    std::vector<std::size_t> starts(total + 2);
    for (const auto& some : lots)
        for (const Pair& pair : some) ++starts[pair.first + 2];
    std::partial_sum(starts.begin(), starts.end(), starts.begin());
    std::vector<Pair> pairs(starts[total + 1]);
    for (auto& some : lots) {
        for (const Pair& pair : some) pairs[starts[pair.first + 1]++] = pair;
        some = {};
    }
    shared_out(total, 512, threads, [&](std::size_t from, std::size_t to) {
        for (std::size_t i = from; i < to; ++i)
            std::sort(pairs.begin() + static_cast<std::ptrdiff_t>(starts[i]),
                      pairs.begin() + static_cast<std::ptrdiff_t>(starts[i + 1]),
                      [](const Pair& a, const Pair& b) { return a.second < b.second; });
    });
    return pairs;
}

}  // namespace detail

/// Every pair of entries within `max_distance` edits of each other, in list order. If `threads` is 0, it uses all
/// cores.
template <TextList Range>
std::vector<Pair> near_duplicates(const Range& words, std::size_t max_distance,
                                  const MatchOptions<detail::LetterIn<Range>>& options = {}, unsigned threads = 1) {
    using Char = detail::LetterIn<Range>;
    const detail::Keys<Char> keys(detail::views(words), options);
    return detail::pairs_within<detail::Read<Char>>(keys.views.size(), max_distance, options.swaps, threads,
                                                    keys.get());
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD
