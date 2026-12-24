// Compares the measures and the scores with simple reference implementations, and with the results of the TypeScript
// version.
//   test_scores [vectors.txt]
#include <fstream>
#include <numeric>
#include <sstream>

#include "simple.hpp"

static void pairs() {
    for (std::size_t i = 0; i < 4000; ++i) {
        if (!ours(i)) continue;
        const int alphabet = static_cast<int>(below(alphabets));
        auto [a, b] = two_texts(alphabet);
        if (i % 3 == 0) {  // Strings of about the same length as one word of a column, where the methods change.
            a = text(alphabet, 58 + below(12));
            b = below(2) ? text(alphabet, 58 + below(12)) : mistype(a, below(9), alphabet);
        } else if (i % 12 == 1) {  // And of a few words of a column.
            a = text(alphabet, 65 + below(200));
            b = below(2) ? text(alphabet, 65 + below(200)) : mistype(a, below(60), alphabet);
        }
        if (a.size() + b.size() > 530)
            continue;  // The textbook way takes too long for these. The TypeScript results have some.
        each_measure([&](auto measure) {
            const double want = slow::value(measure.kind, a, b);
            expect(alike(static_cast<double>(measure(a, b)), want), name_of(measure.kind), i);
            if (i % 2 == 0)
                expect(alike(static_cast<double>(measure(as<char32_t>(b), a)), want), "two character widths", i);
            if (i % 2 == 1 && fits_a_byte(a)) {
                const std::vector<unsigned char> bytes(a.begin(), a.end());
                expect(alike(static_cast<double>(measure(bytes, b)), want), "one byte per character", i);
            }
        });
        const auto found = lm::partial_match(a, b), want = slow::part(a, b);
        expect(alike(found.score, want.score), "the score of partial_match", i);
        expect(found.within == want.within && found.start == want.start && found.end == want.end,
               "the position of partial_match", i);
        const bool of_first = found.within == lm::Which::first;
        const View has = of_first ? a : b, whole_text = of_first ? b : a;
        if (!a.empty() && !b.empty())
            expect(alike(slow::ratio(whole_text, has.substr(found.start, found.end - found.start)), found.score),
                   "the part itself", i);

        const auto edits = lm::edit_operations(a, b);
        expect(edits.size() == slow::edits(a, b, false), "the number of edits", i);
        expect(lm::apply_edits(edits, a, b) == b, "apply_edits", i);
        const auto small = edits_of_table(a, b, 1 + below(40));
        expect(edits == small, "edits with little memory", i);
        String built;
        std::size_t from = 0, to = 0, changed = 0;
        bool whole = true;
        for (const auto& block : lm::edit_blocks(a, b)) {
            whole = whole && block.source_start == from && block.target_start == to &&
                    (block.source_end > from || block.target_end > to);
            from = block.source_end, to = block.target_end;
            if (block.kind == lm::Change::equal)
                built += a.substr(block.source_start, block.source_end - block.source_start);
            else
                built += b.substr(block.target_start, block.target_end - block.target_start),
                    changed += std::max(block.source_end - block.source_start, block.target_end - block.target_start);
        }
        expect(whole && from == a.size() && to == b.size() && built == b && changed == edits.size(), "edit_blocks", i);
    }
}

static void tables() {
    for (std::size_t round = 0; round < 60; ++round) {
        if (!ours(round)) continue;
        const int alphabet = static_cast<int>(below(alphabets));
        const bool long_ones = round % 6 == 0;
        const std::size_t spread = long_ones ? 450 : round % 3 == 0 ? 140 : 12;
        const auto rows = list(alphabet, long_ones ? 5 : below(90), below(3), spread),
                   columns = list(alphabet, long_ones ? 20 : below(round % 4 == 0 ? 400 : 60), below(3), spread);
        each_measure([&](auto measure) {
            for (unsigned threads : {1u, 0u}) {
                const auto table = lm::score_table(measure, rows, columns, threads);
                bool right = table.rows == rows.size() && table.columns == columns.size() &&
                             table.values.size() == rows.size() * columns.size();
                for (std::size_t r = 0; right && r < rows.size(); ++r) {
                    for (std::size_t c = 0; right && c < columns.size(); ++c)
                        right = static_cast<double>(table(r, c)) == static_cast<double>(measure(rows[r], columns[c]));
                }
                expect(right, "score_table", round);
            }
            const std::size_t both = std::min(rows.size(), columns.size());
            const std::vector<String> first(rows.begin(), rows.begin() + static_cast<std::ptrdiff_t>(both)),
                second(columns.begin(), columns.begin() + static_cast<std::ptrdiff_t>(both));
            const auto pairs = lm::score_pairs(measure, first, second, round % 2 == 0 ? 0 : 1);
            bool right = pairs.size() == both;
            for (std::size_t k = 0; right && k < both; ++k)
                right = static_cast<double>(pairs[k]) == static_cast<double>(measure(first[k], second[k]));
            expect(right, "score_pairs", round);
        });
    }
}

