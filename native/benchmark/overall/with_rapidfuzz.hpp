// The tests with rapidfuzz-cpp.
#pragma once

#include <algorithm>
#include <cstddef>
#include <memory>
#include <ostream>
#include <string>
#include <utility>
#include <vector>

#include <rapidfuzz/distance.hpp>
#include <rapidfuzz/fuzz.hpp>

#include "ways.hpp"

namespace rf = rapidfuzz;

// The list in groups of similar length, each compared with the query at once. Its documentation calls these classes
// experimental.
template <int Most>
struct Group {
    std::unique_ptr<rf::experimental::MultiLevenshteinShort<Most>> scorer;
    std::vector<std::size_t> index;
    std::vector<std::size_t> scores;

    template <class S>
    void fill(const std::vector<S>& words, std::size_t from) {
        for (std::size_t i = 0; i < words.size(); ++i)
            if (words[i].size() >= from && words[i].size() <= Most) index.push_back(i);
        if (index.empty()) return;
        scorer = std::make_unique<rf::experimental::MultiLevenshteinShort<Most>>(index.size());
        for (const std::size_t i : index) scorer->insert(words[i]);
        scores.resize(scorer->result_count());
    }
    template <class S, class Use>
    void compare(const S& query, std::size_t limit, Use&& use) {
        if (index.empty()) return;
        scorer->distance(scores.data(), scores.size(), query, limit);
        for (std::size_t i = 0; i < index.size(); ++i) use(index[i], scores[i]);
    }
};
struct Groups {
    Group<8> a;
    Group<16> b;
    Group<32> c;
    Group<64> d;
    template <class S>
    explicit Groups(const std::vector<S>& words) {
        a.fill(words, 0), b.fill(words, 9), c.fill(words, 17), d.fill(words, 33);
    }
    template <class S, class Use>
    void compare(const S& query, std::size_t limit, Use&& use) {
        a.compare(query, limit, use), b.compare(query, limit, use), c.compare(query, limit, use),
            d.compare(query, limit, use);
    }
};

template <class S>
bool all_short(const std::vector<S>& strings) {
    return std::all_of(strings.begin(), strings.end(), [](const S& one) { return one.size() <= 64; });
}

