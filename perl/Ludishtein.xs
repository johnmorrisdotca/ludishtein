// The XS part of Text::Ludishtein: Perl strings in, the C++ library in the middle, Perl values out.
//
// Every XSUB works in two steps. First all that can run Perl code or die (tied and overloaded values, bad arguments)
// is done while no C++ object exists. Then the C++ work runs inside a try block, and an exception becomes a Perl
// exception after the block is left, so that nothing is skipped by the jump.

// The C++ headers come before those of Perl, whose macros have ordinary names.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <math.h>  // Before Perl on Windows, whose isnan is a macro that this header could not live with.
#include <memory>
#include <string>
#include <variant>
#include <vector>

#include "ludishtein.hpp"

#define PERL_NO_GET_CONTEXT
// Perl on Windows would otherwise rename read, free and other names that C++ code uses.
#define NO_XSLOCKS
#include "EXTERN.h"
#include "perl.h"
#include "XSUB.h"

namespace lm = ludishtein;
namespace ld = ludishtein::detail;

#define LUD_TRY           \
    char failure[200];    \
    failure[0] = '\0';    \
    try {
#define LUD_CATCH                                                                  \
    }                                                                              \
    catch (const std::bad_alloc&) { my_snprintf(failure, sizeof failure, "out of memory"); } \
    catch (const std::exception& error) { my_snprintf(failure, sizeof failure, "%s", error.what()); } \
    catch (...) { my_snprintf(failure, sizeof failure, "unknown C++ error"); }     \
    if (failure[0] != '\0') croak("Text::Ludishtein: %s", failure);

namespace {

// ---- Arguments, before any C++ object exists ----

// Perl's stack holds the arguments without counting them, so code run for one of them could free another.
void keep(pTHX_ SV** arguments, SSize_t total) {
    for (SSize_t i = 0; i < total; ++i) sv_2mortal(SvREFCNT_inc_simple_NN(arguments[i]));
}

// A copy of the string, which no Perl code can change or free. A tied or overloaded value runs its code once, here.
SV* string_of(pTHX_ SV* value, const char* name, SSize_t item) {
    sv_2mortal(SvREFCNT_inc_simple_NN(value));
    SvGETMAGIC(value);
    const char* wrong = nullptr;
    if (!SvOK(value)) wrong = "undef";
    else if (SvROK(value) && !SvAMAGIC(value)) wrong = "a reference";
    if (wrong != nullptr) {
        if (item < 0) croak("%s must be a string, not %s", name, wrong);
        croak("%s %ld must be a string, not %s", name, (long)item, wrong);
    }
    STRLEN length;
    const char* const bytes = SvPV_nomg_const(value, length);
    return newSVpvn_flags(bytes, length, SVs_TEMP | (SvUTF8(value) ? SVf_UTF8 : 0));
}

AV* array_of(pTHX_ SV* value, const char* name) {
    SvGETMAGIC(value);
    if (!SvROK(value) || SvTYPE(SvRV(value)) != SVt_PVAV) croak("%s must be an array reference", name);
    return (AV*)SvRV(value);
}

// The strings of an array, each checked. When all are plain strings already, reading them runs no Perl code, and the
// array is used as it is: a copy of each would take longer than the search. Otherwise they are all copied, because the
// code of a later one could change or free an earlier one. So this is read after every argument that can run code.
AV* strings_of(pTHX_ SV* value, const char* name) {
    AV* const given = array_of(aTHX_ value, name);
    sv_2mortal(SvREFCNT_inc_simple_NN((SV*)given));
    const SSize_t total = av_len(given) + 1;
    if (!SvRMAGICAL((SV*)given)) {
        SSize_t plain = 0;
        while (plain < total) {
            SV* const one = AvARRAY(given)[plain];
            if (one == nullptr || !SvPOK(one) || SvGMAGICAL(one) || SvROK(one)) break;
            ++plain;
        }
        if (plain == total) return given;
    }
    AV* const out = (AV*)sv_2mortal((SV*)newAV());
    if (total > 0) av_extend(out, total - 1);
    for (SSize_t i = 0; i < total; ++i) {
        SV** const at = av_fetch(given, i, 0);
        SV* const one = string_of(aTHX_ at != nullptr ? *at : &PL_sv_undef, name, i);
        av_push(out, SvREFCNT_inc_simple_NN(one));
    }
    return out;
}

// An object is read by its string form, once; looks_like_number says no to the reference itself.
SV* number_of(pTHX_ SV* value) {
    if (!SvROK(value) || !SvAMAGIC(value)) return value;
    STRLEN length;
    const char* const bytes = SvPV_nomg_const(value, length);
    return newSVpvn_flags(bytes, length, SVs_TEMP);
}

// A whole number of `least` or more. undef means no limit.
std::size_t count_of(pTHX_ SV* value, const char* name, int least) {
    if (value == nullptr) return lm::any;
    SvGETMAGIC(value);
    if (!SvOK(value)) return lm::any;
    value = number_of(aTHX_ value);
    if (!looks_like_number(value)) croak("%s must be a whole number", name);
    const NV number = SvNV_nomg(value);
    if (!(number >= least) || number != std::floor(number)) croak("%s must be a whole number, %d or more", name, least);
    // A number this large is no limit, and on a 32-bit computer it would not fit.
    const NV largest = std::min(static_cast<NV>(1e15), static_cast<NV>(lm::any));
    return number >= largest ? lm::any : static_cast<std::size_t>(number);
}

// ---- Strings, as C++ reads them ----

// The characters of a Perl string. A string of bytes, and one that is all ASCII, is read where it is. The others are
// decoded into 16 or 32 bits a character.
struct Chars {
    const unsigned char* bytes = nullptr;
    std::size_t length = 0;
    int width = 1;
    std::u16string two;
    std::u32string four;

