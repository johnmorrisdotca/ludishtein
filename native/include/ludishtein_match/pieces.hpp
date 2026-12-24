// The index that finds the few words of a list that can be close to a query.
#pragma once

#include <cmath>
#include <vector>

#include "words.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// An index for finding every word within `most` edits. A word cut into `most + 1` pieces keeps at least one of them
// whole however `most` edits fall, so only the words that share a piece need comparing (Li et al., "Pass-Join", 2011).
// A swap can break two pieces at once, so with swaps it takes `2 * most + 1` of them, or a search across the cuts. A
// word with fewer characters than that is cut into single ones.
struct Pieces {
    // With fewer words of one length than this, going through them is as fast as looking up pieces.
    static constexpr std::size_t few = 24;
    // A word longer than this is not indexed, so that a huge string cannot leave huge tables behind.
    static constexpr std::size_t too_long = std::size_t{1} << 16;

    std::size_t most = 0, parts = 0;
    unsigned shift = 63;
    // The words with piece number h are at entries[heads[h]] up to entries[heads[h + 1]], as indexes, in order. Their
    // kinds are kept here too, so that most are ruled out without a look at them.
    std::vector<std::uint32_t> heads, entries, kinds;
    // For each length up to `too_long`, one more than where its cuts are. 0 when it is not indexed, because it has few
    // words or because too many of them share a piece. Those are gone through one by one.
    std::vector<std::uint32_t> cuts_at;
    std::vector<std::uint32_t> cuts;

    bool has(std::size_t length) const { return length < cuts_at.size() && cuts_at[length] != 0; }
    // Where each piece of a word of this length starts, and at the end the length itself.
    const std::uint32_t* cuts_of(std::size_t length) const { return cuts.data() + (cuts_at[length] - 1); }

    LUDISHTEIN_INLINE static std::size_t slot(std::uint64_t number, std::size_t length, std::size_t piece,
                                              unsigned by) {
        return static_cast<std::size_t>(
            ((number ^ (length * 0xff51afd7ed558ccdu + piece * 0xc4ceb9fe1a85ec53u)) * 0xbf58476d1ce4e5b9u) >> by);
    }

