// The tests with liblevenshtein-cpp.
#pragma once

#include <algorithm>
#include <cstddef>
#include <memory>
#include <string>
#include <type_traits>
#include <unordered_map>
#include <utility>
#include <vector>

#include <liblevenshtein/collection/dawg.h>
#include <liblevenshtein/collection/sorted_dawg.h>
#include <liblevenshtein/transducer/algorithm.h>
#include <liblevenshtein/transducer/transducer.h>

#include "ways.hpp"

namespace ll = liblevenshtein;

// The words, and where each of them is in the list.
template <ll::Algorithm Kind>
struct Dictionary {
    std::unique_ptr<ll::Dawg> words;
    ll::Transducer<Kind, ll::Candidate> find;
    std::unordered_map<std::string, std::size_t> index;

    static std::unique_ptr<ll::Dawg> made(std::vector<std::string> list) {
        std::sort(list.begin(), list.end());
        return std::unique_ptr<ll::Dawg>(ll::sorted_dawg(list.begin(), list.end()));
    }
    explicit Dictionary(const std::vector<std::string>& list) : words(made(list)), find(words->root()) {
        for (std::size_t i = 0; i < list.size(); ++i) index.emplace(list[i], i);
    }
    // The closest word within the limit, and none if there is none. Of equally close words, the earliest in the list.
    std::size_t closest(const std::string& query, std::size_t limit) {
        std::pair<std::size_t, std::size_t> best{none, none};
        for (const ll::Candidate& one : find(query, limit))
            best = std::min(best, {one.second, one.second > best.first ? none : index.at(one.first)});
        return best.second;
    }
};

template <ll::Algorithm Kind>
Ways search(const Test& test, const std::vector<std::string>& first, const std::vector<std::string>& second) {
    const auto dictionary = std::make_shared<Dictionary<Kind>>(second);
    const std::size_t longest = std::max(longest_of(first), longest_of(second));
    // Once with every limit from 0, because a lower one is much faster, and once with the limit itself.
    Ways all{each<std::size_t>([=, &first, limit = std::min(test.limit, longest)](std::size_t i) {
        std::size_t found = none;
        for (std::size_t most = 0; found == none && most <= limit; ++most) found = dictionary->closest(first[i], most);
        return found;
    })};
    if (test.limit != none)
        all.push_back(each<std::size_t>(
            [=, &first, limit = test.limit](std::size_t i) { return dictionary->closest(first[i], limit); }));
    return all;
}

template <class S>
Ways ways(const Test& test, const std::vector<S>& first, const std::vector<S>& second) {
    if constexpr (std::is_same_v<S, std::string>) {
        if (test.kind == "closest") return search<ll::Algorithm::STANDARD>(test, first, second);
        if (test.kind == "closest_osa") return search<ll::Algorithm::TRANSPOSITION>(test, first, second);
        if (test.kind == "duplicates") {
            const auto pairs = std::make_shared<std::vector<Near>>();
            return {{[=, &first, limit = test.limit](std::size_t) {
                         pairs->clear();
                         Dictionary<ll::Algorithm::STANDARD> dictionary(first);
                         for (std::size_t i = 0; i < first.size(); ++i)
                             for (const ll::Candidate& one : dictionary.find(first[i], limit))
                                 if (const std::size_t j = dictionary.index.at(one.first); j > i)
                                     pairs->push_back({i, j, one.second});
                     },
                     [=](std::ostream& out) {
                         std::sort(pairs->begin(), pairs->end(), [](const Near& a, const Near& b) {
                             return a.first != b.first ? a.first < b.first : a.second < b.second;
                         });
                         show_pairs(out, *pairs);
                     }}};
        }
    }
    return {};
}
