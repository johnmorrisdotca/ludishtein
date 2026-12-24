// A vector register of the processor, as a type.
#pragma once

#include "letters.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

#if defined(__AVX2__)
inline constexpr std::size_t wide_bytes = 32;
#else
inline constexpr std::size_t wide_bytes = 16;
#endif

// A vector register. GCC and Clang have them as types. Elsewhere it is an array with the same operators, which the
// compiler can still turn into vector instructions.
#if defined(__GNUC__)
template <class T>
struct WideOf {
    typedef T type __attribute__((vector_size(wide_bytes)));
};
template <class T>
using Wide = typename WideOf<T>::type;
#else
template <class T>
struct Wide {
    static constexpr std::size_t lanes = wide_bytes / sizeof(T);
    T at[lanes];
#define LUDISHTEIN_EACH(op)                                                                     \
    friend LUDISHTEIN_INLINE Wide operator op(const Wide& a, const Wide& b) {                   \
        Wide out;                                                                               \
        for (std::size_t i = 0; i < lanes; ++i) out.at[i] = static_cast<T>(a.at[i] op b.at[i]); \
        return out;                                                                             \
    }
    LUDISHTEIN_EACH(+)
    LUDISHTEIN_EACH(-)
    LUDISHTEIN_EACH(&)
    LUDISHTEIN_EACH(|)
    LUDISHTEIN_EACH(^)
#undef LUDISHTEIN_EACH
    friend LUDISHTEIN_INLINE Wide operator~(const Wide& a) {
        Wide out;
        for (std::size_t i = 0; i < lanes; ++i) out.at[i] = static_cast<T>(~a.at[i]);
        return out;
    }
    friend LUDISHTEIN_INLINE Wide operator>>(const Wide& a, int by) {
        Wide out;
        for (std::size_t i = 0; i < lanes; ++i) out.at[i] = static_cast<T>(a.at[i] >> by);
        return out;
    }
    friend LUDISHTEIN_INLINE Wide operator<<(const Wide& a, int by) {
        Wide out;
        for (std::size_t i = 0; i < lanes; ++i) out.at[i] = static_cast<T>(a.at[i] << by);
        return out;
    }
};
#endif

// All bits of each lane that is the same in both.
template <class T>
LUDISHTEIN_INLINE Wide<T> where_same(const Wide<T>& a, const Wide<T>& b) {
#if defined(__GNUC__)
    return reinterpret_cast<Wide<T>>(a == b);
#else
    Wide<T> out;
    for (std::size_t i = 0; i < Wide<T>::lanes; ++i) out.at[i] = static_cast<T>(a.at[i] == b.at[i] ? ~T{0} : T{0});
    return out;
#endif
}

template <class T>
LUDISHTEIN_INLINE Wide<T> every(T value) {
    T all[wide_bytes / sizeof(T)];
    for (auto& one : all) one = value;
    Wide<T> out;
    std::memcpy(&out, all, wide_bytes);
    return out;
}

template <class T>
LUDISHTEIN_INLINE Wide<T> load(const void* from) {
    Wide<T> out;
    std::memcpy(&out, from, wide_bytes);
    return out;
}

// All bits of each lane that is not 0.
template <class T>
LUDISHTEIN_INLINE Wide<T> filled(Wide<T> bits) {
#if defined(__GNUC__)
    return reinterpret_cast<Wide<T>>(bits != every<T>(0));
#else
    return every<T>(0) - ((bits | (every<T>(0) - bits)) >> (sizeof(T) * 8 - 1));
#endif
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
