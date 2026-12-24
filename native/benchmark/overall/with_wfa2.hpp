// The tests with WFA2-lib.
#pragma once

#include <cstddef>
#include <limits>
#include <memory>
#include <ostream>
#include <string>
#include <type_traits>
#include <vector>

#include <bindings/cpp/WFAligner.hpp>
extern "C" {
#include <wavefront/wavefront_align.h>
}

#include "ways.hpp"

template <class S>
Ways ways(const Test& test, const std::vector<S>& first, const std::vector<S>& second) {
    if constexpr (std::is_same_v<S, std::string>) {
        wavefront_aligner_attr_t attributes = wavefront_aligner_attr_default;
        attributes.distance_metric = edit;
        attributes.alignment_scope = compute_score;
        attributes.heuristic.strategy = wf_heuristic_none;
        const std::shared_ptr<wavefront_aligner_t> scorer(wavefront_aligner_new(&attributes), wavefront_aligner_delete);
        const auto distance = [=](const S& one, const S& other, std::size_t limit) {
            const int status = wavefront_align(scorer.get(), one.data(), static_cast<int>(one.size()), other.data(),
                                               static_cast<int>(other.size()));
            return status == WF_STATUS_MAX_STEPS_REACHED ? limit + 1 : static_cast<std::size_t>(scorer->cigar->score);
        };
        const auto stop_above = [=](std::size_t limit) {
            wavefront_aligner_set_max_alignment_steps(
                scorer.get(), limit == none ? std::numeric_limits<int>::max() : static_cast<int>(limit) + 1);
        };
        if (test.kind == "distance") {
            stop_above(test.limit);
            return {each<std::size_t>([=, limit = test.limit, &first, &second](std::size_t i) {
                return distance(first[i], second[i], limit);
            })};
        }
        if (test.kind == "edits") {
            const auto aligner =
                std::make_shared<wfa::WFAlignerEdit>(wfa::WFAligner::Alignment, wfa::WFAligner::MemoryHigh);
            aligner->setHeuristicNone();
            const auto found = std::make_shared<std::vector<std::string>>();
            return {{[=, &first, &second](std::size_t n) {
                         found->resize(n);
                         for (std::size_t i = 0; i < n; ++i)
                             aligner->alignEnd2End(first[i], second[i]), (*found)[i] = aligner->getAlignment();
                     },
                     [=](std::ostream& out) {
                         std::vector<std::vector<Edit>> all(found->size());
                         for (std::size_t i = 0; i < all.size(); ++i) {
                             std::size_t at = 0, to = 0;
                             for (const char move : (*found)[i]) {
                                 if (move != 'M')
                                     all[i].push_back({move == 'X' ? 'r' : move == 'I' ? 'i' : 'd', at, to});
                                 at += move != 'I', to += move != 'D';
                             }
                         }
                         show_edits(out, all);
                     }}};
        }
        return looped(test, first, second, [=](const S& query) {
            return [=, &query](const S& word, std::size_t limit) {
                stop_above(limit);
                return distance(query, word, limit);
            };
        });
    }
    return {};
}
