// The tests with edlib.
#pragma once

#include <cstddef>
#include <memory>
#include <ostream>
#include <string>
#include <type_traits>
#include <vector>

#include <edlib.h>

#include "ways.hpp"

template <class S>
Ways ways(const Test& test, const std::vector<S>& first, const std::vector<S>& second) {
    if constexpr (std::is_same_v<S, std::string>) {
        const auto align = [&first, &second](std::size_t i, int limit, EdlibAlignTask task) {
            return edlibAlign(first[i].data(), static_cast<int>(first[i].size()), second[i].data(),
                              static_cast<int>(second[i].size()),
                              edlibNewAlignConfig(limit, EDLIB_MODE_NW, task, nullptr, 0));
        };
        if (test.kind == "distance") {
            const int limit = test.limit == none ? -1 : static_cast<int>(test.limit);
            return {each<std::size_t>([=](std::size_t i) {
                const EdlibAlignResult found = align(i, limit, EDLIB_TASK_DISTANCE);
                const int distance = found.editDistance;
                edlibFreeAlignResult(found);
                return static_cast<std::size_t>(distance < 0 ? limit + 1 : distance);
            })};
        }
        if (test.kind == "edits") {
            const auto done = std::make_shared<std::size_t>();
            return {{[=](std::size_t n) {
                         for (std::size_t i = 0; i < n; ++i) edlibFreeAlignResult(align(i, -1, EDLIB_TASK_PATH));
                         *done = n;
                     },
                     [=](std::ostream& out) {
                         std::vector<std::vector<Edit>> all(*done);
                         for (std::size_t i = 0; i < *done; ++i) {
                             const EdlibAlignResult found = align(i, -1, EDLIB_TASK_PATH);
                             std::size_t at = 0, to = 0;
                             for (int k = 0; k < found.alignmentLength; ++k) {
                                 const auto move = found.alignment[k];
                                 if (move != EDLIB_EDOP_MATCH)
                                     all[i].push_back({move == EDLIB_EDOP_MISMATCH ? 'r'
                                                       : move == EDLIB_EDOP_INSERT ? 'd'
                                                                                   : 'i',
                                                       at, to});
                                 at += move != EDLIB_EDOP_DELETE, to += move != EDLIB_EDOP_INSERT;
                             }
                             edlibFreeAlignResult(found);
                         }
                         show_edits(out, all);
                     }}};
        }
        return looped(test, first, second, [](const S& query) {
            return [&query](const S& word, std::size_t limit) {
                const int most = limit == none ? -1 : static_cast<int>(limit);
                const EdlibAlignResult found =
                    edlibAlign(query.data(), static_cast<int>(query.size()), word.data(), static_cast<int>(word.size()),
                               edlibNewAlignConfig(most, EDLIB_MODE_NW, EDLIB_TASK_DISTANCE, nullptr, 0));
                edlibFreeAlignResult(found);
                return found.editDistance < 0 ? none : static_cast<std::size_t>(found.editDistance);
            };
        });
    }
    return {};
}
