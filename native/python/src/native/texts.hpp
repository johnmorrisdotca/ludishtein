// The characters of a str, which are read where they are: 1, 2 or 4 bytes for each code point.
#pragma once

#include <algorithm>
#include <vector>

#include <ludishtein_match.hpp>

#include "python.hpp"

namespace {

namespace lm = ludishtein_match;
namespace ld = ludishtein_match::detail;

using ludishtein_match::detail::Letters;

// Whether this is a str. Up to Python 3.11, one that an extension made in the old way has no characters until it is
// asked for them.
inline bool is_text(PyObject* object) {
    if (!PyUnicode_Check(object)) return false;
#if PY_VERSION_HEX < 0x030c0000
    if (PyUnicode_READY(object) < 0) throw Raised{};
#endif
    return true;
}

// The same without asking Python for anything, so that any thread can do it. False when it would have to be asked.
inline bool is_ready_text(PyObject* object) {
#if PY_VERSION_HEX < 0x030c0000
    return PyUnicode_Check(object) && PyUnicode_IS_READY(object);
#else
    return PyUnicode_Check(object);
#endif
}

inline void check_text(PyObject* text, const char* name) {
    if (is_text(text)) return;
    PyErr_Format(PyExc_TypeError, "%s must be a string, not %.100s", name, Py_TYPE(text)->tp_name);
    throw Raised{};
}

template <class C>
Letters<C> letters_in(PyObject* text) {
    return {static_cast<const C*>(PyUnicode_DATA(text)), static_cast<std::size_t>(PyUnicode_GET_LENGTH(text))};
}

// Calls `work` with the characters of a str.
template <class Work>
auto with_letters(PyObject* text, Work&& work) {
    switch (PyUnicode_KIND(text)) {
        case PyUnicode_1BYTE_KIND: return work(letters_in<Py_UCS1>(text));
        case PyUnicode_2BYTE_KIND: return work(letters_in<Py_UCS2>(text));
        default: return work(letters_in<Py_UCS4>(text));
    }
}

// Calls `work` with the characters of two strs in one width, the wider of the two.
template <class Work>
auto with_two(PyObject* first, PyObject* second, Work&& work) {
    return with_letters(first, [&](auto a) {
        return with_letters(second, [&](auto b) {
            using A = typename std::remove_cvref_t<decltype(a)>::value_type;  // GCC has a reference here.
            using B = typename decltype(b)::value_type;
            if constexpr (std::same_as<A, B>) {
                return work(a, b);
            } else if constexpr (sizeof(A) < sizeof(B)) {
                const ld::Room<B, 90> wide(a.size());
                std::copy(a.begin(), a.end(), wide.data());
                return work(Letters<B>(wide.data(), a.size()), b);
            } else {
                const ld::Room<A, 90> wide(b.size());
                std::copy(b.begin(), b.end(), wide.data());
                return work(a, Letters<A>(wide.data(), b.size()));
            }
        });
    });
}

// Whether comparing texts with so many characters takes long enough to let other threads run meanwhile.
inline bool takes_long(std::uint64_t first, std::uint64_t second) { return first * second > std::uint64_t{1} << 20; }

// Strs in one width, which is at least that of the widest. Those that are narrower are copied into `room`.
template <class C>
std::vector<Letters<C>> in_one_width(std::span<PyObject* const> words, std::vector<C>& room) {
    std::size_t used = 0;
    for (PyObject* const word : words) {
        if (PyUnicode_KIND(word) != sizeof(C)) used += static_cast<std::size_t>(PyUnicode_GET_LENGTH(word));
    }
    room.resize(used);
    C* free = room.data();
    std::vector<Letters<C>> out(words.size());
    for (std::size_t i = 0; i < words.size(); ++i) {
        with_letters(words[i], [&](auto word) {
            if (word.size() > ld::longest_text) throw std::length_error("a text is too long");
            if constexpr (std::same_as<typename decltype(word)::value_type, C>) {
                out[i] = word;
            } else {
                out[i] = Letters<C>(free, word.size());
                for (const auto letter : word) *free++ = static_cast<C>(letter);
            }
        });
    }
    return out;
}

// The strs of any iterable, held for as long as this is.
class Texts {
public:
    Texts() = default;
    Texts(PyObject* words, const char* name, PyObject* normalize = nullptr) {
        if (PyUnicode_Check(words)) {
            PyErr_Format(PyExc_TypeError, "%s must be a list of strings, not one string", name);
            throw Raised{};
        }
        held_ = Ref(checked(in_python([&] { return PySequence_Tuple(words); })));
        const std::size_t total = size();
        for (std::size_t i = 0; i < total; ++i) check((*this)[i], name, i);
        if (normalize == nullptr || normalize == Py_None) {
            measure();
            return;
        }
        Ref changed(checked(PyTuple_New(static_cast<Py_ssize_t>(total))));
        for (std::size_t i = 0; i < total; ++i) {
            PyObject* const word = checked(in_python([&] { return PyObject_CallOneArg(normalize, (*this)[i]); }));
            PyTuple_SET_ITEM(changed.get(), static_cast<Py_ssize_t>(i), word);
            check(word, "normalize must return a string: item", i);
        }
        held_ = std::move(changed);
        measure();
    }
    std::size_t size() const { return static_cast<std::size_t>(PyTuple_GET_SIZE(held_.get())); }
    PyObject* operator[](std::size_t i) const { return PyTuple_GET_ITEM(held_.get(), static_cast<Py_ssize_t>(i)); }
    PyObject* tuple() const { return held_.get(); }
    int width() const { return width_; }
    std::uint64_t letters() const { return letters_; }  // Of all of them together.

    // Calls `use` with word i, in its own width.
    auto get() const {
        return [this](std::size_t i, auto&& use) { with_letters((*this)[i], use); };
    }

    template <class C>
    std::vector<Letters<C>> in_width(std::vector<C>& room) const {
        return in_one_width<C>({PySequence_Fast_ITEMS(held_.get()), size()}, room);
    }

private:
    Ref held_;
    int width_ = 1;
    std::uint64_t letters_ = 0;

    static void check(PyObject* word, const char* name, std::size_t i) {
        if (is_text(word)) return;
        PyErr_Format(PyExc_TypeError, "%s %zu must be a string, not %.100s", name, i, Py_TYPE(word)->tp_name);
        throw Raised{};
    }
    void measure() {
        for (std::size_t i = 0; i < size(); ++i) {
            width_ = std::max(width_, static_cast<int>(PyUnicode_KIND((*this)[i])));
            letters_ += static_cast<std::uint64_t>(PyUnicode_GET_LENGTH((*this)[i]));
        }
    }
};

// Calls `work` with a value of the type that has this width.
template <class Work>
auto in_width(int width, Work&& work) {
    if (width == 1) return work(Py_UCS1{});
    if (width == 2) return work(Py_UCS2{});
    return work(Py_UCS4{});
}

}  // namespace
