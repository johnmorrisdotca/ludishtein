#!/bin/bash
# The benchmarks in a container of Dockerfile. The other packages are installed inside it, because theirs for macOS do not run there.
#
#   docker build -t ludishtein-benchmark compare
#   docker run --rm -v "$PWD:/src:ro" -v "$PWD/compare/results:/results" ludishtein-benchmark bash /src/compare/linux.sh --machine "Apple M5 Max" --save /results/ubuntu-m5-max.json
set -eu
mkdir /work
cd /src
tar --exclude=node_modules -cf - dist compare package.json | tar -xf - -C /work
cd /work
npm ci --prefix compare --ignore-scripts --no-audit --no-fund
exec node compare/bench.mjs --python /opt/python/bin/python "$@"
