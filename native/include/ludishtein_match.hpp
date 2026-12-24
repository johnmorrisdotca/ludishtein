// Ludishtein Match for C++20: fuzzy string matching, with the same results as the TypeScript version. This header
// includes all of it.
#pragma once

// <windows.h> makes macros of these two.
#pragma push_macro("min")
#pragma push_macro("max")
#undef min
#undef max

#include "ludishtein_match/edits.hpp"
#include "ludishtein_match/matcher.hpp"
#include "ludishtein_match/near_duplicates.hpp"
#include "ludishtein_match/ranker.hpp"
#include "ludishtein_match/scores.hpp"
#include "ludishtein_match/tables.hpp"

#pragma pop_macro("min")
#pragma pop_macro("max")
#undef LUDISHTEIN_INLINE
#undef LUDISHTEIN_RESTRICT
#undef LUDISHTEIN_MATCH_BUILD

#define LUDISHTEIN_MATCH_VERSION "1.0.0"
