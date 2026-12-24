// Many strings against one, side by side. Each string has a lane of a vector register to itself, as narrow as its
// length lets it be, and the bit-vector methods of Myers (1999) and Hyyrö (2003, 2004) then go through a whole group of
// them for the price of one.
//
// Several patterns next to each other in one computer word are in Hyyrö, Fredriksson and Navarro, "Increased
// bit-parallelism for approximate and multiple string matching" (2005), and a string to each lane of a vector register
// is in Rognes, "Faster Smith-Waterman database searches with inter-sequence SIMD parallelisation" (2011).
#pragma once

#include <memory>
#include <span>
#include <unordered_map>
#include <vector>

#include "threads.hpp"
#include "vectors.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

// A number for each character that a set of strings has, from 1. 0 is every other character.
class Alphabet {
public:
    std::uint32_t add(std::uint32_t letter) {
        std::uint32_t& number = place(letter);
        if (number == 0) number = ++size_;
        return number;
    }
    LUDISHTEIN_INLINE std::uint32_t operator()(std::uint32_t letter) const {
        const std::uint32_t page = letter >> 8;
        if (page < pages_.size()) return numbers_[pages_[page] + (letter & 255)];
        if (letter < 0x110000) return 0;
        const auto known = beyond_.find(letter);
        return known == beyond_.end() ? 0 : known->second;
    }
    std::uint32_t size() const { return size_; }

private:
    // Characters come in pages of 256. The first page is all zeros, and stands for each that is not there.
    std::vector<std::uint32_t> pages_ = std::vector<std::uint32_t>(1, 256);
    std::vector<std::uint32_t> numbers_ = std::vector<std::uint32_t>(512, 0);
    std::unordered_map<std::uint32_t, std::uint32_t> beyond_;  // For numbers too large to be characters.
    std::uint32_t size_ = 0;

    std::uint32_t& place(std::uint32_t letter) {
        if (letter >= 0x110000) return beyond_[letter];
        const std::uint32_t page = letter >> 8;
        if (page >= pages_.size()) pages_.resize(page + 1, 0);
        if (pages_[page] == 0) {
            pages_[page] = static_cast<std::uint32_t>(numbers_.size());
            numbers_.resize(numbers_.size() + 256, 0);
        }
        return numbers_[pages_[page] + (letter & 255)];
    }
};

enum class Count { edits, swaps, common, jaro };

// What a group of lanes gives: a count for each of its strings, and for Jaro also how many characters are out of order.
struct Lanes {
    std::span<const std::uint32_t> places;  // Which string each lane has,
    const std::uint32_t* sizes;             // and how many characters.
    std::uint32_t counts[256], moved[256];
};

// Strings made ready to be compared with others: put in groups, each group a table with a row for each character.
class Abreast {
public:
    static constexpr std::size_t registers = 4;
    static constexpr std::size_t row_bytes = registers * wide_bytes;
    static constexpr std::size_t longest = 2048;  // Some of the working memory is as large as this makes it.

    static constexpr std::size_t longest_for_jaro = 256;

    static constexpr std::size_t longest_for(Count what) { return what == Count::jaro ? longest_for_jaro : longest; }

