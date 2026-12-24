// `edit_operations` and `edit_blocks`, and the sequence that they return.
#pragma once

#include <memory>
#include <vector>

#include <ludishtein_match.hpp>

#include "arguments.hpp"
#include "results.hpp"
#include "texts.hpp"

namespace {

namespace lm = ludishtein_match;
namespace ld = ludishtein_match::detail;

// What `edit_operations` and `edit_blocks` return: a sequence that makes each named tuple when it is read. Many are
// never read, and making them all takes longer than finding them.
template <class Edit>
struct EditsObject {
    PyObject_HEAD std::vector<Edit> edits;
};
template <class Edit>
inline PyTypeObject edits_type = {PyVarObject_HEAD_INIT(nullptr, 0)};
template <class Edit>
const std::vector<Edit>& edits_in(PyObject* object) {
    return reinterpret_cast<EditsObject<Edit>*>(object)->edits;
}

inline PyObject* to_tuple(const lm::EditOperation& edit) {
    return flat(named<3>(names.operation, {Ref(Py_NewRef(names.changes[static_cast<std::size_t>(edit.kind)])),
                                           Ref(to_int(edit.source_index)), Ref(to_int(edit.target_index))}));
}
inline PyObject* to_tuple(const lm::EditBlock& block) {
    return flat(named<5>(names.block, {Ref(Py_NewRef(names.changes[static_cast<std::size_t>(block.kind)])),
                                       Ref(to_int(block.source_start)), Ref(to_int(block.source_end)),
                                       Ref(to_int(block.target_start)), Ref(to_int(block.target_end))}));
}

template <class Edit>
PyObject* edits_part(PyObject* object, Py_ssize_t start, Py_ssize_t step, Py_ssize_t count) {
    const auto& edits = edits_in<Edit>(object);
    const CollectorPaused paused;
    Ref out(checked(PyList_New(count)));
    for (Py_ssize_t i = 0; i < count; ++i)
        PyList_SET_ITEM(out.get(), i, to_tuple(edits[static_cast<std::size_t>(start + i * step)]));
    return out.release();
}
template <class Edit>
PyObject* edits_all(PyObject* object) {
    return edits_part<Edit>(object, 0, 1, static_cast<Py_ssize_t>(edits_in<Edit>(object).size()));
}
template <class Edit>
void edits_free(PyObject* object) {
    std::destroy_at(&reinterpret_cast<EditsObject<Edit>*>(object)->edits);
    PyObject_Free(object);
}
template <class Edit>
Py_ssize_t edits_length(PyObject* object) {
    return static_cast<Py_ssize_t>(edits_in<Edit>(object).size());
}
template <class Edit>
PyObject* edits_item(PyObject* object, Py_ssize_t index) {
    return guarded([&] {
        if (index < 0 || index >= edits_length<Edit>(object)) raise(PyExc_IndexError, "index out of range");
        return to_tuple(edits_in<Edit>(object)[static_cast<std::size_t>(index)]);
    });
}
template <class Edit>
PyObject* edits_subscript(PyObject* object, PyObject* key) {
    return guarded([&]() -> PyObject* {
        const Py_ssize_t length = edits_length<Edit>(object);
        if (!PySlice_Check(key)) {
            const Py_ssize_t index = PyNumber_AsSsize_t(key, PyExc_IndexError);
            if (index == -1 && PyErr_Occurred()) throw Raised{};
            return edits_item<Edit>(object, index < 0 ? index + length : index);
        }
        Py_ssize_t start, stop, step;
        if (PySlice_Unpack(key, &start, &stop, &step) < 0) throw Raised{};
        const Py_ssize_t count = PySlice_AdjustIndices(length, &start, &stop, step);
        return edits_part<Edit>(object, start, step, count);
    });
}
// Equal to a list or to another of these with the same edits.
template <class Edit>
PyObject* edits_compare(PyObject* object, PyObject* other, int operation) {
    return guarded([&]() -> PyObject* {
        if (operation == Py_EQ || operation == Py_NE) {
            if (Py_IS_TYPE(other, &edits_type<Edit>))
                return PyBool_FromLong((edits_in<Edit>(object) == edits_in<Edit>(other)) == (operation == Py_EQ));
            if (PyList_Check(other)) return PyObject_RichCompare(Ref(edits_all<Edit>(object)).get(), other, operation);
        }
        return Py_NewRef(Py_NotImplemented);
    });
}
template <class Edit>
PyObject* edits_repr(PyObject* object) {
    return guarded([&] { return PyObject_Repr(Ref(edits_all<Edit>(object)).get()); });
}
// Copied and pickled as a list.
template <class Edit>
PyObject* edits_reduce(PyObject* object, PyObject*) {
    return guarded([&] { return Py_BuildValue("O(N)", &PyList_Type, edits_all<Edit>(object)); });
}
template <class Edit>
PyObject* edits_index(PyObject* object, PyObject* const* args, Py_ssize_t count) {
    return guarded([&] {
        const Ref all(edits_all<Edit>(object)), index(checked(PyObject_GetAttrString(all.get(), "index")));
        return PyObject_Vectorcall(index.get(), args, static_cast<std::size_t>(count), nullptr);
    });
}
template <class Edit>
PyObject* edits_count(PyObject* object, PyObject* edit) {
    return guarded([&] {
        const Ref all(edits_all<Edit>(object)), count(checked(PyObject_GetAttrString(all.get(), "count")));
        return PyObject_CallOneArg(count.get(), edit);
    });
}

template <class Edit>
void set_up_edits(const char* name, const char* doc) {
    static PySequenceMethods sequence{};
    static PyMappingMethods mapping{};
    static PyMethodDef methods[] = {
        {"index", reinterpret_cast<PyCFunction>(reinterpret_cast<void (*)()>(edits_index<Edit>)), METH_FASTCALL,
         nullptr},
        {"count", edits_count<Edit>, METH_O, nullptr},
        {"__reduce__", edits_reduce<Edit>, METH_NOARGS, nullptr},
        {nullptr, nullptr, 0, nullptr},
    };
    sequence.sq_length = edits_length<Edit>, sequence.sq_item = edits_item<Edit>;
    mapping.mp_length = edits_length<Edit>, mapping.mp_subscript = edits_subscript<Edit>;
    PyTypeObject& type = edits_type<Edit>;
    type.tp_name = name;
    type.tp_doc = doc;
    type.tp_basicsize = sizeof(EditsObject<Edit>);
    type.tp_flags = Py_TPFLAGS_DEFAULT | Py_TPFLAGS_DISALLOW_INSTANTIATION | Py_TPFLAGS_SEQUENCE;
    type.tp_dealloc = edits_free<Edit>;
    type.tp_as_sequence = &sequence;
    type.tp_as_mapping = &mapping;
    type.tp_richcompare = edits_compare<Edit>;
    type.tp_hash = PyObject_HashNotImplemented;
    type.tp_repr = edits_repr<Edit>;
    type.tp_methods = methods;
}

template <class Work>
PyObject* edits_of(const char* name, PyObject* const* args, Py_ssize_t count, PyObject* keywords, Work&& work) {
    return guarded([&] {
        const auto [source, target] = arguments<2>(name, {"source", "target"}, 2, 2, args, count, keywords);
        check_text(source, "source"), check_text(target, "target");
        auto edits = with_two(source, target, [&](auto a, auto b) {
            const Unlocked unlocked(takes_long(a.size(), b.size()));
            return work(a, b);
        });
        using Edit = typename decltype(edits)::value_type;
        auto* const out = reinterpret_cast<EditsObject<Edit>*>(
            checked(reinterpret_cast<PyObject*>(PyObject_New(EditsObject<Edit>, &edits_type<Edit>))));
        new (&out->edits) std::vector<Edit>(std::move(edits));
        return reinterpret_cast<PyObject*>(out);
    });
}
inline PyObject* edit_operations(PyObject*, PyObject* const* args, Py_ssize_t count, PyObject* keywords) {
    return edits_of("edit_operations", args, count, keywords, [](auto a, auto b) { return lm::edit_operations(a, b); });
}
inline PyObject* edit_blocks(PyObject*, PyObject* const* args, Py_ssize_t count, PyObject* keywords) {
    return edits_of("edit_blocks", args, count, keywords, [](auto a, auto b) { return lm::edit_blocks(a, b); });
}

}  // namespace
