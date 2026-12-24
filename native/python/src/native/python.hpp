// References, errors and the lock of the interpreter, as C++ has them.
//
// These headers are parts of one source file, native.cpp. Their namespace has no name so that the compiler knows it, and
// builds a function that is called once into its caller. That is up to a tenth of the time of a short call.
#pragma once

#define PY_SSIZE_T_CLEAN
#include <Python.h>

#include <chrono>
#include <exception>
#include <new>
#include <stdexcept>
#include <thread>
#include <type_traits>
#include <utility>

#if defined(__GLIBCXX__)
#include <cxxabi.h>
#endif

namespace {

// Something that is let go of at the end of its scope.
class Ref {
public:
    explicit Ref(PyObject* object = nullptr) : object_(object) {}
    Ref(Ref&& other) noexcept : object_(other.release()) {}
    Ref& operator=(Ref&& other) noexcept {
        std::swap(object_, other.object_);
        return *this;
    }
    ~Ref() { Py_XDECREF(object_); }
    PyObject* get() const { return object_; }
    PyObject* release() { return std::exchange(object_, nullptr); }
    explicit operator bool() const { return object_ != nullptr; }

private:
    PyObject* object_;
};

// Thrown when Python already has an error set.
struct Raised {};

[[noreturn]] inline void raise(PyObject* type, const char* message) {
    PyErr_SetString(type, message);
    throw Raised{};
}

// Runs `work`, and turns what it throws into a Python error.
template <class Work>
auto guarded(Work&& work) noexcept -> decltype(work()) {
    try {
        return work();
    } catch (const Raised&) {  // NOLINT(bugprone-empty-catch): Python has the error already.
    } catch (const std::bad_alloc&) {
        PyErr_NoMemory();
    } catch (const std::logic_error& error) {
        PyErr_SetString(PyExc_ValueError, error.what());
    } catch (const std::exception& error) {
        PyErr_SetString(PyExc_RuntimeError, error.what());
    }
    if constexpr (std::is_pointer_v<decltype(work())>) return nullptr;
    else return -1;
}

// Calls what can wait for the lock of the interpreter. When Python is ending, versions up to 3.13 end a daemon thread
// that does so, and glibc does that with an exception. On its way through C++ it would crash the program, so the thread
// waits for the end here, as it does in later versions.
template <class Work>
auto in_python(Work&& work) {
#if defined(__GLIBCXX__)
    try {
        return work();
    } catch (const abi::__forced_unwind&) {
        for (;;) std::this_thread::sleep_for(std::chrono::hours(1));
    }
#else
    return work();
#endif
}

// Lets other Python threads run in its scope, when that is worth it. Taking the lock back can take milliseconds.
class Unlocked {
public:
    explicit Unlocked(bool worth_it = true) : state_(worth_it ? PyEval_SaveThread() : nullptr) {}
    ~Unlocked() {
        if (state_ != nullptr) in_python([this] { PyEval_RestoreThread(state_); });
    }
    Unlocked(const Unlocked&) = delete;
    Unlocked& operator=(const Unlocked&) = delete;

private:
    PyThreadState* state_;
};

inline PyObject* checked(PyObject* object) {
    if (object == nullptr) throw Raised{};
    return object;
}

}  // namespace
