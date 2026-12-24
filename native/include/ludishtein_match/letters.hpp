// What every part of the library shares: strings of any width of character, bits, and memory that is used again.
#pragma once

#include <algorithm>
#include <bit>
#include <concepts>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <iterator>
#include <memory>
#include <ranges>
#include <span>
#include <stdexcept>
#include <string>
#include <string_view>
#include <type_traits>
#include <utility>

#if defined(_MSC_VER) && defined(_M_X64)
#include <intrin.h>
#endif

#if defined(__GNUC__)
#define LUDISHTEIN_INLINE inline __attribute__((always_inline))
#elif defined(_MSC_VER)
#define LUDISHTEIN_INLINE __forceinline
#else
#define LUDISHTEIN_INLINE inline
#endif

#if defined(__GNUC__) || defined(_MSC_VER)
#define LUDISHTEIN_RESTRICT __restrict
#else
#define LUDISHTEIN_RESTRICT
#endif

// One program can have files that are compiled for different processors, and the linker keeps one copy of each
// function. So the names say what a copy needs, or one for AVX2 could be kept for a processor that does not have it.
#if defined(__AVX512F__)
#define LUDISHTEIN_MATCH_BUILD for_avx512
#elif defined(__AVX2__)
#define LUDISHTEIN_MATCH_BUILD for_avx2
#elif defined(__AVX__)
#define LUDISHTEIN_MATCH_BUILD for_avx
#else
#define LUDISHTEIN_MATCH_BUILD for_all
#endif

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD {

/// No limit on the number of edits, or on how many words are wanted.
inline constexpr std::size_t any = static_cast<std::size_t>(-1);

namespace detail {

template <class C>
concept Letter = std::integral<C> && !std::same_as<C, bool> && sizeof(C) <= 4;

// The one-byte types are read as unsigned char, so that they need no code of their own. The others are read as they
// are.
template <class C>
using Read = std::conditional_t<sizeof(C) == 1, unsigned char, C>;

template <class C>
LUDISHTEIN_INLINE std::uint32_t code(C letter) {
    return static_cast<std::uint32_t>(static_cast<std::make_unsigned_t<C>>(letter));
}

template <class C>
using Letters = std::span<const C>;

template <class T, class C>
concept ViewedAs = std::convertible_to<const T&, std::basic_string_view<C>>;

template <class T>
concept Listed = !ViewedAs<T, char> && !ViewedAs<T, char8_t> && !ViewedAs<T, char16_t> && !ViewedAs<T, char32_t> &&
                 !ViewedAs<T, wchar_t> && requires(const T& text) {
                     std::data(text);
                     std::size(text);
                     requires Letter<std::remove_cvref_t<decltype(*std::data(text))>>;
                 };

template <class T>
constexpr auto plain_view(const T& text) {
    if constexpr (ViewedAs<T, char>) return std::string_view(text);
    else if constexpr (ViewedAs<T, char8_t>) return std::u8string_view(text);
    else if constexpr (ViewedAs<T, char16_t>) return std::u16string_view(text);
    else if constexpr (ViewedAs<T, char32_t>) return std::u32string_view(text);
    else if constexpr (ViewedAs<T, wchar_t>) return std::wstring_view(text);
    else if constexpr (Listed<T>) return std::span(std::data(text), std::size(text));
}

template <class T>
inline constexpr bool is_text = !std::is_void_v<decltype(plain_view(std::declval<const T&>()))>;

}  // namespace detail

/// A string, a string view or a string literal of any width, or a contiguous range of whole numbers of up to 32 bits.
/// Each element counts as one character.
template <class T>
concept Text = detail::is_text<T>;

/// The character type of a string.
template <Text T>
using LetterOf = std::remove_cvref_t<decltype(*std::data(detail::plain_view(std::declval<const T&>())))>;

namespace detail {

template <Text T>
auto letters(const T& text) {
    const auto view = plain_view(text);
    using C = std::remove_cvref_t<decltype(*std::data(view))>;
    return Letters<Read<C>>(reinterpret_cast<const Read<C>*>(std::data(view)), std::size(view));
}

LUDISHTEIN_INLINE std::size_t ones(std::uint64_t bits) { return static_cast<std::size_t>(std::popcount(bits)); }

LUDISHTEIN_INLINE std::uint64_t low_bits(std::size_t count) {
    return count >= 64 ? ~std::uint64_t{0} : (std::uint64_t{1} << count) - 1;
}

// a + b + carry, and what it carries out.
LUDISHTEIN_INLINE std::uint64_t add(std::uint64_t a, std::uint64_t b, std::uint64_t& carry) {
#if defined(__clang__)
    unsigned long long out;
    const std::uint64_t sum = __builtin_addcll(a, b, carry, &out);
    carry = out;
    return sum;
#elif defined(_MSC_VER) && defined(_M_X64)
    unsigned __int64 sum;
    carry = _addcarry_u64(static_cast<unsigned char>(carry), a, b, &sum);
    return sum;
#else
    const std::uint64_t some = a + b;
    const std::uint64_t sum = some + carry;
    carry = static_cast<std::uint64_t>(some < a) | static_cast<std::uint64_t>(sum < some);
    return sum;
#endif
}

// Where lengths and counts are kept in 32 bits, a text can have no more characters than this and a list no more texts.
// Two lengths can then be added.
inline constexpr std::size_t longest_text = (std::size_t{1} << 31) - 1;

// For the size of a table. On a processor of 32 bits the product can be too large for two strings that are not.
inline std::size_t product(std::size_t a, std::size_t b) {
    if (a != 0 && b > any / a) throw std::length_error("the texts are too long");
    return a * b;
}

// How many bits the places of a hash table take, for the characters of a text, which are 0 to `highest`. There is
// always a free place, or a search for a character that is not there would never end.
inline unsigned bits_for(std::size_t length, std::uint32_t highest) {
    const std::uint64_t different = std::min<std::uint64_t>(length, std::uint64_t{highest} + 1);
    return static_cast<unsigned>(std::bit_width(std::min<std::uint64_t>(different, longest_text) * 2));
}

// Memory that a thread keeps from one call to the next. Large pieces are given back at once. `Use` tells apart the
// positions that need memory at the same time.
template <class T, int Use>
class Room {
public:
    static constexpr std::size_t kept_bytes = std::size_t{1} << 20;

    explicit Room(std::size_t count) {
        if (count > kept_bytes / sizeof(T)) {
            own_ = std::make_unique_for_overwrite<T[]>(count);
            data_ = own_.get();
            return;
        }
        thread_local std::unique_ptr<T[]> kept;
        thread_local std::size_t size = 0;
        if (size < count) {
            size = 0;
            const std::size_t wanted = std::bit_ceil(std::max<std::size_t>(count, 256));
            kept = std::make_unique_for_overwrite<T[]>(wanted);
            size = wanted;
        }
        data_ = kept.get();
    }
    Room(const Room&) = delete;
    Room& operator=(const Room&) = delete;
    T* data() const { return data_; }
    T& operator[](std::size_t i) const { return data_[i]; }

private:
    std::unique_ptr<T[]> own_;
    T* data_ = nullptr;
};

// Whether eight bytes of each of two strings can be compared at once.
template <class A, class B>
inline constexpr bool one_look = sizeof(A) == sizeof(B) && std::endian::native == std::endian::little;

LUDISHTEIN_INLINE std::uint64_t eight_bytes(const void* from) {
    std::uint64_t bytes;
    std::memcpy(&bytes, from, 8);
    return bytes;
}

// How many characters two strings share at the start, and at the end.
template <class A, class B>
LUDISHTEIN_INLINE std::size_t shared_start(const A* a, const B* b, std::size_t most) {
    std::size_t same = 0;
    if constexpr (one_look<A, B>) {
        constexpr std::size_t step = 8 / sizeof(A);
        for (; same + step <= most; same += step) {
            const std::uint64_t apart = eight_bytes(a + same) ^ eight_bytes(b + same);
            if (apart != 0) return same + static_cast<std::size_t>(std::countr_zero(apart)) / (8 * sizeof(A));
        }
    }
    while (same < most && code(a[same]) == code(b[same])) ++same;
    return same;
}

template <class A, class B>
LUDISHTEIN_INLINE std::size_t shared_end(const A* a_end, const B* b_end, std::size_t most) {
    std::size_t same = 0;
    if constexpr (one_look<A, B>) {
        constexpr std::size_t step = 8 / sizeof(A);
        for (; same + step <= most; same += step) {
            const std::uint64_t apart = eight_bytes(a_end - same - step) ^ eight_bytes(b_end - same - step);
            if (apart != 0) return same + static_cast<std::size_t>(std::countl_zero(apart)) / (8 * sizeof(A));
        }
    }
    while (same < most && code(*(a_end - same - 1)) == code(*(b_end - same - 1))) ++same;
    return same;
}

// Takes the shared start and end off two strings, and returns how many characters that was.
template <class A, class B>
LUDISHTEIN_INLINE std::size_t trim(const A*& a, std::size_t& n, const B*& b, std::size_t& m) {
    const std::size_t start = shared_start(a, b, std::min(n, m));
    a += start, b += start, n -= start, m -= start;
    const std::size_t end = shared_end(a + n, b + m, std::min(n, m));
    n -= end, m -= end;
    return start + end;
}

template <class A, class B>
bool equal(Letters<A> a, Letters<B> b) {
    if (a.size() != b.size()) return false;
    if constexpr (sizeof(A) == sizeof(B)) return a.empty() || std::memcmp(a.data(), b.data(), a.size_bytes()) == 0;
    else return shared_start(a.data(), b.data(), a.size()) == a.size();
}

// For each character, its positions in a pattern of up to 64 characters, as bits.
//
// The table is only as wide as the characters of the pattern are apart. When that is too wide, as it is for words in
// kanji, it is a small hash table instead.
template <class C>
class Places {
public:
    // For a pattern that is compared with one string.
    template <class B>
    Places(const C* a, std::size_t n, const B* b, std::size_t m) {
        if constexpr (sizeof(C) == 1 && sizeof(B) == 1) {
            if (n + m < 160) {
                for (std::size_t j = 0; j < m; ++j) bits_[b[j]] = 0;
                for (std::size_t i = 0; i < n; ++i) bits_[a[i]] = 0;
                for (std::size_t i = 0; i < n; ++i) bits_[a[i]] |= std::uint64_t{1} << i;
                return;
            }
        }
        hold(a, n);
    }
    // For one that is compared with many.
    Places(const C* a, std::size_t n) { hold(a, n); }
    Places() = default;

    void hold(const C* a, std::size_t n) {
        if constexpr (sizeof(C) == 1) {
            std::memset(bits_, 0, sizeof(std::uint64_t) * 256);
            for (std::size_t i = 0; i < n; ++i) bits_[a[i]] |= std::uint64_t{1} << i;
        } else {
            std::uint32_t low = code(a[0]), high = low;
            for (std::size_t i = 1; i < n; ++i) low = std::min(low, code(a[i])), high = std::max(high, code(a[i]));
            wide_ = high - low >= 256;
            if (!wide_) {
                low_ = low, span_ = high - low + 1;
                std::memset(bits_, 0, sizeof(std::uint64_t) * (span_ + 1));
                for (std::size_t i = 0; i < n; ++i) bits_[code(a[i]) - low] |= std::uint64_t{1} << i;
                return;
            }
            std::memset(bits_, 0, sizeof(std::uint64_t) * slots);
            std::memset(keys_, 0, sizeof keys_);
            for (std::size_t i = 0; i < n; ++i) {
                const std::uint32_t c = code(a[i]);
                std::uint32_t at = slot(c);
                while (bits_[at] != 0 && keys_[at] != c) at = (at + 1) & (slots - 1);
                keys_[at] = c;
                bits_[at] |= std::uint64_t{1} << i;
            }
        }
    }

    // Calls `work` with a function from a character to its positions. Which kind of table there is, is asked once and
    // not for every character.
    template <class Work>
    LUDISHTEIN_INLINE auto use(Work&& work) const {
        if constexpr (sizeof(C) == 1) {
            return work([this](auto letter) {
                if constexpr (sizeof(letter) == 1) return bits_[letter];
                else return code(letter) < 256 ? bits_[code(letter) & 255] : 0;
            });
        } else {
            if (!wide_) {
                return work([this](auto letter) { return bits_[std::min(code(letter) - low_, span_)]; });
            }
            return work([this](auto letter) {
                const std::uint32_t c = code(letter);
                std::uint32_t at = slot(c);
                while (keys_[at] != c && bits_[at] != 0) at = (at + 1) & (slots - 1);
                return bits_[at];
            });
        }
    }

private:
    static constexpr std::uint32_t slots = 128;  // Twice as many as there can be characters, so one is always free.
    static std::uint32_t slot(std::uint32_t c) { return (c * 0x9e3779b1u) >> 25; }

    std::uint64_t bits_[257];
    std::uint32_t low_ = 0, span_ = 0;
    bool wide_ = false;
    struct Empty {};
    [[no_unique_address]] std::conditional_t<sizeof(C) == 1, Empty, std::uint32_t[slots]> keys_;
};

template <class Range>
using LetterIn = LetterOf<std::ranges::range_value_t<Range>>;

template <class T>
auto view_of(const T& text) {
    const auto view = plain_view(text);
    using C = std::remove_cvref_t<decltype(*std::data(view))>;
    return std::basic_string_view<C>(std::data(view), std::size(view));
}

}  // namespace detail

/// A character type that the standard library has strings of.
template <class C>
concept Character = std::same_as<C, char> || std::same_as<C, char8_t> || std::same_as<C, char16_t> ||
                    std::same_as<C, char32_t> || std::same_as<C, wchar_t>;

/// A list of strings: any range whose elements are strings. Sequences of numbers can only be compared two at a time.
template <class T>
concept TextList = std::ranges::input_range<const T> && Text<std::ranges::range_value_t<const T>> &&
                   Character<LetterOf<std::ranges::range_value_t<const T>>>;

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD
