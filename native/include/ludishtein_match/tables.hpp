// A measure for a list of pairs, and for every string of one list with every string of another.
#pragma once

#include "lanes.hpp"
#include "lists.hpp"
#include "scores.hpp"
#include "threads.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD {

namespace detail {

// One string made ready to be compared with many.
template <class C>
class Held {
public:
    Held(Letters<C> text, bool bytes, bool with_words, bool with_text = true) {
        Pattern<C> pattern{text};
        if (with_text && text.size() > 0 && text.size() <= 64)
            pattern.places = &text_.emplace(text.data(), text.size());
        if (!with_words) {
            side_.emplace(pattern, bytes, splitter_);
            return;
        }
        Phrase<C> phrase = splitter_.read(text, bytes);
        if (phrase.letters.size() > 0 && phrase.letters.size() <= 64)
            phrase.places = &words_.emplace(phrase.letters.data(), phrase.letters.size());
        side_.emplace(pattern, phrase);
    }
    Held(const Held&) = delete;
    Held& operator=(const Held&) = delete;
    Side<C>& side() { return *side_; }

private:
    Splitter<C> splitter_;
    std::optional<Places<C>> text_, words_;
    std::optional<Side<C>> side_;
};

// The words of many strings, close together in memory.
template <class C>
class Phrases {
public:
    template <class Get>
    void fill(std::size_t total, bool bytes, Get&& text) {
        entries_.reserve(total + 1);
        Splitter<C> splitter;
        for (std::size_t i = 0; i < total; ++i) {
            const Phrase<C> phrase = splitter.read(text(i), bytes);
            entries_.push_back({letters_.size(), words_.size(), phrase.marks, phrase.repeats});
            letters_.insert(letters_.end(), phrase.letters.begin(), phrase.letters.end());
            words_.insert(words_.end(), phrase.words.begin(), phrase.words.end());
        }
        entries_.push_back({letters_.size(), words_.size(), 0, false});
    }
    Phrase<C> operator[](std::size_t i) const {
        const Entry& at = entries_[i];
        const Entry& next = entries_[i + 1];
        return {Letters<C>(letters_.data() + at.letters, next.letters - at.letters),
                std::span<const Stretch>(words_.data() + at.words, next.words - at.words), at.marks, at.repeats,
                nullptr};
    }

private:
    struct Entry {
        std::size_t letters, words;
        std::uint64_t marks;
        bool repeats;
    };
    std::vector<C> letters_;
    std::vector<Stretch> words_;
    std::vector<Entry> entries_;
};

// How many of `total` pieces of work to take at a time, so that each lot is enough to be worth sharing out and small
// enough for the cores to end together. `cells` is about how large the table for one piece is, characters times
// characters.
inline std::size_t lot_of(std::size_t total, std::uint64_t cells, std::size_t most) {
    constexpr std::uint64_t enough = std::uint64_t{1} << 17;
    return std::clamp<std::size_t>(
        std::min(static_cast<std::size_t>(enough / std::max<std::uint64_t>(cells, 1)), total / 256), 1, most);
}

template <class C>
std::uint64_t usual_size(std::span<const Letters<C>> texts) {
    std::uint64_t sum = 0;
    const std::size_t step = texts.size() / 64 + 1;
    for (std::size_t i = 0; i < texts.size(); i += step) sum += texts[i].size();
    return sum / ((texts.size() + step - 1) / step) + 1;
}

template <Kind K, class C>
void fill_pairs(std::span<const Letters<C>> first, std::span<const Letters<C>> second, bool bytes, unsigned threads,
                Value<K>* out) {
    if (first.empty()) return;
    const std::size_t lot = lot_of(first.size(), usual_size(first) * usual_size(second) + 1024, 256);
    shared_out(first.size(), lot, threads, [&](std::size_t from, std::size_t to) {
        for (std::size_t i = from; i < to; ++i)
            out[i] = static_cast<Value<K>>(score_two<K>(first[i], second[i], bytes, bytes));
    });
}

// What the lanes have to count for a measure.
constexpr Count counted_for(Kind kind) {
    switch (kind) {
        case Kind::distance:
        case Kind::similarity: return Count::edits;
        case Kind::osa_distance: return Count::swaps;
        case Kind::jaro:
        case Kind::jaro_winkler: return Count::jaro;
        default: return Count::common;
    }
}

// How the counts of a group of lanes become the values of a measure, for strings of these sizes against one of `m`
// characters.
template <Kind K>
LUDISHTEIN_INLINE void from_counts(const Lanes& lanes, std::size_t m, Value<K>* values) {
    for (std::size_t lane = 0; lane < lanes.places.size(); ++lane) {
        const std::uint32_t count = lanes.counts[lane], n = lanes.sizes[lane];
        if constexpr (K == Kind::similarity) values[lane] = likeness(count, std::max<std::size_t>(n, m));
        else if constexpr (K == Kind::ratio) values[lane] = percent(count, n + m);
        else if constexpr (K == Kind::quick_ratio) values[lane] = n == 0 || m == 0 ? 0.0 : percent(count, n + m);
        else if constexpr (K == Kind::jaro || K == Kind::jaro_winkler)
            values[lane] = jaro_score(count, lanes.moved[lane], n, m);
        else if constexpr (K == Kind::indel_distance) values[lane] = static_cast<std::uint32_t>(n + m) - 2 * count;
        else values[lane] = count;
    }
}

// Every row against every column, in a table of rows.size() * columns.size() values. None of the measures minds which
// of two strings comes first.
template <Kind K, class C>
void fill_table(std::span<const Letters<C>> rows, std::span<const Letters<C>> columns, bool bytes, unsigned threads,
                Value<K>* out) {
    if (rows.empty() || columns.empty()) return;
    if constexpr (K == Kind::token_sort_ratio) {
        // The `ratio` of the words, once those are in order.
        Phrases<C> phrases[2];
        std::vector<Letters<C>> sorted[2];
        for (const int side : {0, 1}) {
            const auto texts = side == 0 ? rows : columns;
            phrases[side].fill(texts.size(), bytes, [&](std::size_t i) { return texts[i]; });
            for (std::size_t i = 0; i < texts.size(); ++i) sorted[side].push_back(phrases[side][i].letters);
        }
        return fill_table<Kind::ratio, C>(sorted[0], sorted[1], bytes, threads, out);
    }
    const std::size_t wide = columns.size();
    const auto one_by_one = [&](std::span<const Letters<C>> held, std::span<const Letters<C>> others, const auto& put) {
        const Phrases<C> phrases = [&] {
            Phrases<C> all;
            if constexpr (by_words(K)) all.fill(others.size(), bytes, [&](std::size_t i) { return others[i]; });
            return all;
        }();
        // A stretch of the others at a time, so that one long row can be shared out too.
        const std::size_t stretch =
            threads == 1 ? others.size()
                         : lot_of(held.size() * others.size(), usual_size(held) * usual_size(others) + 256,
                                  std::min<std::size_t>(others.size(), 1024));
        const std::size_t stretches = (others.size() + stretch - 1) / stretch;
        shared_out(held.size() * stretches, 1, threads, [&](std::size_t from, std::size_t to) {
            for (std::size_t item = from; item < to;) {
                const std::size_t i = item / stretches;
                Held<C> ready(held[i], bytes, by_words(K),
                              !only_by_words(K) && K != Kind::damerau_distance && K != Kind::hamming_distance);
                for (; item < to && item / stretches == i; ++item) {
                    const std::size_t first = item % stretches * stretch;
                    for (std::size_t j = first, stop = std::min(others.size(), first + stretch); j < stop; ++j) {
                        Side<C> side({others[j]}, by_words(K) ? phrases[j] : Phrase<C>());
                        put(i, j, static_cast<Value<K>>(score_of<K>(ready.side(), side)));
                    }
                }
            }
        });
    };
    if constexpr (in_lanes(K)) {
        // Lanes pay once there are a few of them to fill. They go to the shorter side when that has enough for a whole
        // set.
        constexpr std::size_t full = Abreast::row_bytes, at_once = 4 * full;
        const bool swapped = rows.size() < columns.size() && rows.size() >= full;
        const auto abreast = swapped ? rows : columns, others = swapped ? columns : rows;
        // Beyond 64 characters a set is only eight strings wide or so, which has to be nearly full to be worth it.
        const std::size_t fewest = usual_size(abreast) <= 64 ? 3 : 6;
        if (others.size() >= 3 && abreast.size() >= fewest) {
            const auto at = [&](std::size_t lane, std::size_t other) -> Value<K>& {
                return swapped ? out[lane * wide + other] : out[other * wide + lane];
            };
            constexpr std::size_t longest = Abreast::longest_for(counted_for(K));
            std::vector<std::uint32_t> fit, rest;
            for (std::size_t i = 0; i < abreast.size(); ++i)
                (abreast[i].empty() || abreast[i].size() > longest ? rest : fit)
                    .push_back(static_cast<std::uint32_t>(i));
            // Some sets at a time, because the tables of a huge list would take a great deal of memory. So do those of
            // long texts with thousands of different characters, which are compared alone.
            constexpr std::size_t sets_at_once = 64, most_bytes = std::size_t{1} << 26;
            for (std::size_t begin = 0; begin < fit.size(); begin += sets_at_once * at_once) {
                const std::size_t sets = (std::min(fit.size() - begin, sets_at_once * at_once) + at_once - 1) / at_once;
                std::vector<std::optional<Abreast>> ready(sets);
                const auto members = [&](std::size_t set) {
                    const std::size_t from = begin + set * at_once;
                    return std::span<const std::uint32_t>(fit).subspan(from, std::min(at_once, fit.size() - from));
                };
                shared_out(sets, 1, threads, [&](std::size_t from, std::size_t to) {
                    std::vector<Letters<C>> texts;
                    for (std::size_t set = from; set < to; ++set) {
                        texts.clear();
                        std::size_t letters = 0;
                        for (const std::uint32_t i : members(set))
                            texts.push_back(abreast[i]), letters += abreast[i].size();
                        ready[set].emplace(std::span<const Letters<C>>(texts),
                                           std::max(16 * letters, most_bytes / sets), threads);
                    }
                });
                for (std::size_t set = 0; set < sets; ++set) {
                    const auto texts = members(set);
                    if (ready[set]->size() == 0) rest.insert(rest.end(), texts.begin(), texts.end());
                }
                const std::uint64_t cells = usual_size(abreast) * usual_size(others);
                const std::size_t stretch =
                    lot_of(sets * others.size(), cells * 4, std::min<std::size_t>(others.size(), 64));
                const std::size_t stretches = (others.size() + stretch - 1) / stretch;
                // A small table of long strings has too few pieces for all cores, so its sets are cut up as well.
                const std::size_t cores = threads == 0 ? Pool::cores() : threads;
                const auto large = static_cast<std::size_t>(cells * stretch * members(0).size() >> 17);
                const std::size_t parts =
                    cores == 1 ? 1 : std::clamp<std::size_t>(std::min(16 * cores / (sets * stretches), large), 1, 4);
                shared_out(sets * stretches * parts, 1, threads, [&](std::size_t from, std::size_t to) {
                    Value<K> values[full];
                    for (std::size_t item = from; item < to; ++item) {
                        const std::size_t piece = item / parts, set = piece / stretches;
                        const std::size_t first = piece % stretches * stretch;
                        const auto texts = members(set);
                        for (std::size_t other = first, stop = std::min(others.size(), first + stretch); other < stop;
                             ++other) {
                            const auto put = [&](const Lanes& lanes) {
                                from_counts<K>(lanes, others[other].size(), values);
                                for (std::size_t lane = 0; lane < lanes.places.size(); ++lane) {
                                    const std::uint32_t text = texts[lanes.places[lane]];
                                    if constexpr (K == Kind::jaro_winkler)
                                        values[lane] =
                                            winkler(values[lane], abreast[text], others[other], usual_prefix_weight);
                                    at(text, other) = values[lane];
                                }
                            };
                            ready[set]->template run<counted_for(K)>(others[other], put, item % parts, parts);
                        }
                    }
                });
            }
            if (rest.empty()) return;
            std::vector<Letters<C>> long_ones;
            long_ones.reserve(rest.size());
            for (const std::uint32_t i : rest) long_ones.push_back(abreast[i]);
            return one_by_one(long_ones, others,
                              [&](std::size_t i, std::size_t other, Value<K> value) { at(rest[i], other) = value; });
        }
    }
    // The side with fewer strings is the one worth making ready.
    if (rows.size() <= columns.size())
        one_by_one(rows, columns,
                   [&](std::size_t row, std::size_t column, Value<K> value) { out[row * wide + column] = value; });
    else
        one_by_one(columns, rows,
                   [&](std::size_t column, std::size_t row, Value<K> value) { out[row * wide + column] = value; });
}

}  // namespace detail

