// What a test is, the ways that a package has to do it, and how the results are written.
#pragma once

#include <algorithm>
#include <cstddef>
#include <functional>
#include <limits>
#include <memory>
#include <ostream>
#include <string>
#include <type_traits>
#include <vector>

constexpr std::size_t none = std::numeric_limits<std::size_t>::max();

struct Test {
    std::string kind;
    std::size_t limit = none, hint = none, first = 0, second = 0;
    bool wide = false;
};

// One way to do a test. `run(n)` does the first n items, and `show` writes the results of the last run as JSON. A way that
// goes through a whole list row by row has the number of rows, and does n of them, evenly spread over the list.
struct Way {
    std::function<void(std::size_t)> run;
    std::function<void(std::ostream&)> show;
    std::size_t rows = 0;
};
using Ways = std::vector<Way>;

template <class T, class Show>
void list(std::ostream& out, const T& values, std::size_t size, Show&& show) {
    out << '[';
    for (std::size_t i = 0; i < size; ++i) {
        if (i) out << ',';
        show(values[i]);
    }
    out << ']';
}

// `one(i)` does item i, and its results are numbers. `none` as an index is no match.
template <class T, class One>
Way each(One one) {
    const auto values = std::make_shared<std::vector<T>>();
    return {[=](std::size_t n) {
                values->resize(n);
                for (std::size_t i = 0; i < n; ++i) (*values)[i] = one(i);
            },
            [=](std::ostream& out) {
                list(out, *values, values->size(), [&](T value) {
                    if constexpr (std::is_same_v<T, std::size_t>) value == none ? out << "null" : out << value;
                    else out << value;
                });
            }};
}

// The same for a test of a whole list: `all()` returns its numbers.
template <class All>
Way whole(All all) {
    const auto values = std::make_shared<decltype(all())>();
    return {[=](std::size_t) { *values = all(); },
            [=](std::ostream& out) { list(out, *values, values->size(), [&](auto value) { out << value; }); }};
}

// Item i has the indices of the words with the highest scores.
template <class One>
Way ranking(One one) {
    const auto found = std::make_shared<std::vector<std::vector<std::size_t>>>();
    return {[=](std::size_t n) {
                found->resize(n);
                for (std::size_t i = 0; i < n; ++i) (*found)[i] = one(i);
            },
            [=](std::ostream& out) {
                list(out, *found, found->size(), [&](const auto& indices) {
                    list(out, indices, indices.size(), [&](std::size_t index) { out << index; });
                });
            }};
}

struct Block {
    char kind;
    std::size_t from, to, first, last;
};
inline const char* name_of(char kind) {
    return kind == 'r' ? "replace" : kind == 'i' ? "insert" : kind == 'd' ? "delete" : "equal";
}
inline void show_blocks(std::ostream& out, const std::vector<std::vector<Block>>& all) {
    list(out, all, all.size(), [&](const auto& blocks) {
        list(out, blocks, blocks.size(), [&](const Block& one) {
            out << "[\"" << name_of(one.kind) << "\"," << one.from << ',' << one.to << ',' << one.first << ','
                << one.last << ']';
        });
    });
}

struct Edit {
    char kind;
    std::size_t source, target;
};
inline void show_edits(std::ostream& out, const std::vector<std::vector<Edit>>& all) {
    list(out, all, all.size(), [&](const auto& edits) {
        list(out, edits, edits.size(), [&](const Edit& edit) {
            out << "[\"" << name_of(edit.kind) << "\"," << edit.source << ',' << edit.target << ']';
        });
    });
}

struct Near {
    std::size_t first, second, distance;
};
inline void show_pairs(std::ostream& out, const std::vector<Near>& pairs) {
    list(out, pairs, pairs.size(),
         [&](const Near& one) { out << '[' << one.first << ',' << one.second << ',' << one.distance << ']'; });
}

