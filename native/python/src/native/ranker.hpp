// Ranker.
#pragma once

#include <memory>
#include <vector>

#include <ludishtein_match.hpp>

#include "measures.hpp"
#include "words.hpp"

namespace {

namespace lm = ludishtein_match;
namespace ld = ludishtein_match::detail;

struct RankerState : Words {
    Ref own;  // A scorer of the caller's own, and then the words as they are compared.
    Texts keys;
    InAnyWidth<ld::Choices> choices;

    std::vector<ld::Scored> search(PyObject* key, std::size_t count, double minimum) const {
        if (own) {
            const Texts& list = normalize ? keys : texts;
            ld::Best best(count >= list.size() ? lm::any : count, minimum);
            for (std::size_t i = 0; i < list.size(); ++i) {
                PyObject* const both[] = {key, list[i]};
                const Ref value(checked(in_python([&] { return PyObject_Vectorcall(own.get(), both, 2, nullptr); })));
                if (!PyNumber_Check(value.get())) {
                    PyErr_Format(PyExc_TypeError, "the score must be a number, not %.100s",
                                 Py_TYPE(value.get())->tp_name);
                    throw Raised{};
                }
                best.take(i, to_double(value.get(), 0, "the score"));
            }
            return best.done();
        }
        return with_letters(key, [&](auto text) {
            return with_held(choices, [&](const auto& held) {
                using T = typename std::remove_cvref_t<decltype(text)>::value_type;
                using C = typename std::remove_cvref_t<decltype(held)>::Letter;
                if constexpr (sizeof(T) >= sizeof(C)) {
                    return held.search(text, count, minimum);
                } else {
                    const ld::Room<C, 90> wide(text.size());
                    std::copy(text.begin(), text.end(), wide.data());
                    return held.search(Letters<C>(wide.data(), text.size()), count, minimum);
                }
            });
        });
    }
};

inline PyObject* ranker_new(PyTypeObject* type, PyObject* args, PyObject* keywords) {
    return guarded([&] {
        const auto [words, score, normalize] =
            constructor_arguments<3>("Ranker", {"words", "score", "normalize"}, 1, 2, args, keywords);
        const int kind = score == nullptr || score == Py_None ? static_cast<int>(Kind::weighted_ratio) : kind_of(score);
        if (kind < 0 && !PyCallable_Check(score)) raise(PyExc_TypeError, "score must be a function or None");
        const bool counts = kind >= 0 && ld::counts(static_cast<Kind>(kind));
        if (counts && kind != static_cast<int>(Kind::lcs_length)) {
            PyErr_Format(PyExc_ValueError,
                         "%S is lower for more similar strings: use similarity or ratio for a score, or Matcher for "
                         "the closest word by distance",
                         Ref(checked(PyObject_GetAttrString(score, "__name__"))).get());
            throw Raised{};
        }
        auto state = std::make_unique<RankerState>();
        state->normalize = to_normalize(normalize);
        state->texts = Texts(words, "words");
        if (state->normalize) state->keys = Texts(state->texts.tuple(), "words", state->normalize.get());
        if (kind < 0 || counts) {
            state->own = Ref(Py_NewRef(score));
            return hold(type, std::move(state));
        }
        {
            const Texts& keys = state->normalize ? state->keys : state->texts;
            in_width(keys.width(), [&](auto width) {
                const Unlocked unlocked;
                state->choices = std::make_unique<ld::Choices<decltype(width)>>(keys.size(), static_cast<Kind>(kind),
                                                                                false, keys.get());
            });
        }
        state->keys = Texts();
        return hold(type, std::move(state));
    });
}

inline PyObject* ranker_best(PyObject* object, PyObject* const* args, Py_ssize_t count, PyObject* keywords) {
    return guarded([&] {
        const auto [query, minimum] = arguments<2>("best", {"query", "minimum"}, 1, 2, args, count, keywords);
        const auto& state = state_of<RankerState>(object);
        const double least = to_double(minimum, lm::any_score, "minimum");
        const Ref key = state.key(query);
        const auto found = state.search(key.get(), 1, least);
        return found.empty() ? Py_NewRef(Py_None) : to_ranked(state.texts.tuple(), found[0]);
    });
}

inline PyObject* ranker_search(PyObject* object, PyObject* const* args, Py_ssize_t count, PyObject* keywords) {
    return guarded([&] {
        const auto [query, wanted, minimum] =
            arguments<3>("search", {"query", "count", "minimum"}, 2, 3, args, count, keywords);
        const auto& state = state_of<RankerState>(object);
        const std::size_t most = to_count(wanted, "count", 1);
        const double least = to_double(minimum, lm::any_score, "minimum");
        const Ref key = state.key(query);
        return to_list(state.search(key.get(), most, least),
                       [&](const ld::Scored& one) { return to_ranked(state.texts.tuple(), one); });
    });
}

inline PyObject* ranker_best_many(PyObject* object, PyObject* const* args, Py_ssize_t count, PyObject* keywords) {
    return guarded([&] {
        const auto [queries, minimum, threads] =
            arguments<3>("best_many", {"queries", "minimum", "threads"}, 1, 2, args, count, keywords);
        const auto& state = state_of<RankerState>(object);
        const double least = to_double(minimum, lm::any_score, "minimum");
        const unsigned cores = to_threads(threads);
        const Texts keys = queries_of(state, queries);
        std::vector<ld::Scored> found(keys.size(), {0, lm::any});
        const auto run = [&](std::size_t from, std::size_t to) {
            for (std::size_t i = from; i < to; ++i) {
                const auto best = state.search(keys[i], 1, least);
                if (!best.empty()) found[i] = best[0];
            }
        };
        if (state.own) {
            run(0, keys.size());
        } else {
            const Unlocked unlocked;
            ld::shared_out(keys.size(), 1, cores, run);
        }
        return to_list(found, [&](const ld::Scored& one) {
            return one.index == lm::any ? Py_NewRef(Py_None) : to_ranked(state.texts.tuple(), one);
        });
    });
}

}  // namespace