    template <class C>
    void fill(const Words<C>& words, std::size_t edits, std::size_t into) {
        most = edits;
        parts = into;
        cuts_at.assign(std::min(words.longest, too_long) + 1, 0);
        std::size_t total = 0;
        for (std::size_t length = 1; length < cuts_at.size(); ++length) {
            const std::size_t count = words.starts[length + 1] - words.starts[length];
            if (count < few) continue;
            const std::size_t here = cuts.size() + 1;
            if (!choose_cuts(words, length, std::min(length, parts))) continue;
            cuts_at[length] = static_cast<std::uint32_t>(here);
            total += count * std::min(length, parts);
        }
        if (total == 0) return;
        if (total >= std::numeric_limits<std::uint32_t>::max())
            throw std::length_error("the list is too long for this many edits");
        const unsigned bits = static_cast<unsigned>(std::bit_width(total));
        shift = 64 - bits;
        heads.assign((std::size_t{1} << bits) + 1, 0);
        entries.resize(total);
        kinds.resize(total + together);
        std::vector<std::uint32_t> slots(total);
        std::size_t filled = 0;
        for (std::size_t index = 0; index < words.size(); ++index) {
            const std::size_t length = words.lengths[index];
            if (!has(length)) continue;
            const C* const word = words.word(words.places[index], length);
            const std::uint32_t* const cut = cuts_of(length);
            for (std::size_t piece = 0, pieces = std::min(length, parts); piece < pieces; ++piece) {
                const std::size_t here =
                    slot(Numbers<30>::of(word + cut[piece], cut[piece + 1] - cut[piece]), length, piece, shift);
                slots[filled++] = static_cast<std::uint32_t>(here);
                ++heads[here];
            }
        }
        std::uint32_t sum = 0;
        for (auto& head : heads) head = sum += head;
        // From the last word back, so that the words of each piece end up in order, with heads[h] at the first.
        for (std::size_t index = words.size(); index-- > 0;) {
            const std::size_t length = words.lengths[index];
            if (!has(length)) continue;
            for (std::size_t piece = std::min(length, parts); piece > 0; --piece) {
                const std::uint32_t entry = --heads[slots[--filled]];
                entries[entry] = static_cast<std::uint32_t>(index);
                kinds[entry] = words.kinds[words.places[index]];
            }
        }
    }

private:
    // Finds the positions where words of one length are cut. Even pieces serve most lists. Where they do not, as for
    // order numbers that all begin with INV-2026-, the cuts are placed so that each piece tells words apart about as
    // well as the next. Returns false when the pieces would pick out as many words as there are. Whatever the cuts, the
    // results are the same.
    template <class C>
    bool choose_cuts(const Words<C>& words, std::size_t length, std::size_t pieces) {
        // Words far apart, and at no regular distance, because lists are often regular themselves.
        constexpr std::size_t looked_at = 48;
        const std::size_t count = words.starts[length + 1] - words.starts[length];
        const C* sample[looked_at];
        double at = 0;
        for (const C*& word : sample) {
            at += 0.6180339887498949;
            if (at >= 1) at -= 1;
            word = words.word(words.starts[length] + static_cast<std::size_t>(at * static_cast<double>(count)), length);
        }
        // How well the characters up to each position tell words apart: nothing where all have the same character, and
        // one more each time half as many pairs do.
        constexpr double pairs = looked_at * (looked_at - 1) * 0.5;
        std::vector<double> weight(length + 1, 0.0);
        for (std::size_t i = 0; i < length; ++i) {
            struct Seen {
                std::uint32_t letter, times;
            } seen[128] = {};
            std::size_t same = 0;
            for (const C* const word : sample) {
                const std::uint32_t letter = code(word[i]);
                std::size_t slot = (letter * 0x9e3779b1u) >> 25;
                while (seen[slot].times != 0 && seen[slot].letter != letter) slot = (slot + 1) % 128;
                seen[slot].letter = letter;
                same += seen[slot].times++;
            }
            weight[i + 1] = weight[i] + std::log2((pairs + 0.5) / (static_cast<double>(same) + 0.5));
        }
        std::vector<std::uint32_t> even(pieces + 1, 0), weighed(pieces + 1, 0);
        for (std::size_t piece = 1, place = 0; piece <= pieces; ++piece) {
            even[piece] = static_cast<std::uint32_t>(piece * length / pieces);
            const double wanted = weight[length] * static_cast<double>(piece) / static_cast<double>(pieces);
            ++place;
            // On to the position closest to the weight wanted. At least one character is left for each piece to come.
            while (place < length - (pieces - piece) && weight[place + 1] - wanted < wanted - weight[place]) ++place;
            weighed[piece] = static_cast<std::uint32_t>(piece == pieces ? length : place);
        }
        // The share of the words that the pieces pick out, at every position each may have moved to.
        const auto share_of = [&](const std::vector<std::uint32_t>& cut) {
            double share = 0;
            for (std::size_t piece = 0; piece < pieces; ++piece) {
                share += static_cast<double>(std::min(piece, pieces - 1 - piece) * 2 + 1) *
                         std::exp2(weight[cut[piece]] - weight[cut[piece + 1]]);
            }
            return share;
        };
        const double share = share_of(even), other = share_of(weighed);
        if (std::min(share, other) >= 1) return false;
        // The weights are only an estimate, so the others must be clearly better.
        const auto& best = other < share / 2 ? weighed : even;
        cuts.insert(cuts.end(), best.begin(), best.end());
        return true;
    }
};

