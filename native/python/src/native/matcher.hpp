// Matcher, and the two functions that need none: `closest` and `near_duplicates`.
#pragma once

#include <memory>
#include <vector>

#include <ludishtein_match.hpp>

#include "words.hpp"

namespace {

namespace lm = ludishtein_match;
namespace ld = ludishtein_match::detail;

struct MatcherState : Words {
    bool swaps = false;
    InAnyWidth<ld::Lookup> lookup;

    ld::Found closest(PyObject* key, std::size_t limit) const {
        return with_letters(key, [&](auto text) {
            return with_held(lookup, [&](const auto& held) { return held.closest(text, limit); });
        });
    }
};

inline PyObject* matcher_new(PyTypeObject* type, PyObject* args, PyObject* keywords) {
    return guarded([&] {
        const auto [words, swaps, normalize, prepare_for] =
            constructor_arguments<4>("Matcher", {"words", "swaps", "normalize", "prepare_for"}, 1, 1, args, keywords);
        const std::size_t prepared = prepare_for == nullptr ? 0 : to_count(prepare_for, "prepare_for", 0);
        auto state = std::make_unique<MatcherState>();
        state->normalize = to_normalize(normalize);
        state->swaps = to_bool(swaps);
        state->texts = Texts(words, "words");
        const Texts changed = state->normalize ? Texts(state->texts.tuple(), "words", state->normalize.get()) : Texts();
        const Texts& keys = state->normalize ? changed : state->texts;
        in_width(keys.width(), [&](auto width) {
            const Unlocked unlocked;
            state->lookup =
                std::make_unique<ld::Lookup<decltype(width)>>(keys.size(), state->swaps, prepared, keys.get());
        });
        return hold(type, std::move(state));
    });
}

inline PyObject* matcher_closest(PyObject* object, PyObject* const* args, Py_ssize_t count, PyObject* keywords) {
    return guarded([&] {
        const auto [query, max_distance] =
            arguments<2>("closest", {"query", "max_distance"}, 1, 2, args, count, keywords);
        const auto& state = state_of<MatcherState>(object);
        const std::size_t limit = to_count(max_distance, "max_distance", 0);
        const Ref key = state.key(query);
        return to_match(state.texts.tuple(), state.closest(key.get(), limit));
    });
}

inline PyObject* matcher_search(PyObject* object, PyObject* const* args, Py_ssize_t count, PyObject* keywords) {
    return guarded([&] {
        const auto [query, wanted, max_distance] =
            arguments<3>("search", {"query", "count", "max_distance"}, 2, 3, args, count, keywords);
        const auto& state = state_of<MatcherState>(object);
        const std::size_t most = to_count(wanted, "count", 1), limit = to_count(max_distance, "max_distance", 0);
        const Ref key = state.key(query);
        const auto found = with_letters(key.get(), [&](auto text) {
            return with_held(state.lookup, [&](const auto& held) { return held.search(text, most, limit); });
        });
        return to_list(found, [&](const ld::Found& one) { return to_match(state.texts.tuple(), one); });
    });
}

inline PyObject* matcher_closest_many(PyObject* object, PyObject* const* args, Py_ssize_t count, PyObject* keywords) {
    return guarded([&] {
        const auto [queries, max_distance, threads] =
            arguments<3>("closest_many", {"queries", "max_distance", "threads"}, 1, 2, args, count, keywords);
        const auto& state = state_of<MatcherState>(object);
        const std::size_t limit = to_count(max_distance, "max_distance", 0);
        const unsigned cores = to_threads(threads);
        const Texts keys = queries_of(state, queries);
        std::vector<ld::Found> found(keys.size());
        {
            const Unlocked unlocked;
            ld::shared_out(keys.size(), 1 + keys.size() / 2000, cores, [&](std::size_t from, std::size_t to) {
                for (std::size_t i = from; i < to; ++i) found[i] = state.closest(keys[i], limit);
            });
        }
        return to_list(found, [&](const ld::Found& one) { return to_match(state.texts.tuple(), one); });
    });
}

inline PyObject* closest(PyObject*, PyObject* const* args, Py_ssize_t count, PyObject* keywords) {
    return guarded([&]() -> PyObject* {
        const auto [query, words, max_distance, swaps, normalize] = arguments<5>(
            "closest", {"query", "words", "max_distance", "swaps", "normalize"}, 2, 3, args, count, keywords);
        const std::size_t most = to_count(max_distance, "max_distance", 0);
        const bool swapping = to_bool(swaps);
        const Words asked{Texts(), to_normalize(normalize)};
        const Ref key = asked.key(query);
        const Texts list(words, "words");
        const Texts changed = asked.normalize ? Texts(list.tuple(), "words", asked.normalize.get()) : Texts();
        const Texts& keys = asked.normalize ? changed : list;
        const auto found = with_letters(key.get(), [&](auto text) {
            const Unlocked unlocked(takes_long(text.size(), keys.letters()));
            ld::Typed<typename decltype(text)::value_type> typed(text, swapping);
            ld::OneByOne closest(most);
            for (std::size_t i = 0; i < keys.size(); ++i) {
                const bool closer = with_letters(keys[i], [&](auto word) { return closest.take(typed, text, word); });
                if (closer && closest.best().distance == 0) break;
            }
            return closest.best();
        });
        return to_match(list.tuple(), found);
    });
}

inline PyObject* near_duplicates(PyObject*, PyObject* const* args, Py_ssize_t count, PyObject* keywords) {
    return guarded([&] {
        const auto [words, max_distance, swaps, normalize, threads] = arguments<5>(
            "near_duplicates", {"words", "max_distance", "swaps", "normalize", "threads"}, 2, 2, args, count, keywords);
        const std::size_t most = to_count(max_distance, "max_distance", 0);
        const bool swapping = to_bool(swaps);
        const unsigned cores = to_threads(threads);
        const Ref change = to_normalize(normalize);
        const Texts keys(words, "words", change.get());
        std::vector<lm::Pair> pairs;
        in_width(keys.width(), [&](auto width) {
            const Unlocked unlocked;
            pairs = ld::pairs_within<decltype(width)>(keys.size(), most, swapping, cores, keys.get());
        });
        // There can be many times more pairs than entries, so the number of each entry is made once.
        std::vector<Ref> numbers(pairs.empty() ? 0 : keys.size());
        const auto number = [&](std::size_t index) {
            if (!numbers[index]) numbers[index] = Ref(to_int(index));
            return Ref(Py_NewRef(numbers[index].get()));
        };
        const CollectorPaused paused;
        return to_list(pairs, [&](const lm::Pair& pair) {
            return flat(named<3>(names.pair, {number(pair.first), number(pair.second), Ref(to_int(pair.distance))}));
        });
    });
}

}  // namespace
