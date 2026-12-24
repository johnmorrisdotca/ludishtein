// The simplest code there is for each measure, for the tests to compare with.
#pragma once

#include <algorithm>
#include <cmath>
#include <limits>
#include <map>
#include <set>

#include "check.hpp"

using String = std::u16string;
using View = std::u16string_view;
using lm::Kind;

// Calls `work` with every measure there is.
template <class Work>
inline void each_measure(Work&& work) {
    work(lm::distance), work(lm::osa_distance), work(lm::damerau_distance), work(lm::indel_distance),
        work(lm::lcs_length), work(lm::hamming_distance);
    work(lm::similarity), work(lm::jaro), work(lm::jaro_winkler), work(lm::ratio), work(lm::quick_ratio),
        work(lm::partial_ratio);
    work(lm::token_sort_ratio), work(lm::token_set_ratio), work(lm::token_ratio), work(lm::partial_token_sort_ratio),
        work(lm::partial_token_set_ratio);
    work(lm::partial_token_ratio), work(lm::weighted_ratio);
}

namespace slow {

inline std::size_t edits(View a, View b, bool swaps) {
    std::vector<std::vector<std::size_t>> d(a.size() + 1, std::vector<std::size_t>(b.size() + 1));
    for (std::size_t i = 0; i <= a.size(); ++i) d[i][0] = i;
    for (std::size_t j = 0; j <= b.size(); ++j) d[0][j] = j;
    for (std::size_t i = 1; i <= a.size(); ++i) {
        for (std::size_t j = 1; j <= b.size(); ++j) {
            std::size_t best = std::min({d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] != b[j - 1])});
            if (swaps && i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1])
                best = std::min(best, d[i - 2][j - 2] + 1);
            d[i][j] = best;
        }
    }
    return d[a.size()][b.size()];
}

// Lowrance and Wagner (1975).
inline std::size_t damerau(View a, View b) {
    const std::size_t most = a.size() + b.size();
    std::map<char16_t, std::size_t> last;
    std::vector<std::vector<std::size_t>> d(a.size() + 2, std::vector<std::size_t>(b.size() + 2, most));
    for (std::size_t i = 0; i <= a.size(); ++i) d[i + 1][1] = i;
    for (std::size_t j = 0; j <= b.size(); ++j) d[1][j + 1] = j;
    for (std::size_t i = 1; i <= a.size(); ++i) {
        std::size_t match = 0;
        for (std::size_t j = 1; j <= b.size(); ++j) {
            const std::size_t k = last[b[j - 1]], l = match;
            const bool same = a[i - 1] == b[j - 1];
            if (same) match = j;
            d[i + 1][j + 1] =
                std::min({d[i][j] + !same, d[i + 1][j] + 1, d[i][j + 1] + 1, d[k][l] + (i - k - 1) + 1 + (j - l - 1)});
        }
        last[a[i - 1]] = i;
    }
    return d[a.size() + 1][b.size() + 1];
}

inline std::size_t common(View a, View b) {
    std::vector<std::size_t> row(b.size() + 1, 0);
    for (const char16_t x : a) {
        std::size_t diagonal = 0;
        for (std::size_t j = 1; j <= b.size(); ++j) {
            const std::size_t above = row[j];
            row[j] = x == b[j - 1] ? diagonal + 1 : std::max(row[j], row[j - 1]);
            diagonal = above;
        }
    }
    return row.back();
}

inline std::size_t hamming(View a, View b) {
    std::size_t apart = 0;
    for (std::size_t i = 0; i < std::max(a.size(), b.size()); ++i)
        apart += i >= a.size() || i >= b.size() || a[i] != b[i];
    return apart;
}

inline double jaro(View a, View b) {
    if (a.empty() && b.empty()) return 1;
    const std::size_t longer = std::max(a.size(), b.size()), half = longer / 2, range = half > 0 ? half - 1 : 0;
    std::vector<bool> taken(b.size(), false);
    String mine, theirs;
    for (std::size_t i = 0; i < a.size(); ++i) {
        for (std::size_t j = i > range ? i - range : 0; j < b.size() && j <= i + range; ++j) {
            if (taken[j] || a[i] != b[j]) continue;
            taken[j] = true;
            mine += a[i];
            break;
        }
    }
    for (std::size_t j = 0; j < b.size(); ++j) {
        if (taken[j]) theirs += b[j];
    }
    if (mine.empty()) return 0;
    const double m = static_cast<double>(mine.size());
    const double half_moved = std::floor(static_cast<double>(hamming(mine, theirs)) / 2);
    return (m / static_cast<double>(a.size()) + m / static_cast<double>(b.size()) + (m - half_moved) / m) / 3;
}

