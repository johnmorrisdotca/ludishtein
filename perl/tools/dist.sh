#!/bin/sh
# Builds the CPAN archive with the C++ headers and licence inside it, then builds and tests it from the packed file in
# an empty folder. The archive is left in perl/dist/.
#   sh perl/tools/dist.sh
set -eu
perl_dir=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/stage/tools" "$work/try" "$perl_dir/dist"
cd "$perl_dir"
cp -R Makefile.PL Ludishtein.xs Changes README.md lib t "$work/stage"
rmdir "$work/stage/tools"
cp -R ../native/include "$work/stage/include"
cp ../native/LICENSE "$work/stage/LICENSE"

cd "$work/stage"
perl Makefile.PL
make manifest
make dist
mv Text-Ludishtein-*.tar.gz "$perl_dir/dist/"

cd "$work/try"
archive=$(ls -t "$perl_dir"/dist/Text-Ludishtein-*.tar.gz | head -n 1)
tar -xzf "$archive"
cd Text-Ludishtein-*/
for file in MANIFEST META.json META.yml LICENSE include/ludishtein.hpp t/data/cases.txt.gz; do
    test -f "$file" || { echo "missing from the archive: $file"; exit 1; }
done
perl Makefile.PL
make
make test
echo
echo "=== The archive: $archive"