    Chars() = default;
    explicit Chars(pTHX_ SV* value) { read(aTHX_ value); }

    void read(pTHX_ SV* value) {
        STRLEN size;
        const U8* const start = (const U8*)SvPV_nomg_const(value, size);
        const U8* const end = start + size;
        const U8* high = start;
        while (high < end && *high < 0x80) ++high;
        if (!SvUTF8(value) || high == end) {
            bytes = start, length = size;
            return;
        }
        four.reserve(size);
        four.assign(start, high);
        std::uint32_t highest = 0;
        for (const U8* at = high; at < end;) {
            STRLEN used = 0;
            const UV code = utf8n_to_uvchr(at, end - at, &used, UTF8_CHECK_ONLY);
            if (used == 0 || used == (STRLEN)-1) throw std::invalid_argument("a string is not well-formed UTF-8");
            if (code > 0xffffffffu) throw std::invalid_argument("a character is above U+FFFFFFFF");
            four.push_back(static_cast<char32_t>(code));
            highest = std::max(highest, static_cast<std::uint32_t>(code));
            at += used;
        }
        length = four.size();
        width = 4;
        if (highest <= 0xffff) {
            two.assign(four.begin(), four.end());
            four.clear();
            width = 2;
        }
    }

    ld::Letters<unsigned char> narrow() const { return {bytes, length}; }
    ld::Letters<char16_t> middle() const { return {two.data(), length}; }
    ld::Letters<char32_t> wide() const { return {four.data(), length}; }
};

template <class Work>
auto with_letters(const Chars& text, Work&& work) {
    if (text.width == 1) return work(text.narrow());
    if (text.width == 2) return work(text.middle());
    return work(text.wide());
}

// Two strings in one width, the wider of the two.
template <class C>
std::vector<C> widened(const Chars& text) {
    return with_letters(text, [](auto letters) { return std::vector<C>(letters.begin(), letters.end()); });
}

template <class Work>
auto with_two(const Chars& first, const Chars& second, Work&& work) {
    const int width = std::max(first.width, second.width);
    if (first.width == width && second.width == width)
        return with_letters(first, [&](auto a) {
            return with_letters(second, [&](auto b) {
                using A = std::remove_cvref_t<decltype(a)>;  // Some compilers have a reference here.
                if constexpr (std::is_same_v<A, decltype(b)>) return work(a, b);
                else return decltype(work(b, b)){};  // Never reached: the widths are equal here.
            });
        });
    if (width == 2) {
        const auto a = widened<char16_t>(first), b = widened<char16_t>(second);
        return work(ld::Letters<char16_t>(a), ld::Letters<char16_t>(b));
    }
    const auto a = widened<char32_t>(first), b = widened<char32_t>(second);
    return work(ld::Letters<char32_t>(a), ld::Letters<char32_t>(b));
}

// ---- Measures ----

template <lm::Kind K>
void measure(pTHX_ const Chars& first, const Chars& second, std::size_t limit, double weight, SV* out) {
    with_two(first, second, [&](auto a, auto b) {
        if constexpr (K == lm::Kind::distance || K == lm::Kind::osa_distance) {
            sv_setuv(out, ld::between<K == lm::Kind::osa_distance>(a, b, std::min(limit, lm::any - 1)));
        } else if constexpr (K == lm::Kind::jaro_winkler) {
            sv_setnv(out, lm::jaro_winkler(a, b, weight));
        } else if constexpr (ld::counts(K)) {
            sv_setuv(out, ld::score_two<K>(a, b, false, false));
        } else {
            sv_setnv(out, ld::score_two<K>(a, b, false, false));
        }
        return 0;
    });
}

using Measure = void (*)(pTHX_ const Chars&, const Chars&, std::size_t, double, SV*);
#define LUD_M(name) measure<lm::Kind::name>
constexpr Measure measures[] = {
    LUD_M(distance),
    LUD_M(osa_distance),
    LUD_M(damerau_distance),
    LUD_M(indel_distance),
    LUD_M(lcs_length),
    LUD_M(hamming_distance),
    LUD_M(similarity),
    LUD_M(jaro),
    LUD_M(jaro_winkler),
    LUD_M(ratio),
    LUD_M(quick_ratio),
    LUD_M(partial_ratio),
    LUD_M(token_sort_ratio),
    LUD_M(token_set_ratio),
    LUD_M(token_ratio),
    LUD_M(partial_token_sort_ratio),
    LUD_M(partial_token_set_ratio),
    LUD_M(partial_token_ratio),
    LUD_M(weighted_ratio),
};
#undef LUD_M

// ---- Results ----

SV* found_pair(pTHX_ std::size_t index, std::size_t distance) {
    AV* const pair = newAV();
    av_push(pair, newSVuv(index));
    av_push(pair, newSVuv(distance));
    return newRV_noinc((SV*)pair);
}

// ---- The index of a Matcher ----

struct Index {
    std::variant<std::unique_ptr<ld::Lookup<unsigned char>>, std::unique_ptr<ld::Lookup<char16_t>>,
                 std::unique_ptr<ld::Lookup<char32_t>>>
        lookup;
};

template <class C>
std::unique_ptr<ld::Lookup<C>> lookup_of(const std::vector<Chars>& words, bool swaps, std::size_t prepared) {
    return std::make_unique<ld::Lookup<C>>(words.size(), swaps, prepared,
                                           [&](std::size_t i, auto&& use) { with_letters(words[i], use); });
}

template <class Work>
auto with_index(const Index& index, Work&& work) {
    if (const auto* one = std::get_if<0>(&index.lookup)) return work(**one);
    if (const auto* two = std::get_if<1>(&index.lookup)) return work(**two);
    return work(*std::get<2>(index.lookup));
}

int free_index(pTHX_ SV*, MAGIC* magic) {
    delete reinterpret_cast<Index*>(magic->mg_ptr);
    magic->mg_ptr = nullptr;
    return 0;
}
#ifdef USE_ITHREADS
// A new thread gets no index: the one there is belongs to the thread that made it.
int dup_index(pTHX_ MAGIC* magic, CLONE_PARAMS*) {
    magic->mg_ptr = nullptr;
    return 0;
}
#endif

MGVTBL index_magic = {nullptr, nullptr, nullptr, nullptr, free_index, nullptr,
#ifdef USE_ITHREADS
                      dup_index,
#else
                      nullptr,
#endif
                      nullptr};

const Index& index_of(pTHX_ SV* handle) {
    MAGIC* magic = nullptr;
    if (handle != nullptr && SvROK(handle) && SvTYPE(SvRV(handle)) >= SVt_PVMG) magic = mg_findext(SvRV(handle), PERL_MAGIC_ext, &index_magic);
    if (magic == nullptr || magic->mg_ptr == nullptr)
        croak("this Matcher has no index here: make one in the thread that uses it");
    return *reinterpret_cast<const Index*>(magic->mg_ptr);
}

}  // namespace

