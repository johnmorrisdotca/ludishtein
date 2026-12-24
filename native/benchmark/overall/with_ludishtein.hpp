// The tests with ludishtein-match.
#pragma once

#include <cstddef>
#include <memory>
#include <ostream>
#include <string>
#include <vector>

#include <ludishtein_match.hpp>

#include "ways.hpp"

namespace lm = ludishtein_match;

template <class S>
Ways ways(const Test& test, const std::vector<S>& first, const std::vector<S>& second) {
    using Char = typename S::value_type;
    const std::string& kind = test.kind;
    const std::size_t limit = test.limit;
    if (kind == "closest" || kind == "closest_osa") {
        const auto matcher =
            std::make_shared<lm::Matcher<Char>>(second, lm::MatchOptions<Char>{.swaps = kind == "closest_osa"});
        return {each<std::size_t>([=, &first](std::size_t i) {
            const auto found = matcher->closest(first[i], limit);
            return found ? found->index : none;
        })};
    }
    if (kind == "closest_once")
        return {each<std::size_t>([=, &first, &second](std::size_t i) {
            const auto found = lm::closest(first[i], second, limit);
            return found ? found->index : none;
        })};
    if (kind == "distance")
        return {each<std::size_t>(
            [=, &first, &second](std::size_t i) { return lm::distance(first[i], second[i], limit); })};
    COUNTS("osa", lm::osa_distance);
    COUNTS("damerau_distance", lm::damerau_distance);
    COUNTS("indel_distance", lm::indel_distance);
    COUNTS("lcs_length", lm::lcs_length);
    COUNTS("hamming_distance", lm::hamming_distance);
    SCORES("jaro", lm::jaro);
    SCORES("jaro_winkler", lm::jaro_winkler);
    SCORES("ratio", lm::ratio);
    SCORES("partial_ratio", lm::partial_ratio);
    SCORES("token_sort_ratio", lm::token_sort_ratio);
    SCORES("token_set_ratio", lm::token_set_ratio);
    SCORES("token_ratio", lm::token_ratio);
    SCORES("partial_token_sort_ratio", lm::partial_token_sort_ratio);
    SCORES("partial_token_set_ratio", lm::partial_token_set_ratio);
    SCORES("partial_token_ratio", lm::partial_token_ratio);
    SCORES("weighted_ratio", lm::weighted_ratio);
    SCORES("quick_ratio", lm::quick_ratio);
    const auto best = [&](auto score) -> Ways {
        const auto ranker = std::make_shared<lm::Ranker<Char>>(second, lm::RankOptions<Char>{.score = score});
        return {ranking([=, &first](std::size_t i) {
            if (limit == 1) return std::vector<std::size_t>{ranker->best(first[i])->index};
            std::vector<std::size_t> indices;
            for (const auto& one : ranker->search(first[i], limit)) indices.push_back(one.index);
            return indices;
        })};
    };
    if (kind == "best_ratio") return best(lm::ratio);
    if (kind == "best_weighted_ratio") return best(lm::weighted_ratio);
    if (kind == "best_similarity") return best(lm::similarity);
    if (kind == "duplicates") {
        const auto pairs = std::make_shared<std::vector<lm::Pair>>();
        return {{[=, &first](std::size_t) { *pairs = lm::near_duplicates(first, limit); },
                 [=](std::ostream& out) {
                     std::vector<Near> all;
                     for (const auto& pair : *pairs) all.push_back({pair.first, pair.second, pair.distance});
                     show_pairs(out, all);
                 }}};
    }
    if (kind == "table") return {whole([&] { return lm::score_table(lm::distance, first, second).values; })};
    if (kind == "table_osa") return {whole([&] { return lm::score_table(lm::osa_distance, first, second).values; })};
    if (kind == "blocks") {
        const auto found = std::make_shared<std::vector<std::vector<lm::EditBlock>>>();
        return {{[=, &first, &second](std::size_t n) {
                     found->resize(n);
                     for (std::size_t i = 0; i < n; ++i) (*found)[i] = lm::edit_blocks(first[i], second[i]);
                 },
                 [=](std::ostream& out) {
                     std::vector<std::vector<Block>> all(found->size());
                     for (std::size_t i = 0; i < all.size(); ++i)
                         for (const auto& one : (*found)[i])
                             all[i].push_back({"erid"[static_cast<int>(one.kind)], one.source_start, one.source_end,
                                               one.target_start, one.target_end});
                     show_blocks(out, all);
                 }}};
    }
    if (kind == "edits") {
        const auto found = std::make_shared<std::vector<std::vector<lm::EditOperation>>>();
        return {{[=, &first, &second](std::size_t n) {
                     found->resize(n);
                     for (std::size_t i = 0; i < n; ++i) (*found)[i] = lm::edit_operations(first[i], second[i]);
                 },
                 [=](std::ostream& out) {
                     std::vector<std::vector<Edit>> all(found->size());
                     for (std::size_t i = 0; i < all.size(); ++i)
                         for (const auto& edit : (*found)[i])
                             all[i].push_back({edit.kind == lm::Change::replace  ? 'r'
                                               : edit.kind == lm::Change::insert ? 'i'
                                                                                 : 'd',
                                               edit.source_index, edit.target_index});
                     show_edits(out, all);
                 }}};
    }
    return {};
}
