// What a Matcher is inside.
#pragma once

#include <atomic>
#include <memory>

#include "near.hpp"
#include "pieces.hpp"
#include "sets.hpp"
#include "threads.hpp"
#include "typed.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// What a Matcher is inside. The list may be held in narrower characters than the queries come in.
template <class C>
class Lookup {
public:
    // `text` is as in Words::fill. The index for up to `prepared` edits is made at once.
    template <class Get>
    Lookup(std::size_t total, bool swaps, std::size_t prepared, Get&& text) : swaps_(swaps) {
        words_.fill(total, std::forward<Get>(text));
        sets_.fit(words_.starts[1], total);
        deepest_ = swaps_ && total < many ? 2 : swaps_ ? 3 : deepest;
        if (prepared > 0) std::call_once(exact_made_, [this] { exact_.fill(words_); }), one();
        if (prepared > 1) two();
        for (std::size_t edits = 3; edits <= std::min(prepared, deepest_); ++edits) extend(edits);
    }
    Lookup(const Lookup&) = delete;
    Lookup& operator=(const Lookup&) = delete;

    std::size_t size() const { return words_.size(); }

    template <class T>
    Found closest(Letters<T> text, std::size_t max_distance) const {
        const std::size_t n = text.size();
        const std::size_t longest = words_.longest;
        const std::size_t most = std::min(max_distance, std::max(n, longest));
        const Numbers<30> numbers(text);
        std::call_once(exact_made_, [this] { exact_.fill(words_); });
        if (const std::size_t index = exact_.find(words_, text, numbers(0, n)); index != any) return {index, 0};
        if (most == 0 || size() == 0) return {};

        const std::uint32_t kinds = kinds_of(text.data(), n);
        Typed<T> typed(text, swaps_);
        const Packed<C> in_register(text);
        // The first word found. None is closer, or an earlier search would have found it.
        std::size_t best = any;
        const std::size_t few = std::min<std::size_t>(most, 2);
        for (std::size_t limit = words_.possible(kinds, few) ? 1 : 3; limit <= few; ++limit) {
            const Pieces& pieces = limit == 1 ? one() : two();
            for (std::size_t length = n > limit ? n - limit : 0, last = std::min(longest, n + limit); length <= last;
                 ++length) {
                const auto look = [&]<std::size_t Edits>(std::integral_constant<std::size_t, Edits>, auto&& is_close) {
                    const auto visit = [&](std::size_t index, std::size_t at) {
                        if (is_close(words_.word(at, length))) best = index;
                    };
                    detail::search<Edits>(words_, pieces, numbers, n, kinds, length, swaps_, best, visit);
                    if (swaps_) across_cuts(limit, text, kinds, length, best, visit);
                };
                if (!in_register.fits(length))
                    look(std::integral_constant<std::size_t, 0>(),
                         [&](const C* word) { return typed.edits(word, length, limit) <= limit; });
                else if (limit == 1)
                    look(std::integral_constant<std::size_t, 1>(),
                         [&](const C* word) { return in_register.template within<1>(word, length, swaps_); });
                else
                    look(std::integral_constant<std::size_t, 2>(),
                         [&](const C* word) { return in_register.template within<2>(word, length, swaps_); });
            }
            if (best != any) return {best, limit};
        }
        if (most <= 2) return {};

        return beyond_two_edits(typed, kinds, most);
    }

