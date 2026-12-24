// Compares the lookups and the two distances with a simple table written here, and with the results of the TypeScript
// version.
//   test_lookup [vectors.txt]
#include <fstream>

#include "simple.hpp"

static std::size_t limit_of(long long value) { return value < 0 ? lm::any : static_cast<std::size_t>(value); }

static void from_typescript(const char* file) {
    std::ifstream in(file);
    if (!in) {
        std::printf("cannot read %s\n", file);
        ++failures;
        return;
    }
    std::vector<std::u16string> words;
    std::vector<lm::Matcher<char16_t>> matchers;
    std::string kind, query;
    std::size_t where = 0, plain_every = 0;
    while (in >> kind) {
        ++where;
        if (kind == "L") {
            std::size_t n;
            in >> n;
            words.clear();
            for (std::string word; words.size() < n && in >> word;) words.push_back(unhex(word));
            matchers.clear();
            matchers.emplace_back(words);
            matchers.emplace_back(words, lm::MatchOptions<char16_t>{.swaps = true});
        } else if (kind == "Q") {
            std::size_t swaps;
            long long max, index, distance;
            in >> swaps >> max >> query >> index >> distance;
            const auto word = unhex(query);
            const auto found = matchers[swaps].closest(word, limit_of(max));
            check_closest(found, index, distance, "closest (TypeScript)", where);
            if (found) expect(found->word == words[found->index], "the word itself", where);
            if (++plain_every % 7 == 0)
                check_closest(lm::closest(word, words, limit_of(max), {.swaps = swaps != 0}), index, distance,
                              "closest without an index (TypeScript)", where);
        } else if (kind == "S") {
            std::size_t swaps;
            long long count, max;
            std::size_t n;
            in >> swaps >> count >> max >> query >> n;
            const auto found = matchers[swaps].search(unhex(query), limit_of(count), limit_of(max));
            bool right = found.size() == n;
            for (std::size_t i = 0; i < n; ++i) {
                std::size_t index, distance;
                in >> index >> distance;
                right = right && found[i].index == index && found[i].distance == distance;
            }
            expect(right, "search (TypeScript)", where);
        } else if (kind == "D") {
            std::size_t swaps;
            std::size_t max, n;
            in >> swaps >> max >> n;
            std::vector<lm::Pair> want(n);
            for (auto& pair : want) in >> pair.first >> pair.second >> pair.distance;
            for (unsigned threads : {1u, 4u})
                expect(lm::near_duplicates(words, max, {.swaps = swaps != 0}, threads) == want,
                       "near_duplicates (TypeScript)", where);
        } else if (kind == "P") {
            std::string other;
            std::size_t plain, swapped;
            in >> query >> other >> plain >> swapped;
            const auto a = unhex(query), b = unhex(other);
            expect(lm::distance(a, b) == plain && lm::distance(b, a) == plain, "distance (TypeScript)", where);
            expect(lm::osa_distance(a, b) == swapped && lm::osa_distance(b, a) == swapped, "osa_distance (TypeScript)",
                   where);
        }
    }
}

// Every way to hold the same characters gives the same result.
template <class Work>
static void in_every_width(const std::u16string& a, const std::u16string& b, Work&& work) {
    const std::u32string wide_a(a.begin(), a.end()), wide_b(b.begin(), b.end());
    work(a, b);
    work(wide_a, wide_b);
    work(a, wide_b);
    const auto narrow = [](char16_t c) { return c < 256; };
    if (!std::all_of(a.begin(), a.end(), narrow)) return;
    std::vector<unsigned char> bytes(a.begin(), a.end());
    work(bytes, b);
    work(wide_b, bytes);
    if (std::all_of(b.begin(), b.end(), narrow)) work(bytes, std::string(b.begin(), b.end()));
}

