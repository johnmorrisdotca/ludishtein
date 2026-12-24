// What a program may do with a Matcher and with its lists: threads, options, moves, and lists that are at the edge of a
// method.
#include <atomic>
#include <functional>
#include <list>
#include <thread>
#include <typeinfo>

#include "simple.hpp"

// Many threads that all need an index which is not made yet.
static void index_made_by_threads() {
    std::vector<std::u16string> words, queries;
    for (std::size_t i = 0; i < 1500; ++i) words.push_back(text(2, 7 + below(5)));
    for (std::size_t i = 0; i < 60; ++i) queries.push_back(mistype(words[below(words.size())], 3 + below(4), 2));
    std::vector<std::vector<std::pair<std::size_t, std::size_t>>> all;
    for (const auto& query : queries) all.push_back(by_distance(words, query, false));
    for (std::size_t round = 0; round < 30; ++round) {
        const lm::Matcher matcher(words);
        std::atomic<std::size_t> waiting = 8;
        std::vector<std::size_t> wrong(8, 0);
        {
            std::vector<std::jthread> threads;
            for (std::size_t t = 0; t < 8; ++t) {
                threads.emplace_back([&, t] {
                    --waiting;
                    while (waiting != 0) std::this_thread::yield();
                    for (std::size_t i = 0; i < 2 * queries.size(); ++i) {
                        const std::size_t q = (i + t * 7) % queries.size(), limit = 3 + (i + t) % 4;
                        const auto& [distance, index] = all[q][0];
                        const auto found = matcher.closest(queries[q], limit);
                        wrong[t] += distance <= limit ? !found || found->index != index || found->distance != distance
                                                      : found.has_value();
                        const auto five = matcher.search(queries[q], 5);
                        for (std::size_t k = 0; k < 5; ++k)
                            wrong[t] += five[k].distance != all[q][k].first || five[k].index != all[q][k].second;
                    }
                });
            }
        }
        for (const std::size_t n : wrong) expect(n == 0, "an index made while eight threads ask", round);
    }
}

// What a program may do with a Matcher and with its lists.
static void lists_of_callers() {
    const std::vector<std::string> words = {"add", "commit"};
    // A result points into the Matcher, and stays right when that is moved. A short list is the hard case, because a
    // string keeps a few letters inside itself.
    std::optional<lm::Matcher<char>> first(std::in_place, words);
    const auto found = first->closest("comit");
    const lm::Matcher second(std::move(*first));
    expect(first->size() == 0 && second.size() == 2, "the sizes after a move", 1);
    first.reset();
    expect(found->word == "commit" && second.closest("ad")->word == "add", "a result after a move", 2);

    const char* const literals[] = {"add", "commit"};
    expect(lm::Matcher(literals).closest("comit")->index == 1 && lm::closest("comit", literals)->index == 1,
           "string literals", 3);
    // Views may be made as the list is read, if the letters behind them stay.
    const auto tails =
        words | std::views::transform([](const std::string& word) { return std::string_view(word).substr(1); });
    expect(lm::Matcher(tails).closest("omit")->word == "ommit" && lm::closest("dd", tails)->index == 0,
           "views made on the way", 4);
    const std::list<std::string> linked(words.begin(), words.end());
    expect(lm::near_duplicates(linked, 6).size() == 1, "a list without random access", 5);

    // Exactly as many words as are compared at once side by side: the values are read 16 at a time, and nothing past
    // the last.
    std::vector<std::u16string> full;
    for (std::size_t i = 0; i < 512; ++i) full.push_back(text(2, 5 + i % 3));
    const lm::Matcher matcher(full);
    for (std::size_t i = 0; i < 60; ++i) {
        const auto query = text(2, 6);
        const auto all = by_distance(full, query, false);
        check_closest(matcher.closest(query), static_cast<long long>(all[0].second),
                      static_cast<long long>(all[0].first), "a full set of words", i);
    }

    // The names of a program's copy tell which processor it is for, so that the linker never takes one for another.
#if defined(__AVX__)
    expect(std::string_view(typeid(lm::Pair).name()).find("for_avx") != std::string_view::npos,
           "the names of the copy for AVX", 6);
#else
    expect(std::string_view(typeid(lm::Pair).name()).find("for_all") != std::string_view::npos,
           "the names of the copy for any processor", 6);
#endif
}

