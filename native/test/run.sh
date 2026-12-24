#!/bin/sh
# Builds every C++ test, plain and with the address, undefined-behaviour and thread sanitizers, and runs all of it side
# by side. A warning counts as an error.
#   sh native/test/run.sh [build folder] [plain|address|thread ...]
# Every process has a log and an exit code of its own in the build folder. CXX is the compiler, JOBS the number of
# processes at once, and VECTORS a file with the results of the TypeScript version, for a computer without Node.
set -eu
if [ "${1:-}" = --one ]; then
    # One process: run.sh --one folder way test part share
    out=$2 name=$3-$4-$5-$6 expected=-
    [ -s "$out/vectors.txt" ] && expected=$out/vectors.txt
    started=$(date +%s) code=0
    "$out/$4-$3" "$expected" "$5" "$6" > "$out/logs/$name.log" 2>&1 || code=$?
    echo "$code $(($(date +%s) - started))" > "$out/logs/$name.exit"
    exit 0
fi

here=$(cd "$(dirname "$0")" && pwd)
out=${1:-$here/../build/test}
[ $# -gt 0 ] && shift
[ $# -gt 0 ] || set -- plain address thread
cxx=${CXX:-c++}
tests="lookup matcher scores edits ranker"
warnings="-Wall -Wextra -Wpedantic -Wconversion -Wsign-conversion -Wshadow -Wold-style-cast -Wnon-virtual-dtor -Werror"
rm -rf "$out/logs"
mkdir -p "$out/logs"
if [ -n "${VECTORS:-}" ]; then
    cp "$VECTORS" "$out/vectors.txt"
elif command -v node > /dev/null && [ -f "$here/../../dist/index.js" ]; then
    node "$here/vectors.mjs" "$out/vectors.txt"
else
    rm -f "$out/vectors.txt"
    echo "without the results of the TypeScript version"
fi

for way in "$@"; do
    case $way in
        plain) flags="-O3" ;;
        # With these sanitizers GCC warns of values that may not be set, where they are. Clang does not know that warning.
        address) flags="-O1 -g -fsanitize=address,undefined -fno-sanitize-recover=all -Wno-unknown-warning-option -Wno-maybe-uninitialized" ;;
        thread) flags="-O2 -g -fsanitize=thread" ;;
        *) echo "unknown way: $way" >&2; exit 2 ;;
    esac
    for test in $tests; do
        rm -f "$out/$test-$way"
        # shellcheck disable=SC2086
        "$cxx" -std=c++20 $warnings $flags -I"$here/../include" "$here/test_$test.cpp" -o "$out/$test-$way" -pthread \
            > "$out/logs/$way-$test.build" 2>&1 &
    done
done
wait

failed=0
# Each case of refused.cpp, and the words that the message must have.
while read -r case words; do
    message=$("$cxx" -std=c++20 -fsyntax-only -DCASE="$case" -I"$here/../include" "$here/refused.cpp" 2>&1) &&
        message=none
    case $message in
        *"$words"*) ;;
        *) echo "refused.cpp, case $case: expected '$words'"; echo "$message" | head -20; failed=1 ;;
    esac
done << CASES
0 none
$(for case in 1 2 3 4 5 6 7 8; do echo "$case store the strings in a std::vector first"; done)
$(for case in 9 10 11 12 13; do echo "$case Character"; done)
14 use similarity or ratio, or Matcher
CASES
for way in "$@"; do
    for test in $tests; do
        if [ ! -x "$out/$test-$way" ]; then
            echo "$way $test: DOES NOT COMPILE"
            head -20 "$out/logs/$way-$test.build"
            failed=1
            continue
        fi
        "$out/$test-$way" --parts | while read -r part shares; do
            share=0
            while [ "$share" -lt "$shares" ]; do
                echo "$way $test $part $share"
                share=$((share + 1))
            done
        done >> "$out/logs/all"
    done
done
[ -s "$out/logs/all" ] || exit 1
xargs -P "${JOBS:-$(getconf _NPROCESSORS_ONLN)}" -L 1 sh "$0" --one "$out" < "$out/logs/all"

while read -r way test part share; do
    name=$out/logs/$way-$test-$part-$share
    code=none seconds=0
    [ -f "$name.exit" ] && read -r code seconds < "$name.exit"
    counts=$(sed -n 's/^[a-z]*: \([0-9]*\) checks, \([0-9]*\) failed$/\1 \2/p' "$name.log" | tail -1)
    echo "$way $test $part $share $code $seconds $counts"
done < "$out/logs/all" > "$out/logs/results"
awk '
    function show() {
        if (key != "") printf "%s: %d checks, %d failed, exit%s, longest %d s\n", key, checks, wrong, codes, longest
    }
    { now = $1 " " $2 " " $3 }
    now != key { show(); key = now; checks = wrong = longest = 0; codes = "" }
    { codes = codes " " $5; checks += $7; wrong += $8; if ($6 > longest) longest = $6; total[$1 " " $2] += $7 }
    END { show(); for (each in total) printf "%s together: %d checks\n", each, total[each] }
' "$out/logs/results"
while read -r way test part share code rest; do
    [ "$code" = 0 ] && continue
    failed=1
    echo "=== $way $test $part $share: exit $code"
    head -30 "$out/logs/$way-$test-$part-$share.log"
done < "$out/logs/results"
exit $failed
