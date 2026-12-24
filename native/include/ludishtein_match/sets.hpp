// A list of words made ready to be counted side by side, set by set.
#pragma once

#include <algorithm>
#include <mutex>
#include <optional>
#include <vector>

#include "lanes.hpp"
#include "words.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// When many words of nearly one length are left to look at, it is faster to go through every one of them side by side.
// The words are in order of length, and each set of them is made ready when that happens for the first time.
class Sets {
public:
    static constexpr std::size_t each = 256;

    // The words before `first` are in no set: an empty one has no lane.
    void fit(std::size_t first, std::size_t total) {
        first_ = first, total_ = total;
        sets_ = std::vector<Set>((total - first + each - 1) / each);
    }
    std::size_t size() const { return sets_.size(); }
    std::size_t first() const { return first_; }

    // The lanes of a set, or nothing when they would not pay. `text(at)` gives the characters of a word.
    template <class C, class Text>
    const Abreast* lanes(std::size_t number, std::size_t longest, Text&& text) const {
        Set& set = sets_[number];
        std::call_once(set.made, [&] {
            std::vector<Letters<C>> texts;
            std::size_t letters = 0;
            for (std::size_t at = first_ + number * each, stop = std::min(total_, at + each); at < stop; ++at) {
                texts.push_back(text(at));
                if (texts.back().empty() || texts.back().size() > longest) return;
                letters += texts.back().size();
            }
            set.lanes.emplace(std::span<const Letters<C>>(texts), 16 * letters);
        });
        return set.lanes && set.lanes->size() > 0 ? &*set.lanes : nullptr;
    }

private:
    struct Set {
        std::once_flag made;
        std::optional<Abreast> lanes;
    };
    std::size_t first_ = 0, total_ = 0;
    mutable std::vector<Set> sets_;
};

// What is known of the words of a Sets for one query: the value for every word of a set, from the time that enough of
// them have been asked for. `Use` is as in Room.
template <class Value, int Use>
class Asked {
public:
    Asked(const Sets& sets, std::uint8_t enough)
        : sets_(sets), enough_(enough), state_(sets.size()), values_(sets.size() * Sets::each + together) {
        std::fill_n(state_.data(), sets.size(), std::uint8_t{0});
    }
    // The value for a word, or nothing when it has to be computed for this word alone. `fill(number, out)` puts those
    // of a whole set in `out`, or returns false if it cannot.
    template <class Fill>
    LUDISHTEIN_INLINE const Value* operator()(std::size_t at, Fill&& fill) const {
        if (at < sets_.first()) return nullptr;
        const std::size_t place = at - sets_.first(), number = place / Sets::each;
        std::uint8_t& state = state_[number];
        if (state < enough_) ++state;
        else if (state == enough_) state = fill(number, values_.data() + number * Sets::each) ? known : never;
        return state == known ? values_.data() + place : nullptr;
    }
    // The same for `count` out of `together` neighbouring words, all in the set that word `at` is in, which is not one
    // before all sets. Many of them are taken as a sign that there will be enough.
    template <class Fill>
    LUDISHTEIN_INLINE const Value* some(std::size_t at, unsigned count, Fill&& fill) const {
        const std::size_t place = at - sets_.first(), number = place / Sets::each;
        std::uint8_t& state = state_[number];
        if (state < enough_)
            state =
                count >= many ? enough_ : static_cast<std::uint8_t>(state + count < enough_ ? state + count : enough_);
        if (state == enough_ && count != 0) state = fill(number, values_.data() + number * Sets::each) ? known : never;
        return state == known ? values_.data() + place : nullptr;
    }
    // The value for a word when that is known already.
    LUDISHTEIN_INLINE const Value* now(std::size_t at) const {
        return at >= sets_.first() && state_[(at - sets_.first()) / Sets::each] == known
                   ? values_.data() + (at - sets_.first())
                   : nullptr;
    }

private:
    static constexpr std::uint8_t known = 254, never = 255;
    static constexpr unsigned many = 4;
    const Sets& sets_;
    std::uint8_t enough_;
    Room<std::uint8_t, Use> state_;
    Room<Value, Use + 1> values_;  // With some more after the last, because they are read `together` at a time.
};

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