MODULE = Text::Ludishtein    PACKAGE = Text::Ludishtein

PROTOTYPES: DISABLE

void
distance(first, second, option = NULL)
    SV* first
    SV* second
    SV* option
  ALIAS:
    osa_distance = 1
    damerau_distance = 2
    indel_distance = 3
    lcs_length = 4
    hamming_distance = 5
    similarity = 6
    jaro = 7
    jaro_winkler = 8
    ratio = 9
    quick_ratio = 10
    partial_ratio = 11
    token_sort_ratio = 12
    token_set_ratio = 13
    token_ratio = 14
    partial_token_sort_ratio = 15
    partial_token_set_ratio = 16
    partial_token_ratio = 17
    weighted_ratio = 18
  PPCODE:
    {
        keep(aTHX_ &ST(0), items);
        const bool limited = ix == (int)lm::Kind::distance || ix == (int)lm::Kind::osa_distance;
        const bool weighed = ix == (int)lm::Kind::jaro_winkler;
        if (option != NULL && !limited && !weighed) croak("%s takes two strings", GvNAME(CvGV(cv)));
        SV* const a = string_of(aTHX_ first, "first", -1);
        SV* const b = string_of(aTHX_ second, "second", -1);
        const std::size_t limit = limited ? count_of(aTHX_ option, "max_distance", 0) : lm::any;
        double weight = ld::usual_prefix_weight;
        if (weighed && option != NULL) {
            SvGETMAGIC(option);
            if (SvOK(option)) {
                option = number_of(aTHX_ option);
                if (!looks_like_number(option)) croak("prefix_weight must be a number from 0 to 1");
                weight = SvNV_nomg(option);
            }
        }
        SV* const out = sv_newmortal();
        LUD_TRY
            const Chars one(aTHX_ a), other(aTHX_ b);
            measures[ix](aTHX_ one, other, limit, weight, out);
        LUD_CATCH
        XPUSHs(out);
    }

