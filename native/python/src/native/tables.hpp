// `score_pairs` and `score_table`: one measure for many pairs.
#pragma once

#include <atomic>
#include <span>
#include <vector>

#include <ludishtein_match.hpp>

#include "measures.hpp"

namespace {

namespace lm = ludishtein_match;
namespace ld = ludishtein_match::detail;

// Calls `work` with a measure that is only known now as one that the compiler knows.
template <class Work, std::size_t... I>
void with_kind(int kind, Work&& work, std::index_sequence<I...>) {
    ((kind == static_cast<int>(I) ? work(std::integral_constant<Kind, static_cast<Kind>(I)>{}) : void()), ...);
}

// Numbers that Python can read as a buffer. A memoryview is what callers see of it.
struct ValuesObject {
    PyObject_HEAD void* data;
    bool counts;
    int dimensions;
    Py_ssize_t shape[2], strides[2];
};

inline int values_buffer(PyObject* object, Py_buffer* view, int) {
    auto* const self = reinterpret_cast<ValuesObject*>(object);
    view->obj = Py_NewRef(object);
    view->buf = self->data;
    view->itemsize = self->counts ? 4 : 8;
    view->ndim = self->dimensions;
    view->shape = self->shape;
    view->strides = self->strides;
    view->len = view->itemsize * self->shape[0] * (self->dimensions == 2 ? self->shape[1] : 1);
    view->readonly = 0;
    view->format = const_cast<char*>(self->counts ? "I" : "d");
    view->suboffsets = nullptr;
    view->internal = nullptr;
    return 0;
}

inline void values_free(PyObject* object) {
    PyMem_RawFree(reinterpret_cast<ValuesObject*>(object)->data);
    Py_TYPE(object)->tp_free(object);
}

inline PyBufferProcs values_as_buffer = {values_buffer, nullptr};
inline PyTypeObject values_type = {PyVarObject_HEAD_INIT(nullptr, 0)};

inline void set_up_values() {
    values_type.tp_name = "ludishtein_match._native.Values";
    values_type.tp_basicsize = sizeof(ValuesObject);
    values_type.tp_flags = Py_TPFLAGS_DEFAULT | Py_TPFLAGS_DISALLOW_INSTANTIATION;
    values_type.tp_dealloc = values_free;
    values_type.tp_as_buffer = &values_as_buffer;
}

inline Ref new_values(bool counts, int dimensions, std::size_t rows, std::size_t columns) {
    if (columns != 0 && rows > std::size_t{PY_SSIZE_T_MAX} / 8 / columns)
        raise(PyExc_MemoryError, "the table is too large");
    Ref out(checked(values_type.tp_alloc(&values_type, 0)));
    auto* const self = reinterpret_cast<ValuesObject*>(out.get());
    const std::size_t size = counts ? 4 : 8;
    self->data = PyMem_RawMalloc(std::max<std::size_t>(1, rows * columns * size));
    if (self->data == nullptr) throw std::bad_alloc();
    self->counts = counts;
    self->dimensions = dimensions;
    self->shape[0] = static_cast<Py_ssize_t>(rows), self->shape[1] = static_cast<Py_ssize_t>(columns);
    self->strides[0] = static_cast<Py_ssize_t>(size * columns), self->strides[1] = static_cast<Py_ssize_t>(size);
    return out;
}

// Whether a measure takes so little time that the time for reading the strs matters.
constexpr bool is_quick(Kind kind) { return ld::in_lanes(kind) || kind == Kind::hamming_distance; }

// About how much work it is to compare two strs. Each character of the longer one is a step, however short the other is.
inline std::uint64_t cells_of(PyObject* one, PyObject* other) {
    const auto a = static_cast<std::uint64_t>(PyUnicode_GET_LENGTH(one));
    const auto b = static_cast<std::uint64_t>(PyUnicode_GET_LENGTH(other));
    return a * b + 12 * (std::max(a, b) - std::min(a, b));
}

// One str with each of many, or each of a list with the one at the same place in another. Every thread reads those that
// it compares, because reading them all first would take longer than comparing them. False when there is something among
// them that only `Texts` can deal with, or when the work turns out to be more than `most_cells`.
template <Kind K>
bool fill_listed(std::span<PyObject* const> first, std::span<PyObject* const> second, std::size_t lot, unsigned threads,
                 std::uint64_t most_cells, ld::Value<K>* out) {
    constexpr std::size_t at_once = 256;
    std::atomic<bool> readable{true};
    std::atomic<std::uint64_t> all_cells{0};
    ld::shared_out(second.size(), lot, threads, [&](std::size_t from, std::size_t to) {
        for (; from < to && readable; from += at_once) {
            const std::size_t count = std::min(at_once, to - from);
            const auto some = first.size() == 1 ? first : first.subspan(from, count);
            const auto others = second.subspan(from, count);
            int width = 1;
            std::uint64_t cells = 0;
            for (std::size_t i = 0; i < count; ++i) {
                PyObject *const one = some[some.size() == 1 ? 0 : i], *const other = others[i];
                const bool ready = is_ready_text(one) && is_ready_text(other);
                if (ready) cells += cells_of(one, other);
                if (!ready || cells > most_cells) {
                    readable = false;
                    return;
                }
                for (PyObject* const word : {one, other})
                    width = std::max(width, static_cast<int>(PyUnicode_KIND(word)));
            }
            if (all_cells.fetch_add(cells) + cells > most_cells) {
                readable = false;
                return;
            }
            in_width(width, [&](auto letter) {
                using C = decltype(letter);
                std::vector<C> room, other_room;
                const auto a = in_one_width<C>(some, room), b = in_one_width<C>(others, other_room);
                if (first.size() == 1) ld::fill_table<K, C>(a, b, false, 1, out + from);
                else ld::fill_pairs<K, C>(a, b, false, 1, out + from);
            });
        }
    });
    return readable;
}

// The values when the measure is a quick one and the lists are long: two of the same length, or for a table one of them
// with a single str. Otherwise nothing.
inline Ref long_lists(bool whole, int kind, PyObject* first, PyObject* second, unsigned threads) {
    const auto listed = [](PyObject* words) { return PyList_CheckExact(words) || PyTuple_CheckExact(words); };
    const auto size = [](PyObject* words) { return static_cast<std::size_t>(PySequence_Fast_GET_SIZE(words)); };
    if (!is_quick(static_cast<Kind>(kind)) || !listed(first) || !listed(second)) return Ref();
    const bool down = whole && size(second) == 1;
    if (down) std::swap(first, second);
    const auto fits = [&] { return size(second) >= 256 && size(first) == (whole ? 1 : size(second)); };
    if (!fits()) return Ref();
    Ref copies[2];
    // False when a list has another length now. Up to Python 3.11, making a tuple can run a finalizer that changes it,
    // and another thread can make a str ready, which must not happen while it is read.
    const auto copy = [&] {
        copies[0] = Ref(checked(PySequence_Tuple(first))), copies[1] = Ref(checked(PySequence_Tuple(second)));
        first = copies[0].get(), second = copies[1].get();
#if PY_VERSION_HEX < 0x030c0000
        for (PyObject* const words : {first, second}) {
            for (std::size_t i = 0; i < size(words); ++i) {
                if (!is_ready_text(PyTuple_GET_ITEM(words, static_cast<Py_ssize_t>(i)))) return false;
            }
        }
#endif
        return fits();
    };
    // Other Python threads could change a list. They wait when it is for a few milliseconds at most, and otherwise the
    // list is copied.
#ifdef Py_GIL_DISABLED
    if (!copy()) return Ref();
#endif
    std::uint64_t sum = 0, looked_at = 0;
    for (std::size_t i = 0, step = size(second) / 64 + 1; i < size(second); i += step, ++looked_at) {
        PyObject* const one = PySequence_Fast_GET_ITEM(first, whole ? 0 : static_cast<Py_ssize_t>(i));
        PyObject* const other = PySequence_Fast_GET_ITEM(second, static_cast<Py_ssize_t>(i));
        if (is_ready_text(one) && is_ready_text(other)) sum += cells_of(one, other);
    }
    // In a list of pairs neither str can be made ready once for all, which takes longer.
    const std::uint64_t cells = sum / looked_at + (whole ? 128 : 512);
    constexpr std::uint64_t most_cells = std::uint64_t{1} << 25;
    const bool takes_long = cells * size(second) > most_cells;
    if (takes_long && !copies[0] && !copy()) return Ref();
    const std::size_t total = size(second);
    const auto lot = std::clamp<std::uint64_t>(std::min<std::uint64_t>((1 << 17) / cells, total / 64), 1, 256);
    Ref out = new_values(ld::counts(static_cast<Kind>(kind)), whole ? 2 : 1, whole && !down ? 1 : total,
                         whole && !down ? total : 1);
    void* const data = reinterpret_cast<ValuesObject*>(out.get())->data;
    bool filled = false;
    const Unlocked unlocked(takes_long);
    with_kind(
        kind,
        [&](auto which) {
            constexpr Kind K = decltype(which)::value;
            if constexpr (is_quick(K))
                // Twice as many, because the few that were looked at are only a guess.
                filled =
                    fill_listed<K>({PySequence_Fast_ITEMS(first), size(first)}, {PySequence_Fast_ITEMS(second), total},
                                   static_cast<std::size_t>(lot), threads,
                                   takes_long ? ~std::uint64_t{0} : 2 * most_cells, static_cast<ld::Value<K>*>(data));
        },
        std::make_index_sequence<kinds>{});
    return filled ? std::move(out) : Ref();
}

// `score_pairs` and `score_table`: one value for each pair, or for every row with every column.
template <bool Whole>
PyObject* score_many(PyObject*, PyObject* const* args, Py_ssize_t count, PyObject* keywords) {
    return guarded([&] {
        const auto [score, first, second, threads] = arguments<4>(
            Whole ? "score_table" : "score_pairs",
            {"score", Whole ? "rows" : "first", Whole ? "columns" : "second", "threads"}, 3, 3, args, count, keywords);
        const int kind = kind_of(score);
        if (kind < 0)
            raise(PyExc_TypeError,
                  "score must be one of the measures of ludishtein_match, such as ludishtein_match.ratio");
        const unsigned cores = to_threads(threads);
        if (const Ref values = long_lists(Whole, kind, first, second, cores))
            return checked(PyMemoryView_FromObject(values.get()));
        const Texts one(first, Whole ? "rows" : "first"), other(second, Whole ? "columns" : "second");
        if (!Whole && one.size() != other.size()) raise(PyExc_ValueError, "first and second must have the same length");
        const Ref out =
            new_values(ld::counts(static_cast<Kind>(kind)), Whole ? 2 : 1, one.size(), Whole ? other.size() : 1);
        void* const data = reinterpret_cast<ValuesObject*>(out.get())->data;
        in_width(std::max(one.width(), other.width()), [&](auto width) {
            using C = decltype(width);
            const Unlocked unlocked;
            std::vector<C> room, other_room;
            const auto a = one.in_width<C>(room), b = other.in_width<C>(other_room);
            with_kind(
                kind,
                [&](auto which) {
                    constexpr Kind K = decltype(which)::value;
                    auto* const values = static_cast<ld::Value<K>*>(data);
                    if constexpr (Whole) ld::fill_table<K, C>(a, b, false, cores, values);
                    else ld::fill_pairs<K, C>(a, b, false, cores, values);
                },
                std::make_index_sequence<kinds>{});
        });
        return checked(PyMemoryView_FromObject(out.get()));
    });
}

}  // namespace
