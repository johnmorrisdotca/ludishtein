// The arguments of a call, from Python's to those of C++.
#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <vector>

#include <ludishtein_match.hpp>

#include "python.hpp"

namespace {

namespace lm = ludishtein_match;
namespace ld = ludishtein_match::detail;

// Puts the arguments of a call in the order of `names`. Those after `positional` can only be given by name, and those
// left out are null.
template <std::size_t N>
std::array<PyObject*, N> arguments(const char* function, const std::array<const char*, N>& names, std::size_t needed,
                                   std::size_t positional, PyObject* const* args, Py_ssize_t count,
                                   PyObject* keywords) {
    std::array<PyObject*, N> out{};
    const auto given = static_cast<std::size_t>(count);
    if (given > positional) {
        PyErr_Format(PyExc_TypeError, "%s() takes at most %zu positional argument%s (%zu given)", function, positional,
                     positional == 1 ? "" : "s", given);
        throw Raised{};
    }
    for (std::size_t i = 0; i < given; ++i) out[i] = args[i];
    const Py_ssize_t named = keywords == nullptr ? 0 : PyTuple_GET_SIZE(keywords);
    for (Py_ssize_t k = 0; k < named; ++k) {
        PyObject* const name = PyTuple_GET_ITEM(keywords, k);
        std::size_t i = 0;
        while (i < N && PyUnicode_CompareWithASCIIString(name, names[i]) != 0) ++i;
        if (i == N || out[i] != nullptr) {
            PyErr_Format(
                PyExc_TypeError,
                i == N ? "%s() got an unexpected keyword argument '%U'" : "%s() got two values for argument '%U'",
                function, name);
            throw Raised{};
        }
        out[i] = args[count + k];
    }
    for (std::size_t i = 0; i < needed; ++i) {
        if (out[i] != nullptr) continue;
        PyErr_Format(PyExc_TypeError, "%s() is missing the argument '%s'", function, names[i]);
        throw Raised{};
    }
    return out;
}

// The arguments of a constructor, which come as a tuple and a dict.
template <std::size_t N>
std::array<PyObject*, N> constructor_arguments(const char* function, const std::array<const char*, N>& names,
                                               std::size_t needed, std::size_t positional, PyObject* args,
                                               PyObject* keywords) {
    std::vector<PyObject*> all;
    all.reserve(N);
    for (Py_ssize_t i = 0; i < PyTuple_GET_SIZE(args); ++i) all.push_back(PyTuple_GET_ITEM(args, i));
    const Ref given(checked(PyTuple_New(keywords == nullptr ? 0 : PyDict_GET_SIZE(keywords))));
    if (keywords != nullptr) {
        PyObject *name, *value;
        for (Py_ssize_t at = 0, i = 0; PyDict_Next(keywords, &at, &name, &value); ++i) {
            PyTuple_SET_ITEM(given.get(), i, Py_NewRef(name));
            all.push_back(value);
        }
    }
    return arguments<N>(function, names, needed, positional, all.data(), PyTuple_GET_SIZE(args), given.get());
}

inline std::size_t to_count(PyObject* value, const char* name, std::size_t least) {
    if (value == nullptr || value == Py_None) return lm::any;
    const Py_ssize_t number =
        PyNumber_AsSsize_t(value, nullptr);  // One that is too large becomes the largest there is.
    if (number == -1 && PyErr_Occurred()) throw Raised{};
    if (number < 0 || static_cast<std::size_t>(number) < least) {
        PyErr_Format(PyExc_ValueError, "%s must be %zu or more", name, least);
        throw Raised{};
    }
    return static_cast<std::size_t>(number);
}

inline double to_double(PyObject* value, double otherwise, const char* name) {
    if (value == nullptr || value == Py_None) return otherwise;
    const double number = PyFloat_AsDouble(value);
    if (number == -1 && PyErr_Occurred()) {
        if (PyErr_ExceptionMatches(PyExc_OverflowError)) PyErr_Format(PyExc_ValueError, "%s is too large", name);
        throw Raised{};
    }
    if (std::isnan(number)) {
        PyErr_Format(PyExc_ValueError, "%s must be a number, and not nan", name);
        throw Raised{};
    }
    return number;
}

inline bool to_bool(PyObject* value) {
    if (value == nullptr) return false;
    const int truth = PyObject_IsTrue(value);
    if (truth < 0) throw Raised{};
    return truth != 0;
}

inline unsigned to_threads(PyObject* value) {
    if (value == nullptr) return 1;
    if (value == Py_None) return 0;
    return static_cast<unsigned>(std::min<std::size_t>(to_count(value, "threads", 0), 1024));
}

inline Ref to_normalize(PyObject* normalize) {
    if (normalize == nullptr || normalize == Py_None) return Ref();
    if (!PyCallable_Check(normalize)) raise(PyExc_TypeError, "normalize must be a function or None");
    return Ref(Py_NewRef(normalize));
}

}  // namespace