// Calls `visit(index, at)` for every word of `length` characters that can be within `pieces.most` edits of a string of
// `n` characters with these numbers and kinds. A word can come up more than once. None is visited from index `end` on,
// which `visit` can lower. `Known` is `pieces.most` where the compiler can know it, which saves a few percent, and
// otherwise 0.
template <std::size_t Known = 0, class C, int Use, class Visit>
LUDISHTEIN_INLINE void search(const Words<C>& words, const Pieces& pieces, const Numbers<Use>& numbers, std::size_t n,
                              std::uint32_t kinds, std::size_t length, bool swaps, const std::size_t& end,
                              Visit&& visit) {
    using Signed = std::ptrdiff_t;
    const std::size_t most = Known != 0 ? Known : pieces.most;
    const std::size_t begin = words.starts[length], count = words.starts[length + 1] - begin;
    const auto seen = [&](std::size_t index) {
        const std::size_t at = words.places[index];
        // Two pieces can get one number, and then a word of another length can turn up.
        if (at - begin < count) visit(index, at);
    };
    // When neither has more characters than there are edits, every word is close enough.
    if (!pieces.has(length) || std::max(n, length) <= most) {
        return each_alike(words.order.data() + begin, words.kinds.data() + begin, count, kinds, most, end, seen);
    }
    const std::uint32_t* const cut = pieces.cuts_of(length);
    const std::size_t parts = std::min(length, pieces.parts);
    const Signed longer = static_cast<Signed>(n) - static_cast<Signed>(length);
    const Signed edits = static_cast<Signed>(most);
    // With one piece more than there are edits, the first whole piece from either end has a broken one for each edit
    // before it. Otherwise what is added before a piece and after it comes to `longer`, in `most` edits at the very
    // most, and a single character may have been swapped with its neighbour as well.
    const bool single = length < pieces.parts;
    const bool exact = !single && parts == most + 1;
    const Signed slack = swaps && single ? edits + 1 : edits;
    const Signed back = -((slack - longer) / 2), forth = (longer + slack) / 2;
    for (std::size_t piece = 0; piece < parts; ++piece) {
        const Signed start = static_cast<Signed>(cut[piece]);
        const Signed size = static_cast<Signed>(cut[piece + 1]) - start;
        const Signed number = static_cast<Signed>(piece);
        const Signed low = std::max<Signed>(0, start + (exact ? std::max(-number, longer - (edits - number)) : back));
        const Signed high = std::min(static_cast<Signed>(n) - size,
                                     start + (exact ? std::min(number, longer + (edits - number)) : forth));
        for (Signed from = low; from <= high; ++from) {
            const std::size_t slot = Pieces::slot(
                numbers(static_cast<std::size_t>(from), static_cast<std::size_t>(size)), length, piece, pieces.shift);
            const std::size_t head = pieces.heads[slot];
            each_alike(pieces.entries.data() + head, pieces.kinds.data() + head, pieces.heads[slot + 1] - head, kinds,
                       most, end, seen);
        }
    }
}

// As `search` in indexes[edits - 1], for the words it misses when a swap counts as one edit and a word is cut into only
// one piece more than there are edits. A swap across the cut between two pieces breaks both of them. Undone in the
// string, it leaves one edit fewer to find, which the index before this one can do. `indexes` has them all, from one
// edit on.
template <class C, class T, class Visit>
void search_across_cuts(const Words<C>& words, const Pieces* const* indexes, std::size_t edits, T* text, std::size_t n,
                        std::uint32_t kinds, std::size_t length, const std::size_t& end, Visit&& visit) {
    using Signed = std::ptrdiff_t;
    const Pieces& pieces = *indexes[edits - 1];
    const Pieces& fewer = *indexes[edits > 1 ? edits - 2 : 0];
    const Signed longer = static_cast<Signed>(n) - static_cast<Signed>(length), others = static_cast<Signed>(edits) - 1;
    const Signed apart = longer < 0 ? -longer : longer;
    if (!pieces.has(length) || length < pieces.parts || std::max(n, length) <= edits || apart > others) return;
    // What is added before the swap moves it, and what is added after it has to come to `longer` together with that.
    const Signed back = std::min<Signed>(0, longer) - (others - apart) / 2,
                 forth = std::max<Signed>(0, longer) + (others - apart) / 2;
    const std::uint32_t* const cut = pieces.cuts_of(length);
    for (std::size_t piece = 1; piece < pieces.parts; ++piece) {
        const Signed at = static_cast<Signed>(cut[piece]);
        for (Signed place = std::max<Signed>(1, at + back), last = std::min(static_cast<Signed>(n) - 1, at + forth);
             place <= last; ++place) {
            if (text[place - 1] == text[place]) continue;
            std::swap(text[place - 1], text[place]);
            {
                const Numbers<31> numbers(Letters<T>(text, n));
                search(words, fewer, numbers, n, kinds, length, true, end, visit);
            }
            if (edits > 1) search_across_cuts(words, indexes, edits - 1, text, n, kinds, length, end, visit);
            std::swap(text[place - 1], text[place]);
        }
    }
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