    // Every string must have from 1 to `longest` characters, or `longest_for_jaro` when that is to be counted. Strings
    // with very many characters between them need large tables. When those would be over `most_bytes`, nothing is made,
    // and `size()` is 0.
    template <class C>
    explicit Abreast(std::span<const Letters<C>> texts, std::size_t most_bytes = any, unsigned threads = 1)
        : sizes_(texts.size()), order_(texts.size()) {
        std::size_t most = 0;
        for (const auto& text : texts) most = std::max(most, text.size());
        std::vector<std::uint32_t> counts(most + 2, 0);
        for (const auto& text : texts) ++counts[text.size() + 1];
        for (std::size_t length = 0; length <= most; ++length) counts[length + 1] += counts[length];
        for (std::size_t i = 0; i < texts.size(); ++i) {
            const std::uint32_t at = counts[texts[i].size()]++;
            order_[at] = static_cast<std::uint32_t>(i);
            sizes_[at] = static_cast<std::uint32_t>(texts[i].size());
        }
        for (const auto& text : texts) {
            for (const C letter : text) alphabet_.add(code(letter));
        }
        const std::size_t rows = alphabet_.size() + 1;
        std::size_t used = 0;
        for (std::size_t at = 0; at < texts.size();) {
            Group group{at, 0, 8, 1, used};
            // As narrow as the shortest one left can have it, as long as that fills the lanes or nearly so.
            std::size_t n = sizes_[at];
            for (;;) {
                group.bits = n <= 8 ? 8 : n <= 16 ? 16 : n <= 32 ? 32 : 64;
                group.words = (n + 63) / 64;
                const std::size_t fits = group.bits < 64 ? group.bits : group.words * 64;
                const std::size_t free = std::min(texts.size() - at, row_bytes * 8 / group.bits);
                group.count = 0;
                while (group.count < free && sizes_[at + group.count] <= fits) ++group.count;
                const std::size_t next = at + group.count;
                if (group.count * 4 >= free * 3 || group.bits == 64 || next == texts.size()) break;
                n = fits + 1;
            }
            used += (rows + 1) * group.words * row_bytes;
            at += group.count;
            groups_.push_back(group);
        }
        if (used > most_bytes) {
            groups_.clear(), order_.clear();
            return;
        }
        bits_ = std::make_unique_for_overwrite<Chunk[]>(used / wide_bytes);
        shared_out(groups_.size(), 1, threads, [&](std::size_t from, std::size_t to) {
            for (const Group& group : std::span<const Group>(groups_).subspan(from, to - from)) {
                switch (group.bits) {
                    case 8: fill<std::uint8_t>(group, texts); break;
                    case 16: fill<std::uint16_t>(group, texts); break;
                    case 32: fill<std::uint32_t>(group, texts); break;
                    default: fill<std::uint64_t>(group, texts);
                }
            }
        });
    }

    std::size_t size() const { return order_.size(); }

    // Calls `use` with the counts of each group of strings against `other`, for one of `parts` parts of the groups.
    template <Count What, class C, class Use>
    void run(Letters<C> other, Use&& use, std::size_t part = 0, std::size_t parts = 1) const {
        const Room<std::uint32_t, 40> numbers(other.size());
        for (std::size_t j = 0; j < other.size(); ++j) numbers[j] = alphabet_(code(other[j]));
        Lanes out;
        for (std::size_t g = groups_.size() * part / parts; g < groups_.size() * (part + 1) / parts; ++g) {
            const Group& group = groups_[g];
            out.places = std::span<const std::uint32_t>(order_).subspan(group.first, group.count);
            out.sizes = sizes_.data() + group.first;
            switch (group.bits) {
                case 8: one_word<What, std::uint8_t>(group, numbers.data(), other.size(), out); break;
                case 16: one_word<What, std::uint16_t>(group, numbers.data(), other.size(), out); break;
                case 32: one_word<What, std::uint32_t>(group, numbers.data(), other.size(), out); break;
                default:
                    if (group.words == 1) one_word<What, std::uint64_t>(group, numbers.data(), other.size(), out);
                    else if constexpr (What == Count::jaro)
                        pair_up<std::uint64_t, false>(group, numbers.data(), other.size(), out);
                    else many_words<What>(group, numbers.data(), other.size(), out);
            }
            use(std::as_const(out));
        }
    }

private:
    struct Group {
        std::size_t first, count;
        std::size_t bits;   // How wide a lane is,
        std::size_t words;  // and how many of them a string takes when they are 64 bits.
        std::size_t table;
    };
    struct alignas(wide_bytes) Chunk {
        unsigned char bytes[wide_bytes];
    };

    std::vector<std::uint32_t> sizes_, order_;  // From the shortest string to the longest.
    Alphabet alphabet_;
    std::vector<Group> groups_;
    std::unique_ptr<Chunk[]> bits_;

    unsigned char* table(const Group& group) const {
        return reinterpret_cast<unsigned char*>(bits_.get()) + group.table;
    }

