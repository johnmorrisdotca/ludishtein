#!/bin/sh
# Compares Text::Ludishtein with the CPAN modules that people use, and writes results.md. It runs in Docker, so that
# nothing is installed on this computer; the other modules are kept in compare/perl/.local (or $PERL_LOCAL) for the
# next run. Times are only worth publishing from a quiet computer.
#   sh compare/perl/run.sh
set -eu
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
local_lib=${PERL_LOCAL:-$here/.local}
mkdir -p "$local_lib"
sh "$root/perl/tools/dist.sh" >/dev/null
docker run --rm --name lud-perl-bench --cpus 4 -v "$root:/repo" -v "$local_lib:/local" -e PERL5LIB=/local/lib/perl5 perl:5.42 sh -c '
    set -e
    cpanm -q --notest -L /local Text::Levenshtein::XS Text::LevenshteinXS Text::Levenshtein::Flexible \
        Text::Levenshtein::BV Text::Fuzzy Text::Levenshtein::Damerau::XS String::Approx Text::JaroWinkler >/dev/null
    mkdir /build && cd /build && tar -xzf "$(ls -t /repo/perl/dist/Text-Ludishtein-*.tar.gz | head -n 1)" 2>/dev/null
    cd Text-Ludishtein-* && perl Makefile.PL >/dev/null && make >/dev/null 2>&1
    perl -Iblib/lib -Iblib/arch /repo/compare/perl/bench.pl > /repo/compare/perl/results.md.new
    mv /repo/compare/perl/results.md.new /repo/compare/perl/results.md
'
cat "$here/results.md"
