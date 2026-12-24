// The module: the methods of each type and function, with their docstrings.
#include "native/docs.hpp"
#include "native/edits.hpp"
#include "native/matcher.hpp"
#include "native/measures.hpp"
#include "native/ranker.hpp"
#include "native/tables.hpp"

namespace {

PyMethodDef method(const char* name, Function function, const char* doc) {
    return {name, reinterpret_cast<PyCFunction>(reinterpret_cast<void (*)()>(function)), METH_FASTCALL | METH_KEYWORDS,
            doc};
}

template <std::size_t... I>
std::vector<PyMethodDef> module_methods(std::index_sequence<I...>) {
    return {
        method(name_of<static_cast<Kind>(I)>, measures[I], docs::measures[I])...,
        method("partial_match", partial_match, docs::partial_match),
        method("edit_operations", edit_operations, docs::edit_operations),
        method("edit_blocks", edit_blocks, docs::edit_blocks),
        method("score_pairs", score_many<false>, docs::score_pairs),
        method("score_table", score_many<true>, docs::score_table),
        method("closest", closest, docs::closest),
        method("near_duplicates", near_duplicates, docs::near_duplicates),
        {nullptr, nullptr, 0, nullptr},
    };
}

PyMethodDef matcher_methods[] = {
    method("closest", matcher_closest, docs::matcher_closest),
    method("search", matcher_search, docs::matcher_search),
    method("closest_many", matcher_closest_many, docs::matcher_closest_many),
    {nullptr, nullptr, 0, nullptr},
};
PyMethodDef ranker_methods[] = {
    method("best", ranker_best, docs::ranker_best),
    method("search", ranker_search, docs::ranker_search),
    method("best_many", ranker_best_many, docs::ranker_best_many),
    {nullptr, nullptr, 0, nullptr},
};
PyTypeObject matcher_type = {PyVarObject_HEAD_INIT(nullptr, 0)};
PyTypeObject ranker_type = {PyVarObject_HEAD_INIT(nullptr, 0)};

void set_up_names() {
    const Ref types(checked(PyImport_ImportModule("ludishtein_match._types")));
    const auto type = [&](const char* name) {
        return reinterpret_cast<PyTypeObject*>(checked(PyObject_GetAttrString(types.get(), name)));
    };
    const auto word = [](const char* text) { return checked(PyUnicode_InternFromString(text)); };
    names = {type("Match"),
             type("Pair"),
             type("Ranked"),
             type("PartialMatch"),
             type("EditOperation"),
             type("EditBlock"),
             {word("equal"), word("replace"), word("insert"), word("delete")},
             {word("first"), word("second")}};
}

int fill_module(PyObject* module) {
    return guarded([&] {
        set_up_names();
        PyTypeObject* const types[] = {&matcher_type, &ranker_type, &edits_type<lm::EditOperation>,
                                       &edits_type<lm::EditBlock>};
        // A module that is taken out of sys.modules and imported again finds its types in use.
        if (!PyType_HasFeature(&values_type, Py_TPFLAGS_READY)) {
            set_up_holder<MatcherState>(matcher_type, "ludishtein_match.Matcher", docs::matcher, matcher_new,
                                        matcher_methods);
            set_up_holder<RankerState>(ranker_type, "ludishtein_match.Ranker", docs::ranker, ranker_new,
                                       ranker_methods);
            set_up_edits<lm::EditOperation>("ludishtein_match.EditOperations", docs::edits);
            set_up_edits<lm::EditBlock>("ludishtein_match.EditBlocks", docs::edits);
            set_up_values();
            for (PyTypeObject* const type : types) {
                if (PyType_Ready(type) < 0) throw Raised{};
            }
            if (PyType_Ready(&values_type) < 0) throw Raised{};
        }
        for (PyTypeObject* const type : types) {
            if (PyModule_AddType(module, type) < 0) throw Raised{};
        }
        static std::vector<PyMethodDef> methods = module_methods(std::make_index_sequence<kinds>{});
        if (PyModule_AddFunctions(module, methods.data()) < 0) throw Raised{};
        // They are pickled by the name of their module, and this one is not on every computer.
        const Ref package(checked(PyUnicode_FromString("ludishtein_match")));
        for (const PyMethodDef& one : methods) {
            if (one.ml_name == nullptr) break;
            const Ref function(checked(PyObject_GetAttrString(module, one.ml_name)));
            if (PyObject_SetAttrString(function.get(), "__module__", package.get()) < 0) throw Raised{};
        }
        return 0;
    });
}

PyModuleDef_Slot module_slots[] = {
    {Py_mod_exec, reinterpret_cast<void*>(fill_module)},
#if PY_VERSION_HEX >= 0x030c0000
    {Py_mod_multiple_interpreters, Py_MOD_MULTIPLE_INTERPRETERS_NOT_SUPPORTED},
#endif
#if PY_VERSION_HEX >= 0x030d0000
    {Py_mod_gil, Py_MOD_GIL_NOT_USED},
#endif
    {0, nullptr},
};
PyModuleDef module_definition = {PyModuleDef_HEAD_INIT,
                                 "ludishtein_match._native",
                                 "The compiled part of ludishtein_match.",
                                 0,
                                 nullptr,
                                 module_slots,
                                 nullptr,
                                 nullptr,
                                 nullptr};

}  // namespace

// The name is another one when this file is built a second time, for AVX2.
#ifndef LUDISHTEIN_INIT
#define LUDISHTEIN_INIT PyInit__native
#endif
PyMODINIT_FUNC LUDISHTEIN_INIT() { return PyModuleDef_Init(&module_definition); }