template <class S>
Ways ways(const Test& test, const std::vector<S>& first, const std::vector<S>& second) {
    using Char = typename S::value_type;
    const std::string& kind = test.kind;
    const std::size_t limit = test.limit, hint = test.hint;
    const auto plain = [](const S& query) {
        return [scorer = rf::CachedLevenshtein<Char>(query)](const S& word, std::size_t most) {
            return scorer.distance(word, most);
        };
    };
    if (kind == "closest_osa")
        return {closest_loop(first, second, limit, [](const S& query) {
            return [scorer = rf::CachedOSA<Char>(query)](const S& word, std::size_t most) {
                return scorer.distance(word, most);
            };
        })};
    if (kind == "closest" || kind == "closest_once") {
        Ways all{closest_loop(first, second, limit, plain)};
        if (kind == "closest" && all_short(second)) {
            const auto groups = std::make_shared<Groups>(second);
            all.push_back(each<std::size_t>([=, &first](std::size_t i) {
                std::size_t index = none, best = limit;
                groups->compare(first[i], limit, [&](std::size_t j, std::size_t distance) {
                    if (distance < best || (distance == best && j < index)) best = distance, index = j;
                });
                return index;
            }));
        }
        return all;
    }
    if (kind == "distance") {
        return {each<std::size_t>([=, &first, &second](std::size_t i) {
                    return rf::levenshtein_distance(first[i], second[i], {1, 1, 1}, limit);
                }),
                each<std::size_t>([=, &first, &second](std::size_t i) {
                    return rf::levenshtein_distance(first[i], second[i], {1, 1, 1}, limit, hint);
                })};
    }
    COUNTS("osa", rf::osa_distance);
    COUNTS("damerau_distance", rf::damerau_levenshtein_distance);
    COUNTS("indel_distance", rf::indel_distance);
    COUNTS("lcs_length", rf::lcs_seq_similarity);
    COUNTS("hamming_distance", rf::hamming_distance);
    SCORES("jaro", rf::jaro_similarity);
    SCORES("jaro_winkler", rf::jaro_winkler_similarity);
    SCORES("ratio", rf::fuzz::ratio);
    SCORES("partial_ratio", rf::fuzz::partial_ratio);
    SCORES("token_sort_ratio", rf::fuzz::token_sort_ratio);
    SCORES("token_set_ratio", rf::fuzz::token_set_ratio);
    SCORES("token_ratio", rf::fuzz::token_ratio);
    SCORES("partial_token_sort_ratio", rf::fuzz::partial_token_sort_ratio);
    SCORES("partial_token_set_ratio", rf::fuzz::partial_token_set_ratio);
    SCORES("partial_token_ratio", rf::fuzz::partial_token_ratio);
    SCORES("weighted_ratio", rf::fuzz::WRatio);
    SCORES("quick_ratio", rf::fuzz::QRatio);
    // One scorer for each query, which skips a word early when its score cannot be among the best.
    const auto best = [&](auto make, auto score) -> Ways {
        return {ranking([=, &second, &first](std::size_t i) {
            const auto scorer = make(first[i]);
            std::vector<std::pair<double, std::size_t>> top;
            double least = 0;
            for (std::size_t j = 0; j < second.size(); ++j) {
                const double value = score(scorer, second[j], least);
                if (top.size() == limit && value <= least) continue;
                if (top.size() == limit) top.pop_back();
                top.insert(std::upper_bound(top.begin(), top.end(), value,
                                            [](double a, const auto& b) { return a > b.first; }),
                           {value, j});
                if (top.size() == limit) least = top.back().first;
            }
            std::vector<std::size_t> indices;
            for (const auto& [value, j] : top) indices.push_back(j);
            return indices;
        })};
    };
    const auto of_ratio = [](const auto& scorer, const S& word, double least) {
        return scorer.similarity(word, least);
    };
    if (kind == "best_ratio") return best([](const S& query) { return rf::fuzz::CachedRatio<Char>(query); }, of_ratio);
    if (kind == "best_weighted_ratio")
        return best([](const S& query) { return rf::fuzz::CachedWRatio<Char>(query); }, of_ratio);
    if (kind == "best_similarity")
        return best(
            [](const S& query) { return rf::CachedLevenshtein<Char>(query); },
            [](const auto& scorer, const S& word, double least) { return scorer.normalized_similarity(word, least); });
    if (kind == "duplicates") {
        const auto pairs = std::make_shared<std::vector<Near>>();
        const auto show = [=](std::ostream& out) {
            std::sort(pairs->begin(), pairs->end(), [](const Near& a, const Near& b) {
                return a.first != b.first ? a.first < b.first : a.second < b.second;
            });
            show_pairs(out, *pairs);
        };
        Ways all{pairs_loop(first, limit, plain)};
        if (all_short(first))
            all.push_back({[=, &first](std::size_t) {
                               pairs->clear();
                               Groups groups(first);
                               for (std::size_t i = 0; i < first.size(); ++i)
                                   groups.compare(first[i], limit, [&](std::size_t j, std::size_t distance) {
                                       if (j > i && distance <= limit) pairs->push_back({i, j, distance});
                                   });
                           },
                           show});
        return all;
    }
    if (kind == "table" || kind == "table_osa") {
        const auto rows = [&](auto make) {
            return whole([=, &first, &second] {
                std::vector<std::size_t> out;
                out.reserve(first.size() * second.size());
                for (const S& row : first) {
                    const auto scorer = make(row);
                    for (const S& column : second) out.push_back(scorer.distance(column));
                }
                return out;
            });
        };
        const auto lanes = [&](auto make) {
            return whole([=, &first, &second] {
                auto scorer = make();
                for (const S& column : second) scorer.insert(column);
                const std::size_t width = scorer.result_count();
                std::vector<std::size_t> scores(width), out;
                out.reserve(first.size() * second.size());
                for (const S& row : first) {
                    scorer.distance(scores.data(), width, row);
                    out.insert(out.end(), scores.begin(), scores.begin() + static_cast<std::ptrdiff_t>(second.size()));
                }
                return out;
            });
        };
        const std::size_t count = second.size();
        std::size_t longest = 0;
        for (const S& one : second) longest = std::max(longest, one.size());
        if (kind == "table_osa") {
            Ways all{rows([](const S& row) { return rf::CachedOSA<Char>(row); })};
            if (longest <= 32) all.push_back(lanes([=] { return rf::experimental::MultiOSA<32>(count); }));
            return all;
        }
        Ways all{rows([](const S& row) { return rf::CachedLevenshtein<Char>(row); })};
        if (longest <= 16) all.push_back(lanes([=] { return rf::experimental::MultiLevenshteinShort<16>(count); }));
        else if (longest <= 32)
            all.push_back(lanes([=] { return rf::experimental::MultiLevenshteinShort<32>(count); }));
        else all.push_back(lanes([=] { return rf::experimental::MultiLevenshteinLong(count, longest); }));
        return all;
    }
    if (kind == "blocks") {
        const auto found = std::make_shared<std::vector<rf::Opcodes>>();
        return {{[=, &first, &second](std::size_t n) {
                     found->resize(n);
                     for (std::size_t i = 0; i < n; ++i)
                         (*found)[i] = rf::Opcodes(rf::levenshtein_editops(first[i], second[i]));
                 },
                 [=](std::ostream& out) {
                     std::vector<std::vector<Block>> all(found->size());
                     for (std::size_t i = 0; i < all.size(); ++i)
                         for (const auto& one : (*found)[i])
                             all[i].push_back({one.type == rf::EditType::None      ? 'e'
                                               : one.type == rf::EditType::Replace ? 'r'
                                               : one.type == rf::EditType::Insert  ? 'i'
                                                                                   : 'd',
                                               one.src_begin, one.src_end, one.dest_begin, one.dest_end});
                     show_blocks(out, all);
                 }}};
    }
    if (kind == "edits") {
        const auto found = std::make_shared<std::vector<rf::Editops>>();
        const auto show = [=](std::ostream& out) {
            std::vector<std::vector<Edit>> all(found->size());
            for (std::size_t i = 0; i < all.size(); ++i)
                for (const auto& edit : (*found)[i])
                    all[i].push_back({edit.type == rf::EditType::Replace  ? 'r'
                                      : edit.type == rf::EditType::Insert ? 'i'
                                                                          : 'd',
                                      edit.src_pos, edit.dest_pos});
            show_edits(out, all);
        };
        const auto run = [=, &first, &second](std::size_t expected) {
            return [=, &first, &second](std::size_t n) {
                found->resize(n);
                for (std::size_t i = 0; i < n; ++i)
                    (*found)[i] = rf::levenshtein_editops(first[i], second[i], {1, 1, 1}, expected);
            };
        };
        return {{run(none), show}, {run(hint), show}};
    }
    return {};
}
