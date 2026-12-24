// What the tests share: counting, and strings made up at random.
#pragma once

#include <cstdio>
#include <initializer_list>
#include <random>
#include <string>
#include <vector>

#include <ludishtein_match.hpp>

namespace lm = ludishtein_match;

inline std::size_t checks = 0, failures = 0;

inline void expect(bool right, const char* what, std::size_t where) {
    ++checks;
    if (!right && ++failures <= 20) std::printf("FAILED: %s (case %zu)\n", what, where);
}

template <class Error, class Work>
bool throws(Work&& work) {
    try {
        work();
    } catch (const Error&) {
        return true;
    }
    return false;
}

inline std::mt19937_64 rng(20261223);
inline std::size_t below(std::size_t n) { return rng() % n; }

inline constexpr int alphabets = 7;

// Some alphabets are tiny, so that ties, shared pieces and swaps are everywhere. The last ones have white space, for
// words.
inline std::u16string text(int alphabet, std::size_t length) {
    std::u16string out;
    for (std::size_t i = 0; i < length; ++i) {
        if (alphabet == 0) out += static_cast<char16_t>(u'a' + below(2));
        else if (alphabet == 1) out += static_cast<char16_t>(u'a' + below(5));
        else if (alphabet == 2) out += static_cast<char16_t>(u'a' + below(26));
        else if (alphabet == 3) out += static_cast<char16_t>(0x3042 + below(40));
        else if (alphabet == 4) out += static_cast<char16_t>(below(2) ? below(0x10000) : 250 + below(12));
        else if (alphabet == 5) out += below(4) == 0 ? u' ' : static_cast<char16_t>(u'a' + below(3));
        else
            out += below(5) == 0 ? u" \t\u3000\u00a0"[below(4)]
                                 : static_cast<char16_t>(below(3) ? u'a' + below(8) : 0x5c71 + below(20));
    }
    return out;
}

inline std::u16string mistype(std::u16string out, std::size_t edits, int alphabet) {
    for (std::size_t i = 0; i < edits; ++i) {
        const std::size_t at = below(out.size() + 1), how = below(10);
        if (how < 2 && at < out.size()) out.erase(at, 1);
        else if (how < 4) out.insert(at, text(alphabet, 1));
        else if (how < 6 && at < out.size()) out[at] = text(alphabet, 1)[0];
        else if (at > 0 && at < out.size()) std::swap(out[at - 1], out[at]);
    }
    return out;
}

// Two strings of any length, similar or not. Most are short.
inline std::pair<std::u16string, std::u16string> two_texts(int alphabet) {
    const std::size_t roll = below(100);
    const std::size_t length = roll < 60   ? below(12)
                               : roll < 85 ? below(80)
                               : roll < 98 ? 60 + below(80)
                                           : 200 + below(900);
    auto a = text(alphabet, length);
    auto b =
        below(3) == 0 ? text(alphabet, below(length + 20)) : mistype(a, below(2 + length / (1 + below(16))), alphabet);
    if (below(2)) std::swap(a, b);
    return {std::move(a), std::move(b)};
}

inline std::u16string unhex(const std::string& hex) {
    std::u16string out;
    if (hex == "-") return out;
    for (std::size_t i = 0; i + 4 <= hex.size(); i += 4)
        out += static_cast<char16_t>(std::stoul(hex.substr(i, 4), nullptr, 16));
    return out;
}

// A part of a test, and in how many shares it can be run at once. The loops in it leave out the cases that are not
// `ours`.
struct Part {
    const char* name;
    void (*run)();
    std::size_t shares;
};
inline std::size_t share = 0, shares = 1;
inline bool ours(std::size_t i) { return i % shares == share; }

// Runs `test [results]`, which is everything, or `test results part share`, where `-` means no results. `test --parts`
// prints the name of each part and its number of shares. A test without `from_typescript` has nothing to compare with
// those results.
inline int run(const char* name, int argc, char** argv, void (*from_typescript)(const char*),
               std::initializer_list<Part> parts) {
    const std::string results = argc > 1 ? argv[1] : "-", part = argc > 2 ? argv[2] : "";
    if (results == "--parts") {
        if (from_typescript != nullptr) std::printf("typescript 1\n");
        for (const Part& one : parts) std::printf("%s %zu\n", one.name, one.shares);
        return 0;
    }
    bool found = part.empty();
    if (part.empty() || part == "typescript") {
        if (results != "-" && from_typescript != nullptr) from_typescript(results.c_str());
        found = true;
    }
    for (const Part& one : parts) {
        if (!part.empty() && part != one.name) continue;
        if (!part.empty()) {
            shares = one.shares, share = argc > 3 ? std::stoul(argv[3]) : 0;
            if (share >= shares) break;
            rng.seed(20261223 + share);
        }
        found = true;
        one.run();
    }
    if (!found) {
        std::printf("%s has no part %s with that share\n", name, part.c_str());
        return 2;
    }
    std::printf("%s: %zu checks, %zu failed\n", name, checks, failures);
    return failures == 0 ? 0 : 1;
}
