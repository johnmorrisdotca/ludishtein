// The words of a string, and what two strings have in common by their words.
#pragma once

#include <limits>
#include <optional>
#include <vector>

#include "measures.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// White space is what Unicode calls so, and the four separators U+001C to U+001F. In a string of UTF-8 bytes only that
// of ASCII is, because any other byte is a part of a character.
template <class C>
LUDISHTEIN_INLINE bool is_space(C letter, bool bytes) {
    const std::uint32_t c = code(letter);
    if (c > 0x20 && c < 0x85) return false;
    if (c <= 0x20) return c == 0x20 || (c >= 0x09 && c <= 0x0d) || c >= 0x1c;
    if (c < 0x1680) return !bytes && (c == 0x85 || c == 0xa0);
    return c == 0x1680 || (c >= 0x2000 && c <= 0x200a) || c == 0x2028 || c == 0x2029 || c == 0x202f || c == 0x205f ||
           c == 0x3000;
}

struct Stretch {
    std::uint32_t from, to;
    std::size_t size() const { return to - from; }
};

// The words of a string in alphabetical order.
template <class C>
struct Phrase {
    Letters<C> letters;  // The words with one space between them.
    std::span<const Stretch> words;
    std::uint64_t marks = 0;  // A bit for each word. Strings that share none of them share no word.
    bool repeats = false;     // Whether a word comes twice.
    const Places<C>* places = nullptr;

    Letters<C> word(std::size_t i) const { return letters.subspan(words[i].from, words[i].size()); }
    Pattern<C> pattern() const { return {letters, places}; }
};

template <class A, class B>
int order(Letters<A> a, Letters<B> b) {
    const std::size_t both = std::min(a.size(), b.size());
    const std::size_t same = shared_start(a.data(), b.data(), both);
    if (same < both) return code(a[same]) < code(b[same]) ? -1 : 1;
    return a.size() == b.size() ? 0 : a.size() < b.size() ? -1 : 1;
}

template <class C>
LUDISHTEIN_INLINE std::uint64_t mark_of(Letters<C> word) {
    const std::uint32_t mixed =
        (code(word.front()) * 31 + code(word.back())) * 31 + static_cast<std::uint32_t>(word.size());
    return std::uint64_t{1} << ((mixed * 0x9e3779b1u) >> 26);
}

// Holds the memory that a Phrase is in, and can be used again.
template <class C>
class Splitter {
public:
    Phrase<C> read(Letters<C> text, bool bytes) {
        if (text.size() >= std::numeric_limits<std::uint32_t>::max()) throw std::length_error("the text is too long");
        found_.clear();
        for (std::size_t i = 0; i < text.size();) {
            if (is_space(text[i], bytes)) {
                ++i;
                continue;
            }
            // The first characters as one number: most comparisons need no more than that.
            std::uint64_t key = 0;
            const std::size_t from = i;
            for (; i < text.size() && !is_space(text[i], bytes); ++i) {
                if (i - from < held) key |= static_cast<std::uint64_t>(code(text[i])) << (64 - bits * (i - from + 1));
            }
            found_.push_back({key, {static_cast<std::uint32_t>(from), static_cast<std::uint32_t>(i)}});
        }
        const auto of = [&](const Stretch& at) { return text.subspan(at.from, at.size()); };
        std::sort(found_.begin(), found_.end(), [&](const Found& a, const Found& b) {
            return a.key != b.key ? a.key < b.key : order(of(a.at), of(b.at)) < 0;
        });
        letters_.resize(text.size() + 1);
        words_.resize(found_.size());
        Phrase<C> out;
        std::uint32_t used = 0;
        for (std::size_t i = 0; i < found_.size(); ++i) {
            const Letters<C> word = of(found_[i].at);
            if (i > 0) {
                letters_[used++] = C{0x20};
                out.repeats |= found_[i].key == found_[i - 1].key && equal(word, of(found_[i - 1].at));
            }
            std::copy(word.begin(), word.end(), letters_.data() + used);
            words_[i] = {used, used + static_cast<std::uint32_t>(word.size())};
            used = words_[i].to;
            out.marks |= mark_of(word);
        }
        out.letters = Letters<C>(letters_.data(), used);
        out.words = words_;
        return out;
    }

private:
    static constexpr std::size_t bits = 8 * sizeof(C), held = 8 / sizeof(C);
    struct Found {
        std::uint64_t key;
        Stretch at;
    };
    std::vector<Found> found_;
    std::vector<C> letters_;
    std::vector<Stretch> words_;
};

// The words that only one of two strings has, each once and in order, and how long those of both are with a space
// between.
template <class A, class B>
struct Compared {
    std::size_t both = 0;
    Pattern<A> first;
    Pattern<B> second;
    bool whole = false;  // `first` and `second` are all the words there are.
};

// `Use` is as in Room.
template <int Use, class A, class B>
class Comparison {
public:
    Comparison(const Phrase<A>& first, const Phrase<B>& second) {
        if ((first.marks & second.marks) == 0 && !first.repeats && !second.repeats) {
            result_ = {0, first.pattern(), second.pattern(), true};
            return;
        }
        const std::size_t most = first.letters.size() + 1, other = second.letters.size() + 1;
        A* const firsts = first_.emplace(most).data();
        B* const seconds = second_.emplace(other).data();
        std::size_t n = 0, m = 0, both = 0, i = 0, j = 0;
        while (i < first.words.size() && j < second.words.size()) {
            const int which = order(first.word(i), second.word(j));
            if (which < 0) add(firsts, n, first.word(i));
            else if (which > 0) add(seconds, m, second.word(j));
            else both += first.words[i].size() + (both > 0 ? 1 : 0);
            if (which <= 0) i = skip(first, i);
            if (which >= 0) j = skip(second, j);
        }
        for (; i < first.words.size(); i = skip(first, i)) add(firsts, n, first.word(i));
        for (; j < second.words.size(); j = skip(second, j)) add(seconds, m, second.word(j));
        result_ = {both,
                   {Letters<A>(firsts, n)},
                   {Letters<B>(seconds, m)},
                   both == 0 && n == first.letters.size() && m == second.letters.size()};
    }
    const Compared<A, B>* operator->() const { return &result_; }
    const Compared<A, B>& operator*() const { return result_; }

private:
    std::optional<Room<A, Use>> first_;
    std::optional<Room<B, Use + 1>> second_;
    Compared<A, B> result_;

    template <class C>
    static void add(C* out, std::size_t& size, Letters<C> word) {
        if (size > 0) out[size++] = C{0x20};
        std::copy(word.begin(), word.end(), out + size);
        size += word.size();
    }
    // The position of the next word that is not the same as this one.
    template <class C>
    static std::size_t skip(const Phrase<C>& phrase, std::size_t word) {
        std::size_t next = word + 1;
        if (!phrase.repeats) return next;
        while (next < phrase.words.size() && equal(phrase.word(word), phrase.word(next))) ++next;
        return next;
    }
};

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