/// A value for every pair of a row and a column.
template <class Value>
struct Table {
    std::size_t rows = 0, columns = 0;
    /// Row by row.
    std::vector<Value> values;
    Value operator()(std::size_t row, std::size_t column) const { return values[row * columns + column]; }
};

namespace detail {

template <TextList Range>
auto all_letters(const Range& texts) {
    must_last<Range>();
    std::vector<Letters<Read<LetterIn<Range>>>> out;
    if constexpr (std::ranges::sized_range<const Range>) out.reserve(std::ranges::size(texts));
    for (const auto& text : texts) {
        out.push_back(letters(text));
        if (out.back().size() > longest_text) throw std::length_error("a text is too long");
    }
    if (out.size() > longest_text) throw std::length_error("the list is too long");
    return out;
}

}  // namespace detail

/// Applies a measure to pairs of strings: the first of each list, then the second of each, and so on. If `threads` is
/// 0, it uses all cores. Both lists must have the same type of character.
template <Kind K, TextList First, TextList Second>
    requires std::same_as<detail::LetterIn<First>, detail::LetterIn<Second>>
std::vector<detail::Value<K>> score_pairs(Measure<K>, const First& first, const Second& second, unsigned threads = 1) {
    using Char = detail::LetterIn<First>;
    const auto a = detail::all_letters(first), b = detail::all_letters(second);
    if (a.size() != b.size()) throw std::invalid_argument("the two lists must be as long as each other");
    std::vector<detail::Value<K>> out(a.size());
    detail::fill_pairs<K, detail::Read<Char>>(a, b, detail::in_bytes<Char>, threads, out.data());
    return out;
}

/// Applies a measure to every string of one list with every string of another. If `threads` is 0, it uses all
/// cores.
template <Kind K, TextList Rows, TextList Columns>
    requires std::same_as<detail::LetterIn<Rows>, detail::LetterIn<Columns>>
Table<detail::Value<K>> score_table(Measure<K>, const Rows& rows, const Columns& columns, unsigned threads = 1) {
    using Char = detail::LetterIn<Rows>;
    const auto a = detail::all_letters(rows), b = detail::all_letters(columns);
    Table<detail::Value<K>> out{a.size(), b.size(), std::vector<detail::Value<K>>(detail::product(a.size(), b.size()))};
    detail::fill_table<K, detail::Read<Char>>(a, b, detail::in_bytes<Char>, threads, out.values.data());
    return out;
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD
