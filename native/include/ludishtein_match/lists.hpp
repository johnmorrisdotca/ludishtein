// Lists of strings, as they were given and as they are compared.
#pragma once

#include <vector>

#include "letters.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// Stops the compiler at a list whose strings are gone once it has been read, because each is made at that moment, as by
// std::views::transform with a function that returns a string. References and views of strings that stay are fine.
template <class Range>
consteval void must_last() {
    using Value = std::ranges::range_value_t<const Range>;
    using Reference = std::ranges::range_reference_t<const Range>;
    static_assert((std::ranges::forward_range<const Range> && std::is_lvalue_reference_v<Reference>) ||
                      std::is_pointer_v<Value> || std::ranges::borrowed_range<Value>,
                  "this list makes each string as it is read, and the string is gone before it is used: "
                  "store the strings in a std::vector first");
}

template <std::ranges::input_range Range>
auto views(const Range& words) {
    must_last<Range>();
    std::vector<std::basic_string_view<LetterIn<Range>>> out;
    if constexpr (std::ranges::sized_range<const Range>) out.reserve(std::ranges::size(words));
    for (const auto& word : words) out.push_back(view_of(word));
    return out;
}

// A copy of a list, all in one buffer.
template <class Char>
class Kept {
public:
    Kept() = default;
    explicit Kept(const std::vector<std::basic_string_view<Char>>& words) {
        std::size_t total = 0;
        for (const auto& word : words) total += word.size();
        letters_.reserve(total);
        starts_.reserve(words.size() + 1);
        for (const auto& word : words) {
            letters_.insert(letters_.end(), word.begin(), word.end());
            starts_.push_back(letters_.size());
        }
    }
    std::size_t size() const { return starts_.empty() ? 0 : starts_.size() - 1; }  // Empty once moved from.
    std::basic_string_view<Char> operator[](std::size_t i) const {
        return {letters_.data() + starts_[i], starts_[i + 1] - starts_[i]};
    }
    std::vector<std::basic_string_view<Char>> all() const {
        std::vector<std::basic_string_view<Char>> out(size());
        for (std::size_t i = 0; i < out.size(); ++i) out[i] = (*this)[i];
        return out;
    }

private:
    std::vector<Char> letters_;  // Not a string, whose letters can be inside it and move along with it.
    std::vector<std::size_t> starts_ = std::vector<std::size_t>(1, 0);
};

// The words as they are compared: changed by `normalize`, if there is one.
template <class Char>
struct Keys {
    std::vector<std::basic_string<Char>> changed;
    std::vector<std::basic_string_view<Char>> views;

    template <class Options>
    Keys(std::vector<std::basic_string_view<Char>> words, const Options& options) : views(std::move(words)) {
        if (!options.normalize) return;
        changed.reserve(views.size());
        for (auto& word : views) {
            changed.push_back(options.normalize(word));
            word = changed.back();
        }
    }
    auto get() const {
        return [this](std::size_t i, auto&& use) { use(letters(views[i])); };
    }
};

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