    // A row for each character, with a bit for each place that has it in a string. After those, one with a bit for each
    // place that a string has at all.
    template <class T, class C>
    void fill(const Group& group, std::span<const Letters<C>> texts) {
        constexpr std::size_t bits = sizeof(T) * 8;
        const auto mark = [](unsigned char* row, std::size_t lane, std::uint64_t places) {
            T value;
            std::memcpy(&value, row + lane * sizeof(T), sizeof(T));
            value = static_cast<T>(value | places);
            std::memcpy(row + lane * sizeof(T), &value, sizeof(T));
        };
        unsigned char* const table = this->table(group);
        unsigned char* const all = table + (alphabet_.size() + 1) * group.words * row_bytes;
        std::memset(table, 0, (alphabet_.size() + 2) * group.words * row_bytes);
        for (std::size_t lane = 0; lane < group.count; ++lane) {
            const auto text = texts[order_[group.first + lane]];
            for (std::size_t i = 0; i < text.size(); ++i)
                mark(table + (alphabet_(code(text[i])) * group.words + i / bits) * row_bytes, lane,
                     std::uint64_t{1} << i % bits);
            for (std::size_t i = 0; i < text.size(); i += bits)
                mark(all + i / bits * row_bytes, lane, low_bits(text.size() - i));
        }
    }

    const unsigned char* all_places(const Group& group) const {
        return table(group) + (alphabet_.size() + 1) * group.words * row_bytes;
    }

    // Adds up what the lanes hold: `up` less `down`, for the positions that each string has, on top of what is in
    // `counts`.
    template <class T, bool Signed>
    void finish(const Group& group, const Wide<T>* up, const Wide<T>* down, std::size_t word,
                std::uint32_t* counts) const {
        constexpr std::size_t lanes = row_bytes / sizeof(T);
        T places[lanes], rows[lanes];
        std::memcpy(places, all_places(group) + word * row_bytes, row_bytes);
        std::memcpy(rows, up, row_bytes);
        for (std::size_t lane = 0; lane < lanes; ++lane)
            counts[lane] += static_cast<std::uint32_t>(std::popcount(static_cast<T>(rows[lane] & places[lane])));
        if constexpr (Signed) {
            std::memcpy(rows, down, row_bytes);
            for (std::size_t lane = 0; lane < lanes; ++lane)
                counts[lane] -= static_cast<std::uint32_t>(std::popcount(static_cast<T>(rows[lane] & places[lane])));
        }
    }

