// What a Ranker is inside.
#pragma once

#include "bounds.hpp"
#include "sets.hpp"
#include "tables.hpp"
#include "words.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// A list made ready for one measure.
template <class C>
class Choices {
public:
    using Letter = C;

    // `text` is as in Words::fill.
    template <class Get>
    Choices(std::size_t total, Kind kind, bool bytes, Get&& text) : kind_(kind), bytes_(bytes) {
        words_.fill(total, std::forward<Get>(text));
        levels_.reserve(total);
        shortest_.resize(words_.longest + 1);
        const bool in_words = by_words(kind);
        std::vector<Letters<C>> texts;
        if (in_words) texts.reserve(total);
        for (std::size_t length = 0; length <= words_.longest; ++length) {
            shortest_[length] = length;
            for (std::size_t at = words_.starts[length]; at < words_.starts[length + 1]; ++at) {
                const Letters<C> word(words_.word(at, length), length);
                levels_.push_back(Levels::of(word, bytes));
                if (in_words) texts.push_back(word);
            }
        }
        if (only_itself()) exact_.fill(words_);
        sets_.fit(words_.starts[1], total);
        if (!in_words) return;
        phrases_.fill(total, bytes, [&](std::size_t at) { return texts[at]; });
        distinct_.resize(total);
        for (std::size_t at = 0; at < total; ++at) {
            distinct_[at] = static_cast<std::uint32_t>(distinct_size(phrases_[at]));
            std::size_t& least = shortest_[texts[at].size()];
            least = std::min<std::size_t>(least, distinct_[at]);
        }
        if (shares(kind)) hold_words();
    }

    std::size_t size() const { return words_.size(); }

    template <class T>
    std::vector<Scored> search(Letters<T> text, std::size_t count, double minimum) const {
        if (text.size() > longest_text) throw std::length_error("the query is too long");
        if (count == 1 && !text.empty() && only_itself() && minimum <= 100) {
            const std::size_t same = exact_.find(words_, text, Numbers<30>::of(text.data(), text.size()));
            if (same != any) return {{100, same}};
        }
        Best best(count >= size() ? any : count, minimum);
        switch (kind_) {
            case Kind::similarity: look_up<Kind::similarity>(text, best); break;
            case Kind::jaro: look_up<Kind::jaro>(text, best); break;
            case Kind::jaro_winkler: look_up<Kind::jaro_winkler>(text, best); break;
            case Kind::ratio: look_up<Kind::ratio>(text, best); break;
            case Kind::quick_ratio: look_up<Kind::quick_ratio>(text, best); break;
            case Kind::partial_ratio: look_up<Kind::partial_ratio>(text, best); break;
            case Kind::token_sort_ratio: look_up<Kind::token_sort_ratio>(text, best); break;
            case Kind::token_set_ratio: look_up<Kind::token_set_ratio>(text, best); break;
            case Kind::token_ratio: look_up<Kind::token_ratio>(text, best); break;
            case Kind::partial_token_sort_ratio: look_up<Kind::partial_token_sort_ratio>(text, best); break;
            case Kind::partial_token_set_ratio: look_up<Kind::partial_token_set_ratio>(text, best); break;
            case Kind::partial_token_ratio: look_up<Kind::partial_token_ratio>(text, best); break;
            default: look_up<Kind::weighted_ratio>(text, best);
        }
        return best.done();
    }

private:
    Words<C> words_;
    Kind kind_;
    bool bytes_;
    std::vector<Levels> levels_;  // Of the word at each `at`, as are the next two.
    Phrases<C> phrases_;
    std::vector<std::uint32_t> distinct_;
    std::vector<std::size_t> shortest_;  // For each length of string, the least of `distinct_`.
    Exact exact_;
    // The strings that have the word with number h: holders_[heads_[h]] up to holders_[heads_[h + 1]]. Two words that
    // get one number only cost time.
    std::vector<std::uint32_t> heads_, holders_;
    unsigned shift_ = 63;
    Sets sets_;

    const Abreast* lanes_of(std::size_t number, Kind kind) const {
        return sets_.lanes<C>(number, Abreast::longest_for(counted_for(kind)), [&](std::size_t at) {
            if (kind == Kind::token_sort_ratio) return phrases_[at].letters;
            const std::size_t length = words_.length_at(at);
            return Letters<C>(words_.word(at, length), length);
        });
    }

    static const Sets& no_sets() {
        static const Sets none;
        return none;
    }

    // Whether a string scores 100 with itself and with no other.
    bool only_itself() const {
        return kind_ == Kind::ratio || kind_ == Kind::quick_ratio || kind_ == Kind::weighted_ratio;
    }

    template <class T>
    std::size_t slot(Letters<T> word) const {
        return static_cast<std::size_t>(
            ((Numbers<30>::of(word.data(), word.size()) ^ word.size()) * 0xbf58476d1ce4e5b9u) >> shift_);
    }

