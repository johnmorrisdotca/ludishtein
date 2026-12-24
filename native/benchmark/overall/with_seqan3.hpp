// The tests with seqan3.
#pragma once

#include <cstddef>
#include <memory>
#include <ostream>
#include <string>
#include <tuple>
#include <type_traits>
#include <utility>
#include <vector>

#include <seqan3/alignment/configuration/all.hpp>
#include <seqan3/alignment/pairwise/align_pairwise.hpp>
#include <seqan3/alphabet/adaptation/char.hpp>
#include <seqan3/alphabet/gap/gapped.hpp>

#include "ways.hpp"

template <class S>
using Pairs = std::vector<std::tuple<const S&, const S&>>;

inline auto by_edits() {
    return seqan3::align_cfg::method_global{} | seqan3::align_cfg::edit_scheme | seqan3::align_cfg::output_score{};
}
// Its scores are negative: the more edits, the lower. A pair above the limit has the highest number there is.
inline std::size_t edits_of(int score, std::size_t limit) {
    return score > 0 ? limit + 1 : static_cast<std::size_t>(-score);
}

// The distance of every pair, in one call. That is faster than one call for each pair.
template <class S, class Use>
void compare(Pairs<S> pairs, std::size_t limit, Use&& use) {
    std::size_t i = 0;
    if (limit == none)
        for (const auto& one : seqan3::align_pairwise(pairs, by_edits())) use(i++, edits_of(one.score(), limit));
    else
        for (const auto& one :
             seqan3::align_pairwise(pairs, by_edits() | seqan3::align_cfg::min_score{-static_cast<int>(limit)}))
            use(i++, edits_of(one.score(), limit));
}

// The edits themselves, from the two strings with gaps that it returns.
inline Ways edits(const std::vector<std::string>& first, const std::vector<std::string>& second) {
    const auto each_alignment = [&first, &second](std::size_t i, auto&& use) {
        for (const auto& one :
             seqan3::align_pairwise(std::tie(first[i], second[i]), by_edits() | seqan3::align_cfg::output_alignment{}))
            use(one.alignment());
    };
    const auto done = std::make_shared<std::size_t>();
    return {{[=](std::size_t n) {
                 for (std::size_t i = 0; i < n; ++i) each_alignment(i, [](const auto&) {});
                 *done = n;
             },
             [=](std::ostream& out) {
                 std::vector<std::vector<Edit>> all(*done);
                 for (std::size_t i = 0; i < *done; ++i)
                     each_alignment(i, [&](const auto& alignment) {
                         const auto& [a, b] = alignment;
                         std::size_t at = 0, to = 0;
                         for (std::size_t k = 0; k < a.size(); ++k) {
                             const bool added = a[k] == seqan3::gap{}, removed = b[k] == seqan3::gap{};
                             if (added || removed || !(a[k] == b[k]))
                                 all[i].push_back({added ? 'i' : removed ? 'd' : 'r', at, to});
                             at += !added, to += !removed;
                         }
                     });
                 show_edits(out, all);
             }}};
}

template <class S>
Ways ways(const Test& test, const std::vector<S>& first, const std::vector<S>& second) {
    if (test.kind == "distance") {
        const auto values = std::make_shared<std::vector<std::size_t>>();
        return {
            {[=, &first, &second, limit = test.limit](std::size_t n) {
                 Pairs<S> pairs;
                 for (std::size_t i = 0; i < n; ++i) pairs.emplace_back(first[i], second[i]);
                 values->resize(n);
                 compare(std::move(pairs), limit, [&](std::size_t i, std::size_t edits) { (*values)[i] = edits; });
             },
             [=](std::ostream& out) { list(out, *values, values->size(), [&](std::size_t value) { out << value; }); }}};
    }
    if constexpr (std::is_same_v<S, std::string>)
        if (test.kind == "edits") return edits(first, second);
    const auto one_by_one = [](const S& query) {
        return [&query](const S& word, std::size_t limit) {
            std::size_t edits = none;
            compare(Pairs<S>{std::tie(query, word)}, limit, [&](std::size_t, std::size_t found) { edits = found; });
            return edits;
        };
    };
    Ways all = looped(test, first, second, one_by_one);
    // The words of a similar length in one call. The limit then stays as it was.
    const auto near = [&second, limit = test.limit](const S& query, std::size_t from, auto&& use) {
        Pairs<S> pairs;
        std::vector<std::size_t> index;
        for (std::size_t j = from; j < second.size(); ++j)
            if (apart(second[j].size(), query.size()) <= limit)
                pairs.emplace_back(query, second[j]), index.push_back(j);
        compare(std::move(pairs), limit, [&](std::size_t i, std::size_t edits) { use(index[i], edits); });
    };
    if (test.kind == "closest" || test.kind == "closest_once")
        all.push_back(each<std::size_t>([=, &first, limit = test.limit](std::size_t i) {
            std::size_t best = limit == none ? none : limit + 1, index = none;
            near(first[i], 0, [&](std::size_t j, std::size_t edits) {
                if (edits < best) best = edits, index = j;
            });
            return index;
        }));
    if (test.kind == "duplicates")
        all.push_back(pairs_by_row(first.size(), [=, &first, limit = test.limit](std::size_t row, auto& pairs) {
            near(first[row], row + 1, [&](std::size_t j, std::size_t edits) {
                if (edits <= limit) pairs.push_back({row, j, edits});
            });
        }));
    if (test.kind == "table")
        all.push_back(whole([&first, &second] {
            Pairs<S> pairs;
            for (const S& row : first)
                for (const S& column : second) pairs.emplace_back(row, column);
            std::vector<std::size_t> out(pairs.size());
            compare(std::move(pairs), none, [&](std::size_t i, std::size_t edits) { out[i] = edits; });
            return out;
        }));
    return all;
}
