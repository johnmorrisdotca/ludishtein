// The tests with symspell-c99.
#pragma once

#include <cstddef>
#include <fstream>
#include <memory>
#include <ostream>
#include <string>
#include <type_traits>
#include <unordered_map>
#include <vector>

extern "C" {
#include <symspell.h>
}

#include "ways.hpp"

template <class S>
Ways ways(const Test& test, const std::vector<S>& first, const std::vector<S>& second) {
    if constexpr (std::is_same_v<S, std::string>) {
        if (test.kind != "closest_osa" || test.limit == none) return {};  // It always counts a swap as one edit.
        const int limit = static_cast<int>(test.limit);
        // It reads its list from a file only. The earlier of two equally close words is to come first.
        const std::string file = "symspell-words.txt";
        std::ofstream words(file);
        for (std::size_t i = 0; i < second.size(); ++i) words << second[i] << ' ' << second.size() - i << '\n';
        words.close();
        const std::shared_ptr<symspell_dict_t> checker(symspell_create(limit, 7), symspell_destroy);
        symspell_load_dictionary(checker.get(), file.c_str(), 0, 1);
        std::remove(file.c_str());
        const auto found = std::make_shared<std::vector<std::string>>();
        return {{[=, &first](std::size_t n) {
                     found->resize(n);
                     for (std::size_t i = 0; i < n; ++i) {
                         symspell_suggestion_t one[1];
                         (*found)[i] =
                             symspell_lookup(checker.get(), first[i].c_str(), limit, one, 1) > 0 ? one[0].term : "";
                     }
                 },
                 [=, &second](std::ostream& out) {
                     std::unordered_map<std::string, std::size_t> index;
                     for (std::size_t i = 0; i < second.size(); ++i) index.emplace(second[i], i);
                     list(out, *found, found->size(),
                          [&](const std::string& word) { word.empty() ? out << "null" : out << index.at(word); });
                 }}};
    }
    return {};
}
