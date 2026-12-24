#!/bin/sh
# Builds the Python version from this folder and runs its benchmarks. The results go to native/benchmark/results.
#   sh native/benchmark/run.sh [part ...]
# A part is one of benchmark.py, stringzilla, overall-python or overall-cpp. Without any, it runs all but the two overall
# ones. PYTHON is the Python to use, BUILD a folder for the environments, LISTS one with english.txt and japanese.txt, and
# OUT the one for the results. StringZilla 5.3.2 has prebuilt wheels up to Python 3.14. The overall parts compare many
# packages and need a C++ compiler. overall-cpp also needs CMake, Git and a compiler for C++23, such as GCC 12 or later.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
build=${BUILD:-$here/../build/benchmark}
python=${PYTHON:-python3}
lists=${LISTS:-$here/../../site}
out=${OUT:-$here/results}
export PYTHONDONTWRITEBYTECODE=1
[ $# -gt 0 ] || set -- lookup several duplicates pairs tables ranking stringzilla

if [ ! -f "$lists/english.txt" ] || [ ! -f "$lists/japanese.txt" ]; then
    echo "The word lists are missing: run \"pnpm install && pnpm site\" in the repository first," \
        "or set LISTS to a folder with english.txt and japanese.txt." >&2
    exit 1
fi

mkdir -p "$build" "$out"
build=$(cd "$build" && pwd)
rm -rf "$build/source"
mkdir "$build/source"
cp -R "$here/../include" "$here/../python" "$build/source/"

# In an environment of the given name, which is made when it is not there.
pip() {
    name=$1
    shift
    [ -x "$build/$name/bin/python" ] || "$python" -m venv "$build/$name"
    "$build/$name/bin/python" -m pip --disable-pip-version-check install --quiet "$@"
}
# The named packages, and this one newly built.
ready() {
    environment=$1
    shift
    pip "$environment" --only-binary :all: rapidfuzz==4.0.1 numpy "$@"
    pip "$environment" --force-reinstall --no-deps "$build/source/python"
}

# Every environment is set up before anything is measured, so that a missing package is found at the start.
for part in "$@"; do
    case $part in
        stringzilla) with_stringzilla=yes ;;
        overall-python) with_overall=yes ;;
        overall-cpp) with_cpp=yes with_rapidfuzz=yes ;;
        *) with_rapidfuzz=yes ;;
    esac
done
[ -z "${with_rapidfuzz:-}" ] || ready rapidfuzz
[ -z "${with_stringzilla:-}" ] || ready stringzilla stringzilla==5.3.2 stringzillas-cpus==5.3.2
if [ -n "${with_overall:-}" ]; then
    ready overall Levenshtein==0.28.0 jellyfish==1.3.0 polyleven==0.12.0 pyxDamerauLevenshtein==1.11.0 \
        "symspellpy[editdistpy]==6.10.2" SymSpellCppPy==0.1.0 "textdistance[extras]==4.6.3" \
        stringzilla==5.3.2 stringzillas-cpus==5.3.2 pyspellchecker==0.9.1 editdistpy==0.5.0 nltk==3.10.4 \
        rustfuzz==0.1.38
    pip overall --no-deps editdistance==0.8.1 edlib==1.3.9.post1
    pip thefuzz --only-binary :all: thefuzz==0.22.1
fi
if [ -n "${with_cpp:-}" ]; then
    if ! { cmake -S "$here/overall" -B "$build/cpp" -DCMAKE_BUILD_TYPE=Release &&
        cmake --build "$build/cpp" --config Release; } > "$build/cpp.log" 2>&1; then
        tail -30 "$build/cpp.log" >&2
        exit 1
    fi
fi

for part in "$@"; do
    case $part in
        stringzilla) "$build/stringzilla/bin/python" "$here/against_stringzilla.py" --lists "$lists" --out "$out" ;;
        overall-python)
            "$build/overall/bin/python" "$here/overall.py" python --thefuzz "$build/thefuzz/bin/python" \
                --lists "$lists" --out "$out"
            ;;
        overall-cpp)
            "$build/rapidfuzz/bin/python" "$here/overall.py" cpp --programs "$build/cpp" --lists "$lists" --out "$out"
            ;;
        *) "$build/rapidfuzz/bin/python" "$here/benchmark.py" "$part" --lists "$lists" --out "$out" ;;
    esac
done