void
partial_match(first, second)
    SV* first
    SV* second
  PPCODE:
    {
        keep(aTHX_ &ST(0), items);
        SV* const a = string_of(aTHX_ first, "first", -1);
        SV* const b = string_of(aTHX_ second, "second", -1);
        HV* const out = (HV*)sv_2mortal((SV*)newHV());
        LUD_TRY
            const Chars one(aTHX_ a), other(aTHX_ b);
            const lm::PartialMatch found = with_two(one, other, [](auto x, auto y) { return lm::partial_match(x, y); });
            (void)hv_stores(out, "score", newSVnv(found.score));
            (void)hv_stores(out, "within", newSVpv(found.within == lm::Which::first ? "first" : "second", 0));
            (void)hv_stores(out, "start", newSVuv(found.start));
            (void)hv_stores(out, "end", newSVuv(found.end));
        LUD_CATCH
        XPUSHs(sv_2mortal(newRV_inc((SV*)out)));
    }

void
sort_words(text)
    SV* text
  PPCODE:
    {
        keep(aTHX_ &ST(0), items);
        SV* const given = string_of(aTHX_ text, "text", -1);
        SV* const out = sv_2mortal(newSVpvs(""));
        LUD_TRY
            const Chars one(aTHX_ given);
            with_letters(one, [&](auto letters) {
                using C = typename decltype(letters)::value_type;
                ld::Splitter<C> splitter;
                const auto words = splitter.read(letters, false).letters;
                // Perl keeps a character above 0xFF in UTF-8 and one of bytes as it is.
                if (!SvUTF8(given)) {
                    for (const auto letter : words) {
                        const char byte = static_cast<char>(letter);
                        sv_catpvn(out, &byte, 1);
                    }
                } else {
                    SvUTF8_on(out);
                    U8 room[UTF8_MAXBYTES + 1];
                    for (const auto letter : words) {
                        const U8* const end = uvchr_to_utf8_flags(room, static_cast<UV>(letter), 0);
                        sv_catpvn(out, (const char*)room, end - room);
                    }
                }
                return 0;
            });
        LUD_CATCH
        XPUSHs(out);
    }

