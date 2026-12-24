// Compares the Ranker with scoring every word.
#include "simple.hpp"

static void rankers() {
    for (std::size_t round = 0; round < 40; ++round) {
        if (!ours(round)) continue;
        const int alphabet = round % 2 == 0 ? 5 + static_cast<int>(below(2)) : static_cast<int>(below(alphabets));
        const auto words = list(alphabet, round % 13 == 0 ? 0 : 1 + below(round % 4 == 1 ? 900 : 250), below(6),
                                1 + below(round % 5 == 0 ? 120 : 25));
        each_measure([&](auto measure) {
            if constexpr (!lm::detail::counts(decltype(measure)::kind)) {
                const lm::Ranker ranker(words, {.score = measure});
                for (std::size_t i = 0; i < 12; ++i) {
                    String query = words.empty() || below(4) == 0
                                       ? text(alphabet, below(40))
                                       : mistype(words[below(words.size())], below(5), alphabet);
                    if (!words.empty() && below(4) == 0) query += u" " + words[below(words.size())];
                    const double top = lm::detail::by_words(measure.kind) || measure.kind >= Kind::ratio ? 100 : 1;
                    const double minimum = below(2) ? lm::any_score : static_cast<double>(below(11)) / 10 * top;
                    const auto all = ranked(words, query, minimum, measure);
                    const auto best = ranker.best(query, minimum);
                    expect(best.has_value() == !all.empty() &&
                               (!best || (best->index == all[0].second && best->score == -all[0].first &&
                                          best->word == words[best->index])),
                           name_of(measure.kind), round);
                    for (std::size_t count : {std::size_t{1}, std::size_t{4}, std::size_t{40}, lm::any})
                        expect(same_ranks(ranker.search(query, count, minimum), all, count), "Ranker::search", round);
                }
                // Minimums that no score reaches, and one that every score does.
                const String again = words.empty() ? u"ab" : words[0] + u" " + words.back();
                for (const double minimum : {infinite, 1e300, 100.5, -infinite}) {
                    const auto all = ranked(words, again, minimum, measure);
                    for (std::size_t count : {std::size_t{1}, std::size_t{4}, lm::any})
                        expect(same_ranks(ranker.search(again, count, minimum), all, count), "a minimum out of reach",
                               round);
                }
                std::vector<String> query;
                for (std::size_t i = 0; i < 30; ++i) query.push_back(text(alphabet, below(30)));
                expect(ranker.best_many(query, 0) == ranker.best_many(query, 0, 0), "best_many on all cores", round);
            }
        });
    }
}

static void options_and_edges() {
    const std::vector<String> cities{u"Saint John", u"St. John's", u"VICTORIA"};
    const auto lower = [](View word) {
        String out(word);
        for (auto& c : out) c = static_cast<char16_t>(c >= u'A' && c <= u'Z' ? c + 32 : c);
        return out;
    };
    const lm::Ranker folded(cities, {.score = lm::ratio, .normalize = lower});
    const auto found = folded.best(u"Victoria");
    expect(found && found->index == 2 && found->score == 100 && found->word == u"VICTORIA", "normalize", 1);
    const auto shorter = [](View a, View b) {
        return -std::abs(static_cast<double>(a.size()) - static_cast<double>(b.size()));
    };
    const lm::Ranker own(cities, {.score = shorter});
    const auto by_length = own.search(u"12345678", 2);
    expect(by_length.size() == 2 && by_length[0].index == 2 && by_length[1].index == 0, "a scorer of your own", 2);
    const lm::Ranker own_folded(cities,
                                {.score = [](View a, View b) { return a == b ? 1.0 : 0.0; }, .normalize = lower});
    expect(own_folded.best(u"victoria", 1)->index == 2 && !own_folded.best(u"x", 1),
           "a scorer of your own, with normalize", 3);

    const auto invalid = [](auto&& work) { return throws<std::invalid_argument>(work); };
    constexpr double nan = std::numeric_limits<double>::quiet_NaN();
    expect(invalid([&] { (void)folded.search(u"a", 0); }), "a count of zero", 4);
    expect(invalid([&] { (void)folded.best(u"a", nan); }), "a minimum that is not a number", 5);
    const lm::Ranker lost(cities, {.score = [](View, View b) { return b.size() == 8 ? nan : 1.0; }});
    expect(invalid([&] { (void)lost.best(u"a"); }), "a score that is not a number", 6);
    expect(invalid([&] { (void)lost.best_many(cities, lm::any_score, 0); }),
           "a score that is not a number, on all cores", 7);
    double (*none)(View, View) = nullptr;
    expect(invalid([&] { lm::Ranker(cities, {.score = none}); }), "a scorer that points at nothing", 8);
    expect(invalid([&] { lm::Ranker(cities, {.score = std::function<double(View, View)>()}); }), "an empty scorer", 9);

    // Scores without end are ordered like any other.
    const auto endless = [](View, View b) { return b == u"up" ? infinite : b == u"down" ? -infinite : 0.0; };
    const lm::Ranker wild(std::vector<String>{u"down", u"up", u"a", u"up", u"down"}, {.score = endless});
    const auto places = [](const auto& all) {
        std::vector<std::size_t> out;
        for (const auto& one : all) out.push_back(one.index);
        return out;
    };
    using Places = std::vector<std::size_t>;
    expect(places(wild.search(u"x", lm::any)) == Places{1, 3, 2, 0, 4}, "scores without end", 10);
    expect(places(wild.search(u"x", 2)) == Places{1, 3} && places(wild.search(u"x", 4)) == Places{1, 3, 2, 0},
           "a few scores without end", 11);
    expect(places(wild.search(u"x", 3, infinite)) == Places{1, 3} && places(wild.search(u"x", 3, 0)) == Places{1, 3, 2},
           "a minimum without end", 12);
    expect(
        wild.best(u"x")->index == 1 && !lm::Ranker(cities, {.score = lm::partial_ratio}).best(u"Saint John", infinite),
        "the best without end", 13);
}

int main(int argc, char** argv) {
    return run("ranker", argc, argv, nullptr, {{"rankers", rankers, 6}, {"options_and_edges", options_and_edges, 1}});
}