static void options_and_edges() {
    const auto lower = [](std::u16string_view word) {
        std::u16string out(word);
        for (auto& c : out) {
            if (c >= u'A' && c <= u'Z') c += 32;
        }
        return out;
    };
    const std::vector<std::u16string> words = {u"Ontario", u"Quebec", u"QUEBEC", u"Manitoba"};
    const lm::Matcher matcher(words, {.normalize = lower});
    const auto found = matcher.closest(u"qUEBECK");
    expect(found && found->index == 1 && found->distance == 1 && found->word == u"Quebec", "normalize", 1);
    const auto plain = lm::closest(u"MANITOB", words, lm::any, {.normalize = lower});
    expect(plain && plain->index == 3 && plain->word == u"Manitoba", "normalize without an index", 2);
    expect(lm::near_duplicates(words, 0, {.normalize = lower}) == std::vector<lm::Pair>{{1, 2, 0}},
           "normalize in near_duplicates", 3);
    expect(throws<std::invalid_argument>([&] { (void)matcher.search(u"x", 0); }), "a count of zero", 4);
    const lm::Matcher<char16_t> empty(std::vector<std::u16string>{});
    expect(!empty.closest(u"a") && !empty.closest(u"") && empty.search(u"a", 3).empty(), "an empty list", 5);

    // Two swaps, where one index has even cuts and the other has not. The cut into two is after four characters, and
    // those into three are before that.
    const std::size_t variety[] = {10, 10, 1, 2, 1, 1, 1, 10, 1};
    std::vector<std::u16string> alike;
    while (alike.size() < 200) {
        std::u16string word;
        for (std::size_t i = 0; i < 9; ++i) word += static_cast<char16_t>(97 + i * 2 + below(variety[i]));
        alike.push_back(word);
    }
    const lm::Matcher swapping(alike, {.swaps = true});
    for (std::size_t w = 0; w < 6; ++w) {
        for (std::size_t i = 0; i < 8; ++i) {
            for (std::size_t j = i + 2; j < 8; ++j) {
                auto word = alike[w];
                std::swap(word[i], word[i + 1]), std::swap(word[j], word[j + 1]);
                const auto close = swapping.search(word, lm::any, 2);
                const auto all = by_distance(alike, word, true);
                bool right = !close.empty();
                for (std::size_t k = 0; k < all.size() && all[k].first <= 2; ++k)
                    right = right && k < close.size() && close[k].index == all[k].second;
                expect(right, "two swaps across the cuts", w);
            }
        }
    }

    // A word too long for the index.
    std::vector<std::u16string> huge{u"", u"a", text(0, 65539)};
    const lm::Matcher long_one(huge);
    expect(long_one.closest(huge[2]) == lm::Match<char16_t>{huge[2], 2, 0}, "a huge word itself", 8);
    expect(long_one.closest(huge[2].substr(1) + u"c", 3) == lm::Match<char16_t>{huge[2], 2, 2},
           "two edits from a huge word", 9);
    expect(lm::near_duplicates(std::vector<std::u16string>{huge[2], u"a", huge[2] + u"c", u"ab"}, 1) ==
               std::vector<lm::Pair>{{0, 2, 1}, {1, 3, 1}},
           "near-duplicates among huge words", 10);

    // Order numbers, which share most of their characters.
    std::vector<std::u16string> orders;
    for (std::size_t i = 0; i < 900; ++i) {
        const std::string number = "INV-2026-" + std::to_string(100000 + i * 7);
        orders.emplace_back(number.begin(), number.end());
    }
    for (const bool swaps : {false, true}) {
        const lm::Matcher numbers(orders, {.swaps = swaps});
        for (std::size_t i = 0; i < 40; ++i) {
            const auto word = mistype(orders[below(orders.size())], 1 + below(3), 2);
            const auto all = by_distance(orders, word, swaps);
            check_closest(numbers.closest(word, 2), all[0].first <= 2 ? static_cast<long long>(all[0].second) : -1,
                          static_cast<long long>(all[0].first), "order numbers", i);
        }
        std::vector<lm::Pair> want;
        const std::vector<std::u16string> some(orders.begin(), orders.begin() + 250);
        for (std::size_t a = 0; a < some.size(); ++a) {
            for (std::size_t b = a + 1; b < some.size(); ++b) {
                if (const std::size_t edits = slow::edits(some[a], some[b], swaps); edits <= 2)
                    want.push_back({a, b, edits});
            }
        }
        expect(lm::near_duplicates(some, 2, {.swaps = swaps}) == want, "near-duplicates among order numbers", swaps);
    }

    // One Matcher asked from many threads at once.
    std::vector<std::u16string> many, query;
    for (std::size_t i = 0; i < 3000; ++i) many.push_back(text(1, 5 + below(5)));
    for (std::size_t i = 0; i < 2000; ++i) query.push_back(mistype(many[below(many.size())], 1 + below(3), 1));
    const lm::Matcher shared(many, {.swaps = true});
    const auto alone = shared.closest_many(query);
    expect(shared.closest_many(query, lm::any, 8) == alone, "closest_many on eight threads", 6);
    std::size_t wrong = 0;
    {
        std::vector<std::jthread> threads;
        std::vector<std::size_t> bad(8, 0);
        for (std::size_t t = 0; t < 8; ++t) {
            threads.emplace_back([&, t] {
                for (std::size_t i = 0; i < query.size(); ++i) bad[t] += !(shared.closest(query[i]) == alone[i]);
            });
        }
        threads.clear();
        for (auto n : bad) wrong += n;
    }
    expect(wrong == 0, "one Matcher in eight threads", 7);
}

