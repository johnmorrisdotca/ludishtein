#!/bin/sh
# Checks the style of the C++ and Python files and changes nothing.
#   pip install clang-format==23.1.8 clang-tidy==23.1.8 ruff==0.17.8
#   sh native/test/style.sh
set -eu
cd "$(dirname "$0")/.."
failed=0
# shellcheck disable=SC2046
clang-format --dry-run --Werror $(find include test example python/src benchmark -name '*.hpp' -o -name '*.cpp') || failed=1
ruff check --config python/pyproject.toml python benchmark || failed=1
ruff format --check --config python/pyproject.toml python benchmark || failed=1

python=$(python3 -c 'import sysconfig; print(sysconfig.get_paths()["include"])')
set -- -std=c++20 -Iinclude -isystem "$python"
if [ "$(uname)" = Darwin ]; then
    sdk=$(xcrun --show-sdk-path)
    set -- "$@" -isysroot "$sdk" -isystem "$sdk/usr/include/c++/v1"
fi
for file in test/test_*.cpp example/example.cpp python/src/native.cpp; do
    clang-tidy --quiet "$file" -- "$@" 2> /dev/null || failed=1
done
exit $failed