static void pairs_against_table() {
    for (std::size_t i = 0; i < 30000; ++i) {
        if (!ours(i)) continue;
        const auto [a, b] = two_texts(static_cast<int>(below(alphabets)));
        const std::size_t plain = slow::edits(a, b, false), swapped = slow::edits(a, b, true);
        const std::size_t limit = below(below(2) ? 4 : std::max(a.size(), b.size()) + 3);
        in_every_width(a, b, [&](const auto& x, const auto& y) {
            expect(lm::distance(x, y) == plain, "distance (table)", i);
            expect(lm::osa_distance(x, y) == swapped, "osa_distance (table)", i);
            expect(lm::distance(x, y, limit) == std::min(plain, limit + 1), "distance with a limit", i);
            expect(lm::osa_distance(x, y, limit) == std::min(swapped, limit + 1), "osa_distance with a limit", i);
        });
    }
}

static void lists_against_table() {
    for (std::size_t round = 0; round < 60; ++round) {
        if (!ours(round)) continue;
        const int alphabet = static_cast<int>(below(alphabets));
        const std::size_t size = round % 10 == 0 ? 0 : 1 + below(round % 3 == 0 ? 600 : 150);
        const std::size_t shortest = below(8), spread = 1 + below(round % 7 == 0 ? 90 : 5);
        std::vector<std::u16string> words;
        while (words.size() < size) {
            if (!words.empty() && below(3) == 0)
                words.push_back(mistype(words[below(words.size())], below(4), alphabet));
            else words.push_back(text(alphabet, shortest + below(spread)));
        }
        const bool swaps = round % 2 == 1;
        const lm::Matcher matcher(words, {.swaps = swaps});
        for (std::size_t i = 0; i < 60; ++i) {
            const auto query = words.empty() || below(5) == 0 ? text(alphabet, below(shortest + spread + 3))
                                                              : mistype(words[below(words.size())], below(5), alphabet);
            const auto all = by_distance(words, query, swaps);
            for (std::size_t max :
                 {std::size_t{0}, std::size_t{1}, std::size_t{2}, std::size_t{3}, std::size_t{9}, lm::any}) {
                const bool has = !all.empty() && all[0].first <= max;
                const long long index = has ? static_cast<long long>(all[0].second) : -1,
                                distance = has ? static_cast<long long>(all[0].first) : -1;
                check_closest(matcher.closest(query, max), index, distance, "closest (table)", round);
                if (i % 8 == 0)
                    check_closest(lm::closest(query, words, max, {.swaps = swaps}), index, distance,
                                  "closest without an index (table)", round);
                if (i % 4 != 0) continue;
                for (std::size_t count : {std::size_t{1}, std::size_t{3}, std::size_t{50}, lm::any}) {
                    const auto found = matcher.search(query, count, max);
                    std::size_t n = 0;
                    while (n < all.size() && n < count && all[n].first <= max) ++n;
                    bool right = found.size() == n;
                    for (std::size_t k = 0; right && k < n; ++k)
                        right = found[k].distance == all[k].first && found[k].index == all[k].second;
                    expect(right, "search (table)", round);
                }
            }
        }
        for (std::size_t max : {0u, 1u, 2u, 3u, 5u}) {
            std::vector<lm::Pair> want;
            for (std::size_t a = 0; a < words.size(); ++a) {
                for (std::size_t b = a + 1; b < words.size(); ++b) {
                    const std::size_t edits = slow::edits(words[a], words[b], swaps);
                    if (edits <= max) want.push_back({a, b, edits});
                }
            }
            expect(lm::near_duplicates(words, max, {.swaps = swaps}) == want, "near_duplicates (table)", round);
            expect(lm::near_duplicates(words, max, {.swaps = swaps}, 0) == want, "near_duplicates on all cores (table)",
                   round);
        }
    }
}

