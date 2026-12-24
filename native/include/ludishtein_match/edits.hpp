// How one string becomes another: single edits, and stretches that are equal or changed.
#pragma once

#include <cmath>
#include <optional>
#include <vector>

#include "distance.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD {

/// The kind of an edit or of a block.
enum class Change { equal, replace, insert, erase };

/// One edit in turning one string into another.
struct EditOperation {
    Change kind;
    /// The index in the first string of the character that is replaced or erased, or that the new one goes before.
    std::size_t source_index;
    /// The index in the second string of the new character or, for an erasure, of the character that follows.
    std::size_t target_index;
    friend bool operator==(const EditOperation&, const EditOperation&) = default;
};

/// A block of two strings that is equal, or that one kind of edit changes.
struct EditBlock {
    Change kind;
    /// Where the block starts and ends in the first string. An insertion is empty there.
    std::size_t source_start, source_end;
    /// Where it starts and ends in the second. An erasure is empty there.
    std::size_t target_start, target_end;
    friend bool operator==(const EditBlock&, const EditBlock&) = default;
};

namespace detail {

// The edits that turn `a` into `b`, for strings without a shared start or end that differ in few places. `start` is
// added to every index. `room(count)` returns the place for so many edits. Returns false when the table is likely to be
// faster.
//
// It finds the distance from both ends, as `few_edits` does, and keeps all rows. The way back needs those from the
// start only. From where the two met they are computed for as long as the rest of the edits can still reach the end,
// which leaves next to nothing to do.
template <class A, class B, class Place>
bool few_edits_between(const A* a, std::size_t rows, const B* b, std::size_t columns, std::size_t start, Place&& room) {
    constexpr std::size_t most_cells = std::size_t{1} << 22;
    if (rows + columns >= std::size_t{1} << 31) return false;
    // What the table costs. Here an edit costs 45 and two thirds of the number of edits. Both are from measuring.
    const std::uint64_t table_cost =
        2 * ((std::uint64_t{rows} + 63) / 64 * columns) + 4 * (std::uint64_t{rows} + columns);
    const Row n = static_cast<Row>(rows), m = static_cast<Row>(columns), both = n + m, last = m - n;
    const Row most =
        static_cast<Row>(std::sqrt(static_cast<double>(std::min<std::uint64_t>(2 * table_cost, most_cells))));
    if (last > most || -last > most) return false;
    // Three triangles of rows. `x` edits have the diagonals from -x to x, and two more on each side.
    const std::size_t half = static_cast<std::size_t>(most) / 2 + 1, triangle = (half + 1) * (half + 5);
    const Room<Row, 22> cells(3 * triangle);
    const auto row_of = [&](std::size_t which, Row x) {
        return cells.data() + which * triangle + std::ptrdiff_t{x} * (x + 4) + x + 2;
    };
    const auto from_start = [&](Row x) { return row_of(0, x); };  // By diagonal.
    const auto from_end = [&](Row x) { return row_of(1, x); };    // By diagonal, counted from the last.
    std::fill_n(from_start(0) - 2, 5, Row{-2}), std::fill_n(from_end(0) - 2, 5, n + 3);
    from_start(0)[0] = 0, from_end(0)[0] = n;
    Row e = 0, f = 0;
    for (Row met = 0; met == 0;) {
        if (e + f == most) return false;
        if (e == f) {
            ++e;
            const Row low = std::max({-e, -n, last - (most - e)}), high = std::min({e, m, last + (most - e)});
            ahead<false>(a, n, b, m, from_start(e - 1) + low, from_start(e) + low, low, high);
        } else {
            ++f;
            const Row low = std::max({last - f, -n, -(most - f)}), high = std::min({last + f, m, most - f});
            back<false>(a, n, b, from_end(f - 1) + low - last, from_end(f) + low - last, low, high);
        }
        const Row* const first = from_start(e);
        const Row* const second = from_end(f);
        const Row low = std::max({-e, -n, last - (most - e)}), high = std::min({e, m, last + (most - e)});
        const Row low_end = std::max({last - f, -n, -(most - f)}), high_end = std::min({last + f, m, most - f});
        for (Row k = std::max(low, low_end); k <= std::min(high, high_end); ++k) met |= first[k] >= second[k - last];
        if (met == 0 && e + f >= 4 && std::has_single_bit(static_cast<unsigned>(e + f))) {
            // How many edits it will be if the rest is like what has been read so far.
            Row front = 1, rear = both;
            for (Row k = low; k <= high; ++k) front = std::max(front, 2 * first[k] + k);
            for (Row k = low_end; k <= high_end; ++k) rear = std::min(rear, 2 * second[k - last] + k);
            const std::uint64_t guess = static_cast<std::uint64_t>(e + f) * static_cast<std::uint64_t>(both) /
                                        (static_cast<std::uint64_t>(front) + static_cast<std::uint64_t>(both - rear));
            if (guess * (2 * guess + 135) > (e + f == 4 ? 5 : 3) * table_cost) return false;
        }
    }
    const Row distance = e + f;
    const auto from_there = [&](Row x) {
        return row_of(2, distance - x);
    };  // The rows after `e`, by diagonal, counted from the last.
    for (Row x = e + 1, low = -e - 1, high = e + 1; x < distance; ++x) {
        const Row left = distance - x;
        low = std::max({low, -n, last - left}), high = std::min({high, m, last + left});
        ahead<false>(a, n, b, m, x == e + 1 ? from_start(e) + low : from_there(x - 1) + low - last,
                     from_there(x) + low - last, low, high);
        while (from_there(x)[low - last] < from_end(left)[low - last]) ++low;
        while (from_there(x)[high - last] < from_end(left)[high - last]) --high;
        --low, ++high;
    }
    EditOperation* const edits = room(static_cast<std::size_t>(distance));
    for (Row x = distance, row = n, k = last; x > 0; --x) {
        const Row* const before = x - 1 <= e ? from_start(x - 1) + k : from_there(x - 1) + k - last;
        // The first row, going back along the diagonal, in which each kind of edit fits. The order is that of the table
        // below.
        const Row replaced = before[0] + 1, erased = std::min(row, before[1] + 1), inserted = std::min(row, before[-1]);
        Change kind = Change::replace;
        if (erased >= replaced && erased >= inserted) kind = Change::erase, row = erased - 1, ++k;
        else if (inserted > replaced) kind = Change::insert, row = inserted, --k;
        else row = replaced - 1;
        edits[static_cast<std::size_t>(x - 1)] = {kind, start + static_cast<std::size_t>(row),
                                                  start + static_cast<std::size_t>(row + k)};
    }
    return true;
}

// Computes the columns `from` up to `to` of the table of distances, W words high, or `words` when W is 0. Each column
// has W words of where it rises by one, and then as many of where it falls by one. `cells` starts with the column
// before the first.
template <std::size_t W, class G>
void next_columns(const G& peq, std::uint64_t* cells, std::size_t from, std::size_t to, std::size_t words) {
    if constexpr (W > 0) {
        State state[W];
        for (std::size_t w = 0; w < W; ++w) state[w] = {cells[w], cells[W + w], 0};
        for (std::size_t j = from; j < to; ++j) {
            cells += 2 * W;
            const std::uint64_t* const row = peq[j];
            Edge e = edge;
            for (std::size_t w = 0; w < W; ++w) {
                cell<false>(state[w], e, row[w], 0);
                cells[w] = state[w].rises, cells[W + w] = state[w].falls;
            }
        }
    } else {
        for (std::size_t j = from; j < to; ++j) {
            const std::uint64_t* const before = cells;
            cells += 2 * words;
            const std::uint64_t* const row = peq[j];
            Edge e = edge;
            for (std::size_t w = 0; w < words; ++w) {
                State state{before[w], before[words + w], 0};
                cell<false>(state, e, row[w], 0);
                cells[w] = state.rises, cells[words + w] = state.falls;
            }
        }
    }
}

// The edits from the table. `columns(cells, from, to)` computes columns of it as `next_columns` does. No more than
// `most` words are kept at once. A larger table is computed twice: once to keep a column here and there, and then a
// stretch of columns at a time, from the last to the first.
template <class A, class B, class Columns, class Place>
void edits_of_table(const A* a, std::size_t row, const B* b, std::size_t column, std::size_t start, std::size_t most,
                    Columns columns, Place&& room) {
    const std::size_t words = (row + 63) / 64, size = words * 2;
    // For very long strings, the columns kept and those of a stretch take the same room.
    const std::size_t span =
        std::min(column, std::max(most / size, static_cast<std::size_t>(std::sqrt(static_cast<double>(column)))));
    const std::size_t last_stretch = (column + span - 1) / span - 1;
    const Room<std::uint64_t, 21> table(product(span + 1, size));
    std::uint64_t* const cells = table.data();
    std::fill_n(cells, words, ~std::uint64_t{0});
    std::fill_n(cells + words, words, 0);
    std::vector<std::uint64_t> firsts;  // The first column of each stretch.
    if (last_stretch > 0) {
        firsts.resize(product(last_stretch + 1, size));
        std::copy_n(cells, size, firsts.data());
        for (std::size_t stretch = 0; stretch < last_stretch; ++stretch) {
            columns(cells, stretch * span, (stretch + 1) * span);
            std::copy_n(cells + span * size, size, cells);
            std::copy_n(cells, size, firsts.data() + (stretch + 1) * size);
        }
    }
    std::size_t left = 1;  // The edits that are still to be found. They are found from the last to the first.
    EditOperation* edits = nullptr;
    for (std::size_t stretch = last_stretch + 1; stretch-- > 0 && left > 0 && row > 0;) {
        const std::size_t before = stretch * span;
        if (last_stretch > 0) std::copy_n(firsts.data() + stretch * size, size, cells);
        columns(cells, before, column);
        if (stretch == last_stretch) {
            const std::uint64_t* const bottom = cells + (column - before) * size;
            left = column;
            for (std::size_t w = 0; w < words; ++w) {
                const std::uint64_t rows = low_bits(row - w * 64);
                left += ones(bottom[w] & rows), left -= ones(bottom[words + w] & rows);
            }
            edits = room(left);
        }
        // Of several shortest lists this gives the one that RapidFuzz does: an erasure where one fits, then an
        // insertion where that is shorter than pairing the two characters. Which edit comes next cannot be foreseen, so
        // there is no branch for it.
        while (left > 0 && row > 0 && column > before) {
            const std::size_t word = (row - 1) / 64, bit = (row - 1) % 64;
            const std::uint64_t* const here = cells + (column - before) * size;
            const std::size_t erase = (here[word] >> bit) & 1,
                              insert = ((here - size)[words + word] >> bit) & 1 & ~erase;
            const std::size_t replace =
                static_cast<std::size_t>(code(a[row - 1]) != code(b[column - 1])) & ~erase & ~insert;
            row -= 1 - insert, column -= 1 - erase;
            static_assert(static_cast<int>(Change::replace) == 1 && static_cast<int>(Change::insert) == 2 &&
                          static_cast<int>(Change::erase) == 3);
            edits[left - 1] = {static_cast<Change>(replace + 2 * insert + 3 * erase), start + row, start + column};
            left -= replace | insert | erase;
        }
    }
    while (left > 0 && row > 0) --row, edits[--left] = {Change::erase, start + row, start};
    while (left > 0) --column, edits[--left] = {Change::insert, start, start + column};
}

// The edits from one string to another, in order, in the place that `room(count)` returns for them. Without `Few` it is
// always the table, of which `most` words are kept at once.
template <bool Few = true, class A, class B, class Place>
void edits_between(Letters<A> from, Letters<B> to, Place&& room, std::size_t most = std::size_t{1} << 21) {
    const A* a = from.data();
    const B* b = to.data();
    std::size_t row = from.size(), column = to.size();
    const std::size_t start = shared_start(a, b, std::min(row, column));
    a += start, b += start, row -= start, column -= start;
    const std::size_t end = shared_end(a + row, b + column, std::min(row, column));
    row -= end, column -= end;
    if (row == 0 || column == 0) {
        EditOperation* const edits = room(row + column);
        for (std::size_t i = 0; i < row; ++i) edits[i] = {Change::erase, start + i, start};
        for (std::size_t j = 0; j < column; ++j) edits[j] = {Change::insert, start, start + j};
        return;
    }
    if (Few && row + column > 64 && few_edits_between(a, row, b, column, start, room)) return;
    if (row <= 64) {
        Places<A>(a, row, b, column).use([&](const auto& places) {
            edits_of_table(
                a, row, b, column, start, most,
                [&](std::uint64_t* cells, std::size_t first, std::size_t last) {
                    State state{cells[0], cells[1], 0};
                    for (std::size_t j = first; j < last; ++j) {
                        cells += 2;
                        Edge e = edge;
                        cell<false>(state, e, places(b[j]), 0);
                        cells[0] = state.rises, cells[1] = state.falls;
                    }
                },
                room);
        });
        return;
    }
    const Grid<10> peq(a, row, b, column);
    const std::size_t words = peq.words();
    edits_of_table(
        a, row, b, column, start, most,
        [&](std::uint64_t* cells, std::size_t first, std::size_t last) {
            switch (words) {
                case 2: return next_columns<2>(peq, cells, first, last, words);
                case 3: return next_columns<3>(peq, cells, first, last, words);
                case 4: return next_columns<4>(peq, cells, first, last, words);
                default: return next_columns<0>(peq, cells, first, last, words);
            }
        },
        room);
}

}  // namespace detail

