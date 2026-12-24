// The lists of edits, by both methods, and the distances within a limit.
#include "simple.hpp"

// The edits of strings that differ in few places come from another method than those of the rest. Both must give the
// same list.
static void edit_methods() {
    for (std::size_t i = 0; i < 6000; ++i) {
        if (!ours(i)) continue;
        const int alphabet = static_cast<int>(below(alphabets));
        const String a = text(alphabet, below(i % 20 == 0 ? 3000 : i % 3 == 0 ? 400 : 60));
        const String b = i % 7 == 0 ? text(alphabet, below(a.size() * 2 + 10))
                                    : mistype(a, below(a.size() / (1 + below(20)) + 3), alphabet);
        const auto table = edits_of_table(a, b);
        expect(lm::edit_operations(a, b) == table, "edits from two methods", i);
        expect(lm::edit_operations(as<char32_t>(a), b) == table, "edits from two methods, two character widths", i);
        if (fits_a_byte(b))
            expect(lm::edit_operations(a, std::vector<unsigned char>(b.begin(), b.end())) == table,
                   "edits from two methods, one byte per character", i);
        const std::size_t distance = table.size(), swaps = lm::osa_distance(a, b);
        expect(lm::distance(a, b) == distance, "the distance and the number of edits", i);
        for (const std::size_t limit :
             {below(20), below(100), distance, distance - (distance > 0), swaps, swaps - (swaps > 0)}) {
            expect(lm::distance(a, b, limit) == std::min(distance, limit + 1), "distance within a limit", i);
            expect(lm::osa_distance(a, b, limit) == std::min(swaps, limit + 1), "osa_distance within a limit", i);
        }
    }
}

// With a limit, a pair can be ruled out because too many characters have no equal one near them. The edits here are
// those that come closest to that without being too many: characters that the other string does not have, or swaps
// only.
static void ruled_out() {
    for (std::size_t i = 0; i < 9800; ++i) {
        if (!ours(i)) continue;
        const int alphabet = static_cast<int>(below(alphabets));
        const std::size_t limit = i % 49, moved = below(3) ? 0 : below(limit / 2 + 1);
        const String a = text(alphabet, 65 + below(100));
        String b = text(alphabet, moved) + a.substr(0, a.size() - below(moved + 1));
        for (std::size_t edit = moved; edit < limit; ++edit) {
            const std::size_t at = below(below(2) ? b.size() - 1 : 60);
            if (i % 3 == 0) b[at] = static_cast<char16_t>(0xe0 + edit % 32);
            else if (i % 3 == 1) std::swap(b[at], b[at + 1]);
            else b = mistype(b, 1, alphabet);
        }
        const std::size_t distance = slow::edits(a, b, false), swaps = slow::edits(a, b, true);
        const auto right = [&](const auto& first, const auto& second) {
            for (const std::size_t most : {limit, distance, distance - (distance > 0), swaps, swaps - (swaps > 0)}) {
                expect(lm::distance(first, second, most) == std::min(distance, most + 1), "distance at its limit", i);
                expect(lm::osa_distance(first, second, most) == std::min(swaps, most + 1), "osa_distance at its limit",
                       i);
            }
        };
        right(a, b);
        right(as<char32_t>(b), as<char32_t>(a));
        if (fits_a_byte(a) && fits_a_byte(b))
            right(std::vector<unsigned char>(a.begin(), a.end()), std::vector<unsigned char>(b.begin(), b.end()));
    }
}

static void edges() {
    using Edits = std::vector<lm::EditOperation>;
    const std::string source = "abc", target = "xyz";
    const auto apply = [&](const Edits& edits) { (void)lm::apply_edits(edits, source, target); };
    expect(throws<std::out_of_range>([&] { apply({{lm::Change::replace, 5, 0}}); }), "edits of other strings", 1);
    expect(throws<std::out_of_range>([&] { apply({{lm::Change::equal, 0, 0}}); }), "an edit that is none", 2);
}

int main(int argc, char** argv) {
    return run("edits", argc, argv, nullptr,
               {{"edit_methods", edit_methods, 2}, {"ruled_out", ruled_out, 2}, {"edges", edges, 1}});
}