    template <class Visit>
    void each_word(Visit&& visit) const {
        for (std::size_t at = 0; at < size(); ++at) {
            const Phrase<C> phrase = phrases_[at];
            for (std::size_t i = 0; i < phrase.words.size(); ++i) {
                if (i == 0 || !equal(phrase.word(i - 1), phrase.word(i))) visit(at, slot(phrase.word(i)));
            }
        }
    }
    void hold_words() {
        std::size_t total = 0;
        for (std::size_t at = 0; at < size(); ++at) total += phrases_[at].words.size();
        if (total > std::numeric_limits<std::uint32_t>::max()) throw std::length_error("the list has too many words");
        const unsigned bits = static_cast<unsigned>(std::bit_width(total | 1));
        shift_ = 64 - bits;
        heads_.assign((std::size_t{1} << bits) + 1, 0);
        each_word([&](std::size_t, std::size_t here) { ++heads_[here + 1]; });
        for (std::size_t h = 1; h < heads_.size(); ++h) heads_[h] += heads_[h - 1];
        holders_.resize(heads_.back());
        std::vector<std::uint32_t> next(heads_.begin(), heads_.end() - 1);
        each_word([&](std::size_t at, std::size_t here) { holders_[next[here]++] = static_cast<std::uint32_t>(at); });
    }

