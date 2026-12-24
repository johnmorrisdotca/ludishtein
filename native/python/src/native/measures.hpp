// The measures of two strings, and `partial_match`.
#pragma once

#include <algorithm>
#include <array>

#include <ludishtein_match.hpp>

#include "arguments.hpp"
#include "results.hpp"
#include "texts.hpp"

namespace {

namespace lm = ludishtein_match;
namespace ld = ludishtein_match::detail;

using ludishtein_match::Kind;

template <Kind K>
inline constexpr const char* name_of = nullptr;
#define LUDISHTEIN_NAME(name) \
    template <>               \
    inline constexpr const char* name_of<Kind::name> = #name;
LUDISHTEIN_NAME(distance)
LUDISHTEIN_NAME(osa_distance)
LUDISHTEIN_NAME(damerau_distance)
LUDISHTEIN_NAME(indel_distance)
LUDISHTEIN_NAME(lcs_length)
LUDISHTEIN_NAME(hamming_distance)
LUDISHTEIN_NAME(similarity)
LUDISHTEIN_NAME(jaro)
LUDISHTEIN_NAME(jaro_winkler)
LUDISHTEIN_NAME(ratio)
LUDISHTEIN_NAME(quick_ratio)
LUDISHTEIN_NAME(partial_ratio)
LUDISHTEIN_NAME(token_sort_ratio)
LUDISHTEIN_NAME(token_set_ratio)
LUDISHTEIN_NAME(token_ratio)
LUDISHTEIN_NAME(partial_token_sort_ratio)
LUDISHTEIN_NAME(partial_token_set_ratio)
LUDISHTEIN_NAME(partial_token_ratio)
LUDISHTEIN_NAME(weighted_ratio)
#undef LUDISHTEIN_NAME
constexpr std::size_t kinds = static_cast<std::size_t>(Kind::weighted_ratio) + 1;

template <Kind K>
inline constexpr bool has_option = K == Kind::distance || K == Kind::osa_distance || K == Kind::jaro_winkler;

template <Kind K>
PyObject* measure(PyObject*, PyObject* const* args, Py_ssize_t count, PyObject* keywords) {
    return guarded([&]() -> PyObject* {
        PyObject *first, *second, *option = nullptr;
        if (count == 2 && keywords == nullptr) {
            first = args[0], second = args[1];
        } else if constexpr (has_option<K>) {
            const auto given = arguments<3>(
                name_of<K>, {"first", "second", K == Kind::jaro_winkler ? "prefix_weight" : "max_distance"}, 2, 3, args,
                count, keywords);
            first = given[0], second = given[1], option = given[2];
        } else {
            const auto given = arguments<2>(name_of<K>, {"first", "second"}, 2, 2, args, count, keywords);
            first = given[0], second = given[1];
        }
        check_text(first, "first"), check_text(second, "second");
        if constexpr (K == Kind::distance || K == Kind::osa_distance) {
            const std::size_t limit = std::min(to_count(option, "max_distance", 0), lm::any - 1);
            return to_int(with_two(first, second, [&](auto a, auto b) {
                const Unlocked unlocked(takes_long(a.size(), b.size()));
                return ld::between<K == Kind::osa_distance>(a, b, limit);
            }));
        } else if constexpr (K == Kind::jaro_winkler) {
            const double weight = to_double(option, ld::usual_prefix_weight, "prefix_weight");
            return to_float(with_two(first, second, [&](auto a, auto b) {
                const Unlocked unlocked(takes_long(a.size(), b.size()));
                return lm::jaro_winkler(a, b, weight);
            }));
        } else {
            constexpr bool once = K == Kind::hamming_distance || K == Kind::quick_ratio;  // Through each string.
            const auto value = with_two(first, second, [](auto a, auto b) {
                const Unlocked unlocked(!once && takes_long(a.size(), b.size()));
                return ld::score_two<K>(a, b, false, false);
            });
            if constexpr (ld::counts(K)) return to_int(value);
            else return to_float(value);
        }
    });
}

inline PyObject* partial_match(PyObject*, PyObject* const* args, Py_ssize_t count, PyObject* keywords) {
    return guarded([&] {
        const auto [first, second] = arguments<2>("partial_match", {"first", "second"}, 2, 2, args, count, keywords);
        check_text(first, "first"), check_text(second, "second");
        const auto found = with_two(first, second, [](auto a, auto b) {
            const Unlocked unlocked(takes_long(a.size(), b.size()));
            return lm::partial_match(a, b);
        });
        return named<4>(names.part, {Ref(to_float(found.score)),
                                     Ref(Py_NewRef(names.which[static_cast<std::size_t>(found.within)])),
                                     Ref(to_int(found.start)), Ref(to_int(found.end))});
    });
}

using Function = PyObject* (*)(PyObject*, PyObject* const*, Py_ssize_t, PyObject*);
inline constexpr std::array<Function, kinds> measures = []<std::size_t... I>(std::index_sequence<I...>) {
    return std::array<Function, kinds>{measure<static_cast<Kind>(I)>...};
}(std::make_index_sequence<kinds>{});

// Which measure a function of this module is, or -1 for any other.
inline int kind_of(PyObject* score) {
    if (!PyCFunction_Check(score)) return -1;
    const auto function = reinterpret_cast<Function>(reinterpret_cast<void (*)()>(PyCFunction_GET_FUNCTION(score)));
    const auto at = std::find(measures.begin(), measures.end(), function);
    return at == measures.end() ? -1 : static_cast<int>(at - measures.begin());
}

}  // namespace
