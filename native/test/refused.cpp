// What the compiler must refuse, each CASE on its own, with the words that test/run.sh looks for in the message. CASE 0
// is right: lists of views that are made as they are read, and two sequences of numbers.
#include <ranges>
#include <string>
#include <vector>

#include <ludishtein_match.hpp>

namespace lm = ludishtein_match;

int main() {
    const std::vector<std::string> words = {"add", "commit"};
    const std::vector<std::vector<int>> numbers = {{1, 2}, {3}};
    [[maybe_unused]] const auto made = words | std::views::transform([](std::string word) { return word + "s"; });
    [[maybe_unused]] const auto seen =
        words | std::views::transform([](const std::string& word) { return std::string_view(word).substr(1); });
    [[maybe_unused]] const lm::Matcher matcher(words);
    [[maybe_unused]] const lm::Ranker ranker(words);
#if CASE == 0
    (void)lm::Matcher(seen), (void)lm::Ranker(seen), (void)lm::closest("a", seen), (void)lm::near_duplicates(seen, 1);
    (void)matcher.closest_many(seen), (void)ranker.best_many(seen), (void)lm::score_pairs(lm::ratio, seen, words);
    (void)lm::distance(numbers[0], numbers[1]), (void)lm::edit_operations(numbers[0], numbers[1]);
#elif CASE == 1
    (void)lm::Matcher(made);
#elif CASE == 2
    (void)lm::Ranker(made);
#elif CASE == 3
    (void)lm::closest("a", made);
#elif CASE == 4
    (void)lm::near_duplicates(made, 1);
#elif CASE == 5
    (void)matcher.closest_many(made);
#elif CASE == 6
    (void)ranker.best_many(made);
#elif CASE == 7
    (void)lm::score_pairs(lm::ratio, words, made);
#elif CASE == 8
    (void)lm::score_table(lm::ratio, made, words);
#elif CASE == 9
    (void)lm::Matcher(numbers);
#elif CASE == 10
    (void)lm::Ranker(numbers);
#elif CASE == 11
    (void)lm::closest(numbers[0], numbers);
#elif CASE == 12
    (void)lm::near_duplicates(numbers, 1);
#elif CASE == 13
    (void)lm::score_table(lm::ratio, numbers, numbers);
#elif CASE == 14
    (void)lm::Ranker(words, {.score = lm::distance});
#endif
}