    template <Kind K, class T>
    void look_up(Letters<T> text, Best& best) const {
        constexpr double highest = K == Kind::similarity || K == Kind::jaro || K == Kind::jaro_winkler ? 1 : 100;
        constexpr bool in_parts = K == Kind::partial_ratio || K >= Kind::partial_token_sort_ratio;
        constexpr std::uint32_t done = ~std::uint32_t{0};
        const std::size_t total = size();
        Held<T> held(text, bytes_, by_words(K), !only_by_words(K));
        Side<T>& typed = held.side();
        Sizes sizes{text.size(), by_words(K) ? distinct_size(typed.words()) : text.size(), 0, 0};

        constexpr bool laned = in_lanes(K) || K == Kind::token_sort_ratio;
        const Asked<double, 64> asked(laned ? sets_ : no_sets(), 12);
        const auto from_lanes = [&](std::size_t number, double* out) {
            const Abreast* const lanes = lanes_of(number, K);
            if (lanes == nullptr) return false;
            const Letters<T> letters = [&] {
                if constexpr (K == Kind::token_sort_ratio) return typed.words().letters;
                else return text;
            }();
            lanes->template run<counted_for(K)>(letters, [&](const Lanes& group) {
                double values[Abreast::row_bytes];
                from_counts<K == Kind::jaro_winkler       ? Kind::jaro
                            : K == Kind::token_sort_ratio ? Kind::ratio
                                                          : K>(group, letters.size(), values);
                for (std::size_t lane = 0; lane < group.places.size(); ++lane) out[group.places[lane]] = values[lane];
            });
            return true;
        };

        const auto look = [&](std::size_t at, std::size_t length) {
            const std::size_t index = words_.order[at];
            if (!best.may_take(index, highest)) return;
            if constexpr (laned) {
                if (const double* const known = asked(at, from_lanes)) {
                    double score = *known;
                    if constexpr (K == Kind::jaro_winkler)
                        score = winkler(score, text, Letters<C>(words_.word(at, length), length), usual_prefix_weight);
                    best.take(index, score);
                    return;
                }
            }
            const Pattern<C> letters{Letters<C>(words_.word(at, length), length)};
            // A score that is just as high can still win by its index, so this is under it by more than any rounding.
            const double above = std::max(0.0, best.needed - 1e-6);
            if constexpr (by_words(K)) {
                Side<C> side(letters, phrases_[at]);
                best.take(index, score_of<K>(typed, side, above));
            } else {
                Side<C> side(letters, Phrase<C>{});
                best.take(index, score_of<K>(typed, side, above));
            }
        };

        // When several words are wanted, the last of them scores so low that few others are ruled out. It is then
        // faster to go through all of them side by side, from the ones as long as the query to the shorter and the
        // longer ones.
        if constexpr (laned) {
            if (best.wanted() > 1 && best.needed < highest / 2) {
                for (std::size_t at = 0; at < sets_.first(); ++at) look(at, 0);
                const auto look_at_set = [&](std::size_t number, std::size_t length) {
                    if constexpr (K != Kind::token_sort_ratio) {
                        sizes.length = sizes.length_words = length;
                        if (bound<K>(any, sizes) + slack < best.needed) return false;
                    }
                    const std::size_t from = sets_.first() + number * Sets::each,
                                      to = std::min(total, from + Sets::each);
                    double scores[Sets::each];
                    if (!from_lanes(number, scores)) {
                        for (std::size_t at = from; at < to; ++at) look(at, words_.length_at(at));
                        return true;
                    }
                    for (std::size_t at = from; at < to; ++at) {
                        double score = scores[at - from];
                        if constexpr (K == Kind::jaro_winkler) {
                            const std::size_t size = words_.lengths[words_.order[at]];
                            score = winkler(score, text, Letters<C>(words_.word(at, size), size), usual_prefix_weight);
                        }
                        best.take(words_.order[at], score);
                    }
                    return true;
                };
                const std::size_t middle = std::min(words_.starts[std::min(text.size(), words_.longest)], total) -
                                           std::min(sets_.first(), total);
                const std::size_t start = std::min(middle / Sets::each, sets_.size());
                for (std::size_t number = start; number < sets_.size(); ++number) {
                    if (!look_at_set(number,
                                     std::max(text.size(), words_.length_at(sets_.first() + number * Sets::each))))
                        break;
                }
                for (std::size_t number = start; number-- > 0;) {
                    if (!look_at_set(number,
                                     std::min(text.size(),
                                              words_.length_at(sets_.first() + number * Sets::each + Sets::each - 1))))
                        break;
                }
                return;
            }
        }

        const Levels levels = Levels::of(text, bytes_);
        const Room<std::uint32_t, 62> most_common(total);
        std::uint32_t* const common_most = most_common.data();
        for (std::size_t at = 0; at < total; ++at) common_most[at] = levels.common(levels_[at]);

        // The words that share one with the query, highest possible score first.
        if constexpr (shares(K)) {
            struct Sharing {
                double most;
                std::uint32_t at, length;
                bool operator<(const Sharing& other) const { return most < other.most; }
            };
            const Phrase<T>& words = typed.words();
            const Room<std::uint32_t, 63> shared(total);
            std::vector<Sharing> places;
            std::fill_n(shared.data(), total, 0);
            for (std::size_t i = 0; i < words.words.size(); ++i) {
                if (total == 0 || (i > 0 && equal(words.word(i - 1), words.word(i)))) continue;
                const std::size_t here = slot(words.word(i));
                for (std::uint32_t k = heads_[here]; k < heads_[here + 1]; ++k) {
                    if (shared[holders_[k]] == 0) places.push_back({0, holders_[k], 0});
                    shared[holders_[k]] += static_cast<std::uint32_t>(words.words[i].size()) + 1;
                }
            }
            for (Sharing& place : places) {
                const std::size_t length = words_.length_at(place.at);
                sizes.length = length, sizes.length_words = distinct_[place.at];
                place.length = static_cast<std::uint32_t>(length);
                place.most = sharing_bound<K>(shared[place.at] - 1, common_most[place.at], sizes);
                common_most[place.at] = done;
            }
            // Most are never looked at, so they are taken off a heap one by one and not all sorted.
            std::make_heap(places.begin(), places.end());
            for (; !places.empty() && places.front().most + slack >= best.needed; places.pop_back()) {
                std::pop_heap(places.begin(), places.end());
                look(places.back().at, places.back().length);
            }
        }

        // For each length the most characters in common that any word of it has, and the highest score that allows.
        struct Length {
            double highest;
            std::uint32_t length, most;
            bool operator<(const Length& other) const { return highest > other.highest; }
        };
        std::vector<Length> lengths;
        for (std::size_t length = 0; length <= words_.longest && total > 0; ++length) {
            std::uint32_t most = 0;  // One more than it is, so that `done` counts as nothing.
            for (std::size_t at = words_.starts[length]; at < words_.starts[length + 1]; ++at)
                most = std::max(most, common_most[at] + 1);
            if (most == 0) continue;
            sizes.length = length, sizes.length_words = shortest_[length];
            lengths.push_back({bound<K>(most - 1, sizes), static_cast<std::uint32_t>(length), most - 1});
        }
        std::sort(lengths.begin(), lengths.end());
        for (const Length& one : lengths) {
            if (one.highest + slack < best.needed) break;
            const std::size_t length = one.length;
            sizes.length = length, sizes.length_words = shortest_[length];
            // A score that takes long to compute is first compared with the longest common subsequence, which takes
            // much less.
            const auto consider = [&](std::size_t at) {
                if constexpr (in_parts) {
                    if (best.needed > 0) {
                        std::size_t shared = 0;
                        if constexpr (!only_by_words(K))
                            shared = common(typed.text(), Pattern<C>{Letters<C>(words_.word(at, length), length)});
                        if constexpr (by_words(K))
                            shared = std::max(shared, common(typed.words().pattern(), phrases_[at].pattern()));
                        const bool plain = !by_words(K) || !(typed.words().repeats || phrases_[at].repeats);
                        if (plain && bound<K>(shared, sizes) + slack < best.needed) return;
                    }
                }
                look(at, length);
            };
            // First the words with the most characters in common, which raise the score needed, and then the others.
            const std::size_t start = words_.starts[length], stop = words_.starts[length + 1];
            for (std::size_t at = start; at < stop; ++at) {
                if (common_most[at] == one.most) consider(at);
            }
            std::uint32_t least = one.most;
            while (least > 0 && bound<K>(least - 1, sizes) + slack >= best.needed) --least;
            for (std::size_t at = start; at < stop && least < one.most; ++at) {
                if (common_most[at] < least || common_most[at] >= one.most) continue;
                consider(at);
                while (least < one.most && bound<K>(least, sizes) + slack < best.needed) ++least;
            }
        }
    }
};

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
