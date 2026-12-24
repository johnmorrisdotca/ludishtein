// The tests with StringZilla.
#pragma once

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <memory>
#include <string>
#include <utility>
#include <vector>

#include <stringzillas/stringzillas.h>

#include "ways.hpp"

struct Tape {
    std::string data;
    std::vector<sz_u32_t> offsets{0};
    template <class S>
    explicit Tape(const std::vector<S>& strings) {
        for (const S& one : strings) add(one), offsets.push_back(static_cast<sz_u32_t>(data.size()));
    }
    void add(const std::string& one) { data += one; }
    void add(const std::u16string& one) {
        for (std::size_t i = 0; i < one.size(); ++i) {
            std::uint32_t point = one[i];
            if (point >= 0xD800 && point < 0xDC00) point = 0x10000 + ((point & 0x3FFu) << 10 | (one[++i] & 0x3FFu));
            if (point < 0x80) {
                data += static_cast<char>(point);
                continue;
            }
            const int more = point < 0x800 ? 1 : point < 0x10000 ? 2 : 3;
            data += static_cast<char>((0xFF00u >> (more + 1) & 0xFFu) | point >> (6 * more));
            for (int k = more - 1; k >= 0; --k) data += static_cast<char>(0x80u | (point >> (6 * k) & 0x3Fu));
        }
    }
    sz_sequence_u32tape_t view(std::size_t from, std::size_t count) const {
        return {data.data(), offsets.data() + from, count};
    }
    std::size_t size() const { return offsets.size() - 1; }
};
void check(sz_status_t status, const char* error) {
    if (status == sz_success_k) return;
    std::fprintf(stderr, "StringZilla: %s\n", error ? error : "an error");
    std::exit(1);
}

// It has no distance of two strings, only of one list to another, so it goes through a whole list in one call.
template <class S>
Ways ways(const Test& test, const std::vector<S>& first, const std::vector<S>& second) {
    const std::string& kind = test.kind;
    if (kind != "closest" && kind != "closest_once" && kind != "duplicates" && kind != "table") return {};
    const char* error = nullptr;
    szs_device_scope_t device = nullptr;
    check(szs_device_scope_init_cpu_cores(1, &device, &error), error);
    szs_levenshtein_distances_t bytes = nullptr;
    szs_levenshtein_distances_utf8_t letters = nullptr;
    check(sizeof(typename S::value_type) == 1
              ? szs_levenshtein_distances_init(0, 1, 1, 1, nullptr, szs_capabilities(), &bytes, &error)
              : szs_levenshtein_distances_utf8_init(0, 1, 1, 1, nullptr, szs_capabilities(), &letters, &error),
          error);
    const auto compare = [=](const sz_sequence_u32tape_t& a, const sz_sequence_u32tape_t& b, sz_size_t* out) {
        const char* problem = nullptr;
        check(bytes ? szs_levenshtein_distances_u32tape(bytes, device, &a, &b, out, b.count, &problem)
                    : szs_levenshtein_distances_utf8_u32tape(letters, device, &a, &b, out, b.count, &problem),
              problem);
    };
    const auto rows = std::make_shared<Tape>(first), columns = std::make_shared<Tape>(second);
    if (kind == "table")
        return {whole([=] {
            std::vector<sz_size_t> out(rows->size() * columns->size());
            compare(rows->view(0, rows->size()), columns->view(0, columns->size()), out.data());
            return out;
        })};
    const auto out = std::make_shared<std::vector<sz_size_t>>(columns->size());
    if (kind == "duplicates")
        return {pairs_by_row(rows->size(), [=, limit = test.limit](std::size_t row, std::vector<Near>& pairs) {
            const std::size_t after = row + 1, count = columns->size() - after;
            if (count == 0) return;
            compare(rows->view(row, 1), columns->view(after, count), out->data());
            for (std::size_t j = 0; j < count; ++j)
                if ((*out)[j] <= limit) pairs.push_back({row, after + j, (*out)[j]});
        })};
    return {each<std::size_t>([=, limit = test.limit](std::size_t i) {
        compare(rows->view(i, 1), columns->view(0, columns->size()), out->data());
        const auto best = std::min_element(out->begin(), out->end());
        return *best <= limit ? static_cast<std::size_t>(best - out->begin()) : none;
    })};
}
