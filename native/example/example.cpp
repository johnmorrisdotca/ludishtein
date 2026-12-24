// What the library does, in one small program. It returns 1 when a result is not the expected one.
#include <iostream>
#include <string>
#include <vector>

#include <ludishtein_match.hpp>

namespace ldm = ludishtein_match;

namespace {

int wrong = 0;

template <class A, class B>
void show(const char* what, const A& found, const B& expected) {
    std::cout << what << ": " << found << '\n';
    if (!(found == expected)) std::cout << "  expected " << expected << '\n', wrong = 1;
}

}  // namespace

int main() {
    // Did you mean?
    const std::vector<std::string> commands{"add", "commit", "push", "pull"};
    const ldm::Matcher git(commands);
    if (const auto found = git.closest("comit", 2)) show("closest to comit", found->word, "commit");
    show("a close match for xyzzy", git.closest("xyzzy", 2).has_value(), false);

    // With the index for up to 3 edits made beforehand, no lookup has to wait for it.
    const ldm::Matcher ready(commands, {.prepare_for = 3});
    if (const auto found = ready.closest("compute", 3)) show("closest to compute", found->word, "commit");

    // The edit distance between two words.
    show("kitten to sitting", ldm::distance("kitten", "sitting"), 3u);
    show("form to from, with a swap as one edit", ldm::osa_distance("form", "from"), 1u);

    // The similarity of two strings, from 0 to 100.
    show("the words in any order", ldm::token_sort_ratio("Atwood Margaret", "Margaret Atwood"), 100.0);

    // The word in a list with the highest score.
    const std::vector<std::string> teams{"Montreal Canadiens", "Toronto Maple Leafs", "Vancouver Canucks"};
    const ldm::Ranker ranker(teams);
    if (const auto found = ranker.best("maple leafs toronto"))
        show("the best score", found->word, "Toronto Maple Leafs");

    // Near-duplicates in a list.
    const std::vector<std::string> people{"Jon Smith", "Ann Lee", "John Smith"};
    for (const auto& pair : ldm::near_duplicates(people, 1))
        show("near-duplicate", people[pair.first] + " / " + people[pair.second], "Jon Smith / John Smith");

    // One character of Japanese is several bytes of UTF-8. In UTF-16 it is one character.
    show("in UTF-16", ldm::distance(u"とうきょう", u"とうきよう"), 1u);
    return wrong;
}