// The longest strings that have a lane of their own, and longer ones.
static void long_tables() {
    for (std::size_t round = 0; round < 12; ++round) {
        if (!ours(round)) continue;
        const int alphabet = static_cast<int>(below(alphabets));
        const auto rows = list(alphabet, 7, 0, 2300), columns = list(alphabet, 9, 0, 2300);
        const auto check = [&](auto measure) {
            const auto table = lm::score_table(measure, rows, columns);
            bool right = true;
            for (std::size_t r = 0; r < rows.size(); ++r) {
                for (std::size_t c = 0; c < columns.size(); ++c)
                    right = right && table(r, c) == measure(rows[r], columns[c]);
            }
            expect(right, "score_table of long strings", round);
        };
        check(lm::distance), check(lm::osa_distance), check(lm::lcs_length), check(lm::ratio), check(lm::jaro);
        const std::size_t want = slow::edits(rows[0], columns[0], false);
        expect(lm::score_table(lm::distance, rows, columns)(0, 0) == want, "the distance of long strings", round);
    }
}

static void options_and_edges() {
    // In UTF-8 a byte that is white space in Latin-1 can be the end of a character: 0xA0 is the second byte of à.
    const std::string bytes = "voil\xc3\xa0 deux", other = "deux voil\xc3\xa0";
    expect(lm::token_sort_ratio(bytes, other) == 100, "words in UTF-8", 1);
    const std::vector<unsigned char> latin{'a', 0xa0, 'b'}, plain{'b', ' ', 'a'};
    expect(lm::token_sort_ratio(latin, plain) == 100, "words in Latin-1", 2);
    std::size_t wrong = 0;
    for (std::uint32_t c = 0; c <= 0x10ffff; ++c) {
        // What str.isspace of Python has in it.
        const bool space = (c >= 0x09 && c <= 0x0d) || (c >= 0x1c && c <= 0x20) || c == 0x85 || c == 0xa0 ||
                           c == 0x1680 || (c >= 0x2000 && c <= 0x200a) || c == 0x2028 || c == 0x2029 || c == 0x202f ||
                           c == 0x205f || c == 0x3000;
        const std::u32string both{U'b', static_cast<char32_t>(c), U'a'};
        wrong += (lm::sort_words(both) == U"a b") != space;
        wrong += (lm::token_sort_ratio(both, U"a b") == 100) != space;
    }
    expect(wrong == 0, "what separates words", 3);
    expect(lm::sort_words(std::string("  Smith\tJohn ")) == "John Smith" && lm::sort_words(std::string(" ")).empty(),
           "sort_words", 4);
    expect(lm::sort_words(bytes) == other, "sort_words in UTF-8", 5);
    expect(lm::partial_match(std::string("aaaa"), std::string("abaa")).within == lm::Which::first,
           "a part of the first of two", 6);
    expect(alike(lm::jaro_winkler("Tremblay", "Trembley", 0.0), lm::jaro("Tremblay", "Trembley")),
           "a prefix that weighs nothing", 7);
    const auto invalid = [](auto&& work) { return throws<std::invalid_argument>(work); };
    expect(invalid([] { (void)lm::jaro_winkler("a", "b", 1.5); }), "a prefix that weighs too much", 8);
    expect(invalid([] { (void)lm::score_pairs(lm::ratio, std::vector<std::string>{"a"}, std::vector<std::string>{}); }),
           "lists that are not as long as each other", 9);

    // More different values than there are characters, which only a list of numbers can have.
    std::vector<std::uint32_t> numbers(2200000);
    std::iota(numbers.begin(), numbers.end(), 0u);
    const std::vector<std::uint32_t> odd(numbers.rbegin(), numbers.rend());
    expect(lm::jaro(numbers, odd) > 0, "jaro of millions of different numbers", 10);

    // Numbers that are too large to be characters, in a table.
    std::vector<std::u32string> large(40), small(40);
    for (std::size_t i = 0; i < large.size(); ++i) {
        for (std::size_t k = below(30) + 1; k > 0; --k) {
            const auto letter = static_cast<char32_t>(below(50));
            small[i] += letter, large[i] += static_cast<char32_t>(0xffffff00u + letter);
        }
    }
    expect(lm::score_table(lm::distance, large, large).values == lm::score_table(lm::distance, small, small).values,
           "a table of large numbers", 11);

    // Any type that is viewed as a string can be in a list.
    const char* const literals[] = {"Tremblay", "Gagnon"};
    const std::vector<std::string_view> views{"Tremblay", "Gagnon"};
    expect(lm::score_table(lm::distance, literals, views).values == lm::score_table(lm::distance, views, views).values,
           "a table of string literals", 12);
    expect(lm::score_pairs(lm::distance, literals, views) == std::vector<std::uint32_t>{0, 0},
           "pairs of string literals", 13);
}
static void from_typescript(const char* file) {
    std::ifstream in(file);
    if (!in) return expect(false, "the file of results", 0);
    std::vector<String> words;
    std::string line;
    for (std::size_t where = 1; std::getline(in, line); ++where) {
        std::istringstream row(line);
        std::string kind, first, second;
        row >> kind;
        if (kind == "L") {
            std::size_t n;
            row >> n;
            words.clear();
            for (; words.size() < n && std::getline(in, line); ++where) words.push_back(unhex(line));
        } else if (kind == "M") {
            row >> first >> second;
            const String a = unhex(first), b = unhex(second);
            each_measure([&](auto measure) {
                if constexpr (decltype(measure)::kind >= Kind::damerau_distance) {
                    double want;
                    row >> want;
                    expect(static_cast<double>(measure(a, b)) == want, name_of(measure.kind), where);
                }
            });
            lm::PartialMatch want{};
            int within;
            row >> want.score >> within >> want.start >> want.end;
            want.within = within == 1 ? lm::Which::first : lm::Which::second;
            expect(lm::partial_match(a, b) == want, "partial_match (TypeScript)", where);
        } else if (kind == "W") {
            row >> first >> second;
            expect(lm::sort_words(unhex(first)) == unhex(second), "sort_words (TypeScript)", where);
        } else if (kind == "E") {
            std::size_t n;
            row >> first >> second >> n;
            std::vector<lm::EditOperation> want(n);
            for (auto& edit : want) {
                int change;
                row >> change >> edit.source_index >> edit.target_index;
                edit.kind = static_cast<lm::Change>(change);
            }
            expect(lm::edit_operations(unhex(first), unhex(second)) == want, "edit_operations (TypeScript)", where);
        } else if (kind == "R") {
            int which;
            std::size_t count, n;
            double minimum;
            row >> which >> count >> minimum >> first >> n;
            std::vector<std::pair<double, std::size_t>> want(n);
            for (auto& [score, index] : want) row >> index >> score, score = -score;
            each_measure([&](auto measure) {
                if constexpr (!lm::detail::counts(decltype(measure)::kind)) {
                    if (static_cast<int>(measure.kind) - static_cast<int>(Kind::similarity) != which) return;
                    expect(same_ranks(lm::Ranker(words, {.score = measure}).search(unhex(first), count, minimum), want,
                                      count),
                           name_of(measure.kind), where);
                }
            });
        }
    }
}

int main(int argc, char** argv) {
    return run("scores", argc, argv, from_typescript,
               {{"pairs", pairs, 12},
                {"tables", tables, 6},
                {"long_tables", long_tables, 4},
                {"options_and_edges", options_and_edges, 1}});
}