    template <class T>
    std::vector<Found> search(Letters<T> text, std::size_t count, std::size_t max_distance) const {
        const std::size_t n = text.size();
        const std::size_t longest = words_.longest;
        const std::size_t most = std::min(max_distance, std::max(n, longest));
        std::vector<Found> out;
        if (size() == 0) return out;
        const Numbers<30> numbers(text);
        const std::uint32_t kinds = kinds_of(text.data(), n);
        Typed<T> typed(text, swaps_);
        const Asked<std::uint32_t, 66> asked(sets_, enough_of_set);

        using One = std::pair<std::size_t, std::size_t>;  // Distance, then index.
        std::vector<One> found;
        // Several words are seldom all within 3 edits, and with swaps that index is too slow to be tried in vain.
        const std::size_t deep = swaps_ && most > deepest_ ? 2 : deepest_;
        std::size_t searched = 0, met = 0;
        // When every word is wanted, there is no need to begin with the closest.
        for (std::size_t limit = count < size() || most > deep ? 1 : std::max<std::size_t>(most, 1);
             limit <= std::min(most, deep) && found.size() < count && !(most > deep && too_many(met)); ++limit) {
            const Pieces* const pieces = limit == 1 ? &one() : limit == 2 ? &two() : beyond_two(limit);
            if (pieces == nullptr) break;
            found.clear();
            for (std::size_t length = n > limit ? n - limit : 0, last = std::min(longest, n + limit); length <= last;
                 ++length) {
                if (words_.none_of(length)) continue;
                compare(
                    typed, asked, length, limit,
                    [&](auto&& put) {
                        const auto visit = [&](std::size_t, std::size_t at) { ++met, put(at); };
                        detail::search(words_, *pieces, numbers, n, kinds, length, swaps_, any, visit);
                        if (swaps_) across_cuts(limit, text, kinds, length, any, visit);
                    },
                    [&](std::size_t at, std::size_t edits) { found.emplace_back(edits, words_.order[at]); });
            }
            // A word can come up more than once.
            std::sort(found.begin(), found.end());
            found.erase(std::unique(found.begin(), found.end()), found.end());
            searched = limit;
        }
        if (found.size() < count && (searched == 0 || most > searched)) {
            // A heap with the worst of the words held on top, which sets the limit once enough are held.
            found.clear();
            std::size_t limit = most;
            go_through(typed, asked, kinds, limit, any, [&](std::size_t at, std::size_t edits) {
                const One one{edits, words_.order[at]};
                if (found.size() == count) {
                    if (!(one < found.front())) return;
                    std::pop_heap(found.begin(), found.end());
                    found.back() = one;
                } else {
                    found.push_back(one);
                }
                std::push_heap(found.begin(), found.end());
                if (found.size() == count) limit = found.front().first;
            });
        }
        std::sort(found.begin(), found.end());
        if (found.size() > count) found.resize(count);
        out.reserve(found.size());
        for (const auto& [edits, index] : found) out.push_back({index, edits});
        return out;
    }

private:
    // No index is made for more edits than this: the pieces get smaller each time, and more words share them.
    static constexpr std::size_t deepest = 5;
    // The index for 3, 4 or 5 edits is made when this many lookups have needed it. Before that, going through the list
    // costs less than making it.
    static constexpr std::size_t enough = 10;
    // With swaps there is so much more to look up that an index for 3 edits only pays for a list of this many words.
    static constexpr std::size_t many = 16000;
    // So many words of a set are compared alone before the whole set is.
    static constexpr std::size_t enough_of_set = 24;

    Words<C> words_;
    bool swaps_;
    std::size_t deepest_;
    // Each of these is made when the first question comes that needs it.
    mutable std::once_flag exact_made_, one_made_, two_made_;
    mutable Exact exact_;
    mutable Pieces one_, two_;
    // Those for 3 edits and more. Whoever finds a pointer here can use the index behind it, which never changes again.
    mutable std::unique_ptr<const Pieces> kept_[deepest - 2];
    mutable std::atomic<const Pieces*> more_[deepest - 2] = {};
    mutable std::atomic<std::size_t> missed_[deepest - 2] = {};
    Sets sets_;

    // Whether so many words shared a piece that it is better to go through the list than to look for one edit more,
    // when that is what it may come to in the end.
    bool too_many(std::size_t met) const { return met > size() / 8; }

    const Pieces& one() const {
        std::call_once(one_made_, [this] { one_.fill(words_, 1, 2); });
        return one_;
    }
    const Pieces& two() const {
        std::call_once(two_made_, [this] { two_.fill(words_, 2, 3); });
        return two_;
    }
    // The index for 3 edits or more, or nothing when it is not made. Exactly one lookup is the one that makes it, and
    // none waits.
    const Pieces* beyond_two(std::size_t edits) const {
        if (const Pieces* const pieces = more_[edits - 3].load(std::memory_order_acquire)) return pieces;
        std::atomic<std::size_t>& missed = missed_[edits - 3];
        if (missed.load(std::memory_order_relaxed) >= enough ||
            missed.fetch_add(1, std::memory_order_relaxed) + 1 != enough)
            return nullptr;
        try {
            return extend(edits);
        } catch (const std::exception&) {
            return nullptr;  // Without room for it, the list is gone through as before.
        }
    }
    const Pieces* extend(std::size_t edits) const {
        auto pieces = std::make_unique<Pieces>();
        pieces->fill(words_, edits, edits + 1);
        kept_[edits - 3] = std::move(pieces);
        more_[edits - 3].store(kept_[edits - 3].get(), std::memory_order_release);
        return kept_[edits - 3].get();
    }