// Every piece of work once, however short the calls: from several threads, inside one another and after an exception.
static void work_shared_out() {
    const auto adds_up = [](std::size_t total, std::size_t lot, unsigned threads) {
        std::atomic<std::size_t> sum{0};
        lm::detail::shared_out(total, lot, threads, [&](std::size_t from, std::size_t to) {
            for (std::size_t i = from; i < to; ++i) sum += i + 1;
        });
        return sum == total * (total + 1) / 2;
    };
    const auto calls = [&](std::size_t first) {
        std::size_t wrong = 0;
        for (std::size_t i = first; i < first + 300; ++i) {
            wrong += !adds_up(i * 37 % 6000, 1 + i % 9, static_cast<unsigned>(i % 5 == 0 ? i % 40 : 0));
            lm::detail::shared_out(12, 1, 0, [&](std::size_t from, std::size_t to) {
                std::size_t inside = 0;
                for (; from < to; ++from) inside += !adds_up(500, 3, 0);
                if (inside != 0) throw std::logic_error("work inside work");
            });
            const std::size_t bad = i % 2000;
            try {
                lm::detail::shared_out(2000, 2, 0, [&](std::size_t from, std::size_t to) {
                    if (from <= bad && bad < to) throw std::out_of_range("bad");
                });
                ++wrong;
            } catch (const std::out_of_range& error) {
                wrong += std::string_view(error.what()) != "bad";
            }
            // The threads that help have gone to sleep.
            if (i % 50 == 0) std::this_thread::sleep_for(std::chrono::milliseconds(1));
        }
        return wrong;
    };
    expect(calls(0) == 0, "work shared out by one thread", 1);
    std::vector<std::size_t> wrong(6, 0);
    {
        std::vector<std::jthread> threads;
        for (std::size_t t = 0; t < wrong.size(); ++t) threads.emplace_back([&, t] { wrong[t] = calls(1000 * t); });
    }
    for (const std::size_t n : wrong) expect(n == 0, "work shared out by six threads at once", 6);
}

int main(int argc, char** argv) {
    return run("matcher", argc, argv, nullptr,
               {{"index_made_by_threads", index_made_by_threads, 1},
                {"lists_of_callers", lists_of_callers, 1},
                {"options_and_edges", options_and_edges, 1},
                {"work_shared_out", work_shared_out, 1}});
}