    // As jaro_one_word in measures.hpp. Which of two strings has its characters gone through makes no difference to the
    // pairs.
    template <class T, bool OneWord>
    void pair_up(const Group& group, const std::uint32_t* text, std::size_t m, Lanes& out) const {
        using V = Wide<T>;
        constexpr std::size_t lanes = row_bytes / sizeof(T), bits = sizeof(T) * 8;
        constexpr std::size_t most = OneWord ? 1 : longest_for_jaro / 64;
        const std::size_t words = OneWord ? 1 : group.words;
        const unsigned char* const table = this->table(group);
        const auto range_of = [](std::size_t longer) { return longer > 3 ? longer / 2 - 1 : 0; };
        // `reach` has the positions close enough to the character at hand. It moves up a position for each character,
        // and gets a new lowest one as long as the character is no further along than the range. `grows` has a bit for
        // each time that happens for the strings longer than this one, and the others have a range in common.
        const std::size_t usual = range_of(m);
        T first[most][lanes] = {}, more[most][lanes] = {}, shorter[lanes] = {};
        for (std::size_t lane = 0; lane < group.count; ++lane) {
            const std::size_t n = out.sizes[lane], range = range_of(std::max(n, m));
            for (std::size_t w = 0; w < words; ++w) {
                const std::size_t before = w * bits;
                first[w][lane] = static_cast<T>(low_bits(range + 1 > before ? range + 1 - before : 0));
                if (n > m) more[w][lane] = static_cast<T>(low_bits(range > before ? range - before : 0));
            }
            shorter[lane] = n > m ? 0 : 1;
        }
        V reach[most][registers], grows[most][registers], open[most][registers], common[registers], moved[registers];
        const auto part = [](const T* from, std::size_t r) {
            return load<T>(reinterpret_cast<const unsigned char*>(from) + r * wide_bytes);
        };
        const V one = every<T>(1), none = every<T>(0);
        for (std::size_t r = 0; r < registers; ++r) {
            for (std::size_t w = 0; w < words; ++w)
                reach[w][r] = part(first[w], r), grows[w][r] = part(more[w], r), open[w][r] = ~none;
            common[r] = part(shorter, r), moved[r] = none;
        }
        const std::size_t last = std::min(m, words * bits + range_of(std::max(words * bits, m)));
        const Room<V, 41> taken(last * registers);
        for (std::size_t j = 0; j < last; ++j) {
            const unsigned char* const row = table + text[j] * words * row_bytes;
            for (std::size_t r = 0; r < registers; ++r) {
                V found = none, enters = (grows[0][r] & one) | (j < usual ? common[r] : none);
                for (std::size_t w = 0; w < words; ++w) {
                    const V can = load<T>(row + w * row_bytes + r * wide_bytes) & open[w][r] & reach[w][r];
                    V took = can & (none - can);
                    if constexpr (!OneWord) took = took & ~filled<T>(found);
                    found = found | took;
                    open[w][r] = open[w][r] ^ took;
                    const V leaves = reach[w][r] >> static_cast<int>(bits - 1);
                    reach[w][r] = (reach[w][r] + reach[w][r]) | enters;
                    enters = leaves;
                    grows[w][r] = grows[w][r] >> 1;
                    if (w + 1 < words) grows[w][r] = grows[w][r] | (grows[w + 1][r] << static_cast<int>(bits - 1));
                }
                taken[j * registers + r] = found;
            }
        }
        for (std::size_t lane = 0; lane < lanes; ++lane) out.counts[lane] = 0;
        for (std::size_t w = 0; w < words; ++w) {
            for (std::size_t r = 0; r < registers; ++r) open[w][r] = ~open[w][r];
            finish<T, false>(group, open[w], &none, w, out.counts);
        }
        // The characters that have partners, in order, against the positions taken, in order.
        for (std::size_t j = 0; j < last; ++j) {
            const unsigned char* const row = table + text[j] * words * row_bytes;
            for (std::size_t r = 0; r < registers; ++r) {
                V due = filled<T>(taken[j * registers + r]);
                for (std::size_t w = 0; w < words; ++w) {
                    const V next = open[w][r] & (none - open[w][r]) & due;
                    if constexpr (!OneWord) due = due & ~filled<T>(next);
                    open[w][r] = open[w][r] ^ next;
                    moved[r] = moved[r] - filled<T>(next & ~load<T>(row + w * row_bytes + r * wide_bytes));
                }
            }
        }
        T sums[lanes];
        std::memcpy(sums, moved, sizeof(sums));
        for (std::size_t lane = 0; lane < lanes; ++lane) out.moved[lane] = static_cast<std::uint32_t>(sums[lane]);
    }

    template <Count What, class T>
    void one_word(const Group& group, const std::uint32_t* text, std::size_t m, Lanes& out) const {
        if constexpr (What == Count::jaro) return pair_up<T, true>(group, text, m, out);
        const unsigned char* const table = this->table(group);
        const std::uint32_t base = What == Count::common ? 0 : static_cast<std::uint32_t>(m);
        for (std::size_t lane = 0; lane < row_bytes / sizeof(T); ++lane) out.counts[lane] = base;
        Wide<T> rises[registers], falls[registers], across[registers], before[registers];
        for (std::size_t r = 0; r < registers; ++r)
            rises[r] = across[r] = every<T>(static_cast<T>(~T{0})), falls[r] = before[r] = every<T>(0);
        const Wide<T> none = every<T>(0);
        for (std::size_t j = 0; j < m; ++j) {
            const unsigned char* const row = table + text[j] * row_bytes;
            for (std::size_t r = 0; r < registers; ++r) {
                const Wide<T> same = load<T>(row + r * wide_bytes);
                if constexpr (What == Count::common) {
                    const Wide<T> both = rises[r] & same;
                    rises[r] = (rises[r] + both) | (rises[r] - both);
                } else {
                    Wide<T> ends = same;
                    if constexpr (What == Count::swaps) {
                        const Wide<T> free = ~across[r] & same;
                        ends = ends | ((free + free) & before[r]);
                        before[r] = same;
                    }
                    const Wide<T> sum = (same & rises[r]) + rises[r];
                    const Wide<T> diagonal = ends | falls[r];
                    const Wide<T> still = ~(falls[r] + falls[r]);
                    if constexpr (What == Count::swaps) across[r] = (sum ^ rises[r]) | diagonal;
                    const Wide<T> minus = rises[r] & ~(sum & ~ends);
                    Wide<T> level = sum | (rises[r] | ends);
                    level = level + level;
                    rises[r] = (minus + minus) | (level & (still & ~diagonal));
                    falls[r] = diagonal & ~(level & still);
                }
            }
        }
        if constexpr (What == Count::common) {
            for (std::size_t r = 0; r < registers; ++r) rises[r] = ~rises[r];
            finish<T, false>(group, rises, &none, 0, out.counts);
        } else {
            finish<T, true>(group, rises, falls, 0, out.counts);
        }
    }