void
edit_operations(source, target)
    SV* source
    SV* target
  PPCODE:
    {
        keep(aTHX_ &ST(0), items);
        SV* const a = string_of(aTHX_ source, "source", -1);
        SV* const b = string_of(aTHX_ target, "target", -1);
        AV* const out = (AV*)sv_2mortal((SV*)newAV());
        LUD_TRY
            const Chars one(aTHX_ a), other(aTHX_ b);
            const auto edits = with_two(one, other, [](auto x, auto y) {
                const auto found = lm::edit_operations(x, y);
                return std::vector<lm::EditOperation>(found.begin(), found.end());
            });
            static const char* const names[] = {"equal", "replace", "insert", "delete"};
            for (const lm::EditOperation& edit : edits) {
                HV* const entry = newHV();
                av_push(out, newRV_noinc((SV*)entry));
                (void)hv_stores(entry, "kind", newSVpv(names[static_cast<int>(edit.kind)], 0));
                (void)hv_stores(entry, "source_index", newSVuv(edit.source_index));
                (void)hv_stores(entry, "target_index", newSVuv(edit.target_index));
            }
        LUD_CATCH
        {
            const SSize_t total = av_len(out) + 1;
            EXTEND(SP, total);
            for (SSize_t i = 0; i < total; ++i) PUSHs(*av_fetch(out, i, 0));
        }
    }

SV*
_string(value, name)
    SV* value
    const char* name
  CODE:
    {
        SV* const copy = string_of(aTHX_ value, name, -1);
        RETVAL = SvREFCNT_inc_simple_NN(copy);
    }
  OUTPUT:
    RETVAL

SV*
_strings(words, name)
    SV* words
    const char* name
  CODE:
    {
        keep(aTHX_ &ST(0), items);
        AV* const held = strings_of(aTHX_ words, name);
        const SSize_t total = av_len(held) + 1;
        AV* const out = newAV();
        RETVAL = newRV_noinc((SV*)out);
        if (total > 0) av_extend(out, total - 1);
        for (SSize_t i = 0; i < total; ++i) av_push(out, newSVsv(*av_fetch(held, i, 0)));
    }
  OUTPUT:
    RETVAL

void
_closest(query, words, max_distance, swaps)
    SV* query
    SV* words
    SV* max_distance
    SV* swaps
  PPCODE:
    {
        keep(aTHX_ &ST(0), items);
        const std::size_t most = count_of(aTHX_ max_distance, "max_distance", 0);
        const bool swapping = SvTRUE(swaps);
        SV* const key = string_of(aTHX_ query, "the query", -1);
        AV* const list = strings_of(aTHX_ words, "words");
        ld::Found found;
        LUD_TRY
            const Chars text(aTHX_ key);
            with_letters(text, [&](auto letters) {
                ld::Typed<typename decltype(letters)::value_type> typed(letters, swapping);
                ld::OneByOne closest(most);
                const SSize_t total = av_len(list) + 1;
                Chars word;
                for (SSize_t i = 0; i < total; ++i) {
                    word.width = 1;
                    word.read(aTHX_ AvARRAY(list)[i]);
                    const bool closer =
                        with_letters(word, [&](auto other) { return closest.take(typed, letters, other); });
                    if (closer && closest.best().distance == 0) break;
                }
                found = closest.best();
                return 0;
            });
        LUD_CATCH
        if (found.index != lm::any) {
            EXTEND(SP, 2);
            mPUSHu(found.index);
            mPUSHu(found.distance);
        }
    }

SV*
_near_duplicates(words, max_distance, swaps)
    SV* words
    SV* max_distance
    SV* swaps
  CODE:
    {
        keep(aTHX_ &ST(0), items);
        const std::size_t most = count_of(aTHX_ max_distance, "max_distance", 0);
        const bool swapping = SvTRUE(swaps);
        AV* const list = strings_of(aTHX_ words, "words");
        AV* const out = (AV*)sv_2mortal((SV*)newAV());
        LUD_TRY
            std::vector<std::u32string> texts(av_len(list) + 1);
            for (std::size_t i = 0; i < texts.size(); ++i) {
                const Chars word(aTHX_ AvARRAY(list)[i]);
                texts[i] = with_letters(
                    word, [](auto letters) { return std::u32string(letters.begin(), letters.end()); });
            }
            lm::MatchOptions<char32_t> options;
            options.swaps = swapping;
            for (const lm::Pair& pair : lm::near_duplicates(texts, most, options)) {
                HV* const entry = newHV();
                av_push(out, newRV_noinc((SV*)entry));
                (void)hv_stores(entry, "first", newSVuv(pair.first));
                (void)hv_stores(entry, "second", newSVuv(pair.second));
                (void)hv_stores(entry, "distance", newSVuv(pair.distance));
            }
        LUD_CATCH
        RETVAL = newRV_inc((SV*)out);
    }
  OUTPUT:
    RETVAL