// Limits of 1 to 6 edits and none. The index for more than two is made while a Matcher is in use, or beforehand:
// `later` begins without it and has it for the later queries, and `ready` has it from the start.
static void more_than_two_edits() {
    for (std::size_t round = 0; round < 48; ++round) {
        if (!ours(round)) continue;
        // With swaps there is an index for three edits only for a long list.
        const bool swaps = round % 4 == 3, longer = swaps && round % 8 == 3;
        const int alphabet = static_cast<int>(round % 3 == 0 ? 3 : below(alphabets));
        const std::size_t size = longer ? 17000 : 300 + below(500);
        const std::size_t shortest = longer           ? 3 + below(6)
                                     : round % 5 == 0 ? 1
                                                      : 1 + below(68),
                          spread = longer ? 6 : 1 + below(4);
        // The words of some lists begin with the same characters.
        const std::u16string start = round % 6 == 1 ? text(alphabet, 1 + below(10)) : u"";
        std::vector<std::u16string> words;
        while (words.size() < size) {
            if (words.empty() || below(4) != 0) words.push_back(start + text(alphabet, shortest + below(spread)));
            else words.push_back(mistype(words[below(words.size())], 1 + below(6), alphabet));
        }
        const lm::Matcher later(words, {.swaps = swaps}),
            ready(words, {.swaps = swaps, .prepare_for = round % 2 == 0 ? lm::any : 1 + below(6)});
        for (std::size_t i = 0; i < (longer ? 45 : 90); ++i) {
            const auto query = i % 9 == 8 ? text(alphabet, below(shortest + spread + 8))
                                          : mistype(words[below(words.size())], below(8), alphabet);
            const auto all = by_distance(words, query, swaps);
            for (const std::size_t max : {std::size_t{1}, std::size_t{2}, std::size_t{3}, std::size_t{4},
                                          std::size_t{5}, std::size_t{6}, lm::any}) {
                const bool has = all[0].first <= max;
                const long long index = has ? static_cast<long long>(all[0].second) : -1,
                                distance = has ? static_cast<long long>(all[0].first) : -1;
                check_closest(later.closest(query, max), index, distance, "closest, and the index made on the way",
                              round);
                check_closest(ready.closest(query, max), index, distance, "closest with the index made beforehand",
                              round);
                for (const std::size_t count : {std::size_t{1}, std::size_t{5}, lm::any}) {
                    if (longer && count == lm::any && max > 3) continue;
                    std::size_t n = 0;
                    while (n < all.size() && n < count && all[n].first <= max) ++n;
                    for (const auto* const matcher : {&later, &ready}) {
                        const auto found = matcher->search(query, count, max);
                        bool right = found.size() == n;
                        for (std::size_t k = 0; right && k < n; ++k)
                            right = found[k].distance == all[k].first && found[k].index == all[k].second;
                        expect(right, "search beyond two edits", round);
                    }
                }
            }
        }
    }
}

// A swap across the middle cut, and one character more on one side of it and one fewer on the other. That breaks all
// four pieces of a word, and the swap is no longer where the cut is.
static void swaps_out_of_place() {
    std::vector<std::u16string> words;
    for (std::size_t i = 0; i < 17000; ++i) words.push_back(text(2, 12));
    const lm::Matcher matcher(words, {.swaps = true, .prepare_for = 3});
    for (std::size_t i = 0; i < 90; ++i) {
        auto query = words[below(words.size())];
        std::swap(query[5], query[6]);
        const std::size_t before = below(3), after = 9 + below(3);
        if (i % 2 == 0) query.erase(after, 1), query.insert(before, 1, u'Z');
        else query.insert(after, 1, u'Z'), query.erase(before, 1);
        const auto all = by_distance(words, query, true);
        check_closest(matcher.closest(query, 3), static_cast<long long>(all[0].second),
                      static_cast<long long>(all[0].first), "a swap that is no longer at the cut", i);
    }
}