    template <Count What>
    void many_words(const Group& group, const std::uint32_t* text, std::size_t m, Lanes& out) const {
        using T = std::uint64_t;
        using V = Wide<T>;
        constexpr std::size_t most = (longest + 63) / 64;
        const std::size_t words = group.words;
        const unsigned char* const table = this->table(group);
        const std::uint32_t base = What == Count::common ? 0 : static_cast<std::uint32_t>(m);
        for (std::size_t lane = 0; lane < row_bytes / sizeof(T); ++lane) out.counts[lane] = base;
        V rises[most][registers], falls[most][registers], across[most][registers], before[most][registers];
        const V one = every<T>(1), none = every<T>(0);
        for (std::size_t w = 0; w < words; ++w) {
            for (std::size_t r = 0; r < registers; ++r)
                rises[w][r] = across[w][r] = ~none, falls[w][r] = before[w][r] = none;
        }
        for (std::size_t j = 0; j < m; ++j) {
            const unsigned char* const rows = table + text[j] * words * row_bytes;
            V up[registers], down[registers], open[registers];
            for (std::size_t r = 0; r < registers; ++r) up[r] = one, down[r] = open[r] = none;
            for (std::size_t w = 0; w < words; ++w) {
                for (std::size_t r = 0; r < registers; ++r) {
                    const V same = load<T>(rows + w * row_bytes + r * wide_bytes);
                    const V rise = rises[w][r];
                    if constexpr (What == Count::common) {
                        // `down` is what the sum of the word before carried.
                        const V both = rise & same;
                        const V sum = rise + both + down[r];
                        down[r] = ((rise & both) | ((rise | both) & ~sum)) >> 63;
                        rises[w][r] = sum | (rise - both);
                    } else {
                        const V fall = falls[w][r];
                        const V seen = same | down[r];
                        V ends = seen;
                        if constexpr (What == Count::swaps) {
                            const V free = ~across[w][r] & same;
                            ends = ends | ((free + free + open[r]) & before[w][r]);
                            open[r] = free >> 63;
                            before[w][r] = same;
                        }
                        const V level = (((seen & rise) + rise) ^ rise) | ends | fall;
                        if constexpr (What == Count::swaps) across[w][r] = level;
                        const V plus = fall | ~(level | rise);
                        const V minus = level & rise;
                        const V plus_down = plus + plus + up[r];
                        const V minus_down = minus + minus + down[r];
                        up[r] = plus >> 63;
                        down[r] = minus >> 63;
                        rises[w][r] = minus_down | ~(level | plus_down);
                        falls[w][r] = plus_down & level;
                    }
                }
            }
        }
        for (std::size_t w = 0; w < words; ++w) {
            if constexpr (What == Count::common) {
                for (std::size_t r = 0; r < registers; ++r) rises[w][r] = ~rises[w][r];
                finish<T, false>(group, rises[w], &none, w, out.counts);
            } else {
                finish<T, true>(group, rises[w], falls[w], w, out.counts);
            }
        }
    }
};

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