inline double winkler(View a, View b) {
    const double alike = jaro(a, b);
    if (alike <= 0.7) return alike;
    std::size_t same = 0;
    while (same < 4 && same < a.size() && same < b.size() && a[same] == b[same]) ++same;
    return alike + static_cast<double>(same) * 0.1 * (1 - alike);
}

inline double ratio(View a, View b) {
    const std::size_t total = a.size() + b.size();
    return total == 0 ? 100 : 200.0 * static_cast<double>(common(a, b)) / static_cast<double>(total);
}

inline lm::PartialMatch part(View a, View b) {
    using lm::Which;
    lm::PartialMatch best{0, a.size() > b.size() ? Which::first : Which::second, 0, 0};
    if (a.empty() || b.empty()) {
        if (a.size() == b.size()) best.score = 100;
        return best;
    }
    const auto windows = [&](View shorter, View longer, Which within) {
        const std::size_t n = shorter.size(), m = longer.size();
        const auto take = [&](std::size_t start, std::size_t stop) {
            const double score = ratio(shorter, longer.substr(start, stop - start));
            if (score > best.score + 1e-9) best = {score, within, start, stop};
        };
        for (std::size_t stop = 1; stop < n; ++stop) take(0, stop);
        for (std::size_t start = 0; start < m; ++start) take(start, std::min(m, start + n));
    };
    if (a.size() <= b.size()) windows(a, b, Which::second);
    if (a.size() >= b.size()) windows(b, a, Which::first);
    return best;
}
inline double partial(View a, View b) { return part(a, b).score; }

// Every character for which Python's str.isspace is true.
inline const std::set<int> spaces{9,      10,     11,     12,     13,     28,     29,     30,     31,     32,
                                  0x85,   0xa0,   0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006,
                                  0x2007, 0x2008, 0x2009, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000};

inline std::vector<String> words(View text) {
    std::vector<String> out;
    String word;
    for (const char16_t c : String(text) + u' ') {
        if (!spaces.contains(c)) word += c;
        else if (!word.empty()) out.push_back(std::exchange(word, {}));
    }
    std::sort(out.begin(), out.end());
    return out;
}

inline String join(const std::vector<String>& words) {
    String out;
    for (const auto& word : words) out += (out.empty() ? u"" : u" ") + word;
    return out;
}

struct Sets {
    String both, first, second;
    Sets(View a, View b) {
        const auto x = words(a), y = words(b);
        const std::set<String> one(x.begin(), x.end()), other(y.begin(), y.end());
        std::vector<String> shared, mine, theirs;
        for (const auto& word : one) (other.contains(word) ? shared : mine).push_back(word);
        for (const auto& word : other) {
            if (!one.contains(word)) theirs.push_back(word);
        }
        both = join(shared), first = join(mine), second = join(theirs);
    }
};

inline double token_sort(View a, View b) { return ratio(join(words(a)), join(words(b))); }
inline double token_set(View a, View b) {
    if (words(a).empty() || words(b).empty()) return 0;
    const Sets sets(a, b);
    const auto with = [&](const String& rest) {
        return sets.both.empty() ? rest : rest.empty() ? sets.both : sets.both + u" " + rest;
    };
    if (!sets.both.empty() && (sets.first.empty() || sets.second.empty())) return 100;
    double best = ratio(with(sets.first), with(sets.second));
    if (!sets.both.empty())
        best = std::max({best, ratio(sets.both, with(sets.first)), ratio(sets.both, with(sets.second))});
    return best;
}
inline double part_sort(View a, View b) { return partial(join(words(a)), join(words(b))); }
inline double part_set(View a, View b) {
    if (words(a).empty() || words(b).empty()) return 0;
    const Sets sets(a, b);
    return sets.both.empty() ? partial(sets.first, sets.second) : 100;
}
inline double weighted(View a, View b) {
    if (a.empty() || b.empty()) return 0;
    const double shorter = static_cast<double>(std::min(a.size(), b.size())),
                 longer = static_cast<double>(std::max(a.size(), b.size()));
    const double tokens = std::max(token_sort(a, b), token_set(a, b));
    if (longer / shorter < 1.5) return std::max(ratio(a, b), tokens * 0.95);
    const double scale = longer / shorter <= 8 ? 0.9 : 0.6;
    return std::max({ratio(a, b), partial(a, b) * scale, std::max(part_sort(a, b), part_set(a, b)) * 0.95 * scale});
}

