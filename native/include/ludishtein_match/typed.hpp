// A string that is compared with many words.
#pragma once

#include <optional>

#include "distance.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// The distance when it is 0 or 1, otherwise 2.
template <class A, class B>
LUDISHTEIN_INLINE std::size_t one_edit(const A* a, std::size_t n, const B* b, std::size_t m) {
    const std::size_t shorter = std::min(n, m);
    if (std::max(n, m) - shorter > 1) return 2;
    const std::size_t same = shared_start(a, b, shorter);
    if (same == n && same == m) return 0;
    a += same, b += same, n -= same, m -= same;
    if (n >= m) ++a, --n;
    if (m > n) ++b, --m;
    return shared_start(a, b, n) == n ? 1 : 2;
}

// A string ready to be compared with many words. The table for it is only made when it is needed.
template <class T>
class Typed {
public:
    Typed(Letters<T> text, bool swaps) : text_(text), swaps_(swaps) {}
    Letters<T> text() const { return text_; }

    // The distance to a word, or limit + 1.
    template <class C>
    LUDISHTEIN_INLINE std::size_t edits(const C* word, std::size_t length, std::size_t limit) {
        const std::size_t n = text_.size();
        if (limit == 1 && !swaps_) return one_edit(text_.data(), n, word, length);
        if ((n > length ? n - length : length - n) > limit) return limit + 1;
        if (limit <= 2)
            return swaps_ ? within_few<true>(text_.data(), n, word, length, limit)
                          : within_few<false>(text_.data(), n, word, length, limit);
        if (n == 0) return std::min(length, limit + 1);
        if (n > 64)
            return swaps_ ? between<true>(text_, Letters<C>(word, length), limit)
                          : between<false>(text_, Letters<C>(word, length), limit);
        return places().use([&](const auto& peq) {
            return swaps_ ? one_word<true>(peq, n, word, length, limit) : one_word<false>(peq, n, word, length, limit);
        });
    }

    // Four words of one length at once. Each column waits on the one before it, so the processor has room for the
    // others.
    template <class C>
    void edits_of_four(const C* const (&words)[4], std::size_t length, std::size_t limit, std::size_t (&out)[4]) {
        places().use([&](const auto& peq) {
            swaps_ ? four<true>(peq, words, length, limit, out) : four<false>(peq, words, length, limit, out);
        });
    }

private:
    Letters<T> text_;
    bool swaps_;
    std::optional<Places<T>> places_;

    const Places<T>& places() {
        if (!places_) places_.emplace(text_.data(), text_.size());
        return *places_;
    }

    template <bool Swaps, class Peq, class C>
    void four(const Peq& peq, const C* const (&words)[4], std::size_t length, std::size_t limit,
              std::size_t (&out)[4]) const {
        const std::uint64_t rows = low_bits(text_.size());
        Column<Swaps> one, two, three, four;
        for (std::size_t j = 0; j < length; ++j) {
            one.step(peq(words[0][j])), two.step(peq(words[1][j])), three.step(peq(words[2][j])),
                four.step(peq(words[3][j]));
            if ((j & 7) != 7) continue;
            const std::size_t most = limit + (length - j - 1);
            if (one.bottom(j + 1, rows) > most && two.bottom(j + 1, rows) > most && three.bottom(j + 1, rows) > most &&
                four.bottom(j + 1, rows) > most)
                break;
        }
        // When all four were given up, these are above the limit too.
        out[0] = one.bottom(length, rows), out[1] = two.bottom(length, rows), out[2] = three.bottom(length, rows),
        out[3] = four.bottom(length, rows);
    }
};

struct Found {
    std::size_t index = any;
    std::size_t distance = any;
};

// The closest of some words that are taken one after the other, in list order. The string they are compared with is kept
// apart, so that the compiler can hold all of this in registers.
class OneByOne {
public:
    explicit OneByOne(std::size_t max_distance) : limit_(max_distance) {}

    // Returns whether this word is closer than all before it. None is after one with a distance of 0.
    template <class T, class C>
    LUDISHTEIN_INLINE bool take(Typed<T>& typed, Letters<T> text, Letters<C> word) {
        const std::size_t index = taken_++, most = std::min(limit_, std::max(text.size(), word.size()));
        const std::size_t edits = equal(word, text) ? 0 : typed.edits(word.data(), word.size(), most);
        if (edits > most) return false;
        best_ = {index, edits}, limit_ = edits - 1;
        return true;
    }
    const Found& best() const { return best_; }

private:
    std::size_t limit_, taken_ = 0;
    Found best_;
};

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