// Lists of several kinds of word at once: at random, and order numbers, addresses and links that begin or end alike.
// The pieces that serve one kind do not serve another. Asked before the index for 3 to 5 edits is there, while it is
// made, and afterwards.
static void mixed_lists() {
    const auto pick = [](std::string_view letters, std::size_t count) {
        std::string out;
        while (out.size() < count) out += letters[below(letters.size())];
        return out;
    };
    constexpr std::string_view abc = "abcdefghijklmnopqrstuvwxyz", digits = "0123456789";
    const auto word_of = [&](std::size_t kind) -> std::string {
        switch (kind) {
            case 0: return pick(abc, 3 + below(12));
            case 1: return "INV-2026-" + pick(digits, 3) + pick("ABCD", 1);
            case 2: return "INV-2025-" + pick(digits, 4 + below(3));
            case 3: return "https://example.ca/p/" + pick(abc, 2 + below(5));
            case 4: return pick(digits, 3 + below(4)) + "@mail.example";
            case 5: return pick("ab", 12 + below(4));
            default: return "PO" + pick(digits, 1 + below(3)) + "-2026";
        }
    };
    for (std::size_t round = 0; round < 48; ++round) {
        if (!ours(round)) continue;
        std::vector<std::u16string> words;
        for (std::size_t parts = 2 + below(4); parts > 0; --parts) {
            const std::size_t kind = below(7), count = std::size_t{30} << below(5);
            for (std::size_t i = 0; i < count; ++i) {
                const std::string word = word_of(kind);
                words.emplace_back(word.begin(), word.end());
            }
        }
        if (round % 2 == 0) std::shuffle(words.begin(), words.end(), rng);
        const bool swaps = round % 4 > 1;
        const lm::Matcher later(words, {.swaps = swaps}), ready(words, {.swaps = swaps, .prepare_for = 5});
        for (std::size_t i = 0; i < 60; ++i) {
            const auto query = mistype(words[below(words.size())], below(6), 2);
            const auto all = by_distance(words, query, swaps);
            for (const std::size_t max :
                 {std::size_t{1}, std::size_t{2}, std::size_t{3}, std::size_t{4}, std::size_t{5}, lm::any}) {
                const bool has = all[0].first <= max;
                const long long index = has ? static_cast<long long>(all[0].second) : -1,
                                distance = has ? static_cast<long long>(all[0].first) : -1;
                check_closest(later.closest(query, max), index, distance,
                              "closest in a mixed list, and the index made on the way", round);
                check_closest(ready.closest(query, max), index, distance,
                              "closest in a mixed list with the index made beforehand", round);
                std::size_t n = 0;
                while (n < all.size() && all[n].first <= max) ++n;
                const auto found = later.search(query, 7, max);
                bool right = found.size() == std::min<std::size_t>(n, 7);
                for (std::size_t k = 0; right && k < found.size(); ++k)
                    right = found[k].distance == all[k].first && found[k].index == all[k].second;
                expect(right, "search in a mixed list", round);
            }
        }
        words.resize(std::min<std::size_t>(words.size(), 500));
        std::vector<lm::Pair> want;
        for (std::size_t a = 0; a < words.size(); ++a) {
            for (std::size_t b = a + 1; b < words.size(); ++b) {
                if (const std::size_t edits = slow::edits(words[a], words[b], swaps); edits <= 3)
                    want.push_back({a, b, edits});
            }
        }
        for (const std::size_t max : {std::size_t{1}, std::size_t{2}, std::size_t{3}}) {
            std::vector<lm::Pair> within;
            std::copy_if(want.begin(), want.end(), std::back_inserter(within),
                         [&](const lm::Pair& pair) { return pair.distance <= max; });
            expect(lm::near_duplicates(words, max, {.swaps = swaps}) == within, "near-duplicates in a mixed list",
                   round);
        }
    }
}

int main(int argc, char** argv) {
    return run("lookup", argc, argv, from_typescript,
               {{"pairs_against_table", pairs_against_table, 3},
                {"lists_against_table", lists_against_table, 4},
                {"more_than_two_edits", more_than_two_edits, 4},
                {"swaps_out_of_place", swaps_out_of_place, 1},
                {"mixed_lists", mixed_lists, 4}});
}