inline double value(Kind kind, View a, View b) {
    switch (kind) {
        case Kind::distance: return static_cast<double>(edits(a, b, false));
        case Kind::osa_distance: return static_cast<double>(edits(a, b, true));
        case Kind::damerau_distance: return static_cast<double>(damerau(a, b));
        case Kind::indel_distance: return static_cast<double>(a.size() + b.size() - 2 * common(a, b));
        case Kind::lcs_length: return static_cast<double>(common(a, b));
        case Kind::hamming_distance: return static_cast<double>(hamming(a, b));
        case Kind::similarity:
            return a.empty() && b.empty() ? 1
                                          : 1 - static_cast<double>(edits(a, b, false)) /
                                                    static_cast<double>(std::max(a.size(), b.size()));
        case Kind::jaro: return jaro(a, b);
        case Kind::jaro_winkler: return winkler(a, b);
        case Kind::ratio: return ratio(a, b);
        case Kind::quick_ratio: return a.empty() || b.empty() ? 0 : ratio(a, b);
        case Kind::partial_ratio: return partial(a, b);
        case Kind::token_sort_ratio: return token_sort(a, b);
        case Kind::token_set_ratio: return token_set(a, b);
        case Kind::token_ratio: return std::max(token_sort(a, b), token_set(a, b));
        case Kind::partial_token_sort_ratio: return part_sort(a, b);
        case Kind::partial_token_set_ratio: return part_set(a, b);
        case Kind::partial_token_ratio: return std::max(part_sort(a, b), part_set(a, b));
        default: return weighted(a, b);
    }
}

}  // namespace slow

inline bool alike(double a, double b) { return std::abs(a - b) < 1e-9; }
inline const char* name_of(Kind kind) {
    static constexpr const char* names[] = {"distance",
                                            "osa_distance",
                                            "damerau_distance",
                                            "indel_distance",
                                            "lcs_length",
                                            "hamming_distance",
                                            "similarity",
                                            "jaro",
                                            "jaro_winkler",
                                            "ratio",
                                            "quick_ratio",
                                            "partial_ratio",
                                            "token_sort_ratio",
                                            "token_set_ratio",
                                            "token_ratio",
                                            "partial_token_sort_ratio",
                                            "partial_token_set_ratio",
                                            "partial_token_ratio",
                                            "weighted_ratio"};
    return names[static_cast<int>(kind)];
}

template <class To>
inline auto as(const String& text) {
    return std::basic_string<To>(text.begin(), text.end());
}
inline bool fits_a_byte(const String& text) {
    return std::all_of(text.begin(), text.end(), [](char16_t c) { return c < 256; });
}

// The edits from the table of distances, of which `most` words are kept at once.
inline std::vector<lm::EditOperation> edits_of_table(const String& a, const String& b, std::size_t most = 100000) {
    std::vector<lm::EditOperation> edits;
    lm::detail::edits_between<false>(
        lm::detail::letters(a), lm::detail::letters(b),
        [&](std::size_t count) {
            edits.resize(count);
            return edits.data();
        },
        most);
    return edits;
}

inline std::vector<String> list(int alphabet, std::size_t size, std::size_t shortest, std::size_t spread) {
    std::vector<String> out;
    while (out.size() < size)
        out.push_back(!out.empty() && below(3) == 0 ? mistype(out[below(out.size())], below(4), alphabet)
                                                    : text(alphabet, shortest + below(spread)));
    return out;
}

constexpr double infinite = std::numeric_limits<double>::infinity();

// The result that scoring every word gives.
template <class Score>
std::vector<std::pair<double, std::size_t>> ranked(const std::vector<String>& words, const String& query,
                                                   double minimum, Score&& score) {
    std::vector<std::pair<double, std::size_t>> all;
    for (std::size_t i = 0; i < words.size(); ++i) {
        const double value = score(query, words[i]);
        if (value >= minimum) all.emplace_back(-value, i);
    }
    std::sort(all.begin(), all.end());
    return all;
}

bool same_ranks(const std::vector<lm::Ranked<char16_t>>& found, const std::vector<std::pair<double, std::size_t>>& all,
                std::size_t count) {
    if (found.size() != std::min(count, all.size())) return false;
    for (std::size_t i = 0; i < found.size(); ++i) {
        if (found[i].index != all[i].second || found[i].score != -all[i].first) return false;
    }
    return true;
}

// Every word's distance from the plain table, closest first and then in list order.
inline std::vector<std::pair<std::size_t, std::size_t>> by_distance(const std::vector<std::u16string>& words,
                                                                    std::u16string_view query, bool swaps) {
    std::vector<std::pair<std::size_t, std::size_t>> all;
    for (std::size_t i = 0; i < words.size(); ++i) all.emplace_back(slow::edits(query, words[i], swaps), i);
    std::sort(all.begin(), all.end());
    return all;
}

inline void check_closest(const std::optional<lm::Match<char16_t>>& found, long long index, long long distance,
                          const char* what, std::size_t where) {
    const bool right = index < 0 ? !found
                                 : found && found->index == static_cast<std::size_t>(index) &&
                                       found->distance == static_cast<std::size_t>(distance);
    expect(right, what, where);
}