    template <class T, class Visit>
    void across_cuts(std::size_t edits, Letters<T> text, std::uint32_t kinds, std::size_t length,
                     const std::size_t& end, Visit&& visit) const {
        const Pieces* const indexes[3] = {&one(), edits > 1 ? &two() : nullptr,
                                          edits > 2 ? more_[0].load(std::memory_order_acquire) : nullptr};
        const Room<T, 32> copy(text.size() + 1);
        std::copy(text.begin(), text.end(), copy.data());
        search_across_cuts(words_, indexes, edits, copy.data(), text.size(), kinds, length, end, visit);
    }

    // Calls `visit(length)` for the lengths within `limit` of `n`, the closest first, so that a close word lowers the
    // limit early.
    template <class Visit>
    void by_length(std::size_t n, const std::size_t& limit, Visit&& visit) const {
        for (std::size_t gap = 0; gap <= limit; ++gap) {
            if (gap <= n && n - gap <= words_.longest) visit(n - gap);
            if (gap != 0 && n + gap <= words_.longest) visit(n + gap);
            if (gap >= n && n + gap >= words_.longest) break;
        }
    }

    // The closest word when none is within two edits.
    template <class T>
    Found beyond_two_edits(Typed<T>& typed, std::uint32_t kinds, std::size_t most) const {
        const Letters<T> text = typed.text();
        const Numbers<30> numbers(text);
        const std::size_t n = text.size();
        std::size_t best = any;
        const Asked<std::uint32_t, 66> asked(sets_, enough_of_set);
        std::size_t searched = 2, met = 0;
        for (; searched < std::min(most, deepest_) && !(most > deepest_ && too_many(met)); ++searched) {
            const std::size_t limit = searched + 1;
            const Pieces* const pieces = beyond_two(limit);
            if (pieces == nullptr) break;
            if (!words_.possible(kinds, limit)) continue;
            for (std::size_t length = n > limit ? n - limit : 0, last = std::min(words_.longest, n + limit);
                 length <= last; ++length) {
                if (words_.none_of(length)) continue;
                compare(
                    typed, asked, length, limit,
                    [&](auto&& put) {
                        const auto visit = [&](std::size_t, std::size_t at) { ++met, put(at); };
                        detail::search(words_, *pieces, numbers, n, kinds, length, swaps_, best, visit);
                        if (swaps_) across_cuts(limit, text, kinds, length, best, visit);
                    },
                    [&](std::size_t at, std::size_t) { best = std::min<std::size_t>(best, words_.order[at]); });
            }
            if (best != any) return {best, limit};
        }
        if (most <= searched) return {};

        // Every word that may be close enough. One as far off as the best so far only wins by coming earlier in the
        // list, and once the best is as close as any can be now, only the earlier ones are left to look at.
        Found found;
        std::size_t limit = most, end = any;
        go_through(typed, asked, kinds, limit, end, [&](std::size_t at, std::size_t edits) {
            const std::size_t index = words_.order[at];
            if (edits < limit || (edits == limit && index < found.index)) found = {index, edits}, limit = edits;
            if (found.distance == searched + 1) end = found.index;
        });
        return found;
    }

    // The distance to every word of a set at once, or false where that would not pay.
    template <class T>
    bool from_lanes(Letters<T> text, std::size_t number, std::uint32_t* out) const {
        const Abreast* const lanes = sets_.lanes<C>(number, Abreast::longest, [&](std::size_t at) {
            const std::size_t length = words_.length_at(at);
            return Letters<C>(words_.word(at, length), length);
        });
        if (lanes == nullptr || text.size() > longest_text) return false;
        const auto put = [&](const Lanes& group) {
            for (std::size_t lane = 0; lane < group.places.size(); ++lane) out[group.places[lane]] = group.counts[lane];
        };
        if (swaps_) lanes->run<Count::swaps>(text, put);
        else lanes->run<Count::edits>(text, put);
        std::fill(out + lanes->size(), out + Sets::each, 0);  // The last set may have fewer words than the others.
        return true;
    }

