// The tests with levenshtein.c.
#pragma once

#include <cstddef>
#include <string>
#include <type_traits>
#include <vector>

#include <levenshtein.h>

#include "ways.hpp"

template <class S>
Ways ways(const Test& test, const std::vector<S>& first, const std::vector<S>& second) {
    if constexpr (std::is_same_v<S, std::string>) {
        if (test.kind == "distance")
            return {each<std::size_t>([&first, &second](std::size_t i) {
                return levenshtein_n(first[i].data(), first[i].size(), second[i].data(), second[i].size());
            })};
        return looped(test, first, second, [](const S& query) {
            return [&query](const S& word, std::size_t) {
                return levenshtein_n(query.data(), query.size(), word.data(), word.size());
            };
        });
    }
    return {};
}