MODULE = Text::Ludishtein    PACKAGE = Text::Ludishtein::Matcher

SV*
_index(words, swaps, prepare_for)
    SV* words
    SV* swaps
    SV* prepare_for
  CODE:
    {
        keep(aTHX_ &ST(0), items);
        const bool swapping = SvTRUE(swaps);
        SvGETMAGIC(prepare_for);
        const std::size_t prepared = SvOK(prepare_for) ? count_of(aTHX_ prepare_for, "prepare_for", 0) : 0;
        AV* const list = strings_of(aTHX_ words, "words");
        Index* made = nullptr;
        LUD_TRY
            std::vector<Chars> texts(av_len(list) + 1);
            int width = 1;
            for (std::size_t i = 0; i < texts.size(); ++i) {
                texts[i].read(aTHX_ AvARRAY(list)[i]);
                width = std::max(width, texts[i].width);
            }
            auto index = std::make_unique<Index>();
            if (width == 1) index->lookup = lookup_of<unsigned char>(texts, swapping, prepared);
            else if (width == 2) index->lookup = lookup_of<char16_t>(texts, swapping, prepared);
            else index->lookup = lookup_of<char32_t>(texts, swapping, prepared);
            made = index.release();
        LUD_CATCH
        SV* const held = newSV_type(SVt_PVMG);
        MAGIC* const magic =
            sv_magicext(held, nullptr, PERL_MAGIC_ext, &index_magic, reinterpret_cast<const char*>(made), 0);
#ifdef USE_ITHREADS
        magic->mg_flags |= MGf_DUP;
#else
        (void)magic;
#endif
        RETVAL = newRV_noinc(held);
    }
  OUTPUT:
    RETVAL

void
_closest(handle, query, max_distance)
    SV* handle
    SV* query
    SV* max_distance
  PPCODE:
    {
        keep(aTHX_ &ST(0), items);
        SV* const key = string_of(aTHX_ query, "the query", -1);
        const std::size_t most = count_of(aTHX_ max_distance, "max_distance", 0);
        const Index& index = index_of(aTHX_ handle);
        ld::Found found;
        LUD_TRY
            const Chars text(aTHX_ key);
            found = with_letters(text, [&](auto letters) {
                return with_index(index, [&](const auto& lookup) { return lookup.closest(letters, most); });
            });
        LUD_CATCH
        if (found.index != lm::any) {
            EXTEND(SP, 2);
            mPUSHu(found.index);
            mPUSHu(found.distance);
        }
    }

void
_search(handle, query, count, max_distance)
    SV* handle
    SV* query
    SV* count
    SV* max_distance
  PPCODE:
    {
        keep(aTHX_ &ST(0), items);
        SV* const key = string_of(aTHX_ query, "the query", -1);
        const std::size_t wanted = count_of(aTHX_ count, "count", 1);
        const std::size_t most = count_of(aTHX_ max_distance, "max_distance", 0);
        const Index& index = index_of(aTHX_ handle);
        AV* const out = (AV*)sv_2mortal((SV*)newAV());
        LUD_TRY
            const Chars text(aTHX_ key);
            const std::vector<ld::Found> found = with_letters(text, [&](auto letters) {
                return with_index(index, [&](const auto& lookup) { return lookup.search(letters, wanted, most); });
            });
            for (const ld::Found& one : found) av_push(out, found_pair(aTHX_ one.index, one.distance));
        LUD_CATCH
        {
            const SSize_t total = av_len(out) + 1;
            EXTEND(SP, total);
            for (SSize_t i = 0; i < total; ++i) PUSHs(*av_fetch(out, i, 0));
        }
    }