    // Calls `take(at, edits)` for each word of one length that `each` puts forward and that is within `limit` edits,
    // which `take` can lower. They are compared four at a time.
    template <class T, class Each, class Take>
    LUDISHTEIN_INLINE void by_fours(Typed<T>& typed, std::size_t length, const std::size_t& limit, Each&& each,
                                    Take&& take) const {
        const std::size_t n = typed.text().size();
        const auto check = [&](std::size_t at, std::size_t edits) {
            if (edits <= limit) take(at, edits);
        };
        std::size_t waiting[4], held = 0;
        each([&](std::size_t at) {
            if (n == 0 || n > 64) return check(at, typed.edits(words_.word(at, length), length, limit));
            waiting[held++] = at;
            if (held < 4) return;
            held = 0;
            const C* const four[4] = {words_.word(waiting[0], length), words_.word(waiting[1], length),
                                      words_.word(waiting[2], length), words_.word(waiting[3], length)};
            std::size_t edits[4];
            typed.edits_of_four(four, length, limit, edits);
            for (int i = 0; i < 4; ++i) check(waiting[i], edits[i]);
        });
        for (std::size_t i = 0; i < held; ++i)
            check(waiting[i], typed.edits(words_.word(waiting[i], length), length, limit));
    }

    // The same for words that an index picks out. Where many of one set are asked for, the whole set is compared side
    // by side.
    template <class T, class Known, class Each, class Take>
    LUDISHTEIN_INLINE void compare(Typed<T>& typed, const Known& asked, std::size_t length, const std::size_t& limit,
                                   Each&& each, Take&& take) const {
        const auto fill = [&](std::size_t number, std::uint32_t* out) { return from_lanes(typed.text(), number, out); };
        by_fours(
            typed, length, limit,
            [&](auto&& put) {
                each([&](std::size_t at) {
                    const std::uint32_t* const known = asked(at, fill);
                    if (known == nullptr) put(at);
                    else if (*known <= limit) take(at, *known);
                });
            },
            take);
    }

    // The same for every word that may be within `limit` edits. Those from index `end` on, which `take` can lower as
    // well, may be left out.
    template <class T, class Known, class Take>
    void go_through(Typed<T>& typed, const Known& asked, std::uint32_t kinds, const std::size_t& limit,
                    const std::size_t& end, Take&& take) const {
        const auto fill = [&](std::size_t number, std::uint32_t* out) { return from_lanes(typed.text(), number, out); };
        by_length(typed.text().size(), limit, [&](std::size_t length) {
            by_fours(
                typed, length, limit,
                [&](auto&& put) {
                    // Each step stays inside one set.
                    for (std::size_t from = words_.starts[length], stop = words_.starts[length + 1], next;
                         from < stop && words_.order[from] < end; from = next) {
                        next = std::min(stop, from + together - (from - sets_.first()) % together);
                        const std::uint32_t here = (std::uint32_t{1} << (next - from)) - 1;
                        const std::uint32_t* known = length == 0 ? nullptr : asked.now(from);
                        std::uint32_t kept = 0;
                        if (known == nullptr) {
                            kept = may_be_within_any(kinds, words_.kinds.data() + from, limit) & here;
                            if (kept == 0) continue;
                            if (length != 0) known = asked.some(from, static_cast<unsigned>(ones(kept)), fill);
                        }
                        if (known != nullptr) {
                            kept = 0;
                            const auto most = static_cast<std::uint32_t>(
                                std::min<std::size_t>(limit, std::numeric_limits<std::uint32_t>::max()));
                            for (std::size_t i = 0; i < together; ++i)
                                kept |= static_cast<std::uint32_t>(known[i] <= most) << i;
                            for (kept &= here; kept != 0; kept &= kept - 1) {
                                const auto i = static_cast<std::size_t>(std::countr_zero(kept));
                                if (known[i] <= limit) take(from + i, known[i]);
                            }
                            continue;
                        }
                        for (; kept != 0; kept &= kept - 1)
                            put(from + static_cast<std::size_t>(std::countr_zero(kept)));
                    }
                },
                take);
        });
    }
};

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
