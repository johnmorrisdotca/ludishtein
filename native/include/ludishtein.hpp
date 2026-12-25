// Ludishtein for C++20: fuzzy string matching, with the same results as the TypeScript version. This header
// includes all of it.
#pragma once

// <windows.h> makes macros of these two.
#pragma push_macro("min")
#pragma push_macro("max")
#undef min
#undef max

#include "ludishtein/edits.hpp"
#include "ludishtein/matcher.hpp"
#include "ludishtein/near_duplicates.hpp"
#include "ludishtein/ranker.hpp"
#include "ludishtein/scores.hpp"
#include "ludishtein/tables.hpp"

#pragma pop_macro("min")
#pragma pop_macro("max")
#undef LUDISHTEIN_INLINE
#undef LUDISHTEIN_RESTRICT
#undef LUDISHTEIN_BUILD

#define LUDISHTEIN_VERSION "1.1.0"
