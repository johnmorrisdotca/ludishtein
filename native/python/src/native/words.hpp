// What a Matcher and a Ranker have in common: a list of words, and the object that holds it.
#pragma once

#include <memory>
#include <variant>

#include <ludishtein_match.hpp>

#include "arguments.hpp"
#include "results.hpp"
#include "texts.hpp"

namespace {

template <template <class> class Of>
using InAnyWidth = std::variant<std::monostate, std::unique_ptr<Of<Py_UCS1>>, std::unique_ptr<Of<Py_UCS2>>,
                                std::unique_ptr<Of<Py_UCS4>>>;

template <class Held, class Work>
auto with_held(const Held& held, Work&& work) {
    if (const auto* one = std::get_if<1>(&held)) return work(**one);
    if (const auto* two = std::get_if<2>(&held)) return work(**two);
    return work(*std::get<3>(held));
}

struct Words {
    Texts texts;  // As they were given.
    Ref normalize;

    // The query as it is compared.
    Ref key(PyObject* query) const {
        check_text(query, "the query");
        if (!normalize) return Ref(Py_NewRef(query));
        Ref changed(checked(in_python([&] { return PyObject_CallOneArg(normalize.get(), query); })));
        if (!is_text(changed.get())) raise(PyExc_TypeError, "normalize must return a string");
        return changed;
    }
};

// The queries as they are compared.
inline Texts queries_of(const Words& words, PyObject* queries) {
    return Texts(queries, "query", words.normalize.get());
}

template <class State>
struct Holder {
    PyObject_HEAD State* state;
};

template <class State>
const State& state_of(PyObject* object) {
    return *reinterpret_cast<Holder<State>*>(object)->state;
}

template <class State>
void free_holder(PyObject* object) {
    PyObject_GC_UnTrack(object);
    delete reinterpret_cast<Holder<State>*>(object)->state;
    Py_TYPE(object)->tp_free(object);
}

// What can lead back to the object itself: a function, and a word that is an instance of a class of the caller's own.
template <class State>
int visit_holder(PyObject* object, visitproc visit, void* arg) {
    const State* const state = reinterpret_cast<Holder<State>*>(object)->state;
    if (state == nullptr) return 0;
    Py_VISIT(state->normalize.get());
    Py_VISIT(state->texts.tuple());
    if constexpr (requires { state->own; }) {
        Py_VISIT(state->own.get());
        Py_VISIT(state->keys.tuple());
    }
    return 0;
}

template <class State>
Py_ssize_t holder_length(PyObject* object) {
    return static_cast<Py_ssize_t>(state_of<State>(object).texts.size());
}

template <class State>
PyObject* holder_words(PyObject* object, void*) {
    return Py_NewRef(state_of<State>(object).texts.tuple());
}

template <class State>
PyObject* hold(PyTypeObject* type, std::unique_ptr<State> state) {
    PyObject* const object = checked(type->tp_alloc(type, 0));
    reinterpret_cast<Holder<State>*>(object)->state = state.release();
    return object;
}

template <class State>
void set_up_holder(PyTypeObject& type, const char* name, const char* doc, newfunc make, PyMethodDef* methods) {
    static PySequenceMethods sequence{};
    static PyGetSetDef fields[] = {{"words", holder_words<State>, nullptr, "The list, as a tuple.", nullptr},
                                   {nullptr, nullptr, nullptr, nullptr, nullptr}};
    sequence.sq_length = holder_length<State>;
    type.tp_name = name;
    type.tp_doc = doc;
    type.tp_basicsize = sizeof(Holder<State>);
    type.tp_flags = Py_TPFLAGS_DEFAULT | Py_TPFLAGS_HAVE_GC;
    type.tp_new = make;
    type.tp_dealloc = free_holder<State>;
    type.tp_traverse = visit_holder<State>;
    type.tp_free = PyObject_GC_Del;
    type.tp_methods = methods;
    type.tp_getset = fields;
    type.tp_as_sequence = &sequence;
}

}  // namespace