inline std::size_t apart(std::size_t a, std::size_t b) { return a > b ? a - b : b - a; }
// Row i of n that are evenly spread over all rows.
inline std::size_t row_at(std::size_t i, std::size_t n, std::size_t rows) { return (2 * i + 1) * rows / (2 * n); }

template <class S>
std::size_t longest_of(const std::vector<S>& strings) {
    std::size_t longest = 0;
    for (const S& one : strings) longest = std::max(longest, one.size());
    return longest;
}

// The loops that a careful person writes around a distance, for a package that has no function for the test. They are the
// same loops as for npm packages and Rust crates: the best so far is the limit for the next word, and a word whose length
// alone rules it out is skipped. `make(query)` returns the function `distance(word, limit)`, which may return anything
// above the limit if the distance is.
template <class S, class Make>
Way closest_loop(const std::vector<S>& queries, const std::vector<S>& words, std::size_t limit, Make make) {
    return each<std::size_t>([=, &queries, &words, longest = longest_of(words)](std::size_t i) {
        const auto distance = make(queries[i]);
        const std::size_t size = queries[i].size();
        std::size_t most = std::min(limit, std::max(longest, size)), index = none;
        for (std::size_t j = 0; j < words.size(); ++j) {
            if (apart(words[j].size(), size) > most) continue;
            const std::size_t edits = distance(words[j], most);
            if (edits > most) continue;
            index = j;
            if (edits == 0) break;
            most = edits - 1;
        }
        return index;
    });
}

// `add(row, pairs)` finds the words after that row that are close to it.
template <class Add>
Way pairs_by_row(std::size_t rows, Add add) {
    const auto pairs = std::make_shared<std::vector<Near>>();
    return {[=](std::size_t n) {
                pairs->clear();
                for (std::size_t i = 0; i < n; ++i) add(row_at(i, n, rows), *pairs);
            },
            [=](std::ostream& out) { show_pairs(out, *pairs); }, rows};
}
template <class S, class Make>
Way pairs_loop(const std::vector<S>& words, std::size_t limit, Make make) {
    return pairs_by_row(words.size(), [=, &words](std::size_t row, std::vector<Near>& pairs) {
        const auto distance = make(words[row]);
        for (std::size_t j = row + 1; j < words.size(); ++j)
            if (apart(words[j].size(), words[row].size()) <= limit)
                if (const std::size_t edits = distance(words[j], limit); edits <= limit)
                    pairs.push_back({row, j, edits});
    });
}

template <class S, class Make>
Way table_loop(const std::vector<S>& first, const std::vector<S>& second, Make make) {
    const auto values = std::make_shared<std::vector<std::size_t>>();
    return {[=, &first, &second](std::size_t n) {
                values->clear();
                for (std::size_t i = 0; i < n; ++i) {
                    const auto distance = make(first[row_at(i, n, first.size())]);
                    for (const S& word : second) values->push_back(distance(word, none));
                }
            },
            [=](std::ostream& out) { list(out, *values, values->size(), [&](std::size_t value) { out << value; }); },
            first.size()};
}

// Every test of a list, for a package that counts no swaps.
template <class S, class Make>
Ways looped(const Test& test, const std::vector<S>& first, const std::vector<S>& second, Make make) {
    if (test.kind == "closest" || test.kind == "closest_once") return {closest_loop(first, second, test.limit, make)};
    if (test.kind == "duplicates") return {pairs_loop(first, test.limit, make)};
    if (test.kind == "table") return {table_loop(first, second, make)};
    return {};
}

// A measure of two strings: its name in the tests, and the function.
#define COUNTS(name, call)                                                                                        \
    if (kind == name) return {                                                                                    \
            each<std::size_t>([&](std::size_t i) { return static_cast<std::size_t>(call(first[i], second[i])); }) \
        }
#define SCORES(name, call)                                                         \
    if (kind == name) return {                                                     \
            each<double>([&](std::size_t i) { return call(first[i], second[i]); }) \
        }
