// What the functions return: named tuples, and lists of them.
#pragma once

#include <array>

#include <ludishtein_match.hpp>

#include "python.hpp"

namespace {

namespace lm = ludishtein_match;
namespace ld = ludishtein_match::detail;

// The named tuples of _types.py, and the words for the kinds of change.
struct Names {
    PyTypeObject *match, *pair, *ranked, *part, *operation, *block;
    std::array<PyObject*, 4> changes;
    std::array<PyObject*, 2> which;
};
inline Names names;

inline PyObject* to_float(double value) { return checked(PyFloat_FromDouble(value)); }
inline PyObject* to_int(std::size_t value) { return checked(PyLong_FromSize_t(value)); }

// The collector would go through a long list again and again while it is made.
class CollectorPaused {
public:
    CollectorPaused() : was_on_(PyGC_Disable() != 0) {}
    ~CollectorPaused() {
        if (was_on_) PyGC_Enable();
    }
    CollectorPaused(const CollectorPaused&) = delete;
    CollectorPaused& operator=(const CollectorPaused&) = delete;

private:
    const bool was_on_;
};

template <std::size_t N>
PyObject* named(PyTypeObject* type, std::array<Ref, N> values) {
    PyObject* const out = checked(type->tp_alloc(type, static_cast<Py_ssize_t>(N)));
#if PY_VERSION_HEX >= 0x030e0000
    reinterpret_cast<PyTupleObject*>(out)->ob_hash = -1;  // Not computed yet.
#endif
    for (std::size_t i = 0; i < N; ++i) PyTuple_SET_ITEM(out, static_cast<Py_ssize_t>(i), values[i].release());
    return out;
}

// Numbers and names cannot be part of a ring, so the collector need not look at a result that has nothing else.
inline PyObject* flat(PyObject* result) {
    PyObject_GC_UnTrack(result);
    return result;
}

template <class Items, class Make>
PyObject* to_list(const Items& items, Make&& make) {
    Ref out(checked(PyList_New(static_cast<Py_ssize_t>(items.size()))));
    for (std::size_t i = 0; i < items.size(); ++i)
        PyList_SET_ITEM(out.get(), static_cast<Py_ssize_t>(i), make(items[i]));
    return out.release();
}

inline PyObject* to_match(PyObject* words, const ld::Found& found) {
    if (found.index == lm::any) return Py_NewRef(Py_None);
    PyObject* const word = PyTuple_GET_ITEM(words, static_cast<Py_ssize_t>(found.index));
    return named<3>(names.match, {Ref(Py_NewRef(word)), Ref(to_int(found.index)), Ref(to_int(found.distance))});
}

inline PyObject* to_ranked(PyObject* words, const ld::Scored& found) {
    PyObject* const word = PyTuple_GET_ITEM(words, static_cast<Py_ssize_t>(found.index));
    return named<3>(names.ranked, {Ref(Py_NewRef(word)), Ref(to_int(found.index)), Ref(to_float(found.score))});
}

}  // namespace
