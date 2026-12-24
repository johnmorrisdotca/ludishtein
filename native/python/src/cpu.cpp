// Whether this processor and this system can run the build for AVX2.
#define PY_SSIZE_T_CLEAN
#include <Python.h>

#if defined(_MSC_VER) && defined(_M_X64)
#include <immintrin.h>
#include <intrin.h>
#endif

namespace {

bool has_avx2() {
#if defined(__x86_64__)
    __builtin_cpu_init();
    return __builtin_cpu_supports("popcnt") && __builtin_cpu_supports("avx2") && __builtin_cpu_supports("bmi") &&
           __builtin_cpu_supports("bmi2");
#elif defined(_MSC_VER) && defined(_M_X64)
    // All that the compiler may use with /arch:AVX2, and that the system keeps the wide registers.
    int most[4], base[4], more[4], extended[4];
    __cpuid(most, 0);
    __cpuid(extended, static_cast<int>(0x80000000));
    if (most[0] < 7 || static_cast<unsigned>(extended[0]) < 0x80000001) return false;
    __cpuid(base, 1);
    __cpuidex(more, 7, 0);
    __cpuid(extended, static_cast<int>(0x80000001));
    const auto all = [](int value, unsigned bits) { return (static_cast<unsigned>(value) & bits) == bits; };
    const unsigned fma = 1u << 12, movbe = 1u << 22, popcnt = 1u << 23, saves = 1u << 27, avx = 1u << 28;
    const unsigned bmi1 = 1u << 3, avx2 = 1u << 5, bmi2 = 1u << 8, lzcnt = 1u << 5;
    return all(base[2], fma | movbe | popcnt | saves | avx) && all(more[1], bmi1 | avx2 | bmi2) &&
           all(extended[2], lzcnt) && (_xgetbv(0) & 6) == 6;
#else
    return false;
#endif
}

PyObject* ask(PyObject*, PyObject*) { return PyBool_FromLong(has_avx2()); }

PyMethodDef methods[] = {{"has_avx2", ask, METH_NOARGS, "Whether this processor can run the build for AVX2."},
                         {nullptr, nullptr, 0, nullptr}};
PyModuleDef_Slot slots[] = {
#if PY_VERSION_HEX >= 0x030c0000
    {Py_mod_multiple_interpreters, Py_MOD_PER_INTERPRETER_GIL_SUPPORTED},
#endif
#if PY_VERSION_HEX >= 0x030d0000
    {Py_mod_gil, Py_MOD_GIL_NOT_USED},
#endif
    {0, nullptr},
};
PyModuleDef definition = {PyModuleDef_HEAD_INIT,
                          "ludishtein_match._cpu",
                          "What this processor can do.",
                          0,
                          methods,
                          slots,
                          nullptr,
                          nullptr,
                          nullptr};

}  // namespace

PyMODINIT_FUNC PyInit__cpu() { return PyModuleDef_Init(&definition); }