/// The shortest list of edits that turns one string into another, in order. Its length is the `distance` of the two.
/// Every index is a position in the original strings.
template <Text From, Text To>
std::vector<EditOperation> edit_operations(const From& source, const To& target) {
    std::vector<EditOperation> edits;
    detail::edits_between(detail::letters(source), detail::letters(target), [&](std::size_t count) {
        edits.resize(count);
        return edits.data();
    });
    return edits;
}

/// The difference between two strings as a list of blocks that together cover both: what is equal, replaced, inserted
/// or erased. No block is empty.
template <Text From, Text To>
std::vector<EditBlock> edit_blocks(const From& source, const To& target) {
    const auto a = detail::letters(source);
    const auto b = detail::letters(target);
    std::optional<detail::Room<EditOperation, 23>> edits;
    std::size_t count = 0;
    detail::edits_between(a, b, [&](std::size_t wanted) { return edits.emplace(count = wanted).data(); });
    const detail::Room<EditBlock, 24> blocks(2 * count + 1);
    EditBlock* block = blocks.data();
    std::size_t source_end = 0, target_end = 0;
    const EditOperation* edit = edits->data();
    for (const EditOperation* const last = edit + count; edit != last;) {
        const auto [kind, source_start, target_start] = *edit;
        if (source_start > source_end) *block++ = {Change::equal, source_end, source_start, target_end, target_start};
        source_end = source_start, target_end = target_start;
        for (; edit != last && *edit == EditOperation{kind, source_end, target_end}; ++edit) {
            if (kind != Change::insert) ++source_end;
            if (kind != Change::erase) ++target_end;
        }
        *block++ = {kind, source_start, source_end, target_start, target_end};
    }
    if (source_end < a.size()) *block++ = {Change::equal, source_end, a.size(), target_end, b.size()};
    return {blocks.data(), block};
}

/// Applies the edits of `edit_operations`, in the same order. With all of them the result is `target`. With only the
/// first few, it is a string in between.
template <std::ranges::input_range Edits, Text From, Text To>
    requires(Character<LetterOf<From>> && std::same_as<LetterOf<From>, LetterOf<To>>)
std::basic_string<LetterOf<From>> apply_edits(const Edits& operations, const From& source, const To& target) {
    const auto a = detail::view_of(source);
    const auto b = detail::view_of(target);
    std::basic_string<LetterOf<From>> out;
    std::size_t done = 0;
    for (const EditOperation& edit : operations) {
        if (edit.kind == Change::equal || edit.source_index < done || edit.source_index > a.size() ||
            (edit.kind != Change::insert && edit.source_index == a.size()) ||
            (edit.kind != Change::erase && edit.target_index >= b.size())) {
            throw std::out_of_range("an edit does not fit these strings");
        }
        out.append(a.substr(done, edit.source_index - done));
        done = edit.source_index + (edit.kind == Change::insert ? 0 : 1);
        if (edit.kind != Change::erase) out += b[edit.target_index];
    }
    return out.append(a.substr(done));
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD
